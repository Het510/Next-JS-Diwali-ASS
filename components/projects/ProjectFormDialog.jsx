"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { api } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formSchema = z
  .object({
    title: z.string().trim().min(2, "Project title is required (min 2 chars)"),
    description: z.string().trim().optional().default(""),
    client: z.string().min(1, "Please select a client"),
    budget: z.coerce.number().min(0, "Budget must be 0 or greater"),
    startDate: z.string().min(1, "Start date is required"),
    deadline: z.string().min(1, "Deadline is required"),
    status: z.enum(["Planning", "In Progress", "On Hold", "Completed", "Cancelled"]),
    priority: z.enum(["Low", "Medium", "High"]),
    progress: z.coerce.number().min(0).max(100).default(0),
  })
  .refine((d) => new Date(d.deadline) >= new Date(d.startDate), {
    message: "Deadline must be on or after start date",
    path: ["deadline"],
  });

function toDateInput(val, fallbackOffsetDays = 0) {
  const date = val ? new Date(val) : new Date(Date.now() + fallbackOffsetDays * 86400000);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  clients = [],
  defaultClientId = "",
  onSuccess,
}) {
  const isEditing = Boolean(project?._id);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      client: defaultClientId || "",
      budget: 50000,
      startDate: toDateInput(null, 0),
      deadline: toDateInput(null, 30),
      status: "Planning",
      priority: "Medium",
      progress: 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: project?.title || "",
        description: project?.description || "",
        client:
          project?.client?._id ||
          (typeof project?.client === "string" ? project.client : "") ||
          defaultClientId ||
          clients[0]?._id ||
          "",
        budget: project?.budget ?? 50000,
        startDate: toDateInput(project?.startDate, 0),
        deadline: toDateInput(project?.deadline, 30),
        status: project?.status || "Planning",
        priority: project?.priority || "Medium",
        progress: project?.progress ?? 0,
      });
    }
  }, [open, project, clients, defaultClientId, reset]);

  const clientValue = useWatch({ control, name: "client" });
  const statusValue = useWatch({ control, name: "status" });
  const priorityValue = useWatch({ control, name: "priority" });

  async function onSubmit(values) {
    try {
      const res = isEditing
        ? await api.projects.update(project._id, values)
        : await api.projects.create(values);

      toast.success(
        isEditing ? "Project updated successfully" : "Project created successfully"
      );
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (error) {
      toast.error(error.message || "Failed to save project");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Project" : "Create New Project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update scope, timeline, budget, and status."
              : "Set up a freelance project linked to an existing client."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Project Title *</Label>
            <Input
              id="title"
              placeholder="e.g. FinTech SaaS Web Platform"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Client *</Label>
              <Select
                value={clientValue}
                onValueChange={(val) => setValue("client", val, { shouldValidate: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.fullName} {c.companyName ? `(${c.companyName})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.client && (
                <p className="text-xs text-red-600">{errors.client.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget">Budget (INR ₹) *</Label>
              <Input
                id="budget"
                type="number"
                min="0"
                step="500"
                {...register("budget")}
              />
              {errors.budget && (
                <p className="text-xs text-red-600">{errors.budget.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input id="startDate" type="date" {...register("startDate")} />
              {errors.startDate && (
                <p className="text-xs text-red-600">{errors.startDate.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deadline">Deadline *</Label>
              <Input id="deadline" type="date" {...register("deadline")} />
              {errors.deadline && (
                <p className="text-xs text-red-600">{errors.deadline.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={statusValue}
                onValueChange={(val) => setValue("status", val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={priorityValue}
                onValueChange={(val) => setValue("priority", val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="progress">Progress (%)</Label>
              <Input
                id="progress"
                type="number"
                min="0"
                max="100"
                {...register("progress")}
              />
              {errors.progress && (
                <p className="text-xs text-red-600">{errors.progress.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Project scope, key deliverables, tech stack..."
              {...register("description")}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
