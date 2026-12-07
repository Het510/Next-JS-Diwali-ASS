"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, RotateCcw, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api } from "@/services/api";
import { downloadCsv, formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

const STATUS_COLORS = {
  Planning: "#64748b",
  "In Progress": "#2563eb",
  "On Hold": "#f59e0b",
  Completed: "#10b981",
  Cancelled: "#ef4444",
};

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard.get({
        startDate,
        endDate,
        status: statusFilter,
      });
      setData(res.data);
    } catch (err) {
      setError(err.message || "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReports();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadReports]);

  function exportProjectsCsv() {
    if (!data?.projectPerformance?.length) return;
    downloadCsv(
      "project-performance-report.csv",
      [
        "Project Title",
        "Client",
        "Status",
        "Priority",
        "Budget (INR)",
        "Paid (INR)",
        "Outstanding (INR)",
        "Progress (%)",
        "Deadline",
      ],
      data.projectPerformance.map((p) => [
        p.title,
        p.clientName,
        p.status,
        p.priority,
        p.budget,
        p.totalPaid,
        p.outstandingBalance,
        p.progress,
        formatDate(p.deadline),
      ])
    );
  }

  function exportClientEarningsCsv() {
    if (!data?.clientEarnings?.length) return;
    downloadCsv(
      "client-earnings-report.csv",
      [
        "Client Name",
        "Company",
        "Email",
        "Projects",
        "Total Budget (INR)",
        "Total Paid (INR)",
        "Outstanding (INR)",
      ],
      data.clientEarnings.map((c) => [
        c.fullName,
        c.companyName,
        c.email,
        c.projectCount,
        c.totalBudget,
        c.totalPaid,
        c.outstandingBalance,
      ])
    );
  }

  function exportOutstandingCsv() {
    if (!data?.outstandingProjects?.length) return;
    downloadCsv(
      "outstanding-payments-report.csv",
      ["Project", "Client", "Status", "Budget (INR)", "Paid (INR)", "Outstanding (INR)", "Deadline"],
      data.outstandingProjects.map((p) => [
        p.title,
        p.clientName,
        p.status,
        p.budget,
        p.totalPaid,
        p.outstandingBalance,
        formatDate(p.deadline),
      ])
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error} onRetry={loadReports} />;
  }

  const {
    stats = {},
    monthlyRevenue = [],
    projectStatusDistribution = [],
    clientEarnings = [],
    projectPerformance = [],
    outstandingProjects = [],
  } = data;

  const activeVsCompletedData = [
    { name: "Active", count: stats.activeProjects || 0 },
    { name: "Completed", count: stats.completedProjects || 0 },
    {
      name: "Other",
      count: Math.max(
        0,
        (stats.totalProjects || 0) -
          (stats.activeProjects || 0) -
          (stats.completedProjects || 0)
      ),
    },
  ];

  const topClientsChart = clientEarnings.slice(0, 6).map((c) => ({
    name: c.fullName.split(" ")[0],
    paid: c.totalPaid,
    outstanding: c.outstandingBalance,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Analyze monthly revenue, client profitability, project delivery, and outstanding balances."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportClientEarningsCsv}>
              <Download className="h-4 w-4" />
              Client Earnings CSV
            </Button>
            <Button size="sm" onClick={exportProjectsCsv}>
              <Download className="h-4 w-4" />
              Project Performance CSV
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Payment From</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Payment To</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Project Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Statuses" />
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
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setStatusFilter("all");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Top Charts: Monthly Revenue + Client-wise Earnings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Revenue Report</CardTitle>
            <CardDescription>
              Total earnings in selected window: {formatCurrency(stats.totalEarnings || 0)}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="shortMonth"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v / 1000}k`
                  }
                />
                <Tooltip
                  formatter={(v) => [formatCurrency(v), "Revenue"]}
                  contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                />
                <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Client-wise Earnings vs Outstanding</CardTitle>
            <CardDescription>Top clients by collected revenue</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topClientsChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v / 1000}k`
                  }
                />
                <Tooltip
                  formatter={(v, key) => [
                    formatCurrency(v),
                    key === "paid" ? "Paid" : "Outstanding",
                  ]}
                  contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                />
                <Bar dataKey="paid" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outstanding" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Second Charts Row: Project Status Distribution + Completed vs Active */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Project Status Distribution</CardTitle>
            <CardDescription>Volume and contract value across statuses</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4 items-center">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectStatusDistribution.filter((d) => d.count > 0)}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {projectStatusDistribution
                      .filter((d) => d.count > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || "#64748b"}
                        />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {projectStatusDistribution.map((s) => (
                <div
                  key={s.status}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: STATUS_COLORS[s.status] || "#64748b",
                      }}
                    />
                    <span className="font-medium text-slate-700">{s.status}</span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-slate-900">{s.count}</span>
                    <span className="text-slate-400 ml-2">
                      ({formatCurrency(s.totalBudget)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              Completed vs Active Projects
            </CardTitle>
            <CardDescription>Delivery completion comparison</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeVsCompletedData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={80}
                  tick={{ fontSize: 12, fill: "#334155" }}
                />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Client-wise Earnings Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Client-wise Earnings</CardTitle>
            <CardDescription>Revenue contribution and remaining balances per client</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportClientEarningsCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Total Budget</TableHead>
                <TableHead>Total Paid</TableHead>
                <TableHead>Outstanding</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientEarnings.map((c) => (
                <TableRow key={c._id}>
                  <TableCell>
                    <Link
                      href={`/clients/${c._id}`}
                      className="font-medium text-slate-900 hover:text-blue-600"
                    >
                      {c.fullName}
                    </Link>
                    <span className="block text-xs text-slate-500">
                      {c.companyName}
                    </span>
                  </TableCell>
                  <TableCell className="tabular-nums">{c.projectCount}</TableCell>
                  <TableCell className="tabular-nums font-medium">
                    {formatCurrency(c.totalBudget)}
                  </TableCell>
                  <TableCell className="tabular-nums font-semibold text-emerald-700">
                    {formatCurrency(c.totalPaid)}
                  </TableCell>
                  <TableCell className="tabular-nums font-semibold text-amber-700">
                    {formatCurrency(c.outstandingBalance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Outstanding Payments Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Outstanding Payments ({outstandingProjects.length})</CardTitle>
            <CardDescription>Projects with unpaid balances</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportOutstandingCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outstandingProjects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-slate-500">
                    No outstanding balances found.
                  </TableCell>
                </TableRow>
              ) : (
                outstandingProjects.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/projects/${p._id}`}
                        className="text-slate-900 hover:text-blue-600"
                      >
                        {p.title}
                      </Link>
                    </TableCell>
                    <TableCell>{p.clientName}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatCurrency(p.budget)}
                    </TableCell>
                    <TableCell className="tabular-nums text-emerald-700">
                      {formatCurrency(p.totalPaid)}
                    </TableCell>
                    <TableCell className="tabular-nums font-semibold text-amber-700">
                      {formatCurrency(p.outstandingBalance)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={p.status} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Project Performance Report */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Project Performance Report ({projectPerformance.length})</CardTitle>
            <CardDescription>Execution progress and financial health per project</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportProjectsCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Collected</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projectPerformance.map((p) => (
                <TableRow key={p._id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/projects/${p._id}`}
                      className="text-slate-900 hover:text-blue-600"
                    >
                      {p.title}
                    </Link>
                  </TableCell>
                  <TableCell>{p.clientName}</TableCell>
                  <TableCell className="w-36">
                    <div className="flex items-center gap-2">
                      <Progress value={p.progress} className="h-1.5 flex-1" />
                      <span className="text-xs tabular-nums">{p.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCurrency(p.budget)}
                  </TableCell>
                  <TableCell className="tabular-nums text-emerald-700 font-medium">
                    {formatCurrency(p.totalPaid)}
                  </TableCell>
                  <TableCell>{formatDate(p.deadline)}</TableCell>
                  <TableCell>
                    <StatusBadge value={p.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
