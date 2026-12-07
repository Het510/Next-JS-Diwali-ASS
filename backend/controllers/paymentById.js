import connectDB from "../config/mongodb";
import Payment from "../models/Payment";
import Project from "../models/Project";
import {
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { paymentUpdateSchema } from "../validations/schemas";
import { getProjectFinancials } from "../lib/project-helpers";

export async function GET(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid payment ID", 400);
    }

    const payment = await Payment.findById(id)
      .populate("project", "title budget status")
      .populate("client", "fullName companyName email")
      .lean();

    if (!payment) {
      return jsonError("Payment not found", 404);
    }
    return jsonSuccess(payment);
  } catch (error) {
    return handleApiError(error, "GET /api/payments/[id]");
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid payment ID", 400);
    }

    const existing = await Payment.findById(id);
    if (!existing) {
      return jsonError("Payment not found", 404);
    }

    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = paymentUpdateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const updates = { ...validation.data };
    const targetProjectId = updates.project || String(existing.project);

    const projectDoc = await Project.findById(targetProjectId).lean();
    if (!projectDoc) {
      return jsonError("Referenced project does not exist", 404, [
        { field: "project", message: "Project not found" },
      ]);
    }

    const expectedClientId = String(projectDoc.client);
    if (updates.client && String(updates.client) !== expectedClientId) {
      return jsonError("Client reference does not match the project's client", 400, [
        { field: "client", message: "Selected client does not own the project" },
      ]);
    }

    updates.client = expectedClientId;

    const nextStatus = updates.status || existing.status;
    const nextAmount = updates.amount ?? existing.amount;

    if (nextStatus === "Successful") {
      const financials = await getProjectFinancials(targetProjectId, id);
      if (financials.totalPaid + nextAmount > financials.budget) {
        return jsonError(
          `Successful payment exceeds remaining project budget. Available balance is ₹${financials.outstandingBalance.toLocaleString("en-IN")}.`,
          400,
          [
            {
              field: "amount",
              message: `Maximum allowed payment is ₹${financials.outstandingBalance.toLocaleString("en-IN")}`,
            },
          ]
        );
      }
    }

    const updated = await Payment.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("project", "title budget status")
      .populate("client", "fullName companyName email")
      .lean();

    return jsonSuccess(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/payments/[id]");
  }
}

export async function DELETE(_request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return jsonError("Invalid payment ID", 400);
    }

    const deleted = await Payment.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError("Payment not found", 404);
    }

    return jsonSuccess({
      message: "Payment deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/payments/[id]");
  }
}
