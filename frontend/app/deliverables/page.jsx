"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Plus,
  Search,
  PackageCheck,
  ExternalLink,
  Pencil,
  Trash2,
  FileCheck2,
} from "lucide-react";
import { api } from "@/services/api";
import { formatDate, safeExternalUrl } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DeliverableFormDialog } from "@/components/deliverables/DeliverableFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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

export default function DeliverablesPage() {
  const [deliverables, setDeliverables] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [delRes, projRes] = await Promise.all([
        api.deliverables.list({
          search: search.trim(),
          project: projectFilter,
          status: statusFilter,
        }),
        api.projects.list(),
      ]);
      setDeliverables(delRes.data || []);
      setProjects(projRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load deliverables");
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function quickStatusChange(del, nextStatus) {
    try {
      await api.deliverables.update(del._id, { status: nextStatus });
      toast.success(`Deliverable marked as ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to update deliverable");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deliverables.delete(deleteTarget._id);
      toast.success("Deliverable deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to delete deliverable");
    } finally {
      setDeleting(false);
    }
  }

  const approvedCount = deliverables.filter((d) => d.status === "Approved").length;
  const submittedCount = deliverables.filter((d) => d.status === "Submitted").length;
  const revisionCount = deliverables.filter(
    (d) => d.status === "Revision Required"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deliverables"
        description="Manage project submissions, file URLs, client approvals, and revision history."
        actions={
          <Button
            onClick={() => {
              if (projects.length === 0) {
                toast.error("Please create a project first.");
                return;
              }
              setEditingItem(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Deliverable
          </Button>
        }
      />

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Deliverables</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {deliverables.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Submitted</p>
            <p className="mt-1 text-2xl font-semibold text-blue-600 tabular-nums">
              {submittedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Approved</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
              {approvedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Revision Required</p>
            <p className="mt-1 text-2xl font-semibold text-red-600 tabular-nums">
              {revisionCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search deliverables or file labels..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={projectFilter} onValueChange={setProjectFilter}>
                <SelectTrigger className="w-48">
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

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Submitted">Submitted</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Revision Required">Revision Required</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {loading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : deliverables.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No deliverables found"
          description="Attach deliverable items with repository links, Figma prototypes, or documents."
          actionLabel="Add Deliverable"
          onAction={() => {
            if (projects.length === 0) {
              toast.error("Please create a project first.");
              return;
            }
            setEditingItem(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deliverable</TableHead>
                <TableHead>Project / Client</TableHead>
                <TableHead>File / URL</TableHead>
                <TableHead>Submission Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliverables.map((del) => (
                <TableRow key={del._id}>
                  <TableCell>
                    <div className="flex items-start gap-2">
                      <FileCheck2 className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-slate-900">{del.title}</p>
                        {del.description && (
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {del.description}
                          </p>
                        )}
                        {del.notes && (
                          <p className="text-xs text-amber-700 mt-0.5">
                            Note: {del.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {del.project ? (
                      <div>
                        <Link
                          href={`/projects/${del.project._id}`}
                          className="font-medium text-slate-800 hover:text-blue-600 block"
                        >
                          {del.project.title}
                        </Link>
                        <span className="text-xs text-slate-500">
                          {del.project.client?.companyName ||
                            del.project.client?.fullName ||
                            ""}
                        </span>
                      </div>
                    ) : (
                      "—"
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
                        {del.fileName || "Open Asset"}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {del.fileName || "No file linked"}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(del.submissionDate)}</TableCell>
                  <TableCell>
                    <Select
                      value={del.status}
                      onValueChange={(val) => quickStatusChange(del, val)}
                    >
                      <SelectTrigger className="h-7 w-36 text-xs">
                        <StatusBadge value={del.status} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Submitted">Submitted</SelectItem>
                        <SelectItem value="Approved">Approved</SelectItem>
                        <SelectItem value="Revision Required">
                          Revision Required
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingItem(del);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4 text-slate-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(del)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <DeliverableFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        deliverable={editingItem}
        projects={projects}
        onSuccess={loadData}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title || "deliverable"}"?`}
        description="This deliverable record will be permanently removed."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
