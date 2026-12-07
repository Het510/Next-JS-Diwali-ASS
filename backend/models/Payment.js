import mongoose from "mongoose";

export const PAYMENT_STATUSES = ["Successful", "Pending", "Failed"];
export const PAYMENT_METHODS = ["Cash", "Bank Transfer", "UPI", "Other"];
export const PAYMENT_TYPES = ["Advance", "Subsequent", "Final"];

const PaymentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: [true, "Client reference is required"],
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [1, "Payment amount must be greater than zero"],
    },
    paymentType: {
      type: String,
      enum: PAYMENT_TYPES,
      default: "Subsequent",
    },
    paymentDate: {
      type: Date,
      required: [true, "Payment date is required"],
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "Bank Transfer",
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Successful",
    },
    transactionReference: {
      type: String,
      trim: true,
      default: "",
      maxlength: [120, "Transaction reference cannot exceed 120 characters"],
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

PaymentSchema.index({ project: 1, status: 1 });
PaymentSchema.index({ client: 1, paymentDate: -1 });

export default mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);
