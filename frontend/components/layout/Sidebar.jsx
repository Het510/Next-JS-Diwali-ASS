"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  PackageCheck,
  CreditCard,
  BarChart3,
  Briefcase,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Tasks & Milestones", href: "/tasks", icon: CheckSquare },
  { label: "Deliverables", href: "/deliverables", icon: PackageCheck },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Reports", href: "/reports", icon: BarChart3 },
];

export function Sidebar({ mobileOpen, onClose, user, onLogout, loggingOut }) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <Link
          href="/dashboard"
          onClick={onClose}
          className="flex items-center gap-2.5 text-white"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Briefcase className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight block leading-none">
              FreelanceFlow
            </span>
            <span className="text-[11px] text-slate-400 font-normal">
              Studio Workspace
            </span>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname?.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Workspace Footer + Logout */}
      <div className="border-t border-slate-800/80 p-4 space-y-2.5">
        <div className="rounded-lg bg-slate-800/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-200 truncate">
              {user?.name || "Freelance Workspace"}
            </span>
            <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            {user?.email || "Connected to MongoDB • INR (₹)"}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-800/40 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-red-600/20 hover:border-red-500/40 hover:text-red-200 disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? "Signing out..." : "Log Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
