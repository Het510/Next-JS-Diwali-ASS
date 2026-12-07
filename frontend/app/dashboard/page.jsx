"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  FolderKanban,
  Activity,
  CheckCircle2,
  IndianRupee,
  Clock,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  CheckSquare,
  PackageCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api } from "@/services/api";
import {
  formatCurrency,
  formatDate,
  formatRelativeDate,
  isOverdue,
} from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_COLORS = {
  Planning: "#64748b",
  "In Progress": "#2563eb",
  "On Hold": "#f59e0b",
  Completed: "#10b981",
  Cancelled: "#ef4444",
};

const ACTIVITY_ICONS = {
  project: FolderKanban,
  payment: CreditCard,
  task: CheckSquare,
  deliverable: PackageCheck,
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard.get();
      setData(res.data);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const {
    stats = {},
    monthlyRevenue = [],
    projectStatusDistribution = [],
    upcomingDeadlines = [],
    recentProjects = [],
    recentActivities = [],
    recentPayments = [],
  } = data;

  const kpiCards = [
    {
      label: "Total Clients",
      value: stats.totalClients ?? 0,
      icon: Users,
      accent: "bg-slate-100 text-slate-700",
      href: "/clients",
    },
    {
      label: "Total Projects",
      value: stats.totalProjects ?? 0,
      icon: FolderKanban,
      accent: "bg-indigo-50 text-indigo-600",
      href: "/projects",
    },
    {
      label: "Active Projects",
      value: stats.activeProjects ?? 0,
      icon: Activity,
      accent: "bg-blue-50 text-blue-600",
      href: "/projects",
    },
    {
      label: "Completed Projects",
      value: stats.completedProjects ?? 0,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-600",
      href: "/projects",
    },
    {
      label: "Total Earnings",
      value: formatCurrency(stats.totalEarnings ?? 0),
      icon: IndianRupee,
      accent: "bg-emerald-50 text-emerald-700",
      href: "/payments",
    },
    {
      label: "Pending Payments",
      value: formatCurrency(stats.pendingPayments ?? 0),
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
      href: "/payments",
    },
  ];

  const nonZeroStatusData = projectStatusDistribution.filter((d) => d.count > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        description="Real-time business metrics, revenue trends, and active project deadlines."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/reports">View Reports</Link>
            </Button>
            <Button asChild>
              <Link href="/projects">Manage Projects</Link>
            </Button>
          </div>
        }
      />

      {/* 6 KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="block group">
              <Card className="h-full transition-all group-hover:border-blue-300 group-hover:shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      {card.label}
                    </span>
                    <div className={`rounded-lg p-1.5 ${card.accent}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {card.value}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 1. Monthly Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Revenue</CardTitle>
            <CardDescription>
              Successful payments collected over recent months (INR)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyRevenue}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="shortMonth"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 100000
                      ? `₹${(v / 100000).toFixed(1)}L`
                      : v >= 1000
                        ? `₹${(v / 1000).toFixed(0)}k`
                        : `₹${v}`
                  }
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), "Revenue"]}
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload?.month || label
                  }
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 2. Project Status Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Project Status Distribution</CardTitle>
            <CardDescription>Breakdown of all workspace projects</CardDescription>
          </CardHeader>
          <CardContent>
            {nonZeroStatusData.length === 0 ? (
              <div className="flex h-60 items-center justify-center text-sm text-slate-500">
                No projects available yet
              </div>
            ) : (
              <>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroStatusData}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={76}
                        paddingAngle={3}
                      >
                        {nonZeroStatusData.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || "#64748b"}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [`${value} projects`, name]}
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  {projectStatusDistribution.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              STATUS_COLORS[item.status] || "#64748b",
                          }}
                        />
                        <span className="text-slate-600">{item.status}</span>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: Upcoming Deadlines & Recent Projects */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 3. Upcoming Project Deadlines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-blue-600" />
                Upcoming Project Deadlines
              </CardTitle>
              <CardDescription>Active projects ordered by target date</CardDescription>
            </div>
            <Link
              href="/projects"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingDeadlines.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No upcoming project deadlines.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingDeadlines.map((proj) => {
                  const overdue = isOverdue(proj.deadline, proj.status);
                  return (
                    <Link
                      key={proj._id}
                      href={`/projects/${proj._id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {proj.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {proj.clientName} • {proj.progress}% complete
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-xs font-semibold ${
                            overdue ? "text-red-600" : "text-slate-700"
                          }`}
                        >
                          {formatDate(proj.deadline)}
                        </p>
                        <StatusBadge value={proj.status} className="mt-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 4. Recent Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>Latest engagements and completion progress</CardDescription>
            </div>
            <Link
              href="/projects"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              All projects <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentProjects.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No projects created yet.
              </p>
            ) : (
              recentProjects.map((proj) => (
                <Link
                  key={proj._id}
                  href={`/projects/${proj._id}`}
                  className="block rounded-lg border border-slate-200/80 p-3.5 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {proj.title}
                    </p>
                    <StatusBadge value={proj.status} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{proj.clientName}</span>
                    <span className="font-medium text-slate-800 tabular-nums">
                      {formatCurrency(proj.budget)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Progress value={proj.progress} className="h-1.5 flex-1" />
                    <span className="text-xs font-medium text-slate-700 tabular-nums">
                      {proj.progress}%
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Activities & Recent Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 5. Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
            <CardDescription>Latest updates across tasks, deliverables, and billing</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No recent activities recorded.
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivities.map((act) => {
                  const Icon = ACTIVITY_ICONS[act.type] || Activity;
                  return (
                    <Link
                      key={act.id}
                      href={act.href || "/dashboard"}
                      className="flex items-start gap-3 rounded-lg p-2 -mx-2 hover:bg-slate-50 transition-colors"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {act.subtitle}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {formatRelativeDate(act.timestamp)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 6. Recent Payments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Payments</CardTitle>
              <CardDescription>Latest recorded client transactions</CardDescription>
            </div>
            <Link
              href="/payments"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              All payments <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentPayments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No payments recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentPayments.map((pay) => (
                  <div
                    key={pay._id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {pay.project?.title || "Project"}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {pay.client?.fullName || "Client"} • {pay.paymentMethod} •{" "}
                        {formatDate(pay.paymentDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(pay.amount)}
                      </p>
                      <StatusBadge value={pay.status} className="mt-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
