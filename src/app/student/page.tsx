"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  MessageSquare,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { JobChatDrawer } from "@/components/JobChatDrawer";
import { formatINR, formatShortDate } from "@/lib/format-client";

interface FeedJob {
  id: string;
  title: string;
  description: string;
  category: string;
  jobType: "QUICK_GIG" | "PROJECT";
  workMode: "ONSITE" | "REMOTE" | "HYBRID";
  location: { lat: number; lng: number; label: string };
  payModel: "HOURLY" | "FIXED" | "MILESTONE";
  payAmountMinor: number;
  bonusBudgetMinor: number;
  durationLabel: string;
  requiredSkills: string[];
  status: string;
  companyName: string;
  companyType: string;
  companyVerified: boolean;
  companyRating: number;
  shifts: Array<{
    id: string;
    label: string;
    startsAt: string;
    endsAt: string;
    capacity: number;
    filledCount: number;
  }>;
  match: {
    score: number;
    scheduleFit: number;
    proximityScore: number;
    skillScore: number;
    compensationScore: number;
    reliabilityScore: number;
    distanceKm: number | null;
    matchedSkills: string[];
    reasons: string[];
    hasScheduleConflict: boolean;
  };
  myApplication: { id: string; status: string } | null;
}

export default function StudentFeedPage() {
  const [jobs, setJobs] = useState<FeedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [selectedJob, setSelectedJob] = useState<FeedJob | null>(null);
  const [applying, setApplying] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [chatJob, setChatJob] = useState<{ id: string; title: string } | null>(null);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set("type", typeFilter);
      if (modeFilter) params.set("mode", modeFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/v1/feed/recommended?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setJobs(data.jobs ?? []);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, modeFilter, search]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  async function handleApply(job: FeedJob) {
    const shift = job.shifts[0];
    if (!shift || applying) return;
    setApplying(true);
    try {
      const res = await fetch(`/api/v1/shifts/${shift.id}/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `ui_${shift.id}_${Date.now()}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok) {
        setToast({
          msg:
            data.application.status === "ACCEPTED"
              ? `Instant confirmed! Check "My Gigs & QR" for shift details.`
              : data.application.status === "WAITLISTED"
              ? `Shift is full — added to waitlist (#${data.application.waitlistPosition}).`
              : `Application submitted to ${job.companyName}.`,
          ok: true,
        });
        setSelectedJob(null);
        await fetchFeed();
      } else {
        setToast({ msg: data.error?.message ?? "Could not apply.", ok: false });
      }
    } finally {
      setApplying(false);
      setTimeout(() => setToast(null), 4500);
    }
  }

  return (
    <PortalShell role="STUDENT">
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Job Matching
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Recommended for your schedule
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Ranked by schedule fit (35%), proximity (25%), skills (20%), pay (10%), and reliability (10%).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl self-start">
            <ShieldCheck className="h-4 w-4" />
            All listed payouts are escrow-funded
          </div>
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

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-card sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills, event staffing, Figma, Koramangala..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { value: "", label: "All Types" },
              { value: "QUICK_GIG", label: "Quick Gigs" },
              { value: "PROJECT", label: "1–4 Wk Projects" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setTypeFilter(opt.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  typeFilter === opt.value
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="">Any Mode</option>
              <option value="ONSITE">On-site</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
        </div>

        {/* Feed Cards */}
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-56 rounded-2xl border bg-white p-6 animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-2xl border bg-white p-12 text-center">
            <p className="text-base font-bold text-slate-900">No matching jobs found</p>
            <p className="mt-1 text-sm text-slate-500">Try clearing your search or filter pills.</p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((job) => {
              const shift = job.shifts[0];
              const spotsLeft = shift ? Math.max(0, shift.capacity - shift.filledCount) : 0;
              return (
                <div
                  key={job.id}
                  className="flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-card hover:shadow-card-hover transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            job.jobType === "QUICK_GIG"
                              ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                              : "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
                          }`}
                        >
                          {job.jobType === "QUICK_GIG" ? "Quick Gig" : "1–4 Week Project"}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {job.workMode}
                        </span>
                        {job.myApplication && <StatusBadge status={job.myApplication.status} />}
                      </div>

                      <div
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-center ring-1 ring-inset ${
                          job.match.score >= 85
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : job.match.score >= 70
                            ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                            : "bg-amber-50 text-amber-800 ring-amber-200"
                        }`}
                      >
                        <p className="text-sm font-extrabold leading-none">{job.match.score}%</p>
                        <p className="text-[9px] font-bold uppercase mt-0.5">Match</p>
                      </div>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900 leading-snug">
                      {job.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {job.companyName} &bull; {job.category}
                      {job.companyVerified ? " &bull; Verified" : ""}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.match.reasons.slice(0, 3).map((reason) => (
                        <span
                          key={reason}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            reason.toLowerCase().includes("clash")
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              reason.toLowerCase().includes("clash") ? "text-rose-500" : "text-emerald-500"
                            }`}
                          />
                          {reason}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location.label}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {job.durationLabel}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
                    <div>
                      <p className="text-xl font-extrabold text-slate-900">
                        {formatINR(job.payAmountMinor)}
                        {job.payModel === "HOURLY" ? (
                          <span className="text-xs font-semibold text-slate-500">/hr</span>
                        ) : null}
                      </p>
                      <p className="text-[11px] font-semibold text-amber-600">
                        {job.bonusBudgetMinor > 0
                          ? `Up to +${formatINR(job.bonusBudgetMinor)} bonus`
                          : `${spotsLeft} spot${spotsLeft === 1 ? "" : "s"} left`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setChatJob({ id: job.id, title: job.title })}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border bg-white text-slate-600 hover:bg-slate-50"
                        title="Ask organizer"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600 transition"
                      >
                        {job.myApplication ? "View Details" : spotsLeft > 0 ? "Review & Apply" : "Join Waitlist"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Job Detail & Match Breakdown Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedJob.status} />
                  <span className="text-xs font-semibold text-slate-500">
                    {selectedJob.companyName} &bull; ★ {selectedJob.companyRating}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{selectedJob.title}</h2>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{selectedJob.description}</p>

            {/* Score Breakdown */}
            <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Smart Match Breakdown
                </span>
                <span className="text-lg font-extrabold text-indigo-700">
                  {selectedJob.match.score}/100
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                {[
                  { label: "Schedule", val: `${selectedJob.match.scheduleFit}/35` },
                  { label: "Proximity", val: `${selectedJob.match.proximityScore}/25` },
                  { label: "Skills", val: `${selectedJob.match.skillScore}/20` },
                  { label: "Pay Fit", val: `${selectedJob.match.compensationScore}/10` },
                  { label: "Reliability", val: `${selectedJob.match.reliabilityScore}/10` },
                ].map((b) => (
                  <div key={b.label} className="rounded-xl bg-white p-2.5 shadow-sm">
                    <p className="text-[10px] font-semibold text-slate-500">{b.label}</p>
                    <p className="text-sm font-extrabold text-slate-900">{b.val}</p>
                  </div>
                ))}
              </div>
            </div>

            {selectedJob.shifts[0] && (
              <div className="mt-5 rounded-2xl border bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-900">{selectedJob.shifts[0].label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatShortDate(selectedJob.shifts[0].startsAt)} &mdash;{" "}
                    {selectedJob.durationLabel}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedJob.location.label}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-slate-900">
                    {formatINR(selectedJob.payAmountMinor)}
                    {selectedJob.payModel === "HOURLY" ? "/hr" : ""}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    {selectedJob.shifts[0].filledCount}/{selectedJob.shifts[0].capacity} spots filled
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-1.5">
              {selectedJob.requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {sk}
                </span>
              ))}
            </div>

            <div className="mt-7 flex items-center justify-end gap-3 border-t pt-5">
              <button
                onClick={() => setSelectedJob(null)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              {selectedJob.myApplication ? (
                <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  Already {selectedJob.myApplication.status.toLowerCase()}
                </span>
              ) : (
                <button
                  onClick={() => handleApply(selectedJob)}
                  disabled={applying}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {applying
                    ? "Booking..."
                    : selectedJob.match.score >= 70 && !selectedJob.match.hasScheduleConflict
                    ? "Instant Confirm Spot"
                    : "Submit Application"}
                </button>
              )}
            </div>
          </div>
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
