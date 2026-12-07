import connectDB from "../config/mongodb";
import Project from "../models/Project";
import Client from "../models/Client";
import Task from "../models/Task";
import Payment from "../models/Payment";
import {
  escapeRegex,
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { projectCreateSchema } from "../validations/schemas";

const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const priority = (searchParams.get("priority") || "").trim();
    const client = (searchParams.get("client") || "").trim();
    const sortBy = (searchParams.get("sortBy") || "createdAt").trim();
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;

    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;
    if (client && client !== "all") {
      if (!isValidObjectId(client)) {
        return jsonError("Invalid client filter ID", 400);
      }
      filter.client = client;
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    let sortStage = { createdAt: -1 };
    if (sortBy === "deadline") sortStage = { deadline: sortOrder };
    else if (sortBy === "budget") sortStage = { budget: sortOrder };
    else if (sortBy === "startDate") sortStage = { startDate: sortOrder };

    const projects = await Project.find(filter)
      .populate("client", "fullName email companyName")
      .sort(sortStage)
      .lean();

    const projectIds = projects.map((p) => p._id);

    const [taskAgg, paymentAgg] = await Promise.all([
      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
          $group: {
            _id: "$project",
            totalTasks: { $sum: 1 },
            completedTasks: {
              $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { project: { $in: projectIds }, status: "Successful" } },
        { $group: { _id: "$project", totalPaid: { $sum: "$amount" } } },
      ]),
    ]);

    const taskMap = new Map(taskAgg.map((t) => [String(t._id), t]));
    const payMap = new Map(paymentAgg.map((p) => [String(p._id), p]));

    let enriched = projects.map((proj) => {
      const tStats = taskMap.get(String(proj._id));
      const pStats = payMap.get(String(proj._id));
      const totalPaid = pStats?.totalPaid || 0;
      return {
        ...proj,
        totalTasks: tStats?.totalTasks || 0,
        completedTasks: tStats?.completedTasks || 0,
        totalPaid,
        outstandingBalance: Math.max(0, (proj.budget || 0) - totalPaid),
      };
    });

    if (sortBy === "priority") {
      enriched = enriched.sort((a, b) => {
        const diff = (PRIORITY_WEIGHT[a.priority] || 0) - (PRIORITY_WEIGHT[b.priority] || 0);
        return sortOrder === 1 ? diff : -diff;
      });
    }

    return jsonSuccess(enriched, 200, { total: enriched.length });
  } catch (error) {
    return handleApiError(error, "GET /api/projects");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = projectCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const clientExists = await Client.findById(validation.data.client).lean();
    if (!clientExists) {
      return jsonError("Referenced client does not exist", 404, [
        { field: "client", message: "Client not found" },
      ]);
    }

    const data = { ...validation.data };
    if (data.status === "Completed" && data.progress === 0) {
      data.progress = 100;
    }

    const created = await Project.create(data);
    const populated = await Project.findById(created._id)
      .populate("client", "fullName email companyName")
      .lean();

    return jsonSuccess(
      {
        ...populated,
        totalTasks: 0,
        completedTasks: 0,
        totalPaid: 0,
        outstandingBalance: populated.budget,
      },
      201
    );
  } catch (error) {
    return handleApiError(error, "POST /api/projects");
  }
}
