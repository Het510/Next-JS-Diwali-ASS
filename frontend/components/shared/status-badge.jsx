import { Badge } from "@/components/ui/badge";

const STATUS_VARIANTS = {
  // Project statuses
  Planning: "secondary",
  "In Progress": "default",
  "On Hold": "warning",
  Completed: "success",
  Cancelled: "danger",
  // Task statuses
  "To Do": "secondary",
  // Milestone statuses
  Pending: "warning",
  // Deliverable statuses
  Submitted: "default",
  Approved: "success",
  "Revision Required": "danger",
  // Payment statuses
  Successful: "success",
  Failed: "danger",
  // Client statuses
  Active: "success",
  Inactive: "secondary",
  // Priorities
  Low: "secondary",
  Medium: "warning",
  High: "danger",
  // Payment types
  Advance: "purple",
  Subsequent: "default",
  Final: "success",
};

export function StatusBadge({ value, className }) {
  if (!value) return null;
  const variant = STATUS_VARIANTS[value] || "outline";
  return (
    <Badge variant={variant} className={className}>
      {value}
    </Badge>
  );
}
