"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Bell,
  ChevronRight,
  FolderKanban,
  Users,
  CalendarClock,
  AlertTriangle,
  LogOut,
} from "lucide-react";
import { api } from "@/services/api";
import { formatDate } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/clients": "Clients",
  "/projects": "Projects",
  "/tasks": "Tasks & Milestones",
  "/deliverables": "Deliverables",
  "/payments": "Payments",
  "/reports": "Reports & Analytics",
};

function getBreadcrumb(pathname) {
  const segments = (pathname || "/dashboard").split("/").filter(Boolean);
  if (segments.length === 0) return [{ label: "Dashboard", href: "/dashboard" }];

  const crumbs = [];
  const rootPath = `/${segments[0]}`;
  crumbs.push({
    label: ROUTE_TITLES[rootPath] || segments[0],
    href: rootPath,
  });

  if (segments.length > 1) {
    crumbs.push({
      label: "Details",
      href: pathname,
    });
  }
  return crumbs;
}

function getUserInitials(name = "", email = "") {
  const source = name?.trim() || email?.split("@")[0] || "FF";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Topbar({ onOpenMobileMenu, user, onLogout, loggingOut }) {
  const displayName = user?.name || "Aarav Studio";
  const displayEmail = user?.email || "Workspace Administrator";
  const initials = getUserInitials(user?.name, user?.email);
  const pathname = usePathname();
  const router = useRouter();
  const breadcrumbs = getBreadcrumb(pathname);
  const currentTitle = breadcrumbs[breadcrumbs.length - 1]?.label || "Dashboard";

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState({ clients: [], projects: [] });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [alerts, setAlerts] = useState({ deadlines: [], overdueCount: 0 });
  const searchRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api.dashboard
      .get()
      .then((res) => {
        if (!mounted) return;
        setAlerts({
          deadlines: res.data?.upcomingDeadlines?.slice(0, 4) || [],
          overdueCount: res.data?.stats?.overdueTasksCount || 0,
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const [cRes, pRes] = await Promise.all([
          api.clients.list({ search: q, limit: 4 }),
          api.projects.list({ search: q }),
        ]);
        setSearchResults({
          clients: cRes.data?.slice(0, 4) || [],
          projects: pRes.data?.slice(0, 4) || [],
        });
        setSearchOpen(true);
      } catch {
        // ignore transient search errors
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const totalResults =
    searchResults.clients.length + searchResults.projects.length;
  const alertCount = alerts.deadlines.length + (alerts.overdueCount > 0 ? 1 : 0);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      {/* Left: Mobile menu button + Breadcrumb & Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Link href="/dashboard" className="hover:text-slate-900">
              Workspace
            </Link>
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.href} className="flex items-center gap-1.5 truncate">
                <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
                <Link
                  href={crumb.href}
                  className={
                    idx === breadcrumbs.length - 1
                      ? "font-medium text-slate-700 truncate"
                      : "hover:text-slate-900 truncate"
                  }
                >
                  {crumb.label}
                </Link>
              </span>
            ))}
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate sm:hidden">
            {currentTitle}
          </p>
        </div>
      </div>

      {/* Right: Search + Notifications + Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Global search */}
        <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onFocus={() => {
              if (searchTerm.trim().length >= 2) setSearchOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setSearchTerm(val);
              if (val.trim().length < 2) {
                setSearchResults({ clients: [], projects: [] });
              }
            }}
            placeholder="Search clients or projects..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />

          {searchOpen && searchTerm.trim().length >= 2 && (
            <div className="absolute right-0 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50">
              {searching ? (
                <p className="px-3 py-4 text-center text-xs text-slate-500">
                  Searching workspace...
                </p>
              ) : totalResults === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-slate-500">
                  No matching clients or projects found.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {searchResults.clients.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Clients
                      </p>
                      {searchResults.clients.map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchTerm("");
                            router.push(`/clients/${c._id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <Users className="h-4 w-4 text-blue-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {c.fullName}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {c.companyName || c.email}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.projects.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Projects
                      </p>
                      {searchResults.projects.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchTerm("");
                            router.push(`/projects/${p._id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <FolderKanban className="h-4 w-4 text-indigo-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {p.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {p.status} • {p.client?.companyName || p.client?.fullName}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {alertCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                  {alertCount}
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-2">
            <div className="px-2 py-1.5">
              <p className="text-sm font-semibold text-slate-900">
                Deadlines & Alerts
              </p>
              <p className="text-xs text-slate-500">
                Live reminders from your workspace
              </p>
            </div>
            <DropdownMenuSeparator />
            {alerts.overdueCount > 0 && (
              <DropdownMenuItem
                onClick={() => router.push("/tasks?overdue=true")}
                className="flex items-start gap-2.5 py-2 text-red-700 focus:bg-red-50"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">
                    {alerts.overdueCount} Overdue Task{alerts.overdueCount > 1 ? "s" : ""}
                  </p>
                  <p className="text-[11px] text-red-600">
                    Click to review on Tasks board
                  </p>
                </div>
              </DropdownMenuItem>
            )}
            {alerts.deadlines.length === 0 && alerts.overdueCount === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                All caught up! No urgent deadlines.
              </p>
            ) : (
              alerts.deadlines.map((item) => (
                <DropdownMenuItem
                  key={item._id}
                  onClick={() => router.push(`/projects/${item._id}`)}
                  className="flex items-start gap-2.5 py-2"
                >
                  <CalendarClock className="h-4 w-4 mt-0.5 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Due {formatDate(item.deadline)} • {item.status}
                    </p>
                  </div>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight max-w-[140px]">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {user?.email || "Freelance Pro"}
                </p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2.5 py-2">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{displayEmail}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/dashboard")}>
              Overview Dashboard
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/reports")}>
              Analytics & Exports
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/payments")}>
              Payment Ledger
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onLogout}
              disabled={loggingOut}
              className="text-red-600 focus:bg-red-50 focus:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{loggingOut ? "Signing out..." : "Log Out"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
