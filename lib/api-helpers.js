import { NextResponse } from "next/server";
import mongoose from "mongoose";

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function jsonSuccess(data, status = 200, meta = undefined) {
  const payload = { success: true, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return NextResponse.json(payload, { status });
}

export function jsonError(message, status = 400, details = undefined) {
  const payload = { success: false, error: message };
  if (details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

export function formatZodErrors(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));
}

export async function parseJsonBody(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { error: "Request body must be a valid JSON object" };
    }
    return { data: body };
  } catch {
    return { error: "Invalid or empty JSON request body" };
  }
}

export function handleApiError(error, context = "API") {
  console.error(`[${context}] Error:`, error);

  if (error?.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || error.keyValue || {})[0] || "field";
    return jsonError(
      `A record with this ${duplicateField} already exists`,
      409,
      { field: duplicateField, value: error.keyValue?.[duplicateField] }
    );
  }

  if (error?.name === "ValidationError") {
    const details = Object.values(error.errors || {}).map((err) => ({
      field: err.path,
      message: err.message,
    }));
    return jsonError("Validation failed", 400, details);
  }

  if (error?.name === "CastError") {
    return jsonError(`Invalid ${error.path || "identifier"} format`, 400);
  }

  if (
    error?.name === "MongooseServerSelectionError" ||
    error?.name === "MongoNetworkError"
  ) {
    return jsonError("Database connection unavailable", 503);
  }

  return jsonError("Internal server error", 500);
}
