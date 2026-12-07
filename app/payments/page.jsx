"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Plus,
  Search,
  CreditCard,
  Pencil,
  Trash2,
  IndianRupee,
  Wallet,
  Clock,
  Receipt,
} from "lucide-react";
import { api } from "@/services/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PaymentFormDialog } from "@/components/payments/PaymentFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalReceived: 0,
    pendingAmount: 0,
    failedAmount: 0,
  });
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [dialogState, setDialogState] = useState({
    open: false,
    item: null,
    defaultProjectId: "",
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, projRes, clientRes] = await Promise.all([
        api.payments.list({
          search: search.trim(),
          project: projectFilter,
          client: clientFilter,
          status: statusFilter,
          startDate,
          endDate,
        }),
        api.projects.list(),
        api.clients.list(),
      ]);
      setPayments(payRes.data || []);
      setSummary(
        payRes.meta?.summary || {
          totalReceived: 0,
          pendingAmount: 0,
          failedAmount: 0,
        }
      );
      setProjects(projRes.data || []);
      setClients(clientRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, clientFilter, statusFilter, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.payments.delete(deleteTarget._id);
      toast.success("Payment record deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to delete payment");
    } finally {
      setDeleting(false);
    }
  }

  const nonCancelledProjects = projects.filter((p) => p.status !== "Cancelled");
  const totalProjectBudget = nonCancelledProjects.reduce(
    (sum, p) => sum + (p.budget || 0),
    0
  );
  const totalOutstanding = nonCancelledProjects.reduce(
    (sum, p) => sum + (p.outstandingBalance || 0),
    0
  );
  const totalProjectReceived = nonCancelledProjects.reduce(
    (sum, p) => sum + (p.totalPaid || 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Record advance and subsequent project payments and monitor outstanding balances."
        actions={
          <Button
            onClick={() => {
              if (projects.length === 0) {
                toast.error("Please create a project first.");
                return;
              }
              setDialogState({
                open: true,
                item: null,
                defaultProjectId: projects[0]?._id || "",
              });
            }}
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        }
      />

      {/* Financial Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Project Budget
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                {formatCurrency(totalProjectBudget)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {nonCancelledProjects.length} active/completed projects
              </p>
            </div>
            <div className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Received</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(totalProjectReceived)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Filtered view: {formatCurrency(summary.totalReceived)}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Outstanding Amount
              </p>
              <p className="mt-1 text-2xl font-semibold text-amber-700 tabular-nums">
                {formatCurrency(totalOutstanding)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Budget minus successful payments
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Pending Confirmations
              </p>
              <p className="mt-1 text-2xl font-semibold text-blue-700 tabular-nums">
                {formatCurrency(summary.pendingAmount)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {payments.length} payment record{payments.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <Receipt className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search UTR / reference / notes..."
                className="pl-9"
              />
            </div>

            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger>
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

            <Select value={clientFilter} onValueChange={setClientFilter}>
              <SelectTrigger>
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

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Successful">Successful</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Failed">Failed</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="From date"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="To date"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content: Ledger + Project Balances */}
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
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Payment History Table */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Payment History ({payments.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {payments.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={CreditCard}
                    title="No payment records found"
                    description="Record an advance or subsequent payment to track project revenue."
                    actionLabel="Record Payment"
                    onAction={() =>
                      setDialogState({
                        open: true,
                        item: null,
                        defaultProjectId: projects[0]?._id || "",
                      })
                    }
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Project & Client</TableHead>
                      <TableHead>Type / Method</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((pay) => (
                      <TableRow key={pay._id}>
                        <TableCell className="whitespace-nowrap">
                          {formatDate(pay.paymentDate)}
                        </TableCell>
                        <TableCell>
                          {pay.project ? (
                            <Link
                              href={`/projects/${pay.project._id}`}
                              className="font-medium text-slate-900 hover:text-blue-600 block"
                            >
                              {pay.project.title}
                            </Link>
                          ) : (
                            "—"
                          )}
                          <span className="text-xs text-slate-500">
                            {pay.client?.fullName || "Client"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <StatusBadge value={pay.paymentType} className="w-fit" />
                            <span className="text-xs text-slate-500">
                              {pay.paymentMethod}
                              {pay.transactionReference
                                ? ` • ${pay.transactionReference}`
                                : ""}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums text-slate-900">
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
                                setDialogState({
                                  open: true,
                                  item: pay,
                                  defaultProjectId: pay.project?._id || "",
                                })
                              }
                            >
                              <Pencil className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(pay)}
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

          {/* Project Outstanding Balances */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Outstanding Balances</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {nonCancelledProjects.filter((p) => p.outstandingBalance > 0).length ===
              0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  All active projects are fully paid.
                </p>
              ) : (
                nonCancelledProjects
                  .filter((p) => p.outstandingBalance > 0)
                  .slice(0, 8)
                  .map((proj) => {
                    const pct =
                      proj.budget > 0
                        ? Math.round(((proj.totalPaid || 0) / proj.budget) * 100)
                        : 0;
                    return (
                      <div
                        key={proj._id}
                        className="rounded-lg border border-slate-200/80 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/projects/${proj._id}`}
                            className="text-sm font-medium text-slate-900 hover:text-blue-600 line-clamp-1"
                          >
                            {proj.title}
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs shrink-0"
                            onClick={() =>
                              setDialogState({
                                open: true,
                                item: null,
                                defaultProjectId: proj._id,
                              })
                            }
                          >
                            + Pay
                          </Button>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                          <span>Paid: {formatCurrency(proj.totalPaid)}</span>
                          <span className="font-semibold text-amber-700">
                            Due: {formatCurrency(proj.outstandingBalance)}
                          </span>
                        </div>
                        <Progress
                          value={pct}
                          className="h-1.5"
                          indicatorClassName="bg-emerald-600"
                        />
                      </div>
                    );
                  })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <PaymentFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        payment={dialogState.item}
        projects={projects}
        defaultProjectId={dialogState.defaultProjectId}
        onSuccess={loadData}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete payment record?"
        description="Deleting a successful payment will increase the project's outstanding balance."
        confirmLabel="Delete Payment"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
