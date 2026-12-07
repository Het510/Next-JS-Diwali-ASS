import mongoose from "mongoose";
import Project from "../models/Project";
import Task from "../models/Task";
import Milestone from "../models/Milestone";
import Deliverable from "../models/Deliverable";
import Payment from "../models/Payment";
import Client from "../models/Client";

/**
 * Recalculates and persists a project's completion percentage:
 * - If tasks exist, progress = % of completed tasks.
 * - Else if milestones exist, progress = % of completed milestones.
 * - Else if project status is Completed -> 100, Planning/Cancelled -> 0, otherwise retain existing progress.
 */
export async function recalculateProjectProgress(projectId) {
  if (!projectId || !mongoose.Types.ObjectId.isValid(String(projectId))) {
    return null;
  }

  const project = await Project.findById(projectId);
  if (!project) return null;

  const [tasks, milestones] = await Promise.all([
    Task.find({ project: projectId }).select("status").lean(),
    Milestone.find({ project: projectId }).select("status").lean(),
  ]);

  let nextProgress = project.progress ?? 0;

  if (tasks.length > 0) {
    const completed = tasks.filter((t) => t.status === "Completed").length;
    nextProgress = Math.round((completed / tasks.length) * 100);
  } else if (milestones.length > 0) {
    const completed = milestones.filter((m) => m.status === "Completed").length;
    nextProgress = Math.round((completed / milestones.length) * 100);
  } else if (project.status === "Completed") {
    nextProgress = 100;
  } else if (project.status === "Planning" || project.status === "Cancelled") {
    nextProgress = 0;
  }

  if (project.progress !== nextProgress) {
    project.progress = nextProgress;
    await project.save();
  }

  return nextProgress;
}

/**
 * Computes financial summary for a project.
 * @param {string} projectId
 * @param {string|null} excludePaymentId - Exclude a payment when calculating an update check
 */
export async function getProjectFinancials(projectId, excludePaymentId = null) {
  const project = await Project.findById(projectId).select("budget client title").lean();
  if (!project) return null;

  const match = {
    project: new mongoose.Types.ObjectId(String(projectId)),
    status: "Successful",
  };
  if (excludePaymentId && mongoose.Types.ObjectId.isValid(String(excludePaymentId))) {
    match._id = { $ne: new mongoose.Types.ObjectId(String(excludePaymentId)) };
  }

  const agg = await Payment.aggregate([
    { $match: match },
    { $group: { _id: null, totalPaid: { $sum: "$amount" } } },
  ]);

  const totalPaid = agg[0]?.totalPaid || 0;
  const budget = Number(project.budget || 0);
  const outstandingBalance = Math.max(0, budget - totalPaid);

  return {
    budget,
    totalPaid,
    outstandingBalance,
    clientId: String(project.client),
    projectTitle: project.title,
  };
}

/**
 * Safely deletes a project and all dependent Tasks, Milestones, Deliverables, and Payments.
 */
export async function deleteProjectCascade(projectId) {
  const project = await Project.findById(projectId);
  if (!project) return null;

  const [tasksRes, milestonesRes, deliverablesRes, paymentsRes] = await Promise.all([
    Task.deleteMany({ project: projectId }),
    Milestone.deleteMany({ project: projectId }),
    Deliverable.deleteMany({ project: projectId }),
    Payment.deleteMany({ project: projectId }),
  ]);

  await Project.findByIdAndDelete(projectId);

  return {
    project,
    deletedCounts: {
      tasks: tasksRes.deletedCount || 0,
      milestones: milestonesRes.deletedCount || 0,
      deliverables: deliverablesRes.deletedCount || 0,
      payments: paymentsRes.deletedCount || 0,
    },
  };
}

/**
 * Safely deletes a client along with all of its projects and dependent records.
 */
export async function deleteClientCascade(clientId) {
  const client = await Client.findById(clientId);
  if (!client) return null;

  const projects = await Project.find({ client: clientId }).select("_id").lean();
  const projectIds = projects.map((p) => p._id);

  let tasksDeleted = 0;
  let milestonesDeleted = 0;
  let deliverablesDeleted = 0;
  let paymentsDeleted = 0;

  if (projectIds.length > 0) {
    const [tRes, mRes, dRes, pRes] = await Promise.all([
      Task.deleteMany({ project: { $in: projectIds } }),
      Milestone.deleteMany({ project: { $in: projectIds } }),
      Deliverable.deleteMany({ project: { $in: projectIds } }),
      Payment.deleteMany({
        $or: [{ project: { $in: projectIds } }, { client: clientId }],
      }),
    ]);
    tasksDeleted = tRes.deletedCount || 0;
    milestonesDeleted = mRes.deletedCount || 0;
    deliverablesDeleted = dRes.deletedCount || 0;
    paymentsDeleted = pRes.deletedCount || 0;
    await Project.deleteMany({ _id: { $in: projectIds } });
  } else {
    const pRes = await Payment.deleteMany({ client: clientId });
    paymentsDeleted = pRes.deletedCount || 0;
  }

  await Client.findByIdAndDelete(clientId);

  return {
    client,
    deletedCounts: {
      projects: projectIds.length,
      tasks: tasksDeleted,
      milestones: milestonesDeleted,
      deliverables: deliverablesDeleted,
      payments: paymentsDeleted,
    },
  };
}
