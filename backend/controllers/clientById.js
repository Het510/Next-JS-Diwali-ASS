import connectDB from "../config/mongodb";
import Client from "../models/Client";
import Project from "../models/Project";
import Payment from "../models/Payment";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { clientUpdateSchema } from "../validations/schemas";
import { deleteClientCascade } from "../lib/project-helpers";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid client ID", 400);
    }

    const client = await Client.findById(id).lean();
    if (!client) {
      return jsonError("Client not found", 404);
    }

    const [projects, payments] = await Promise.all([
      Project.find({ client: id }).sort({ createdAt: -1 }).lean(),
      Payment.find({ client: id })
        .populate("project", "title status budget")
        .sort({ paymentDate: -1 })
        .lean(),
    ]);

    const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
    const totalPaid = payments
      .filter((p) => p.status === "Successful")
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    return jsonSuccess({
      ...client,
      projects,
      payments,
      summary: {
        projectCount: projects.length,
        activeProjects: projects.filter((p) => p.status === "In Progress").length,
        completedProjects: projects.filter((p) => p.status === "Completed").length,
        totalBudget,
        totalPaid,
        outstandingBalance: Math.max(0, totalBudget - totalPaid),
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/clients/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid client ID", 400);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = clientUpdateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    if (validation.data.email) {
      const duplicate = await Client.findOne({
        email: validation.data.email,
        _id: { $ne: id },
      }).lean();
      if (duplicate) {
        return jsonError("A client with this email already exists", 409, [
          { field: "email", message: "Email is already registered" },
        ]);
      }
    }

    const updated = await Client.findByIdAndUpdate(id, validation.data, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return jsonError("Client not found", 404);
    }

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/clients/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid client ID", 400);
    }

    const result = await deleteClientCascade(id);
    if (!result) {
      return jsonError("Client not found", 404);
    }

    return jsonSuccess({
      message: "Client and related records deleted successfully",
      deletedId: id,
      deletedCounts: result.deletedCounts,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/clients/[id]");
  }
}
