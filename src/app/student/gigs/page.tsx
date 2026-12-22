"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  QrCode,
  Upload,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { JobChatDrawer } from "@/components/JobChatDrawer";
import { formatINR, formatShortDate } from "@/lib/format-client";

interface StudentAppItem {
  id: string;
  jobId: string;
  shiftId: string;
  matchScore: number;
  status: string;
  companyName: string;
  job: {
    id: string;
    title: string;
    jobType: "QUICK_GIG" | "PROJECT";
    workMode: string;
    payAmountMinor: number;
    payModel: string;
    bonusBudgetMinor: number;
    durationLabel: string;
    location: { lat: number; lng: number; label: string };
  };
  shift: {
    id: string;
    label: string;
    startsAt: string;
  };
  submission: {
    id: string;
    checkInAt?: string;
    checkInDistanceM?: number;
    deliverableUrls: string[];
    notes: string;
    status: string;
  } | null;
  verification: {
    approvedAmountMinor: number;
    bonusAmountMinor: number;
    reason: string;
  } | null;
  payout: {
    id: string;
    amountMinor: number;
    status: string;
    gatewayRef?: string;
  } | null;
}

export default function StudentGigsPage() {
  const [apps, setApps] = useState<StudentAppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkInTarget, setCheckInTarget] = useState<StudentAppItem | null>(null);
  const [qrInput, setQrInput] = useState("");
  const [submitTarget, setSubmitTarget] = useState<StudentAppItem | null>(null);
  const [deliverableUrl, setDeliverableUrl] = useState("https://drive.google.com/file/d/demo-deliverable");
  const [notes, setNotes] = useState("");
  const [disputeTarget, setDisputeTarget] = useState<StudentAppItem | null>(null);
  const [disputeReason, setDisputeReason] = useState("");
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [chatJob, setChatJob] = useState<{ id: string; title: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/student/applications", { cache: "no-store" });
      const data = await res.json();
      setApps(data.applications ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCheckIn(e: React.FormEvent) {
    e.preventDefault();
    if (!checkInTarget) return;
    const res = await fetch(`/api/v1/applications/${checkInTarget.id}/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        qrToken: qrInput,
        lat: checkInTarget.job.location.lat,
        lng: checkInTarget.job.location.lng,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setToast({ msg: `Verified check-in! Distance: ${data.distanceM}m from venue.`, ok: true });
      setCheckInTarget(null);
      setQrInput("");
      await load();
    } else {
      setToast({ msg: data.error?.message ?? "Check-in failed.", ok: false });
    }
    setTimeout(() => setToast(null), 5000);
  }

  async function handleSubmitWork(e: React.FormEvent) {
    e.preventDefault();
    if (!submitTarget) return;
    const res = await fetch(`/api/v1/applications/${submitTarget.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deliverableUrls: deliverableUrl.trim() ? [deliverableUrl.trim()] : [],
        notes: notes.trim() || "Completed all assigned tasks.",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setToast({ msg: "Work submitted! Team Lead has been notified for verification.", ok: true });
      setSubmitTarget(null);
      setNotes("");
      await load();
    } else {
      setToast({ msg: data.error?.message ?? "Submission failed.", ok: false });
    }
    setTimeout(() => setToast(null), 5000);
  }

  async function handleRaiseDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputeTarget?.submission) return;
    const res = await fetch("/api/v1/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId: disputeTarget.submission.id,
        reason: disputeReason.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setToast({ msg: "Dispute opened — escrow locked pending Admin review.", ok: true });
      setDisputeTarget(null);
      setDisputeReason("");
      await load();
    } else {
      setToast({ msg: data.error?.message ?? "Could not raise dispute.", ok: false });
    }
    setTimeout(() => setToast(null), 5000);
  }

  return (
    <PortalShell role="STUDENT">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Gigs &amp; Shifts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Check in on-site with your Team Lead&apos;s rotating QR code or submit project deliverables for payout.
          </p>
        </div>

        {toast && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
              toast.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {toast.msg}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl border bg-white animate-pulse" />
            ))}
          </div>
        ) : apps.length === 0 ? (
          <div className="rounded-2xl border bg-white p-12 text-center">
            <p className="text-base font-bold text-slate-900">No gigs booked yet</p>
            <p className="mt-1 text-sm text-slate-500">Head over to Smart Feed to grab your first shift.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {apps.map((app) => (
              <div key={app.id} className="rounded-2xl border bg-white p-5 shadow-card">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={app.status} />
                      <span className="text-xs font-semibold text-slate-500">
                        {app.companyName} &bull; {app.matchScore}% match
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{app.job?.title}</h3>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {app.shift ? formatShortDate(app.shift.startsAt) : app.job?.durationLabel}
                      </span>
                      <span>{app.job?.location.label}</span>
                    </p>

                    {app.submission?.checkInAt && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Checked in via QR + GPS ({app.submission.checkInDistanceM ?? 15}m)
                      </p>
                    )}

                    {app.verification && (
                      <div className="mt-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
                        <p className="font-bold">
                          Verified: {formatINR(app.verification.approvedAmountMinor)} base
                          {app.verification.bonusAmountMinor > 0
                            ? ` + ${formatINR(app.verification.bonusAmountMinor)} bonus`
                            : ""}
                        </p>
                        <p className="mt-0.5 text-emerald-700">{app.verification.reason}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => setChatJob({ id: app.jobId, title: app.job?.title ?? "Job" })}
                      className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Chat
                    </button>

                    {app.status === "ACCEPTED" && app.job?.workMode === "ONSITE" && (
                      <button
                        onClick={() => setCheckInTarget(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR Check-In
                      </button>
                    )}

                    {["ACCEPTED", "CHECKED_IN", "REVISION_REQUESTED"].includes(app.status) && (
                      <button
                        onClick={() => setSubmitTarget(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {app.job?.jobType === "PROJECT" ? "Submit Deliverable" : "Clock Out"}
                      </button>
                    )}

                    {app.status === "SUBMITTED" && app.submission && (
                      <button
                        onClick={() => setDisputeTarget(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Dispute
                      </button>
                    )}

                    {app.payout && (
                      <a
                        href="/student/wallet"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200"
                      >
                        {formatINR(app.payout.amountMinor)} &bull; {app.payout.status}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Check-In Modal */}
      {checkInTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleCheckIn}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Verify Attendance (QR + GPS)</h3>
              <button
                type="button"
                onClick={() => setCheckInTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Open the <strong>Team Lead Portal &rarr; Live QR &amp; Roster</strong>, copy the active
              30-second rotating token (e.g. <code>GJ-...</code>), and paste it below. Your GPS
              must be within 300m of <strong>{checkInTarget.job.location.label}</strong>.
            </p>
            <input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="GJ-XXXX-XXXXXX-XXXXXXXXXXXX"
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 font-mono text-sm uppercase outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Verify &amp; Check In
            </button>
          </form>
        </div>
      )}

      {/* Deliverable / Clock-Out Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleSubmitWork}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {submitTarget.job.jobType === "PROJECT" ? "Submit Project Work" : "Clock Out & Submit"}
              </h3>
              <button
                type="button"
                onClick={() => setSubmitTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Deliverable Link (optional for shifts)</label>
              <input
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                type="url"
                placeholder="https://drive.google.com/..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Summary Notes for Team Lead</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                required
                placeholder="Describe what you completed..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-indigo-600 transition"
            >
              Send for TL Verification
            </button>
          </form>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleRaiseDispute}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Raise Payment / Review Dispute</h3>
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Opening a dispute locks the escrow funds for <strong>{disputeTarget.job.title}</strong> until a Platform Admin reviews both sides.
            </p>
            <textarea
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              rows={3}
              required
              minLength={10}
              placeholder="Explain the issue clearly (min 10 characters)..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700"
            >
              Freeze Escrow &amp; Open Dispute
            </button>
          </form>
        </div>
      )}

      <JobChatDrawer
        jobId={chatJob?.id ?? null}
        jobTitle={chatJob?.title ?? ""}
        open={Boolean(chatJob)}
        onClose={() => setChatJob(null)}
      />
    </PortalShell>
  );
}
