"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { api } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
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
  project: z.string().min(1, "Please select a project"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentType: z.enum(["Advance", "Subsequent", "Final"]).default("Subsequent"),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMethod: z.enum(["Cash", "Bank Transfer", "UPI", "Other"]),
  status: z.enum(["Successful", "Pending", "Failed"]),
  transactionReference: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default(""),
});

export function PaymentFormDialog({
  open,
  onOpenChange,
  payment,
  projects = [],
  defaultProjectId = "",
  onSuccess,
}) {
  const isEditing = Boolean(payment?._id);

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
      project: defaultProjectId || "",
      amount: 10000,
      paymentType: "Subsequent",
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        project:
          payment?.project?._id ||
          (typeof payment?.project === "string" ? payment.project : "") ||
          defaultProjectId ||
          projects[0]?._id ||
          "",
        amount: payment?.amount ?? 10000,
        paymentType: payment?.paymentType || "Subsequent",
        paymentDate: payment?.paymentDate
          ? new Date(payment.paymentDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        paymentMethod: payment?.paymentMethod || "Bank Transfer",
        status: payment?.status || "Successful",
        transactionReference: payment?.transactionReference || "",
        notes: payment?.notes || "",
      });
    }
  }, [open, payment, projects, defaultProjectId, reset]);

  const selectedProjectId = useWatch({ control, name: "project" });
  const paymentType = useWatch({ control, name: "paymentType" });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });
  const status = useWatch({ control, name: "status" });

  const activeProject = projects.find(
    (p) => String(p._id) === String(selectedProjectId)
  );

  async function onSubmit(values) {
    try {
      const clientId =
        activeProject?.client?._id ||
        (typeof activeProject?.client === "string" ? activeProject.client : undefined);

      const payload = {
        ...values,
        ...(clientId ? { client: clientId } : {}),
      };

      const res = isEditing
        ? await api.payments.update(payment._id, payload)
        : await api.payments.create(payload);

      toast.success(
        isEditing ? "Payment record updated" : "Payment recorded successfully"
      );
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (error) {
      toast.error(error.message || "Failed to save payment");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Payment Record" : "Record Manual Payment"}
          </DialogTitle>
          <DialogDescription>
            Log advance or subsequent payments manually. No real card or bank credentials are collected.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Project *</Label>
            <Select
              value={selectedProjectId}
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
            {activeProject && (
              <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-200/80">
                <span>
                  Client:{" "}
                  <strong className="text-slate-900">
                    {activeProject.client?.fullName || "Client"}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Budget:{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {formatCurrency(activeProject.budget)}
                  </strong>
                </span>
                {activeProject.outstandingBalance !== undefined && (
                  <>
                    <span>•</span>
                    <span>
                      Outstanding:{" "}
                      <strong className="text-blue-700 tabular-nums">
                        {formatCurrency(activeProject.outstandingBalance)}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">Amount (INR ₹) *</Label>
              <Input
                id="pay-amount"
                type="number"
                min="1"
                step="1"
                {...register("amount")}
              />
              {errors.amount && (
                <p className="text-xs text-red-600">{errors.amount.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Payment Type</Label>
              <Select
                value={paymentType}
                onValueChange={(val) => setValue("paymentType", val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Advance">Advance</SelectItem>
                  <SelectItem value="Subsequent">Subsequent</SelectItem>
                  <SelectItem value="Final">Final</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-date">Payment Date *</Label>
              <Input id="pay-date" type="date" {...register("paymentDate")} />
              {errors.paymentDate && (
                <p className="text-xs text-red-600">{errors.paymentDate.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val) => setValue("paymentMethod", val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <Select
                value={status}
                onValueChange={(val) => setValue("status", val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Successful">Successful</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-ref">Transaction / UTR Reference</Label>
            <Input
              id="pay-ref"
              placeholder="e.g. UTR-4291882910 or UPI-REF-9012"
              {...register("transactionReference")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-notes">Notes</Label>
            <Textarea
              id="pay-notes"
              placeholder="Installment details, invoice number, or remarks..."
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
                  : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
