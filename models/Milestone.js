import mongoose from "mongoose";

export const MILESTONE_STATUSES = ["Pending", "In Progress", "Completed"];

const MilestoneSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Milestone title is required"],
      trim: true,
      maxlength: [160, "Milestone title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1500, "Description cannot exceed 1500 characters"],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
    },
    dueDate: {
      type: Date,
      required: [true, "Milestone due date is required"],
    },
    status: {
      type: String,
      enum: MILESTONE_STATUSES,
      default: "Pending",
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

MilestoneSchema.index({ project: 1, dueDate: 1 });

export default mongoose.models.Milestone || mongoose.model("Milestone", MilestoneSchema);
