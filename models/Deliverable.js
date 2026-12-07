import mongoose from "mongoose";

export const DELIVERABLE_STATUSES = [
  "Pending",
  "Submitted",
  "Approved",
  "Revision Required",
];

const DeliverableSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Deliverable title is required"],
      trim: true,
      maxlength: [180, "Title cannot exceed 180 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
    },
    fileUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "File reference/URL cannot exceed 500 characters"],
    },
    fileName: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "File name cannot exceed 200 characters"],
    },
    submissionDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: DELIVERABLE_STATUSES,
      default: "Pending",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
  },
  {
    timestamps: true,
  }
);

DeliverableSchema.index({ project: 1, status: 1 });

export default mongoose.models.Deliverable ||
  mongoose.model("Deliverable", DeliverableSchema);
