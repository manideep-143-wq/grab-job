"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, ExternalLink, RotateCcw, AlertTriangle } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR, formatShortDate } from "@/lib/format-client";

interface SubmissionItem {
  id: string;
  jobTitle: string;
  jobType: string;
  studentName: string;
  studentCollege: string;
  studentRating: number;
  baseAmountMinor: number;
  bonusBudgetMinor: number;
  platformFeeBps: number;
  deliverableUrls: string[];
  notes: string;
  checkInDistanceM?: number;
  status: string;
  updatedAt: string;
  verification: {
    approvedAmountMinor: number;
    bonusAmountMinor: number;
    reason: string;
  } | null;
}

export default function VerifierReviewsPage() {
  const [items, setItems] = useState<SubmissionItem[]>([]);
  const [bonusMap, setBonusMap] = useState<Record<string, number>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/v1/verifier/queue", { cache: "no-store" });
    const data = await res.json();
    setItems(data.submissions ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(
    sub: SubmissionItem,
    decision: "APPROVED" | "REVISION_REQUESTED" | "REJECTED"
  ) {
    setBusyId(sub.id);
    try {
      const res = await fetch(`/api/v1/submissions/${sub.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          bonusRupees: bonusMap[sub.id] ?? 0,
          reason: noteMap[sub.id] ?? "",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(
          decision === "APPROVED"
            ? `Verified! Payout of ${formatINR(data.payout.amountMinor)} queued in double-entry ledger.`
            : decision === "REVISION_REQUESTED"
            ? "Revision requested — student notified."
            : "Escalated to Admin dispute queue; escrow locked."
        );
        await load();
        setTimeout(() => setToast(null), 5000);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PortalShell role="VERIFIER">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Verify Work &amp; Award Bonuses
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Approving completion atomically releases escrow into the student&apos;s payable ledger account + queues UPI payout.
          </p>
        </div>

        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            {toast}
          </div>
        )}

        <div className="space-y-4">
          {items.map((sub) => {
            const maxBonusRupees = Math.round(sub.bonusBudgetMinor / 100);
            const selectedBonus = bonusMap[sub.id] ?? 0;
            const isPending = sub.status === "PENDING_VERIFICATION" || sub.status === "CHECKED_IN";

            return (
              <div key={sub.id} className="rounded-2xl border bg-white p-6 shadow-card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={sub.status} />
                      <span className="text-xs font-semibold text-slate-500">
                        {formatShortDate(sub.updatedAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">{sub.jobTitle}</h2>
                    <p className="text-xs text-slate-600">
                      <span className="font-bold">{sub.studentName}</span> &bull; {sub.studentCollege} &bull; ★{" "}
                      {sub.studentRating}
                      {sub.checkInDistanceM !== undefined
                        ? ` &bull; Verified ${sub.checkInDistanceM}m at venue`
                        : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Base Payout</p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatINR(sub.baseAmountMinor)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
                  <p>{sub.notes}</p>
                  {sub.deliverableUrls.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sub.deliverableUrls.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 ring-1 ring-slate-200 hover:bg-indigo-50"
                        >
                          Open Deliverable <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {sub.verification ? (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900">
                    <strong>Approved:</strong> {formatINR(sub.verification.approvedAmountMinor)} base
                    {sub.verification.bonusAmountMinor > 0
                      ? ` + ${formatINR(sub.verification.bonusAmountMinor)} bonus`
                      : ""}{" "}
                    &mdash; {sub.verification.reason}
                  </div>
                ) : isPending ? (
                  <div className="space-y-4 border-t pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {maxBonusRupees > 0 && (
                        <div>
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <Award className="h-3.5 w-3.5" />
                              Performance Bonus
                            </span>
                            <span className="text-amber-700">
                              +₹{selectedBonus} / ₹{maxBonusRupees} max
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={maxBonusRupees}
                            step={50}
                            value={selectedBonus}
                            onChange={(e) =>
                              setBonusMap((m) => ({ ...m, [sub.id]: Number(e.target.value) }))
                            }
                            className="mt-2 w-full accent-amber-500"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-xs font-bold text-slate-600">Review Note</label>
                        <input
                          value={noteMap[sub.id] ?? ""}
                          onChange={(e) => setNoteMap((m) => ({ ...m, [sub.id]: e.target.value }))}
                          placeholder="Great energy, punctual, crisp edits..."
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={busyId === sub.id}
                        onClick={() => decide(sub, "APPROVED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve &amp; Release {formatINR(sub.baseAmountMinor + selectedBonus * 100)}
                      </button>
                      <button
                        disabled={busyId === sub.id}
                        onClick={() => decide(sub, "REVISION_REQUESTED")}
                        className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Request Revision
                      </button>
                      <button
                        disabled={busyId === sub.id}
                        onClick={() => decide(sub, "REJECTED")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Reject &amp; Open Dispute
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </PortalShell>
  );
}
