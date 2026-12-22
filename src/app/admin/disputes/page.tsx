"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatShortDate } from "@/lib/format-client";

interface DisputeItem {
  id: string;
  jobTitle: string;
  raisedByName: string;
  reason: string;
  status: string;
  resolutionNote?: string;
  createdAt: string;
}

interface AuditItem {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/v1/admin/overview", { cache: "no-store" });
    const data = await res.json();
    setDisputes(data.disputes ?? []);
    setLogs(data.auditLogs ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(
    id: string,
    resolution: "RESOLVED_STUDENT" | "RESOLVED_COMPANY" | "RESOLVED_SPLIT"
  ) {
    await fetch(`/api/v1/disputes/${id}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resolution,
        resolutionNote: notes[id]?.trim() || "Reviewed evidence and resolved per marketplace policy.",
      }),
    });
    await load();
  }

  return (
    <PortalShell role="ADMIN">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Disputes &amp; Immutable Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Frozen escrow stays locked until an Admin posts a balanced resolution journal.
          </p>
        </div>

        {/* Disputes */}
        <div className="space-y-4">
          {disputes.map((d) => (
            <div key={d.id} className="rounded-2xl border bg-white p-6 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                  <h2 className="text-base font-bold text-slate-900">{d.jobTitle}</h2>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <p className="text-xs text-slate-500">
                Raised by <strong>{d.raisedByName}</strong> &bull; {formatShortDate(d.createdAt)}
              </p>
              <p className="rounded-xl bg-rose-50/60 border border-rose-100 p-3.5 text-sm text-slate-800">
                {d.reason}
              </p>

              {d.status === "OPEN" ? (
                <div className="space-y-3 pt-2">
                  <input
                    value={notes[d.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))}
                    placeholder="Admin resolution note..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => resolve(d.id, "RESOLVED_STUDENT")}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Release to Student
                    </button>
                    <button
                      onClick={() => resolve(d.id, "RESOLVED_SPLIT")}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      50 / 50 Split
                    </button>
                    <button
                      onClick={() => resolve(d.id, "RESOLVED_COMPANY")}
                      className="rounded-xl border px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Refund Company
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl">
                  <ShieldCheck className="h-4 w-4" />
                  {d.resolutionNote}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Append-Only Audit Log */}
        <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Append-Only Audit Trail</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3 font-bold">Time</th>
                  <th className="px-6 py-3 font-bold">Actor</th>
                  <th className="px-6 py-3 font-bold">Action</th>
                  <th className="px-6 py-3 font-bold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 text-slate-500 whitespace-nowrap">{formatShortDate(l.createdAt)}</td>
                    <td className="px-6 py-3 font-semibold text-slate-800 whitespace-nowrap">{l.actorName}</td>
                    <td className="px-6 py-3 font-mono text-[11px] text-indigo-700 whitespace-nowrap">{l.action}</td>
                    <td className="px-6 py-3 text-slate-600">{l.summary}</td>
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
