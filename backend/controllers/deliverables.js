import connectDB from "../config/mongodb";
import Deliverable from "../models/Deliverable";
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
import { deliverableCreateSchema } from "../validations/schemas";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = request.nextUrl;
    const project = (searchParams.get("project") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const search = (searchParams.get("search") || "").trim();

    const filter = {};
    if (project && project !== "all") {
      if (!isValidObjectId(project)) {
        return jsonError("Invalid project filter ID", 400);
      }
      filter.project = project;
    }
    if (status && status !== "all") filter.status = status;
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { fileName: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const deliverables = await Deliverable.find(filter)
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .sort({ createdAt: -1 })
      .lean();

    return jsonSuccess(deliverables, 200, { total: deliverables.length });
  } catch (error) {
    return handleApiError(error, "GET /api/deliverables");
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const parsedBody = await parseJsonBody(request);
    if (parsedBody.error) {
      return jsonError(parsedBody.error, 400);
    }

    const validation = deliverableCreateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return jsonError("Validation failed", 400, formatZodErrors(validation.error));
    }

    const projectExists = await Project.findById(validation.data.project).lean();
    if (!projectExists) {
      return jsonError("Referenced project does not exist", 404, [
        { field: "project", message: "Project not found" },
      ]);
    }

    const data = { ...validation.data };
    if (
      (data.status === "Submitted" || data.status === "Approved") &&
      !data.submissionDate
    ) {
      data.submissionDate = new Date();
    }

    const created = await Deliverable.create(data);
    const populated = await Deliverable.findById(created._id)
      .populate({
        path: "project",
        select: "title status client",
        populate: { path: "client", select: "fullName companyName" },
      })
      .lean();

    return jsonSuccess(populated, 201);
  } catch (error) {
    return handleApiError(error, "POST /api/deliverables");
  }
}
