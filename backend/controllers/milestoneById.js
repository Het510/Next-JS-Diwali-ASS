import connectDB from "../config/mongodb";
import Milestone from "../models/Milestone";
import Project from "../models/Project";
import Task from "../models/Task";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { milestoneUpdateSchema } from "../validations/schemas";
import { recalculateProjectProgress } from "../lib/project-helpers";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid milestone ID", 400);
    }

    const milestone = await Milestone.findById(id)
      .populate("project", "title status deadline")
      .lean();
    if (!milestone) {
      return jsonError("Milestone not found", 404);
    }
    return jsonSuccess(milestone);
  } catch (error) {
    return handleApiError(error, "GET /api/milestones/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid milestone ID", 400);
    }

    const existing = await Milestone.findById(id);
    if (!existing) {
      return jsonError("Milestone not found", 404);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = milestoneUpdateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const updates = { ...validation.data };
    if (updates.project) {
      const projectExists = await Project.findById(updates.project).lean();
      if (!projectExists) {
        return jsonError("Referenced project does not exist", 404, [
          { field: "project", message: "Project not found" },
        ]);
      }
    }

    if (updates.status) {
      updates.completedAt = updates.status === "Completed" ? new Date() : null;
    }

    const updated = await Milestone.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("project", "title status deadline")
      .lean();

    await recalculateProjectProgress(updates.project || existing.project);

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/milestones/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid milestone ID", 400);
    }

    const deleted = await Milestone.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError("Milestone not found", 404);
    }

    await Task.updateMany({ milestone: id }, { milestone: null });
    await recalculateProjectProgress(deleted.project);

    return jsonSuccess({
      message: "Milestone deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/milestones/[id]");
  }
}
