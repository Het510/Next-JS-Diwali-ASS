"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  CheckSquare,
  Flag,
  AlertTriangle,
  Calendar,
  Pencil,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { api } from "@/services/api";
import { formatDate, isOverdue } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { MilestoneFormDialog } from "@/components/tasks/MilestoneFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const COLUMNS = [
  { key: "To Do", label: "To Do", dot: "bg-slate-400" },
  { key: "In Progress", label: "In Progress", dot: "bg-blue-600" },
  { key: "Completed", label: "Completed", dot: "bg-emerald-600" },
];

function TasksContent() {
  const searchParams = useSearchParams();
  const initialOverdue = searchParams.get("overdue") === "true";
  const initialProject = searchParams.get("project") || "all";

  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState(initialProject);
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(initialOverdue);

  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const [taskDialog, setTaskDialog] = useState({
    open: false,
    item: null,
    defaultStatus: "To Do",
  });
  const [milestoneDialog, setMilestoneDialog] = useState({
    open: false,
    item: null,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, msRes, projRes] = await Promise.all([
        api.tasks.list({
          search: search.trim(),
          project: projectFilter,
          priority: priorityFilter,
          overdue: overdueOnly ? "true" : undefined,
        }),
        api.milestones.list({ project: projectFilter }),
        api.projects.list(),
      ]);
      setTasks(tasksRes.data || []);
      setMilestones(msRes.data || []);
      setProjects(projRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load tasks & milestones");
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, priorityFilter, overdueOnly]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function moveTaskStatus(task, nextStatus) {
    if (task.status === nextStatus) return;
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t._id === task._id ? { ...t, status: nextStatus } : t))
    );
    try {
      await api.tasks.update(task._id, { status: nextStatus });
      toast.success(`Moved "${task.title}" to ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to update task status");
      loadData();
    }
  }

  async function toggleMilestone(ms) {
    const nextStatus = ms.status === "Completed" ? "In Progress" : "Completed";
    try {
      await api.milestones.update(ms._id, { status: nextStatus });
      toast.success(`Milestone marked as ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to update milestone");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "task") {
        await api.tasks.delete(deleteTarget.item._id);
      } else {
        await api.milestones.delete(deleteTarget.item._id);
      }
      toast.success(
        `${deleteTarget.type === "task" ? "Task" : "Milestone"} deleted`
      );
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to delete item");
    } finally {
      setDeleting(false);
    }
  }

  const overdueTasks = tasks.filter((t) => isOverdue(t.dueDate, t.status));
  const completedCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks & Milestones"
        description="Organize execution on the Kanban board and track project milestones."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (projects.length === 0) {
                  toast.error("Please create a project first.");
                  return;
                }
                setMilestoneDialog({ open: true, item: null });
              }}
            >
              <Flag className="h-4 w-4" />
              Add Milestone
            </Button>
            <Button
              onClick={() => {
                if (projects.length === 0) {
                  toast.error("Please create a project first.");
                  return;
                }
                setTaskDialog({ open: true, item: null, defaultStatus: "To Do" });
              }}
            >
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          </div>
        }
      />

      {/* Summary & Filters */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Tasks</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{tasks.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Completed Tasks</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
              {completedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Overdue Tasks</p>
            <p className="mt-1 text-2xl font-semibold text-red-600 tabular-nums">
              {overdueTasks.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Active Milestones</p>
            <p className="mt-1 text-2xl font-semibold text-indigo-700 tabular-nums">
              {milestones.filter((m) => m.status !== "Completed").length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks by title or notes..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={projectFilter} onValueChange={setProjectFilter}>
                <SelectTrigger className="w-52">
                  <SelectValue placeholder="All Projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant={overdueOnly ? "destructive" : "outline"}
                size="sm"
                onClick={() => setOverdueOnly((v) => !v)}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {overdueOnly ? "Showing Overdue" : "Overdue Only"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-96 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Tabs defaultValue="kanban">
          <TabsList>
            <TabsTrigger value="kanban">Kanban Board ({tasks.length})</TabsTrigger>
            <TabsTrigger value="milestones">
              Milestones ({milestones.length})
            </TabsTrigger>
            <TabsTrigger value="overdue">
              Overdue Tasks ({overdueTasks.length})
            </TabsTrigger>
          </TabsList>

          {/* KANBAN BOARD */}
          <TabsContent value="kanban">
            <div className="grid gap-4 lg:grid-cols-3">
              {COLUMNS.map((col, colIndex) => {
                const columnTasks = tasks.filter((t) => t.status === col.key);
                const isDropping = dragOverColumn === col.key;

                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverColumn(col.key);
                    }}
                    onDragLeave={() => setDragOverColumn(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverColumn(null);
                      const droppedTask = tasks.find((t) => t._id === draggedTaskId);
                      if (droppedTask) {
                        moveTaskStatus(droppedTask, col.key);
                      }
                      setDraggedTaskId(null);
                    }}
                    className={`flex flex-col rounded-xl border p-3.5 min-h-[420px] transition-colors ${
                      isDropping
                        ? "border-blue-400 bg-blue-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                        <h2 className="text-sm font-semibold text-slate-900">
                          {col.label}
                        </h2>
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 border border-slate-200 tabular-nums">
                          {columnTasks.length}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          if (projects.length === 0) {
                            toast.error("Please create a project first.");
                            return;
                          }
                          setTaskDialog({
                            open: true,
                            item: null,
                            defaultStatus: col.key,
                          });
                        }}
                        title={`Add task to ${col.label}`}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-3 flex-1">
                      {columnTasks.length === 0 ? (
                        <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/60 text-xs text-slate-400">
                          Drop tasks here
                        </div>
                      ) : (
                        columnTasks.map((task) => {
                          const taskOverdue = isOverdue(task.dueDate, task.status);
                          const prevCol = COLUMNS[colIndex - 1];
                          const nextCol = COLUMNS[colIndex + 1];

                          return (
                            <div
                              key={task._id}
                              draggable
                              onDragStart={() => setDraggedTaskId(task._id)}
                              onDragEnd={() => {
                                setDraggedTaskId(null);
                                setDragOverColumn(null);
                              }}
                              className="group rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-md cursor-grab active:cursor-grabbing"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-slate-900">
                                  {task.title}
                                </p>
                                <StatusBadge value={task.priority} />
                              </div>

                              {task.description && (
                                <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                                  {task.description}
                                </p>
                              )}

                              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                {task.project && (
                                  <Link
                                    href={`/projects/${task.project._id}`}
                                    className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 hover:text-blue-600 truncate max-w-[180px]"
                                  >
                                    {task.project.title}
                                  </Link>
                                )}
                                {task.dueDate && (
                                  <span
                                    className={`inline-flex items-center gap-1 ${
                                      taskOverdue
                                        ? "text-red-600 font-semibold"
                                        : "text-slate-500"
                                    }`}
                                  >
                                    <Calendar className="h-3 w-3" />
                                    {formatDate(task.dueDate)}
                                  </span>
                                )}
                              </div>

                              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                                <div className="flex items-center gap-1">
                                  {prevCol && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs text-slate-600"
                                      onClick={() =>
                                        moveTaskStatus(task, prevCol.key)
                                      }
                                      title={`Move to ${prevCol.label}`}
                                    >
                                      <ArrowLeft className="h-3 w-3" />
                                      {prevCol.label}
                                    </Button>
                                  )}
                                  {nextCol && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs text-blue-600 hover:text-blue-700"
                                      onClick={() =>
                                        moveTaskStatus(task, nextCol.key)
                                      }
                                      title={`Move to ${nextCol.label}`}
                                    >
                                      {nextCol.label}
                                      <ArrowRight className="h-3 w-3" />
                                    </Button>
                                  )}
                                </div>

                                <div className="flex items-center gap-0.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() =>
                                      setTaskDialog({
                                        open: true,
                                        item: task,
                                        defaultStatus: task.status,
                                      })
                                    }
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() =>
                                      setDeleteTarget({ type: "task", item: task })
                                    }
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* MILESTONES TAB */}
          <TabsContent value="milestones">
            {milestones.length === 0 ? (
              <EmptyState
                icon={Flag}
                title="No milestones yet"
                description="Create milestones to organize project phases and key delivery dates."
                actionLabel="Add Milestone"
                onAction={() => setMilestoneDialog({ open: true, item: null })}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {milestones.map((ms) => {
                  const pct =
                    ms.totalTasks > 0
                      ? Math.round((ms.completedTasks / ms.totalTasks) * 100)
                      : ms.status === "Completed"
                        ? 100
                        : 0;
                  const msOverdue = isOverdue(ms.dueDate, ms.status);

                  return (
                    <Card key={ms._id}>
                      <CardContent className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleMilestone(ms)}
                              className="mt-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                              title="Toggle completed"
                            >
                              {ms.status === "Completed" ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                              ) : (
                                <Circle className="h-5 w-5" />
                              )}
                            </button>
                            <div>
                              <h3 className="font-semibold text-slate-900">
                                {ms.title}
                              </h3>
                              {ms.project && (
                                <Link
                                  href={`/projects/${ms.project._id}`}
                                  className="text-xs text-blue-600 hover:underline"
                                >
                                  {ms.project.title}
                                </Link>
                              )}
                            </div>
                          </div>
                          <StatusBadge value={ms.status} />
                        </div>

                        {ms.description && (
                          <p className="text-xs text-slate-600">{ms.description}</p>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>
                              {ms.completedTasks || 0}/{ms.totalTasks || 0} linked tasks
                            </span>
                            <span className="tabular-nums font-medium">{pct}%</span>
                          </div>
                          <Progress value={pct} />
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              msOverdue
                                ? "text-red-600 font-medium"
                                : "text-slate-500"
                            }`}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            Due {formatDate(ms.dueDate)}
                            {msOverdue && " (Overdue)"}
                          </span>

                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() =>
                                setMilestoneDialog({ open: true, item: ms })
                              }
                            >
                              <Pencil className="h-3.5 w-3.5 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() =>
                                setDeleteTarget({ type: "milestone", item: ms })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* OVERDUE TAB */}
          <TabsContent value="overdue">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-700">
                  <AlertTriangle className="h-4 w-4" />
                  Overdue Tasks ({overdueTasks.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {overdueTasks.length === 0 ? (
                  <EmptyState
                    icon={CheckSquare}
                    title="No overdue tasks"
                    description="Great work! Every scheduled task is on track or completed."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {overdueTasks.map((task) => (
                      <div
                        key={task._id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="font-medium text-slate-900">{task.title}</p>
                          <p className="text-xs text-slate-500">
                            {task.project?.title} • Due{" "}
                            <span className="text-red-600 font-medium">
                              {formatDate(task.dueDate)}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={task.status} />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => moveTaskStatus(task, "Completed")}
                          >
                            Mark Complete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <TaskFormDialog
        open={taskDialog.open}
        onOpenChange={(open) => setTaskDialog((s) => ({ ...s, open }))}
        task={taskDialog.item}
        projects={projects}
        milestones={milestones}
        defaultStatus={taskDialog.defaultStatus}
        onSuccess={loadData}
      />

      <MilestoneFormDialog
        open={milestoneDialog.open}
        onOpenChange={(open) => setMilestoneDialog((s) => ({ ...s, open }))}
        milestone={milestoneDialog.item}
        projects={projects}
        onSuccess={loadData}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type || "item"}?`}
        description="This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-96 w-full rounded-xl" />
          ))}
        </div>
      }
    >
      <TasksContent />
    </Suspense>
  );
}
