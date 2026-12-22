"use client";

import { cn } from "@/lib/cn";

const STYLES: Record<string, string> = {
  OPEN: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  VERIFIED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  COMPLETED: "bg-slate-100 text-slate-700 ring-slate-200",
  ACCEPTED: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  CHECKED_IN: "bg-sky-50 text-sky-700 ring-sky-200",
  IN_PROGRESS: "bg-sky-50 text-sky-700 ring-sky-200",
  SHORTLISTED: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  SUBMITTED: "bg-amber-50 text-amber-800 ring-amber-200",
  PENDING_VERIFICATION: "bg-amber-50 text-amber-800 ring-amber-200",
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  QUEUED: "bg-amber-50 text-amber-800 ring-amber-200",
  WAITLISTED: "bg-violet-50 text-violet-700 ring-violet-200",
  APPLIED: "bg-slate-100 text-slate-700 ring-slate-200",
  REVISION_REQUESTED: "bg-orange-50 text-orange-700 ring-orange-200",
  DISPUTED: "bg-rose-50 text-rose-700 ring-rose-200",
  OPEN_DISPUTE: "bg-rose-50 text-rose-700 ring-rose-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
  WITHDRAWN: "bg-slate-100 text-slate-500 ring-slate-200",
  RESOLVED_STUDENT: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  RESOLVED_COMPANY: "bg-slate-100 text-slate-700 ring-slate-200",
  RESOLVED_SPLIT: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const style = STYLES[status] ?? "bg-slate-100 text-slate-700 ring-slate-200";
  const text = label ?? status.replaceAll("_", " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset capitalize",
        style
      )}
    >
      {text.toLowerCase()}
    </span>
  );
}
