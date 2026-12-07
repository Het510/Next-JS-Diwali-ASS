import connectDB from "../config/mongodb";
import Client from "../models/Client";
import Project from "../models/Project";
import Payment from "../models/Payment";
import {
  escapeRegex,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { clientCreateSchema } from "../validations/schemas";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Math.min(100, Math.max(1, parseInt(limitParam, 10) || 20)) : 0;

    const filter = {};
    if (status && status !== "all") {
      filter.status = status;
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { fullName: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
        { companyName: { $regex: safeSearch, $options: "i" } },
        { phone: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const total = await Client.countDocuments(filter);
    let query = Client.find(filter).sort({ createdAt: -1 });
    if (limit > 0) {
      query = query.skip((page - 1) * limit).limit(limit);
    }

    const clients = await query.lean();
    const clientIds = clients.map((c) => c._id);

    const [projectAgg, paymentAgg] = await Promise.all([
      Project.aggregate([
        { $match: { client: { $in: clientIds } } },
        {
          $group: {
            _id: "$client",
            projectCount: { $sum: 1 },
            totalBudget: { $sum: "$budget" },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { client: { $in: clientIds }, status: "Successful" } },
        {
          $group: {
            _id: "$client",
            totalPaid: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const projectMap = new Map(projectAgg.map((item) => [String(item._id), item]));
    const paymentMap = new Map(paymentAgg.map((item) => [String(item._id), item]));

    const enriched = clients.map((client) => {
      const pStats = projectMap.get(String(client._id));
      const payStats = paymentMap.get(String(client._id));
      const totalBudget = pStats?.totalBudget || 0;
      const totalPaid = payStats?.totalPaid || 0;
      return {
        ...client,
        projectCount: pStats?.projectCount || 0,
        totalBudget,
        totalPaid,
        outstandingBalance: Math.max(0, totalBudget - totalPaid),
      };
    });

    return jsonSuccess(enriched, 200, {
      total,
      page,
      limit: limit || total,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/clients");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = clientCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const existing = await Client.findOne({ email: validation.data.email }).lean();
    if (existing) {
      return jsonError("A client with this email already exists", 409, [
        { field: "email", message: "Email is already registered" },
      ]);
    }

    const client = await Client.create(validation.data);
    return jsonSuccess(client, 201);
  } catch (error) {
    return handleApiError(error, "POST /api/clients");
  }
}
