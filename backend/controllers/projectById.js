import connectDB from "../config/mongodb";
import Project from "../models/Project";
import Client from "../models/Client";
import Task from "../models/Task";
import Milestone from "../models/Milestone";
import Deliverable from "../models/Deliverable";
import Payment from "../models/Payment";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { projectUpdateSchema } from "../validations/schemas";
import {
  deleteProjectCascade,
  getProjectFinancials,
  recalculateProjectProgress,
} from "../lib/project-helpers";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid project ID", 400);
    }

    const project = await Project.findById(id)
      .populate("client", "fullName email phone companyName address")
      .lean();

    if (!project) {
      return jsonError("Project not found", 404);
    }

    const [tasks, milestones, deliverables, payments] = await Promise.all([
      Task.find({ project: id })
        .populate("milestone", "title dueDate status")
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      Milestone.find({ project: id }).sort({ dueDate: 1 }).lean(),
      Deliverable.find({ project: id }).sort({ createdAt: -1 }).lean(),
      Payment.find({ project: id }).sort({ paymentDate: -1 }).lean(),
    ]);

    const totalPaid = payments
      .filter((p) => p.status === "Successful")
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const pendingPayments = payments
      .filter((p) => p.status === "Pending")
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    return jsonSuccess({
      ...project,
      tasks,
      milestones,
      deliverables,
      payments,
      financials: {
        budget: project.budget,
        totalPaid,
        pendingPayments,
        outstandingBalance: Math.max(0, (project.budget || 0) - totalPaid),
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/projects/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid project ID", 400);
    }

    const existing = await Project.findById(id);
    if (!existing) {
      return jsonError("Project not found", 404);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = projectUpdateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const updates = { ...validation.data };

    const nextStart = updates.startDate || existing.startDate;
    const nextDeadline = updates.deadline || existing.deadline;
    if (nextDeadline < nextStart) {
      return jsonError("Deadline must be on or after the start date", 400, [
        { field: "deadline", message: "Deadline must be on or after start date" },
      ]);
    }

    if (updates.budget !== undefined) {
      const financials = await getProjectFinancials(id);
      if (financials && updates.budget < financials.totalPaid) {
        return jsonError(
          `Project budget cannot be lower than already received payments (₹${financials.totalPaid.toLocaleString("en-IN")})`,
          400,
          [
            {
              field: "budget",
              message: `Minimum allowed budget is ₹${financials.totalPaid.toLocaleString("en-IN")}`,
            },
          ]
        );
      }
    }

    if (updates.client) {
      const clientExists = await Client.findById(updates.client).lean();
      if (!clientExists) {
        return jsonError("Referenced client does not exist", 404, [
          { field: "client", message: "Client not found" },
        ]);
      }
      // Keep client reference consistent on associated payments if client changes
      if (String(existing.client) !== String(updates.client)) {
        await Payment.updateMany({ project: id }, { client: updates.client });
      }
    }

    const updated = await Project.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("client", "fullName email companyName")
      .lean();

    const taskCount = await Task.countDocuments({ project: id });
    if (taskCount > 0 || (updates.status && updates.progress === undefined)) {
      const nextProgress = await recalculateProjectProgress(id);
      if (nextProgress !== null) {
        updated.progress = nextProgress;
      }
    }

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/projects/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid project ID", 400);
    }

    const result = await deleteProjectCascade(id);
    if (!result) {
      return jsonError("Project not found", 404);
    }

    return jsonSuccess({
      message: "Project and related records deleted successfully",
      deletedId: id,
      deletedCounts: result.deletedCounts,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/projects/[id]");
  }
}
