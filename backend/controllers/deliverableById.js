import connectDB from "../config/mongodb";
import Deliverable from "../models/Deliverable";
import Project from "../models/Project";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { deliverableUpdateSchema } from "../validations/schemas";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid deliverable ID", 400);
    }

    const deliverable = await Deliverable.findById(id)
      .populate("project", "title status")
      .lean();
    if (!deliverable) {
      return jsonError("Deliverable not found", 404);
    }
    return jsonSuccess(deliverable);
  } catch (error) {
    return handleApiError(error, "GET /api/deliverables/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid deliverable ID", 400);
    }

    const existing = await Deliverable.findById(id);
    if (!existing) {
      return jsonError("Deliverable not found", 404);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = deliverableUpdateSchema.safeParse(parsedBody.data);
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

    if (
      (updates.status === "Submitted" || updates.status === "Approved") &&
      updates.submissionDate === undefined &&
      !existing.submissionDate
    ) {
      updates.submissionDate = new Date();
    }

    const updated = await Deliverable.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .lean();

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/deliverables/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid deliverable ID", 400);
    }

    const deleted = await Deliverable.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError("Deliverable not found", 404);
    }

    return jsonSuccess({
      message: "Deliverable deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/deliverables/[id]");
  }
}
