"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  FolderKanban,
  CreditCard,
  FileText,
  IndianRupee,
} from "lucide-react";
import { api } from "@/services/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ClientFormDialog } from "@/components/clients/ClientFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function ClientDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadClient = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.clients.get(id);
      setClient(res.data);
    } catch (err) {
      setError(err.message || "Failed to load client details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadClient();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadClient]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.clients.delete(id);
      toast.success("Client deleted successfully");
      router.push("/clients");
    } catch (err) {
      toast.error(err.message || "Failed to delete client");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !client) {
    return <ErrorState message={error || "Client not found"} onRetry={loadClient} />;
  }

  const { summary = {}, projects = [], payments = [] } = client;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild>
            <Link href="/clients" aria-label="Back to clients">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
                {client.fullName}
              </h1>
              <StatusBadge value={client.status || "Active"} />
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              {client.companyName || "Independent Client"} • Added{" "}
              {formatDate(client.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Total Projects</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.projectCount || 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.activeProjects || 0} active • {summary.completedProjects || 0} completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Total Contract Value</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(summary.totalBudget || 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Across all client projects</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Total Paid</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
              {formatCurrency(summary.totalPaid || 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Successful payments received</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Outstanding Balance</p>
            <p className="mt-1 text-2xl font-semibold text-amber-700 tabular-nums">
              {formatCurrency(summary.outstandingBalance || 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Remaining receivables</p>
          </CardContent>
        </Card>
      </div>

      {/* Contact Info + Associated Projects */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Client Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium text-slate-900 break-all">{client.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="font-medium text-slate-900">{client.phone || "—"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Company</p>
                <p className="font-medium text-slate-900">
                  {client.companyName || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Address</p>
                <p className="font-medium text-slate-900">{client.address || "—"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
              <FileText className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Notes</p>
                <p className="mt-0.5 text-slate-700 whitespace-pre-line">
                  {client.notes || "No notes recorded."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-blue-600" />
              Associated Projects ({projects.length})
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/projects?client=${client._id}`}>Manage Projects</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects for this client"
                description="Create a project and assign it to this client from the Projects module."
              />
            ) : (
              <div className="space-y-3">
                {projects.map((proj) => (
                  <Link
                    key={proj._id}
                    href={`/projects/${proj._id}`}
                    className="block rounded-lg border border-slate-200 p-4 transition-colors hover:border-blue-300 hover:bg-slate-50/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{proj.title}</p>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={proj.priority} />
                        <StatusBadge value={proj.status} />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700 tabular-nums">
                        <IndianRupee className="h-3 w-3" />
                        Budget: {formatCurrency(proj.budget)}
                      </span>
                      <span>Deadline: {formatDate(proj.deadline)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <Progress value={proj.progress} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium text-slate-700 tabular-nums">
                        {proj.progress}%
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Client Payment History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            Payment History ({payments.length})
          </CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/payments">Go to Payments</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payments recorded"
              description="Payments recorded for this client's projects will appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((pay) => (
                  <TableRow key={pay._id}>
                    <TableCell>{formatDate(pay.paymentDate)}</TableCell>
                    <TableCell className="font-medium text-slate-900">
                      {pay.project ? (
                        <Link
                          href={`/projects/${pay.project._id}`}
                          className="hover:text-blue-600"
                        >
                          {pay.project.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ClientFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        client={client}
        onSuccess={loadClient}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${client.fullName}?`}
        description="This will permanently delete the client and all associated projects, tasks, milestones, deliverables, and payments."
        confirmLabel="Delete Client"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
