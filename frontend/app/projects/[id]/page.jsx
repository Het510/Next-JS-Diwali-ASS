"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  Building2,
  Mail,
  Phone,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Flag,
  PackageCheck,
  CreditCard,
  CheckSquare,
} from "lucide-react";
import { api } from "@/services/api";
import { formatCurrency, formatDate, isOverdue, safeExternalUrl } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { MilestoneFormDialog } from "@/components/tasks/MilestoneFormDialog";
import { DeliverableFormDialog } from "@/components/deliverables/DeliverableFormDialog";
import { PaymentFormDialog } from "@/components/payments/PaymentFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [project, setProject] = useState(null);
  const [clients, setClients] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Dialog states
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  const [taskDialog, setTaskDialog] = useState({ open: false, item: null });
  const [milestoneDialog, setMilestoneDialog] = useState({ open: false, item: null });
  const [deliverableDialog, setDeliverableDialog] = useState({ open: false, item: null });
  const [paymentDialog, setPaymentDialog] = useState({ open: false, item: null });

  const [confirmItemDelete, setConfirmItemDelete] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const loadProject = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [projRes, clientsRes, allProjRes] = await Promise.all([
        api.projects.get(id),
        api.clients.list(),
        api.projects.list(),
      ]);
      setProject(projRes.data);
      setClients(clientsRes.data || []);
      setAllProjects(allProjRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load project details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProject();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProject]);

  async function handleDeleteProject() {
    setDeletingProject(true);
    try {
      await api.projects.delete(id);
      toast.success("Project deleted successfully");
      router.push("/projects");
    } catch (err) {
      toast.error(err.message || "Failed to delete project");
      setDeletingProject(false);
    }
  }

  async function toggleTaskStatus(task) {
    const nextStatus = task.status === "Completed" ? "To Do" : "Completed";
    try {
      await api.tasks.update(task._id, { status: nextStatus });
      toast.success(`Task marked as ${nextStatus}`);
      loadProject();
    } catch (err) {
      toast.error(err.message || "Failed to update task");
    }
  }

  async function toggleMilestoneStatus(ms) {
    const nextStatus = ms.status === "Completed" ? "In Progress" : "Completed";
    try {
      await api.milestones.update(ms._id, { status: nextStatus });
      toast.success(`Milestone marked as ${nextStatus}`);
      loadProject();
    } catch (err) {
      toast.error(err.message || "Failed to update milestone");
    }
  }

  async function handleDeleteChildItem() {
    if (!confirmItemDelete) return;
    setDeletingItem(true);
    const { type, item } = confirmItemDelete;
    try {
      if (type === "task") await api.tasks.delete(item._id);
      else if (type === "milestone") await api.milestones.delete(item._id);
      else if (type === "deliverable") await api.deliverables.delete(item._id);
      else if (type === "payment") await api.payments.delete(item._id);
      toast.success(`${type} deleted`);
      setConfirmItemDelete(null);
      loadProject();
    } catch (err) {
      toast.error(err.message || "Failed to delete record");
    } finally {
      setDeletingItem(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-80" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !project) {
    return <ErrorState message={error || "Project not found"} onRetry={loadProject} />;
  }

  const {
    tasks = [],
    milestones = [],
    deliverables = [],
    payments = [],
    financials = {},
  } = project;

  const paidPercent =
    financials.budget > 0
      ? Math.min(100, Math.round((financials.totalPaid / financials.budget) * 100))
      : 0;
  const overdue = isOverdue(project.deadline, project.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild>
            <Link href="/projects" aria-label="Back to projects">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
                {project.title}
              </h1>
              <StatusBadge value={project.status} />
              <StatusBadge value={project.priority} />
            </div>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              {project.description || "No project description provided."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setEditProjectOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit Project
          </Button>
          <Button variant="destructive" onClick={() => setDeleteProjectOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Client Info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Client Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {project.client ? (
              <>
                <Link
                  href={`/clients/${project.client._id}`}
                  className="text-base font-semibold text-blue-600 hover:underline block"
                >
                  {project.client.fullName}
                </Link>
                {project.client.companyName && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    <span>{project.client.companyName}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{project.client.email}</span>
                </div>
                {project.client.phone && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{project.client.phone}</span>
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-500">Client details unavailable</p>
            )}
          </CardContent>
        </Card>

        {/* Budget Summary */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Budget & Payment Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-slate-500">Total Budget</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(financials.budget)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Received</p>
                <p className="mt-0.5 text-sm font-semibold text-emerald-700 tabular-nums">
                  {formatCurrency(financials.totalPaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Outstanding</p>
                <p className="mt-0.5 text-sm font-semibold text-amber-700 tabular-nums">
                  {formatCurrency(financials.outstandingBalance)}
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Collection Progress</span>
                <span className="tabular-nums font-medium">{paidPercent}%</span>
              </div>
              <Progress
                value={paidPercent}
                indicatorClassName="bg-emerald-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* Timeline & Progress */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Timeline & Completion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Start Date</p>
                <p className="mt-0.5 font-medium text-slate-900 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(project.startDate)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Deadline</p>
                <p
                  className={`mt-0.5 font-medium flex items-center gap-1 ${
                    overdue ? "text-red-600" : "text-slate-900"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {formatDate(project.deadline)}
                  {overdue && " (Overdue)"}
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Overall Progress (Auto-calculated from tasks)</span>
                <span className="tabular-nums font-semibold text-slate-900">
                  {project.progress}%
                </span>
              </div>
              <Progress value={project.progress} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Tasks, Milestones, Deliverables, Payments */}
      <Tabs defaultValue="tasks">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="milestones">
            Milestones ({milestones.length})
          </TabsTrigger>
          <TabsTrigger value="deliverables">
            Deliverables ({deliverables.length})
          </TabsTrigger>
          <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
        </TabsList>

        {/* TASKS TAB */}
        <TabsContent value="tasks">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-blue-600" />
                Project Tasks
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setTaskDialog({ open: true, item: null })}
              >
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <EmptyState
                  icon={CheckSquare}
                  title="No tasks yet"
                  description="Add tasks to break down work and automatically calculate project progress."
                  actionLabel="Add Task"
                  onAction={() => setTaskDialog({ open: true, item: null })}
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {tasks.map((task) => {
                    const taskOverdue = isOverdue(task.dueDate, task.status);
                    return (
                      <div
                        key={task._id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleTaskStatus(task)}
                            className="mt-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Toggle completed"
                          >
                            {task.status === "Completed" ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                task.status === "Completed"
                                  ? "line-through text-slate-400"
                                  : "text-slate-900"
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <StatusBadge value={task.status} />
                              <StatusBadge value={task.priority} />
                              {task.milestone?.title && (
                                <span className="text-indigo-600">
                                  Milestone: {task.milestone.title}
                                </span>
                              )}
                              {task.dueDate && (
                                <span className={taskOverdue ? "text-red-600 font-medium" : ""}>
                                  Due {formatDate(task.dueDate)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 self-end sm:self-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setTaskDialog({ open: true, item: task })}
                          >
                            <Pencil className="h-4 w-4 text-slate-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setConfirmItemDelete({ type: "task", item: task })
                            }
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MILESTONES TAB */}
        <TabsContent value="milestones">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-indigo-600" />
                Project Milestones
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setMilestoneDialog({ open: true, item: null })}
              >
                <Plus className="h-4 w-4" />
                Add Milestone
              </Button>
            </CardHeader>
            <CardContent>
              {milestones.length === 0 ? (
                <EmptyState
                  icon={Flag}
                  title="No milestones defined"
                  description="Create major project phases to track client sign-offs."
                  actionLabel="Add Milestone"
                  onAction={() => setMilestoneDialog({ open: true, item: null })}
                />
              ) : (
                <div className="space-y-3">
                  {milestones.map((ms) => (
                    <div
                      key={ms._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleMilestoneStatus(ms)}
                          className="mt-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                        >
                          {ms.status === "Completed" ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-slate-900">{ms.title}</p>
                            <StatusBadge value={ms.status} />
                          </div>
                          {ms.description && (
                            <p className="mt-1 text-xs text-slate-500">
                              {ms.description}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-slate-500">
                            Target date: {formatDate(ms.dueDate)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 self-end sm:self-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setMilestoneDialog({ open: true, item: ms })
                          }
                        >
                          <Pencil className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setConfirmItemDelete({ type: "milestone", item: ms })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* DELIVERABLES TAB */}
        <TabsContent value="deliverables">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-blue-600" />
                Project Deliverables
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setDeliverableDialog({ open: true, item: null })}
              >
                <Plus className="h-4 w-4" />
                Add Deliverable
              </Button>
            </CardHeader>
            <CardContent>
              {deliverables.length === 0 ? (
                <EmptyState
                  icon={PackageCheck}
                  title="No deliverables added"
                  description="Attach links, files, and submission statuses for client handoff."
                  actionLabel="Add Deliverable"
                  onAction={() => setDeliverableDialog({ open: true, item: null })}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deliverable</TableHead>
                      <TableHead>Asset / URL</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliverables.map((del) => (
                      <TableRow key={del._id}>
                        <TableCell>
                          <p className="font-medium text-slate-900">{del.title}</p>
                          {del.notes && (
                            <p className="text-xs text-slate-500">{del.notes}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          {safeExternalUrl(del.fileUrl) ? (
                            <a
                              href={safeExternalUrl(del.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                            >
                              {del.fileName || "Open Link"}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {del.fileName || "—"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(del.submissionDate)}</TableCell>
                        <TableCell>
                          <StatusBadge value={del.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setDeliverableDialog({ open: true, item: del })
                              }
                            >
                              <Pencil className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setConfirmItemDelete({
                                  type: "deliverable",
                                  item: del,
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* PAYMENTS TAB */}
        <TabsContent value="payments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                Payment History
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setPaymentDialog({ open: true, item: null })}
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <EmptyState
                  icon={CreditCard}
                  title="No payments recorded"
                  description="Record advance or milestone payments for this project."
                  actionLabel="Record Payment"
                  onAction={() => setPaymentDialog({ open: true, item: null })}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((pay) => (
                      <TableRow key={pay._id}>
                        <TableCell>{formatDate(pay.paymentDate)}</TableCell>
                        <TableCell>
                          <StatusBadge value={pay.paymentType} />
                        </TableCell>
                        <TableCell>{pay.paymentMethod}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-500">
                          {pay.transactionReference || "—"}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatCurrency(pay.amount)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge value={pay.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setPaymentDialog({ open: true, item: pay })
                              }
                            >
                              <Pencil className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setConfirmItemDelete({
                                  type: "payment",
                                  item: pay,
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <ProjectFormDialog
        open={editProjectOpen}
        onOpenChange={setEditProjectOpen}
        project={project}
        clients={clients}
        onSuccess={loadProject}
      />

      <TaskFormDialog
        open={taskDialog.open}
        onOpenChange={(open) => setTaskDialog((s) => ({ ...s, open }))}
        task={taskDialog.item}
        projects={allProjects}
        milestones={milestones}
        defaultProjectId={project._id}
        onSuccess={loadProject}
      />

      <MilestoneFormDialog
        open={milestoneDialog.open}
        onOpenChange={(open) => setMilestoneDialog((s) => ({ ...s, open }))}
        milestone={milestoneDialog.item}
        projects={allProjects}
        defaultProjectId={project._id}
        onSuccess={loadProject}
      />

      <DeliverableFormDialog
        open={deliverableDialog.open}
        onOpenChange={(open) => setDeliverableDialog((s) => ({ ...s, open }))}
        deliverable={deliverableDialog.item}
        projects={allProjects}
        defaultProjectId={project._id}
        onSuccess={loadProject}
      />

      <PaymentFormDialog
        open={paymentDialog.open}
        onOpenChange={(open) => setPaymentDialog((s) => ({ ...s, open }))}
        payment={paymentDialog.item}
        projects={allProjects}
        defaultProjectId={project._id}
        onSuccess={loadProject}
      />

      <ConfirmDialog
        open={deleteProjectOpen}
        onOpenChange={setDeleteProjectOpen}
        title={`Delete "${project.title}"?`}
        description="This permanently removes the project along with all its tasks, milestones, deliverables, and payments."
        confirmLabel="Delete Project"
        loading={deletingProject}
        onConfirm={handleDeleteProject}
      />

      <ConfirmDialog
        open={Boolean(confirmItemDelete)}
        onOpenChange={(open) => !open && setConfirmItemDelete(null)}
        title={`Delete ${confirmItemDelete?.type || "record"}?`}
        description="This action cannot be undone."
        confirmLabel="Delete"
        loading={deletingItem}
        onConfirm={handleDeleteChildItem}
      />
    </div>
  );
}
