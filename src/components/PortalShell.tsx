"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  AlertTriangle,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { timeAgo } from "@/lib/format-client";

export type PortalRole = "STUDENT" | "COMPANY" | "VERIFIER" | "ADMIN";

interface SessionData {
  user: {
    id: string;
    name: string;
    email: string;
    role: PortalRole;
    avatarInitials: string;
    verificationStatus: string;
  };
  unreadNotifications: number;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    read: boolean;
    createdAt: string;
  }>;
}

const ROLE_META: Record<PortalRole, { label: string; home: string; color: string }> = {
  STUDENT: { label: "Student", home: "/student", color: "bg-indigo-600" },
  COMPANY: { label: "Company", home: "/company", color: "bg-slate-900" },
  VERIFIER: { label: "Team Lead", home: "/verifier", color: "bg-emerald-600" },
  ADMIN: { label: "Admin", home: "/admin", color: "bg-amber-600" },
};

const NAV_BY_ROLE: Record<PortalRole, Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string }> }>> = {
  STUDENT: [
    { href: "/student", label: "Smart Feed", icon: Compass },
    { href: "/student/gigs", label: "My Gigs & QR", icon: Briefcase },
    { href: "/student/profile", label: "Schedule & Skills", icon: CalendarClock },
    { href: "/student/wallet", label: "Wallet & Payouts", icon: Wallet },
  ],
  COMPANY: [
    { href: "/company", label: "Overview", icon: Building2 },
    { href: "/company/post", label: "Post Job / Gig", icon: PlusCircle },
  ],
  VERIFIER: [
    { href: "/verifier", label: "Live QR & Roster", icon: QrCode },
    { href: "/verifier/reviews", label: "Verify & Bonuses", icon: CheckCircle2 },
  ],
  ADMIN: [
    { href: "/admin", label: "Platform & Ledger", icon: ShieldCheck },
    { href: "/admin/disputes", label: "Disputes & Audit", icon: AlertTriangle },
  ],
};

export function PortalShell({
  role,
  children,
}: {
  role: PortalRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch("/api/v1/auth/session", { cache: "no-store" });
      const data = (await res.json()) as SessionData;
      if (!active) return;
      if (data.user.role !== role) {
        // Keep session role synced with the portal being explored for smooth demo UX
        await fetch("/api/v1/auth/switch-role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        });
        const refreshed = await fetch("/api/v1/auth/session", { cache: "no-store" });
        const refreshedData = (await refreshed.json()) as SessionData;
        if (active) setSession(refreshedData);
      } else {
        setSession(data);
      }
    }
    load().catch(() => {});
    return () => {
      active = false;
    };
  }, [role, pathname]);

  async function handleRoleSwitch(nextRole: PortalRole) {
    if (nextRole === role || switching) return;
    setSwitching(true);
    try {
      await fetch("/api/v1/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      router.push(ROLE_META[nextRole].home);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  const navItems = NAV_BY_ROLE[role];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r bg-white z-30">
        <div className="flex h-16 items-center gap-2.5 px-6 border-b">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Zap className="h-4 w-4 fill-white" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                Grab<span className="text-indigo-600">Job</span>
              </span>
              <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 uppercase">
                {ROLE_META[role].label}
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const active =
              item.href === ROLE_META[role].home
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-indigo-600" : "text-slate-400")} />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-6">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Switch Role Demo
            </p>
            <div className="space-y-1">
              {(Object.keys(ROLE_META) as PortalRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => handleRoleSwitch(r)}
                  className={cn(
                    "w-full flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                    r === role
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <span>{ROLE_META[r].label} Portal</span>
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      r === role ? "bg-emerald-400" : ROLE_META[r].color
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div className="border-t p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
                ROLE_META[role].color
              )}
            >
              {session?.user.avatarInitials ?? "GJ"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">
                {session?.user.name ?? "Loading..."}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {session?.user.email ?? ""}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b glass-nav px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Zap className="h-4 w-4 fill-white" />
              </div>
              <span className="text-base font-extrabold">
                Grab<span className="text-indigo-600">Job</span>
              </span>
            </Link>
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Escrow-backed &bull; Double-entry ledger active
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Compact Mobile Role Switcher */}
            <select
              value={role}
              onChange={(e) => handleRoleSwitch(e.target.value as PortalRole)}
              className="lg:hidden rounded-lg border bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
            >
              {(Object.keys(ROLE_META) as PortalRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>

            <button
              onClick={() => setNotifOpen(true)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border bg-white text-slate-600 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(session?.unreadNotifications ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {session?.unreadNotifications}
                </span>
              )}
            </button>

            <Link
              href="/"
              className="hidden sm:inline-flex items-center rounded-xl border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t bg-white/95 backdrop-blur py-2 lg:hidden">
        {navItems.map((item) => {
          const active =
            item.href === ROLE_META[role].home
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[10px] font-semibold",
                active ? "text-indigo-600" : "text-slate-500"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[2px]">
          <div className="flex h-full w-full max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <p className="text-sm font-bold text-slate-900">Notifications</p>
              <div className="flex items-center gap-2">
                {(session?.unreadNotifications ?? 0) > 0 && (
                  <button
                    onClick={async () => {
                      await fetch("/api/v1/notifications/read", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({}),
                      });
                      setSession((prev) =>
                        prev
                          ? {
                              ...prev,
                              unreadNotifications: 0,
                              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                            }
                          : prev
                      );
                    }}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y">
              {(session?.notifications ?? []).length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">All caught up!</p>
              ) : (
                session?.notifications.map((n) => (
                  <div key={n.id} className={cn("p-4", !n.read && "bg-indigo-50/40")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                        {n.category}
                      </span>
                      <span className="text-[10px] text-slate-400">{timeAgo(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
