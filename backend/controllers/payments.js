import connectDB from "../config/mongodb";
import Payment from "../models/Payment";
import Project from "../models/Project";
import {
  escapeRegex,
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { paymentCreateSchema } from "../validations/schemas";
import { getProjectFinancials } from "../lib/project-helpers";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const project = (searchParams.get("project") || "").trim();
    const client = (searchParams.get("client") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const paymentMethod = (searchParams.get("paymentMethod") || "").trim();
    const startDate = (searchParams.get("startDate") || "").trim();
    const endDate = (searchParams.get("endDate") || "").trim();
    const search = (searchParams.get("search") || "").trim();

    const filter = {};
    if (project && project !== "all") {
      if (!isValidObjectId(project)) {
        return jsonError("Invalid project filter ID", 400);
      }
      filter.project = project;
    }
    if (client && client !== "all") {
      if (!isValidObjectId(client)) {
        return jsonError("Invalid client filter ID", 400);
      }
      filter.client = client;
    }
    if (status && status !== "all") filter.status = status;
    if (paymentMethod && paymentMethod !== "all") filter.paymentMethod = paymentMethod;

    if (startDate || endDate) {
      filter.paymentDate = {};
      if (startDate) {
        const start = new Date(startDate);
        if (Number.isNaN(start.getTime())) {
          return jsonError("Invalid startDate parameter", 400);
        }
        filter.paymentDate.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (Number.isNaN(end.getTime())) {
          return jsonError("Invalid endDate parameter", 400);
        }
        end.setHours(23, 59, 59, 999);
        filter.paymentDate.$lte = end;
      }
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { transactionReference: { $regex: safeSearch, $options: "i" } },
        { notes: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const payments = await Payment.find(filter)
      .populate("project", "title budget status")
      .populate("client", "fullName companyName email")
      .sort({ paymentDate: -1, createdAt: -1 })
      .lean();

    const summary = payments.reduce(
      (acc, p) => {
        if (p.status === "Successful") acc.totalReceived += p.amount || 0;
        else if (p.status === "Pending") acc.pendingAmount += p.amount || 0;
        else if (p.status === "Failed") acc.failedAmount += p.amount || 0;
        return acc;
      },
      { totalReceived: 0, pendingAmount: 0, failedAmount: 0 }
    );

    return jsonSuccess(payments, 200, {
      total: payments.length,
      summary,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/payments");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = paymentCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const { project: projectId, client: clientId, amount, status } = validation.data;

    const projectDoc = await Project.findById(projectId).lean();
    if (!projectDoc) {
      return jsonError("Referenced project does not exist", 404, [
        { field: "project", message: "Project not found" },
      ]);
    }

    const expectedClientId = String(projectDoc.client);
    if (clientId && String(clientId) !== expectedClientId) {
      return jsonError("Client reference does not match the project's client", 400, [
        {
          field: "client",
          message: "Selected client does not own the referenced project",
        },
      ]);
    }

    if (status === "Successful") {
      const financials = await getProjectFinancials(projectId);
      if (financials.totalPaid + amount > financials.budget) {
        return jsonError(
          `Successful payment exceeds remaining project budget. Outstanding balance is ₹${financials.outstandingBalance.toLocaleString("en-IN")}.`,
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

    const created = await Payment.create({
      ...validation.data,
      client: expectedClientId,
    });

    const populated = await Payment.findById(created._id)
      .populate("project", "title budget status")
      .populate("client", "fullName companyName email")
      .lean();

    return jsonSuccess(populated, 201);
  } catch (error) {
    return handleApiError(error, "POST /api/payments");
  }
}
