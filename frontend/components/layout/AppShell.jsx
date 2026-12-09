"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster, toast } from "sonner";
import { api } from "@/services/api";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

export function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAuthPage = pathname === "/login";

  useEffect(() => {
    if (isAuthPage) return;
    let active = true;
    api.auth
      .me()
      .then((res) => {
        if (active && res.data?.user) {
          setUser(res.data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthPage, pathname]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.auth.logout();
      setUser(null);
      setMobileOpen(false);
      toast.success("Logged out successfully");
      router.push("/login");
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Failed to log out");
    } finally {
      setLoggingOut(false);
    }
  }

  if (isAuthPage) {
    return (
      <>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />
      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
        <main className="flex-1 bg-white px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}
