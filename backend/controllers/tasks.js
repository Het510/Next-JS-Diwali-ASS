import connectDB from "../config/mongodb";
import Task from "../models/Task";
import Project from "../models/Project";
import Milestone from "../models/Milestone";
import {
  escapeRegex,
  isValidObjectId,
  jsonSuccess,
  jsonError,
  formatZodErrors,
  parseJsonBody,
  handleApiError,
} from "../lib/api-helpers";
import { taskCreateSchema } from "../validations/schemas";
import { recalculateProjectProgress } from "../lib/project-helpers";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const project = (searchParams.get("project") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const priority = (searchParams.get("priority") || "").trim();
    const milestone = (searchParams.get("milestone") || "").trim();
    const overdue = searchParams.get("overdue") === "true";
    const search = (searchParams.get("search") || "").trim();

    const filter = {};
    if (project && project !== "all") {
      if (!isValidObjectId(project)) {
        return jsonError("Invalid project filter ID", 400);
      }
      filter.project = project;
    }
    if (milestone && milestone !== "all") {
      if (!isValidObjectId(milestone)) {
        return jsonError("Invalid milestone filter ID", 400);
      }
      filter.milestone = milestone;
    }
    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;
    if (overdue) {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      filter.dueDate = { $lt: startOfToday, $ne: null };
      filter.status = { $ne: "Completed" };
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const tasks = await Task.find(filter)
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .populate("milestone", "title dueDate status")
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return jsonSuccess(tasks, 200, { total: tasks.length });
  } catch (error) {
    return handleApiError(error, "GET /api/tasks");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = taskCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const projectExists = await Project.findById(validation.data.project).lean();
    if (!projectExists) {
      return jsonError("Referenced project does not exist", 404, [
        { field: "project", message: "Project not found" },
      ]);
    }

    if (validation.data.milestone) {
      const ms = await Milestone.findById(validation.data.milestone).lean();
      if (!ms) {
        return jsonError("Referenced milestone does not exist", 404, [
          { field: "milestone", message: "Milestone not found" },
        ]);
      }
      if (String(ms.project) !== String(validation.data.project)) {
        return jsonError("Milestone does not belong to the selected project", 400, [
          { field: "milestone", message: "Milestone must belong to the same project" },
        ]);
      }
    }

    const data = {
      ...validation.data,
      completedAt: validation.data.status === "Completed" ? new Date() : null,
    };

    const created = await Task.create(data);
    await recalculateProjectProgress(validation.data.project);

    const populated = await Task.findById(created._id)
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .populate("milestone", "title dueDate status")
      .lean();

    return jsonSuccess(populated, 201);
  } catch (error) {
    return handleApiError(error, "POST /api/tasks");
  }
}
