import { format, startOfMonth, subMonths } from "date-fns";
import connectDB from "../config/mongodb";
import Client from "../models/Client";
import Project, { PROJECT_STATUSES } from "../models/Project";
import Task from "../models/Task";
import Deliverable from "../models/Deliverable";
import Payment from "../models/Payment";
import { jsonSuccess, jsonError, handleApiError } from "../lib/api-helpers";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const startDateParam = (searchParams.get("startDate") || "").trim();
    const endDateParam = (searchParams.get("endDate") || "").trim();
    const statusParam = (searchParams.get("status") || "").trim();

    const dateFilter = {};
    if (startDateParam) {
      const start = new Date(startDateParam);
      if (Number.isNaN(start.getTime())) {
        return jsonError("Invalid startDate parameter", 400);
      }
      dateFilter.$gte = start;
    }
    if (endDateParam) {
      const end = new Date(endDateParam);
      if (Number.isNaN(end.getTime())) {
        return jsonError("Invalid endDate parameter", 400);
      }
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const projectFilter = {};
    if (statusParam && statusParam !== "all") {
      projectFilter.status = statusParam;
    }

    const hasDateFilter = Object.keys(dateFilter).length > 0;

    const [clients, projects, allPayments, tasks, deliverables] = await Promise.all([
      Client.find().lean(),
      Project.find(projectFilter)
        .populate("client", "fullName companyName email")
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find()
        .populate("project", "title budget status")
        .populate("client", "fullName companyName email")
        .sort({ paymentDate: -1 })
        .lean(),
      Task.find().populate("project", "title").sort({ updatedAt: -1 }).lean(),
      Deliverable.find().populate("project", "title").sort({ updatedAt: -1 }).lean(),
    ]);

    const filteredProjectIds = new Set(projects.map((p) => String(p._id)));

    // Payments scoped to matched projects (respecting status filter when active)
    const scopedPayments =
      statusParam && statusParam !== "all"
        ? allPayments.filter((pay) => {
            const pId = pay.project?._id ? String(pay.project._id) : String(pay.project);
            return filteredProjectIds.has(pId);
          })
        : allPayments;

    // Period-filtered payments (for monthlyRevenue & period earnings)
    const periodPayments = hasDateFilter
      ? scopedPayments.filter((pay) => {
          if (!pay.paymentDate) return false;
          const d = new Date(pay.paymentDate);
          if (dateFilter.$gte && d < dateFilter.$gte) return false;
          if (dateFilter.$lte && d > dateFilter.$lte) return false;
          return true;
        })
      : scopedPayments;

    // Lifetime successful payments per project & client (ensures accurate outstandingBalance even under date filters)
    const paidByProject = new Map();
    const paidByClient = new Map();
    for (const pay of scopedPayments) {
      if (pay.status !== "Successful") continue;
      const pId = pay.project?._id ? String(pay.project._id) : String(pay.project);
      const cId = pay.client?._id ? String(pay.client._id) : String(pay.client);
      paidByProject.set(pId, (paidByProject.get(pId) || 0) + (pay.amount || 0));
      paidByClient.set(cId, (paidByClient.get(cId) || 0) + (pay.amount || 0));
    }

    let totalEarnings = 0;
    let pendingTransactionsAmount = 0;
    for (const pay of periodPayments) {
      if (pay.status === "Successful") {
        totalEarnings += pay.amount || 0;
      } else if (pay.status === "Pending") {
        pendingTransactionsAmount += pay.amount || 0;
      }
    }

    const activeProjects = projects.filter((p) => p.status === "In Progress").length;
    const completedProjects = projects.filter((p) => p.status === "Completed").length;

    let totalOutstandingBalance = 0;
    const projectPerformance = projects.map((proj) => {
      const totalPaid = paidByProject.get(String(proj._id)) || 0;
      const outstandingBalance =
        proj.status === "Cancelled"
          ? 0
          : Math.max(0, (proj.budget || 0) - totalPaid);
      if (proj.status !== "Cancelled") {
        totalOutstandingBalance += outstandingBalance;
      }
      return {
        _id: proj._id,
        title: proj.title,
        clientId: proj.client?._id || null,
        clientName: proj.client?.companyName || proj.client?.fullName || "Unknown Client",
        status: proj.status,
        priority: proj.priority,
        budget: proj.budget || 0,
        totalPaid,
        outstandingBalance,
        progress: proj.progress || 0,
        startDate: proj.startDate,
        deadline: proj.deadline,
      };
    });

    // Overdue tasks count
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const overdueTasksCount = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < startOfToday && t.status !== "Completed"
    ).length;

    // Monthly Revenue (last 8 months or filtered window)
    const monthBuckets = new Map();
    const anchorEnd = dateFilter.$lte ? new Date(dateFilter.$lte) : new Date();
    for (let i = 7; i >= 0; i -= 1) {
      const mDate = startOfMonth(subMonths(anchorEnd, i));
      const key = format(mDate, "yyyy-MM");
      monthBuckets.set(key, {
        key,
        month: format(mDate, "MMM yyyy"),
        shortMonth: format(mDate, "MMM"),
        revenue: 0,
        count: 0,
      });
    }

    for (const pay of periodPayments) {
      if (pay.status !== "Successful" || !pay.paymentDate) continue;
      const d = new Date(pay.paymentDate);
      const key = format(d, "yyyy-MM");
      if (!monthBuckets.has(key)) {
        monthBuckets.set(key, {
          key,
          month: format(d, "MMM yyyy"),
          shortMonth: format(d, "MMM"),
          revenue: 0,
          count: 0,
        });
      }
      const bucket = monthBuckets.get(key);
      bucket.revenue += pay.amount || 0;
      bucket.count += 1;
    }

    const monthlyRevenue = Array.from(monthBuckets.values()).sort((a, b) =>
      a.key.localeCompare(b.key)
    );

    // Project Status Distribution
    const statusMap = new Map(
      PROJECT_STATUSES.map((s) => [s, { status: s, count: 0, totalBudget: 0 }])
    );
    for (const proj of projects) {
      const entry = statusMap.get(proj.status);
      if (entry) {
        entry.count += 1;
        entry.totalBudget += proj.budget || 0;
      }
    }
    const projectStatusDistribution = Array.from(statusMap.values());

    // Upcoming Deadlines (not Completed or Cancelled)
    const upcomingDeadlines = projectPerformance
      .filter((p) => p.status !== "Completed" && p.status !== "Cancelled")
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 6);

    const recentProjects = projectPerformance.slice(0, 5);
    const recentPayments = periodPayments.slice(0, 6);

    // Client-wise Earnings
    const projectsByClient = new Map();
    for (const proj of projects) {
      const cId = proj.client?._id ? String(proj.client._id) : String(proj.client);
      if (!projectsByClient.has(cId)) {
        projectsByClient.set(cId, { count: 0, budget: 0 });
      }
      const cur = projectsByClient.get(cId);
      cur.count += 1;
      if (proj.status !== "Cancelled") {
        cur.budget += proj.budget || 0;
      }
    }

    const clientEarnings = clients
      .map((c) => {
        const pInfo = projectsByClient.get(String(c._id)) || { count: 0, budget: 0 };
        const totalPaid = paidByClient.get(String(c._id)) || 0;
        return {
          _id: c._id,
          fullName: c.fullName,
          companyName: c.companyName || c.fullName,
          email: c.email,
          projectCount: pInfo.count,
          totalBudget: pInfo.budget,
          totalPaid,
          outstandingBalance: Math.max(0, pInfo.budget - totalPaid),
        };
      })
      .sort((a, b) => b.totalPaid - a.totalPaid);

    // Recent Activities (derived from real DB timestamps)
    const activityItems = [
      ...projects.slice(0, 5).map((p) => ({
        id: `proj-${p._id}`,
        type: "project",
        title: `Project "${p.title}"`,
        subtitle: `Status: ${p.status} • Client: ${p.client?.companyName || p.client?.fullName || "Client"}`,
        timestamp: p.updatedAt || p.createdAt,
        href: `/projects/${p._id}`,
      })),
      ...periodPayments.slice(0, 5).map((pay) => ({
        id: `pay-${pay._id}`,
        type: "payment",
        title: `Payment ₹${Number(pay.amount || 0).toLocaleString("en-IN")} (${pay.status})`,
        subtitle: `${pay.project?.title || "Project"} • ${pay.paymentMethod}`,
        timestamp: pay.createdAt || pay.paymentDate,
        href: `/payments`,
      })),
      ...tasks.slice(0, 5).map((t) => ({
        id: `task-${t._id}`,
        type: "task",
        title: `Task "${t.title}"`,
        subtitle: `${t.status} • ${t.project?.title || "Project"}`,
        timestamp: t.updatedAt || t.createdAt,
        href: `/tasks`,
      })),
      ...deliverables.slice(0, 5).map((d) => ({
        id: `deliv-${d._id}`,
        type: "deliverable",
        title: `Deliverable "${d.title}"`,
        subtitle: `${d.status} • ${d.project?.title || "Project"}`,
        timestamp: d.updatedAt || d.createdAt,
        href: `/deliverables`,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    const outstandingProjects = projectPerformance
      .filter((p) => p.outstandingBalance > 0)
      .sort((a, b) => b.outstandingBalance - a.outstandingBalance);

    return jsonSuccess({
      stats: {
        totalClients: clients.length,
        totalProjects: projects.length,
        activeProjects,
        completedProjects,
        totalEarnings,
        pendingPayments: totalOutstandingBalance,
        pendingTransactionsAmount,
        overdueTasksCount,
      },
      monthlyRevenue,
      projectStatusDistribution,
      upcomingDeadlines,
      recentProjects,
      recentActivities: activityItems,
      recentPayments,
      clientEarnings,
      projectPerformance,
      outstandingProjects,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/dashboard");
  }
}
