import { z } from "zod";
import mongoose from "mongoose";

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid MongoDB ObjectId",
  });

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? "INVALID_DATE" : d;
  })
  .refine((val) => val !== "INVALID_DATE", {
    message: "Invalid date format",
  });

const requiredDateSchema = z
  .union([z.string(), z.date()])
  .transform((val) => {
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  })
  .refine((val) => val !== null, {
    message: "Valid date is required",
  });

export const loginSchema = z.object({
  email: z
    .string({ required_error: "Email address is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  name: z.string().trim().max(120).optional().default(""),
  password: z.string().max(200).optional().default(""),
});

export const clientCreateSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name cannot exceed 120 characters"),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  phone: z.string().trim().max(30).optional().default(""),
  companyName: z.string().trim().max(150).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  status: z.enum(["Active", "Inactive"]).optional().default("Active"),
});

export const clientUpdateSchema = clientCreateSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export const projectCreateSchema = z
  .object({
    title: z
      .string({ required_error: "Project title is required" })
      .trim()
      .min(2, "Project title must be at least 2 characters")
      .max(160),
    description: z.string().trim().max(3000).optional().default(""),
    client: objectIdSchema,
    budget: z.coerce
      .number({ required_error: "Budget is required", invalid_type_error: "Budget must be a number" })
      .min(0, "Budget cannot be negative"),
    startDate: requiredDateSchema,
    deadline: requiredDateSchema,
    status: z
      .enum(["Planning", "In Progress", "On Hold", "Completed", "Cancelled"])
      .optional()
      .default("Planning"),
    priority: z.enum(["Low", "Medium", "High"]).optional().default("Medium"),
    progress: z.coerce.number().min(0).max(100).optional().default(0),
  })
  .refine((data) => data.deadline >= data.startDate, {
    message: "Deadline must be on or after the start date",
    path: ["deadline"],
  });

export const projectUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(3000).optional(),
    client: objectIdSchema.optional(),
    budget: z.coerce.number().min(0).optional(),
    startDate: requiredDateSchema.optional(),
    deadline: requiredDateSchema.optional(),
    status: z
      .enum(["Planning", "In Progress", "On Hold", "Completed", "Cancelled"])
      .optional(),
    priority: z.enum(["Low", "Medium", "High"]).optional(),
    progress: z.coerce.number().min(0).max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const taskCreateSchema = z.object({
  title: z
    .string({ required_error: "Task title is required" })
    .trim()
    .min(2, "Task title must be at least 2 characters")
    .max(180),
  description: z.string().trim().max(2000).optional().default(""),
  project: objectIdSchema,
  milestone: z
    .union([objectIdSchema, z.literal(""), z.null(), z.undefined()])
    .transform((val) => (val ? val : null))
    .optional()
    .default(null),
  status: z.enum(["To Do", "In Progress", "Completed"]).optional().default("To Do"),
  priority: z.enum(["Low", "Medium", "High"]).optional().default("Medium"),
  dueDate: optionalDateSchema.optional().default(null),
  order: z.coerce.number().int().min(0).optional().default(0),
});

export const taskUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().max(2000).optional(),
    project: objectIdSchema.optional(),
    milestone: z
      .union([objectIdSchema, z.literal(""), z.null()])
      .transform((val) => (val ? val : null))
      .optional(),
    status: z.enum(["To Do", "In Progress", "Completed"]).optional(),
    priority: z.enum(["Low", "Medium", "High"]).optional(),
    dueDate: optionalDateSchema.optional(),
    order: z.coerce.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const milestoneCreateSchema = z.object({
  title: z
    .string({ required_error: "Milestone title is required" })
    .trim()
    .min(2, "Milestone title must be at least 2 characters")
    .max(160),
  description: z.string().trim().max(1500).optional().default(""),
  project: objectIdSchema,
  dueDate: requiredDateSchema,
  status: z.enum(["Pending", "In Progress", "Completed"]).optional().default("Pending"),
});

export const milestoneUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1500).optional(),
    project: objectIdSchema.optional(),
    dueDate: requiredDateSchema.optional(),
    status: z.enum(["Pending", "In Progress", "Completed"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => !val || /^(https?:\/\/|\/)/i.test(val), {
    message: "URL must start with http://, https://, or /",
  });

export const deliverableCreateSchema = z.object({
  title: z
    .string({ required_error: "Deliverable title is required" })
    .trim()
    .min(2, "Deliverable title must be at least 2 characters")
    .max(180),
  description: z.string().trim().max(2000).optional().default(""),
  project: objectIdSchema,
  fileUrl: safeUrlSchema.optional().default(""),
  fileName: z.string().trim().max(200).optional().default(""),
  submissionDate: optionalDateSchema.optional().default(null),
  status: z
    .enum(["Pending", "Submitted", "Approved", "Revision Required"])
    .optional()
    .default("Pending"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const deliverableUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().max(2000).optional(),
    project: objectIdSchema.optional(),
    fileUrl: safeUrlSchema.optional(),
    fileName: z.string().trim().max(200).optional(),
    submissionDate: optionalDateSchema.optional(),
    status: z
      .enum(["Pending", "Submitted", "Approved", "Revision Required"])
      .optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const paymentCreateSchema = z.object({
  project: objectIdSchema,
  client: objectIdSchema.optional(),
  amount: z.coerce
    .number({ required_error: "Payment amount is required", invalid_type_error: "Amount must be a number" })
    .positive("Payment amount must be greater than 0"),
  paymentType: z.enum(["Advance", "Subsequent", "Final"]).optional().default("Subsequent"),
  paymentDate: requiredDateSchema.optional().default(() => new Date()),
  paymentMethod: z
    .enum(["Cash", "Bank Transfer", "UPI", "Other"])
    .optional()
    .default("Bank Transfer"),
  status: z.enum(["Successful", "Pending", "Failed"]).optional().default("Successful"),
  transactionReference: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const paymentUpdateSchema = z
  .object({
    project: objectIdSchema.optional(),
    client: objectIdSchema.optional(),
    amount: z.coerce.number().positive("Payment amount must be greater than 0").optional(),
    paymentType: z.enum(["Advance", "Subsequent", "Final"]).optional(),
    paymentDate: requiredDateSchema.optional(),
    paymentMethod: z.enum(["Cash", "Bank Transfer", "UPI", "Other"]).optional(),
    status: z.enum(["Successful", "Pending", "Failed"]).optional(),
    transactionReference: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
