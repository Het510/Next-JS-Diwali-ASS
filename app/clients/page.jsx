"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Users,
  Eye,
  Pencil,
  Trash2,
  Building2,
  Mail,
  Phone,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ClientFormDialog } from "@/components/clients/ClientFormDialog";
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

const PAGE_SIZE = 8;

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.clients.list({
        search: search.trim(),
        status: statusFilter,
        page,
        limit: PAGE_SIZE,
      });
      setClients(res.data || []);
      setMeta(res.meta || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message || "Failed to load clients");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(fetchClients, 200);
    return () => clearTimeout(timer);
  }, [fetchClients]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.clients.delete(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.fullName} and associated records`);
      setDeleteTarget(null);
      fetchClients();
    } catch (err) {
      toast.error(err.message || "Failed to delete client");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="Manage client profiles, associated projects, and billing balances."
        actions={
          <Button
            onClick={() => {
              setEditingClient(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Client
          </Button>
        }
      />

      {/* Search & Filter Toolbar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, company, email, or phone..."
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-3">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {meta.total} client{meta.total === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {loading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchClients} />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search || statusFilter !== "all" ? "No matching clients" : "No clients yet"}
          description={
            search || statusFilter !== "all"
              ? "Try adjusting your search query or status filter."
              : "Add your first client to start creating projects and tracking payments."
          }
          actionLabel={search || statusFilter !== "all" ? undefined : "Add Client"}
          onAction={
            search || statusFilter !== "all"
              ? undefined
              : () => {
                  setEditingClient(null);
                  setFormOpen(true);
                }
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client / Company</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Total Paid</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client._id}>
                  <TableCell>
                    <Link
                      href={`/clients/${client._id}`}
                      className="font-medium text-slate-900 hover:text-blue-600 transition-colors block"
                    >
                      {client.fullName}
                    </Link>
                    {client.companyName && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <Building2 className="h-3 w-3" />
                        <span>{client.companyName}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-slate-400" />
                        <span>{client.email}</span>
                      </div>
                      {client.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-slate-400" />
                          <span>{client.phone}</span>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums font-medium">
                    {client.projectCount || 0}
                  </TableCell>
                  <TableCell className="tabular-nums font-medium text-emerald-700">
                    {formatCurrency(client.totalPaid || 0)}
                  </TableCell>
                  <TableCell className="tabular-nums font-medium text-slate-900">
                    {formatCurrency(client.outstandingBalance || 0)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={client.status || "Active"} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" asChild title="View details">
                        <Link href={`/clients/${client._id}`}>
                          <Eye className="h-4 w-4 text-slate-600" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Edit client"
                        onClick={() => {
                          setEditingClient(client);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4 text-slate-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete client"
                        onClick={() => setDeleteTarget(client)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <p className="text-xs text-slate-500">
                Page {meta.page} of {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <ClientFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        client={editingClient}
        onSuccess={fetchClients}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.fullName || "client"}?`}
        description="This will permanently delete the client along with all of their projects, tasks, milestones, deliverables, and payment records."
        confirmLabel="Delete Client"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
