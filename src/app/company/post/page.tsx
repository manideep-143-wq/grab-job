"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Sparkles } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";

const SKILL_OPTIONS = [
  "Event Staffing",
  "Hospitality",
  "Registration Desk",
  "Video Editing",
  "Cinematography",
  "Photography",
  "Figma",
  "UI Design",
  "Data Entry",
  "Social Media",
  "Customer Support",
];

export default function PostJobPage() {
  const router = useRouter();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Event Staffing");
  const [jobType, setJobType] = useState<"QUICK_GIG" | "PROJECT">("QUICK_GIG");
  const [workMode, setWorkMode] = useState<"ONSITE" | "REMOTE" | "HYBRID">("ONSITE");
  const [locationLabel, setLocationLabel] = useState("Indiranagar, Bengaluru");
  const [payModel, setPayModel] = useState<"FIXED" | "HOURLY" | "MILESTONE">("FIXED");
  const [payAmountRupees, setPayAmountRupees] = useState(1500);
  const [bonusBudgetRupees, setBonusBudgetRupees] = useState(300);
  const [durationLabel, setDurationLabel] = useState("6 hours");
  const [shiftLabel, setShiftLabel] = useState("Evening Crew Shift");
  const [shiftDate, setShiftDate] = useState(tomorrow);
  const [startHour, setStartHour] = useState(16);
  const [endHour, setEndHour] = useState(22);
  const [capacity, setCapacity] = useState(2);
  const [requiredSkills, setRequiredSkills] = useState<string[]>(["Event Staffing", "Hospitality"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shiftHours = Math.max(1, endHour - startHour);
  const basePerStudent = payModel === "HOURLY" ? payAmountRupees * shiftHours : payAmountRupees;
  const feePerStudent = Math.round(basePerStudent * 0.1);
  const totalEscrow = capacity * (basePerStudent + bonusBudgetRupees + feePerStudent);

  function toggleSkill(s: string) {
    setRequiredSkills((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (requiredSkills.length === 0) {
      setError("Select at least one required skill.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          jobType,
          workMode,
          locationLabel,
          lat: workMode === "REMOTE" ? 12.9352 : 12.9719,
          lng: workMode === "REMOTE" ? 77.6245 : 77.6412,
          payModel,
          payAmountRupees,
          bonusBudgetRupees,
          durationLabel,
          requiredSkills,
          shiftLabel,
          shiftDate,
          startHour,
          endHour,
          capacity,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/company");
        router.refresh();
      } else {
        setError(data.error?.message ?? "Could not publish job.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalShell role="COMPANY">
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Post a Gig or Project
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Escrow is automatically funded in the double-entry ledger upon publish so students can confirm immediately.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border bg-white p-6 shadow-card space-y-5">
            <div>
              <label className="text-xs font-bold text-slate-700">Role Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={4}
                placeholder="e.g., Startup Demo Day — Stage & Registration Crew"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value as "QUICK_GIG" | "PROJECT")}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white outline-none"
                >
                  <option value="QUICK_GIG">Quick Gig (Hours)</option>
                  <option value="PROJECT">Project (1–4 Wks)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Work Mode</label>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as "ONSITE" | "REMOTE" | "HYBRID")}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white outline-none"
                >
                  <option value="ONSITE">On-site</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Category</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Description &amp; Expectations</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                minLength={15}
                rows={4}
                placeholder="Outline tasks, dress code or deliverables, and what earns a performance bonus..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Location / Venue</label>
                <input
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Duration Label</label>
                <input
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  required
                  placeholder="6 hours or 2 weeks"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Pay Model</label>
                <select
                  value={payModel}
                  onChange={(e) => setPayModel(e.target.value as "FIXED" | "HOURLY" | "MILESTONE")}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white outline-none"
                >
                  <option value="FIXED">Fixed</option>
                  <option value="HOURLY">Hourly</option>
                  <option value="MILESTONE">Milestone</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Base Pay (₹)</label>
                <input
                  type="number"
                  min={100}
                  value={payAmountRupees}
                  onChange={(e) => setPayAmountRupees(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Bonus Pool / Student (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bonusBudgetRupees}
                  onChange={(e) => setBonusBudgetRupees(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">Shift / Cohort Label</label>
                <input
                  value={shiftLabel}
                  onChange={(e) => setShiftLabel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Date</label>
                <input
                  type="date"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Students Needed</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Start Hour (0–23)</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={startHour}
                  onChange={(e) => setStartHour(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">End Hour (1–24)</label>
                <input
                  type="number"
                  min={startHour + 1}
                  max={24}
                  value={endHour}
                  onChange={(e) => setEndHour(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Required Skills</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKILL_OPTIONS.map((sk) => {
                  const active = requiredSkills.includes(sk);
                  return (
                    <button
                      type="button"
                      key={sk}
                      onClick={() => toggleSkill(sk)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {sk}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Escrow Calculator Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl border bg-slate-900 p-6 text-white sticky top-24">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                Escrow Summary
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>Base / student</span>
                  <span>₹{basePerStudent.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Bonus pool / student</span>
                  <span>₹{bonusBudgetRupees.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Platform fee (10%)</span>
                  <span>₹{feePerStudent.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Headcount</span>
                  <span>&times; {capacity}</span>
                </div>
                <div className="border-t border-white/15 pt-3 flex justify-between text-lg font-extrabold">
                  <span>Total Escrow</span>
                  <span className="text-emerald-400">₹{totalEscrow.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <p className="mt-4 text-[11px] text-slate-400 leading-relaxed">
                Unspent bonus pool is automatically refunded back to your company wallet when the
                Team Lead closes verification.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-3 text-sm font-bold text-white hover:bg-indigo-400 disabled:opacity-50 transition"
              >
                <Sparkles className="h-4 w-4" />
                {submitting ? "Funding & Publishing..." : "Fund Escrow & Publish"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </PortalShell>
  );
}
