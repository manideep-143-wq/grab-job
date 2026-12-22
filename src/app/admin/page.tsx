"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ShieldCheck, X, AlertTriangle, Wallet, Building2, Users } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR } from "@/lib/format-client";

interface AdminOverview {
  metrics: {
    totalStudents: number;
    totalCompanies: number;
    openJobs: number;
    pendingVerifications: number;
    openDisputes: number;
    totalDebitsMinor: number;
    totalCreditsMinor: number;
    discrepancyMinor: number;
    isBalanced: boolean;
    totalEscrowLockedMinor: number;
    totalPlatformRevenueMinor: number;
    totalPaidOutMinor: number;
    journalCount: number;
  };
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    verificationStatus: string;
    studentProfile: { collegeName: string; idDocName: string } | null;
  }>;
  companies: Array<{
    id: string;
    name: string;
    businessType: string;
    city: string;
    gstOrTaxId: string;
    kybStatus: string;
  }>;
  payouts: Array<{
    id: string;
    studentName: string;
    jobTitle: string;
    amountMinor: number;
    bonusAmountMinor: number;
    status: string;
    gatewayRef?: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/v1/admin/overview", { cache: "no-store" });
    setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function verify(entityType: "USER" | "COMPANY", entityId: string, status: "VERIFIED" | "REJECTED") {
    await fetch("/api/v1/admin/verify-entity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, entityId, status }),
    });
    await load();
  }

  async function settlePayout(id: string) {
    await fetch(`/api/v1/payouts/${id}/settle`, { method: "POST" });
    await load();
  }

  const m = data?.metrics;

  return (
    <PortalShell role="ADMIN">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Platform Admin &amp; Ledger Control
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Verify student IDs &amp; business KYB, monitor payouts, and audit double-entry balance health.
            </p>
          </div>
          {m && (
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold ${
                m.isBalanced
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {m.isBalanced
                ? `Reconciled: ₹0 discrepancy (${m.journalCount} journals)`
                : `ALERT: ${formatINR(m.discrepancyMinor)} mismatch`}
            </div>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Wallet className="h-4 w-4 text-emerald-600" />
              Escrow Locked
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(m?.totalEscrowLockedMinor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              Platform Fees Earned
            </div>
            <p className="mt-2 text-2xl font-extrabold text-indigo-600">
              {formatINR(m?.totalPlatformRevenueMinor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="h-4 w-4 text-sky-600" />
              Students / Companies
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {m?.totalStudents ?? 0} / {m?.totalCompanies ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Pending KYB/ID &bull; Disputes
            </div>
            <p className="mt-2 text-2xl font-extrabold text-amber-600">
              {m?.pendingVerifications ?? 0} &bull; {m?.openDisputes ?? 0}
            </p>
          </div>
        </div>

        {/* Reconciliation Strip */}
        {m && (
          <div className="rounded-2xl border bg-slate-900 p-5 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <p className="font-bold uppercase tracking-wider text-emerald-400">
                Daily Ledger Reconciliation Check
              </p>
              <p className="text-slate-300">
                Total Debits: <strong>{formatINR(m.totalDebitsMinor)}</strong> &nbsp;|&nbsp; Total
                Credits: <strong>{formatINR(m.totalCreditsMinor)}</strong> &nbsp;|&nbsp; Discrepancy:{" "}
                <strong>{formatINR(m.discrepancyMinor)}</strong>
              </p>
            </div>
            <span className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300">
              Paid Out: {formatINR(m.totalPaidOutMinor)}
            </span>
          </div>
        )}

        {/* Verification Queues */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
            <div className="flex items-center gap-2 border-b px-6 py-4">
              <Users className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Student ID Verification</h2>
            </div>
            <div className="divide-y">
              {(data?.users ?? [])
                .filter((u) => u.role === "STUDENT")
                .map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {u.studentProfile?.collegeName} &bull; {u.studentProfile?.idDocName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={u.verificationStatus} />
                      {u.verificationStatus === "PENDING" && (
                        <>
                          <button
                            onClick={() => verify("USER", u.id, "VERIFIED")}
                            className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                            title="Approve"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => verify("USER", u.id, "REJECTED")}
                            className="rounded-lg border p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Reject"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
            <div className="flex items-center gap-2 border-b px-6 py-4">
              <Building2 className="h-4 w-4 text-slate-700" />
              <h2 className="text-base font-bold text-slate-900">Company KYB Verification</h2>
            </div>
            <div className="divide-y">
              {(data?.companies ?? []).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {c.businessType} &bull; {c.gstOrTaxId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.kybStatus} />
                    {c.kybStatus === "PENDING" && (
                      <>
                        <button
                          onClick={() => verify("COMPANY", c.id, "VERIFIED")}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => verify("COMPANY", c.id, "REJECTED")}
                          className="rounded-lg border p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payout Queue */}
        <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Global Payout Monitor</h2>
          </div>
          <div className="divide-y">
            {(data?.payouts ?? []).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {p.studentName} &mdash; <span className="font-normal text-slate-600">{p.jobTitle}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.gatewayRef ?? "Awaiting settlement webhook"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold text-slate-900">{formatINR(p.amountMinor)}</span>
                  <StatusBadge status={p.status} />
                  {p.status === "QUEUED" && (
                    <button
                      onClick={() => settlePayout(p.id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Simulate Gateway Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
