import connectDB from "../config/mongodb";
import Task from "../models/Task";
import Project from "../models/Project";
import Milestone from "../models/Milestone";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { taskUpdateSchema } from "../validations/schemas";
import { recalculateProjectProgress } from "../lib/project-helpers";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid task ID", 400);
    }

    const task = await Task.findById(id)
      .populate("project", "title status")
      .populate("milestone", "title dueDate status")
      .lean();
    if (!task) {
      return jsonError("Task not found", 404);
    }
    return jsonSuccess(task);
  } catch (error) {
    return handleApiError(error, "GET /api/tasks/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid task ID", 400);
    }

    const existing = await Task.findById(id);
    if (!existing) {
      return jsonError("Task not found", 404);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = taskUpdateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const updates = { ...validation.data };
    const targetProjectId = updates.project || String(existing.project);

    if (updates.project) {
      const projectExists = await Project.findById(updates.project).lean();
      if (!projectExists) {
        return jsonError("Referenced project does not exist", 404, [
          { field: "project", message: "Project not found" },
        ]);
      }
    }

    if (updates.milestone) {
      const ms = await Milestone.findById(updates.milestone).lean();
      if (!ms) {
        return jsonError("Referenced milestone does not exist", 404, [
          { field: "milestone", message: "Milestone not found" },
        ]);
      }
      if (String(ms.project) !== String(targetProjectId)) {
        return jsonError("Milestone does not belong to the selected project", 400);
      }
    }

    if (updates.status) {
      updates.completedAt = updates.status === "Completed" ? new Date() : null;
    }

    const previousProjectId = String(existing.project);
    const updated = await Task.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .populate("milestone", "title dueDate status")
      .lean();

    await recalculateProjectProgress(targetProjectId);
    if (previousProjectId !== String(targetProjectId)) {
      await recalculateProjectProgress(previousProjectId);
    }

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/tasks/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid task ID", 400);
    }

    const deleted = await Task.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError("Task not found", 404);
    }

    await recalculateProjectProgress(deleted.project);

    return jsonSuccess({
      message: "Task deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/tasks/[id]");
  }
}
