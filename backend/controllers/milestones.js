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
import { milestoneCreateSchema } from "../validations/schemas";
import { recalculateProjectProgress } from "../lib/project-helpers";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const project = (searchParams.get("project") || "").trim();
    const status = (searchParams.get("status") || "").trim();

    const filter = {};
    if (project && project !== "all") {
      if (!isValidObjectId(project)) {
        return jsonError("Invalid project filter ID", 400);
      }
      filter.project = project;
    }
    if (status && status !== "all") {
      filter.status = status;
    }

    const milestones = await Milestone.find(filter)
      .populate("project", "title status deadline")
      .sort({ dueDate: 1 })
      .lean();

    const milestoneIds = milestones.map((m) => m._id);
    const taskCounts = await Task.aggregate([
      { $match: { milestone: { $in: milestoneIds } } },
      {
        $group: {
          _id: "$milestone",
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
        },
      },
    ]);
    const countMap = new Map(taskCounts.map((t) => [String(t._id), t]));

    const enriched = milestones.map((m) => {
      const stats = countMap.get(String(m._id));
      return {
        ...m,
        totalTasks: stats?.totalTasks || 0,
        completedTasks: stats?.completedTasks || 0,
      };
    });

    return jsonSuccess(enriched, 200, { total: enriched.length });
  } catch (error) {
    return handleApiError(error, "GET /api/milestones");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = milestoneCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const projectExists = await Project.findById(validation.data.project).lean();
    if (!projectExists) {
      return jsonError("Referenced project does not exist", 404, [
        { field: "project", message: "Project not found" },
      ]);
    }

    const created = await Milestone.create({
      ...validation.data,
      completedAt: validation.data.status === "Completed" ? new Date() : null,
    });

    await recalculateProjectProgress(validation.data.project);

    const populated = await Milestone.findById(created._id)
      .populate("project", "title status deadline")
      .lean();

    return jsonSuccess({ ...populated, totalTasks: 0, completedTasks: 0 }, 201);
  } catch (error) {
    return handleApiError(error, "POST /api/milestones");
  }
}
