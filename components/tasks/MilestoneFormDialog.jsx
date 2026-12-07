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

const formSchema = z.object({
  title: z.string().trim().min(2, "Milestone title is required"),
  description: z.string().trim().optional().default(""),
  project: z.string().min(1, "Please select a project"),
  dueDate: z.string().min(1, "Due date is required"),
  status: z.enum(["Pending", "In Progress", "Completed"]).default("Pending"),
});

export function MilestoneFormDialog({
  open,
  onOpenChange,
  milestone,
  projects = [],
  defaultProjectId = "",
  onSuccess,
}) {
  const isEditing = Boolean(milestone?._id);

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
      project: defaultProjectId || "",
      dueDate: "",
      status: "Pending",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: milestone?.title || "",
        description: milestone?.description || "",
        project:
          milestone?.project?._id ||
          (typeof milestone?.project === "string" ? milestone.project : "") ||
          defaultProjectId ||
          projects[0]?._id ||
          "",
        dueDate: milestone?.dueDate
          ? new Date(milestone.dueDate).toISOString().slice(0, 10)
          : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        status: milestone?.status || "Pending",
      });
    }
  }, [open, milestone, projects, defaultProjectId, reset]);

  const projectValue = useWatch({ control, name: "project" });
  const statusValue = useWatch({ control, name: "status" });

  async function onSubmit(values) {
    try {
      const res = isEditing
        ? await api.milestones.update(milestone._id, values)
        : await api.milestones.create(values);

      toast.success(isEditing ? "Milestone updated" : "Milestone added");
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (error) {
      toast.error(error.message || "Failed to save milestone");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Milestone" : "Add Project Milestone"}
          </DialogTitle>
          <DialogDescription>
            Track key delivery phases and target completion dates.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ms-title">Milestone Title *</Label>
            <Input
              id="ms-title"
              placeholder="e.g. Phase 1: UI/UX & Architecture Sign-off"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Project *</Label>
            <Select
              value={projectValue}
              onValueChange={(val) => setValue("project", val, { shouldValidate: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p._id} value={p._id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.project && (
              <p className="text-xs text-red-600">{errors.project.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ms-due">Due Date *</Label>
              <Input id="ms-due" type="date" {...register("dueDate")} />
              {errors.dueDate && (
                <p className="text-xs text-red-600">{errors.dueDate.message}</p>
              )}
            </div>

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
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ms-desc">Description</Label>
            <Textarea
              id="ms-desc"
              placeholder="Milestone goals and review criteria..."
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
                  : "Create Milestone"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
