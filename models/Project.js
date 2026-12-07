import mongoose from "mongoose";

export const PROJECT_STATUSES = [
  "Planning",
  "In Progress",
  "On Hold",
  "Completed",
  "Cancelled",
];

export const PROJECT_PRIORITIES = ["Low", "Medium", "High"];

const ProjectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: [160, "Project title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [3000, "Description cannot exceed 3000 characters"],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: [true, "Client reference is required"],
    },
    budget: {
      type: Number,
      required: [true, "Project budget is required"],
      min: [0, "Budget cannot be negative"],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    deadline: {
      type: Date,
      required: [true, "Deadline is required"],
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: "Planning",
    },
    priority: {
      type: String,
      enum: PROJECT_PRIORITIES,
      default: "Medium",
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ProjectSchema.index({ client: 1, status: 1 });
ProjectSchema.index({ deadline: 1 });

export default mongoose.models.Project || mongoose.model("Project", ProjectSchema);
