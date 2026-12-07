import mongoose from "mongoose";
import connectDB from "../config/mongodb";
import { jsonSuccess, jsonError } from "../lib/api-helpers";

export async function GET() {
  try {
    await connectDB();
    const state = mongoose.connection.readyState;
    return jsonSuccess({
      status: state === 1 ? "connected" : "disconnected",
      readyState: state,
      database: mongoose.connection.name,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return jsonError("Database connection failed", 503, error.message);
  }
}
