"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Award, CheckCircle2, Clock, ShieldCheck, Wallet } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR, formatShortDate } from "@/lib/format-client";

interface WalletData {
  profile: {
    monthlyIncomeGoalMinor: number;
    upiId: string;
  };
  payableBalanceMinor: number;
  totalEarnedMinor: number;
  totalBonusMinor: number;
  pendingEscrowMinor: number;
  payouts: Array<{
    id: string;
    jobTitle: string;
    baseAmountMinor: number;
    bonusAmountMinor: number;
    amountMinor: number;
    upiId: string;
    status: string;
    gatewayRef?: string;
    createdAt: string;
    paidAt?: string;
  }>;
  ledgerEntries: Array<{
    id: string;
    journalId: string;
    accountId: string;
    direction: "DEBIT" | "CREDIT";
    amountMinor: number;
    description: string;
    createdAt: string;
  }>;
  reconciliation: { isBalanced: boolean; discrepancyMinor: number };
}

export default function StudentWalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/v1/wallet", { cache: "no-store" });
    setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function settlePayout(payoutId: string) {
    setSettlingId(payoutId);
    try {
      await fetch(`/api/v1/payouts/${payoutId}/settle`, { method: "POST" });
      await load();
    } finally {
      setSettlingId(null);
    }
  }

  const goalPct = data
    ? Math.min(100, Math.round((data.totalEarnedMinor / Math.max(data.profile.monthlyIncomeGoalMinor, 1)) * 100))
    : 0;

  return (
    <PortalShell role="STUDENT">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Wallet &amp; Payouts
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Every rupee is derived from Grab Job&apos;s immutable double-entry ledger.
            </p>
          </div>
          {data?.reconciliation && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Ledger {data.reconciliation.isBalanced ? "Balanced (₹0 discrepancy)" : "Mismatch"}
            </div>
          )}
        </div>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Wallet className="h-4 w-4 text-emerald-600" />
              Total Earned
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(data?.totalEarnedMinor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Award className="h-4 w-4 text-amber-500" />
              Performance Bonuses
            </div>
            <p className="mt-2 text-2xl font-extrabold text-amber-600">
              +{formatINR(data?.totalBonusMinor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ArrowUpRight className="h-4 w-4 text-indigo-600" />
              Ready to Withdraw
            </div>
            <p className="mt-2 text-2xl font-extrabold text-indigo-600">
              {formatINR(data?.payableBalanceMinor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Clock className="h-4 w-4 text-slate-400" />
              Upcoming Escrow
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-700">
              {formatINR(data?.pendingEscrowMinor ?? 0)}
            </p>
          </div>
        </div>

        {/* Monthly Goal Progress */}
        <div className="rounded-2xl border bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">Monthly Income Goal</p>
              <p className="text-xs text-slate-500">
                Payouts sent directly to <span className="font-mono font-semibold">{data?.profile.upiId}</span>
              </p>
            </div>
            <p className="text-sm font-extrabold text-indigo-600">
              {formatINR(data?.totalEarnedMinor ?? 0)} / {formatINR(data?.profile.monthlyIncomeGoalMinor ?? 0)} ({goalPct}%)
            </p>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-500"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        {/* Payouts List */}
        <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Payouts</h2>
          </div>
          <div className="divide-y">
            {(data?.payouts ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-400">No payouts yet.</p>
            ) : (
              data?.payouts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{p.jobTitle}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatINR(p.baseAmountMinor)} base
                      {p.bonusAmountMinor > 0 ? ` + ${formatINR(p.bonusAmountMinor)} bonus` : ""} &bull;{" "}
                      {p.gatewayRef ?? `Queued for ${p.upiId}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-extrabold text-slate-900">
                      {formatINR(p.amountMinor)}
                    </span>
                    <StatusBadge status={p.status} />
                    {p.status === "QUEUED" && (
                      <button
                        onClick={() => settlePayout(p.id)}
                        disabled={settlingId === p.id}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {settlingId === p.id ? "Paying..." : "Withdraw UPI"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Immutable Ledger Feed */}
        <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Double-Entry Ledger Entries</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3 font-bold">Time</th>
                  <th className="px-6 py-3 font-bold">Account</th>
                  <th className="px-6 py-3 font-bold">Description</th>
                  <th className="px-6 py-3 font-bold text-right">Direction</th>
                  <th className="px-6 py-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(data?.ledgerEntries ?? []).map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 text-slate-500 whitespace-nowrap">{formatShortDate(e.createdAt)}</td>
                    <td className="px-6 py-3 font-mono text-[11px] text-slate-700">{e.accountId}</td>
                    <td className="px-6 py-3 text-slate-700">{e.description}</td>
                    <td className="px-6 py-3 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold ${
                          e.direction === "CREDIT"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {e.direction}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900">
                      {formatINR(e.amountMinor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
