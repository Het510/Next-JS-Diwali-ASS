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
  title: z.string().trim().min(2, "Task title is required"),
  description: z.string().trim().optional().default(""),
  project: z.string().min(1, "Please select a project"),
  milestone: z.string().optional().default(""),
  status: z.enum(["To Do", "In Progress", "Completed"]).default("To Do"),
  priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
  dueDate: z.string().optional().default(""),
});

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  projects = [],
  milestones = [],
  defaultProjectId = "",
  defaultStatus = "To Do",
  onSuccess,
}) {
  const isEditing = Boolean(task?._id);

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
      milestone: "",
      status: defaultStatus,
      priority: "Medium",
      dueDate: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: task?.title || "",
        description: task?.description || "",
        project:
          task?.project?._id ||
          (typeof task?.project === "string" ? task.project : "") ||
          defaultProjectId ||
          projects[0]?._id ||
          "",
        milestone:
          task?.milestone?._id ||
          (typeof task?.milestone === "string" ? task.milestone : "") ||
          "",
        status: task?.status || defaultStatus || "To Do",
        priority: task?.priority || "Medium",
        dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
      });
    }
  }, [open, task, projects, defaultProjectId, defaultStatus, reset]);

  const selectedProject = useWatch({ control, name: "project" });
  const statusValue = useWatch({ control, name: "status" });
  const priorityValue = useWatch({ control, name: "priority" });
  const milestoneValue = useWatch({ control, name: "milestone" });

  const projectMilestones = milestones.filter(
    (m) => String(m.project?._id || m.project) === String(selectedProject)
  );

  async function onSubmit(values) {
    try {
      const payload = {
        ...values,
        milestone: values.milestone && values.milestone !== "none" ? values.milestone : null,
        dueDate: values.dueDate || null,
      };
      const res = isEditing
        ? await api.tasks.update(task._id, payload)
        : await api.tasks.create(payload);

      toast.success(isEditing ? "Task updated" : "Task created");
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (error) {
      toast.error(error.message || "Failed to save task");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Task" : "Add Task"}</DialogTitle>
          <DialogDescription>
            Tasks automatically update their parent project&apos;s completion progress.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Task Title *</Label>
            <Input
              id="task-title"
              placeholder="e.g. Implement Razorpay webhook listener"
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
                value={selectedProject}
                onValueChange={(val) => {
                  setValue("project", val, { shouldValidate: true });
                  setValue("milestone", "");
                }}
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
              <Label>Milestone (Optional)</Label>
              <Select
                value={milestoneValue || "none"}
                onValueChange={(val) =>
                  setValue("milestone", val === "none" ? "" : val)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="No milestone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No milestone</SelectItem>
                  {projectMilestones.map((m) => (
                    <SelectItem key={m._id} value={m._id}>
                      {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                  <SelectItem value="To Do">To Do</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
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
              <Label htmlFor="task-dueDate">Due Date</Label>
              <Input id="task-dueDate" type="date" {...register("dueDate")} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              placeholder="Acceptance criteria or implementation notes..."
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
              {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
