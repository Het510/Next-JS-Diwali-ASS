"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Briefcase,
  Mail,
  User,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const loginFormSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  name: z.string().trim().max(120).optional().default(""),
  password: z.string().optional().default(""),
});

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/dashboard";

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      name: "",
      password: "",
    },
  });

  async function onSubmit(values) {
    try {
      const res = await api.auth.login(values);
      toast.success(`Welcome back, ${res.data?.user?.name || "Freelancer"}!`);
      const safeRedirect = redirectTarget.startsWith("/") ? redirectTarget : "/dashboard";
      router.push(safeRedirect);
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Unable to sign in");
    }
  }

  function fillDemoAccount() {
    setValue("email", "aarav@freelanceflow.in", { shouldValidate: true });
    setValue("name", "Aarav Studio");
    setValue("password", "demo1234");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="bg-[#0F172A] text-white p-8 sm:p-12 lg:w-[46%] flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
            <Briefcase className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight leading-none">
              FreelanceFlow
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Project & Client Management SaaS
            </p>
          </div>
        </div>

        <div className="my-10 lg:my-0 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Open Workspace Access • Any Email Supported</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
            Run your entire freelance business from one clean dashboard.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-md">
            Manage clients, track project milestones, organize tasks on a Kanban board, monitor deliverables, and record INR payments seamlessly.
          </p>
          <ul className="space-y-3 text-sm text-slate-300 pt-2">
            {[
              "Dynamic MongoDB analytics & monthly revenue reports",
              "Automated task-to-project completion tracking",
              "Manual payment ledger with budget cap protection",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          FreelanceFlow SaaS • Next.js + MongoDB Atlas
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md shadow-lg border-slate-200/90">
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-2xl font-semibold text-slate-900">
              Sign in to Workspace
            </CardTitle>
            <CardDescription>
              Enter any valid email address to access the FreelanceFlow platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email Address *</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    className="pl-9"
                    {...register("email")}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-name">Display Name (Optional)</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="login-name"
                    type="text"
                    placeholder="e.g. Het Rathod"
                    className="pl-9"
                    {...register("name")}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password (Optional)</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Any password or leave blank"
                    className="pl-9"
                    {...register("password")}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Open demo access: anyone can sign in with any valid email ID.
                </p>
              </div>

              <Button type="submit" className="w-full h-10" disabled={isSubmitting}>
                {isSubmitting ? "Signing in..." : "Sign In to Dashboard"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-400">Quick Access</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={fillDemoAccount}
              disabled={isSubmitting}
            >
              Fill Demo Credentials (aarav@freelanceflow.in)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LoginContent />
    </Suspense>
  );
}
