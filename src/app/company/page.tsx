"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Check, PlusCircle, ShieldCheck, Users, X, MessageSquare } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { JobChatDrawer } from "@/components/JobChatDrawer";
import { formatINR } from "@/lib/format-client";

interface CompanyJob {
  id: string;
  title: string;
  companyName: string;
  jobType: "QUICK_GIG" | "PROJECT";
  workMode: string;
  status: string;
  durationLabel: string;
  payAmountMinor: number;
  payModel: string;
  bonusBudgetMinor: number;
  escrowBalanceMinor: number;
  escrowFundedMinor: number;
  shifts: Array<{ id: string; label: string; capacity: number; filledCount: number }>;
  applications: Array<{
    id: string;
    studentName: string;
    studentCollege: string;
    studentRating: number;
    studentVerified: boolean;
    matchScore: number;
    status: string;
  }>;
}

export default function CompanyDashboardPage() {
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatJob, setChatJob] = useState<{ id: string; title: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/jobs", { cache: "no-store" });
      const data = await res.json();
      setJobs(data.jobs ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateApplicant(appId: string, status: "ACCEPTED" | "SHORTLISTED" | "REJECTED") {
    await fetch(`/api/v1/applications/${appId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  const totalEscrowLocked = jobs.reduce((sum, j) => sum + Math.max(0, j.escrowBalanceMinor), 0);
  const totalApplicants = jobs.reduce((sum, j) => sum + j.applications.length, 0);
  const pendingReview = jobs.reduce(
    (sum, j) => sum + j.applications.filter((a) => a.status === "APPLIED").length,
    0
  );

  return (
    <PortalShell role="COMPANY">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Company &amp; Organizer Hub
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage escrow-funded shifts, shortlist top-matched students, and monitor fill rates.
            </p>
          </div>
          <Link
            href="/company/post"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-600 transition"
          >
            <PlusCircle className="h-4 w-4" />
            Post New Job / Gig
          </Link>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Active Jobs
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {jobs.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS").length}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Locked in Escrow
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">
              {formatINR(totalEscrowLocked)}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="h-4 w-4 text-amber-500" />
              Applicants ({pendingReview} pending)
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{totalApplicants}</p>
          </div>
        </div>

        {/* Job Cards */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 rounded-2xl border bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {jobs.map((job) => {
              const shift = job.shifts[0];
              return (
                <div key={job.id} className="rounded-2xl border bg-white shadow-card overflow-hidden">
                  <div className="flex flex-wrap items-start justify-between gap-4 p-6 border-b bg-slate-50/50">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={job.status} />
                        <span className="text-xs font-semibold text-slate-500">
                          {job.jobType === "QUICK_GIG" ? "Quick Gig" : "1–4 Week Project"} &bull;{" "}
                          {job.durationLabel}
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg font-bold text-slate-900">{job.title}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pay: {formatINR(job.payAmountMinor)}
                        {job.payModel === "HOURLY" ? "/hr" : ""} &bull; Bonus pool:{" "}
                        {formatINR(job.bonusBudgetMinor)}/student &bull; Escrow remaining:{" "}
                        <span className="font-bold text-emerald-700">
                          {formatINR(Math.max(0, job.escrowBalanceMinor))}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {shift && (
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-900">
                            {shift.filledCount}/{shift.capacity} Filled
                          </p>
                          <div className="mt-1 h-2 w-28 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{
                                width: `${Math.min(100, (shift.filledCount / Math.max(shift.capacity, 1)) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <button
                        onClick={() => setChatJob({ id: job.id, title: job.title })}
                        className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Crew Chat
                      </button>
                    </div>
                  </div>

                  {/* Applicants */}
                  <div className="divide-y">
                    {job.applications.length === 0 ? (
                      <p className="px-6 py-4 text-xs text-slate-400">
                        Waiting for matched students to apply...
                      </p>
                    ) : (
                      job.applications.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {a.studentName}{" "}
                              <span className="ml-1.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                {a.matchScore}% match
                              </span>
                            </p>
                            <p className="text-xs text-slate-500">
                              {a.studentCollege} &bull; ★ {a.studentRating}
                              {a.studentVerified ? " &bull; ID Verified" : ""}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <StatusBadge status={a.status} />
                            {["APPLIED", "SHORTLISTED", "WAITLISTED"].includes(a.status) && (
                              <>
                                <button
                                  onClick={() => updateApplicant(a.id, "ACCEPTED")}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Accept
                                </button>
                                <button
                                  onClick={() => updateApplicant(a.id, "REJECTED")}
                                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Decline
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <JobChatDrawer
        jobId={chatJob?.id ?? null}
        jobTitle={chatJob?.title ?? ""}
        open={Boolean(chatJob)}
        onClose={() => setChatJob(null)}
      />
    </PortalShell>
  );
}
