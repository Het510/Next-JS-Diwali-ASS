"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  FolderKanban,
  Calendar,
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
} from "lucide-react";
import { api } from "@/services/api";
import { formatCurrency, formatDate, isOverdue } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function ProjectsContent() {
  const searchParams = useSearchParams();
  const initialClient = searchParams.get("client") || "all";

  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [viewMode, setViewMode] = useState("grid");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState(initialClient);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, clientRes] = await Promise.all([
        api.projects.list({
          search: search.trim(),
          status: statusFilter,
          priority: priorityFilter,
          client: clientFilter,
          sortBy,
          sortOrder,
        }),
        api.clients.list(),
      ]);
      setProjects(projRes.data || []);
      setClients(clientRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, clientFilter, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.projects.delete(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.title}" and related records`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to delete project");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Plan timelines, track progress, and monitor budgets across client engagements."
        actions={
          <Button
            onClick={() => {
              if (clients.length === 0) {
                toast.error("Please add at least one client before creating a project.");
                return;
              }
              setEditingProject(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        }
      />

      {/* Filter & View Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project title or description..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>

              <Select value={clientFilter} onValueChange={setClientFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Clients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clients</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Newest First</SelectItem>
                  <SelectItem value="deadline">Deadline</SelectItem>
                  <SelectItem value="budget">Budget</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="icon"
                title={sortOrder === "asc" ? "Ascending" : "Descending"}
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>

              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white text-blue-600 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    viewMode === "list"
                      ? "bg-white text-blue-600 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                  aria-label="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a new project or adjust your active filters."
          actionLabel="New Project"
          onAction={() => {
            if (clients.length === 0) {
              toast.error("Please add a client first.");
              return;
            }
            setEditingProject(null);
            setFormOpen(true);
          }}
        />
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((proj) => {
            const overdue = isOverdue(proj.deadline, proj.status);
            return (
              <Card
                key={proj._id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/projects/${proj._id}`}
                        className="text-base font-semibold text-slate-900 hover:text-blue-600 line-clamp-1"
                      >
                        {proj.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {proj.client?.companyName || proj.client?.fullName || "No client"}
                      </p>
                    </div>
                    <StatusBadge value={proj.priority} />
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 min-h-[2rem]">
                    {proj.description || "No project description provided."}
                  </p>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Progress ({proj.completedTasks || 0}/{proj.totalTasks || 0} tasks)
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {proj.progress}%
                      </span>
                    </div>
                    <Progress value={proj.progress} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                    <div>
                      <p className="text-slate-500">Budget</p>
                      <p className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(proj.budget)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Outstanding</p>
                      <p className="font-semibold text-amber-700 tabular-nums">
                        {formatCurrency(proj.outstandingBalance)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs">
                      <StatusBadge value={proj.status} />
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? "text-red-600 font-medium" : "text-slate-500"
                        }`}
                      >
                        <Calendar className="h-3 w-3" />
                        {formatDate(proj.deadline)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                        <Link href={`/projects/${proj._id}`} title="View details">
                          <Eye className="h-3.5 w-3.5 text-slate-600" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditingProject(proj);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5 text-slate-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setDeleteTarget(proj)}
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
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Paid / Due</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((proj) => {
                const overdue = isOverdue(proj.deadline, proj.status);
                return (
                  <TableRow key={proj._id}>
                    <TableCell>
                      <Link
                        href={`/projects/${proj._id}`}
                        className="font-medium text-slate-900 hover:text-blue-600 block"
                      >
                        {proj.title}
                      </Link>
                      <StatusBadge value={proj.priority} className="mt-1" />
                    </TableCell>
                    <TableCell>
                      {proj.client ? (
                        <Link
                          href={`/clients/${proj.client._id}`}
                          className="text-slate-700 hover:text-blue-600"
                        >
                          {proj.client.fullName}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums font-medium">
                      {formatCurrency(proj.budget)}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                      <span className="text-emerald-700 font-medium block">
                        Paid: {formatCurrency(proj.totalPaid)}
                      </span>
                      <span className="text-amber-700">
                        Due: {formatCurrency(proj.outstandingBalance)}
                      </span>
                    </TableCell>
                    <TableCell className="w-32">
                      <div className="flex items-center gap-2">
                        <Progress value={proj.progress} className="h-1.5 flex-1" />
                        <span className="text-xs tabular-nums">{proj.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={overdue ? "text-red-600 font-medium" : ""}>
                        {formatDate(proj.deadline)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={proj.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/projects/${proj._id}`}>
                            <Eye className="h-4 w-4 text-slate-600" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingProject(proj);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(proj)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editingProject}
        clients={clients}
        defaultClientId={clientFilter !== "all" ? clientFilter : ""}
        onSuccess={loadData}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title || "project"}"?`}
        description="This will permanently delete the project and all associated tasks, milestones, deliverables, and payment records."
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
