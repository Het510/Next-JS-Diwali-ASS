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
  title: z.string().trim().min(2, "Deliverable title is required"),
  description: z.string().trim().optional().default(""),
  project: z.string().min(1, "Please select a project"),
  fileUrl: z.string().trim().optional().default(""),
  fileName: z.string().trim().optional().default(""),
  submissionDate: z.string().optional().default(""),
  status: z
    .enum(["Pending", "Submitted", "Approved", "Revision Required"])
    .default("Pending"),
  notes: z.string().trim().optional().default(""),
});

export function DeliverableFormDialog({
  open,
  onOpenChange,
  deliverable,
  projects = [],
  defaultProjectId = "",
  onSuccess,
}) {
  const isEditing = Boolean(deliverable?._id);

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
      fileUrl: "",
      fileName: "",
      submissionDate: "",
      status: "Pending",
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: deliverable?.title || "",
        description: deliverable?.description || "",
        project:
          deliverable?.project?._id ||
          (typeof deliverable?.project === "string" ? deliverable.project : "") ||
          defaultProjectId ||
          projects[0]?._id ||
          "",
        fileUrl: deliverable?.fileUrl || "",
        fileName: deliverable?.fileName || "",
        submissionDate: deliverable?.submissionDate
          ? new Date(deliverable.submissionDate).toISOString().slice(0, 10)
          : "",
        status: deliverable?.status || "Pending",
        notes: deliverable?.notes || "",
      });
    }
  }, [open, deliverable, projects, defaultProjectId, reset]);

  const projectValue = useWatch({ control, name: "project" });
  const statusValue = useWatch({ control, name: "status" });

  async function onSubmit(values) {
    try {
      const payload = {
        ...values,
        submissionDate: values.submissionDate || null,
      };
      const res = isEditing
        ? await api.deliverables.update(deliverable._id, payload)
        : await api.deliverables.create(payload);

      toast.success(isEditing ? "Deliverable updated" : "Deliverable added");
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (error) {
      toast.error(error.message || "Failed to save deliverable");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Deliverable" : "Add Deliverable"}
          </DialogTitle>
          <DialogDescription>
            Track project handoffs, asset URLs, submission dates, and client approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="del-title">Deliverable Title *</Label>
            <Input
              id="del-title"
              placeholder="e.g. Figma Design System & Interactive Prototype"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                  <SelectItem value="Submitted">Submitted</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Revision Required">Revision Required</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="del-fileName">File / Asset Label</Label>
              <Input
                id="del-fileName"
                placeholder="e.g. v2.1-build-package.zip"
                {...register("fileName")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="del-subDate">Submission Date</Label>
              <Input
                id="del-subDate"
                type="date"
                {...register("submissionDate")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="del-fileUrl">File URL / Repository / Drive Link</Label>
            <Input
              id="del-fileUrl"
              placeholder="https://figma.com/file/... or https://github.com/..."
              {...register("fileUrl")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="del-desc">Description</Label>
            <Textarea
              id="del-desc"
              placeholder="Summary of included files or release notes..."
              {...register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="del-notes">Review / Revision Notes</Label>
            <Input
              id="del-notes"
              placeholder="Client feedback or approval notes..."
              {...register("notes")}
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
                  : "Add Deliverable"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
