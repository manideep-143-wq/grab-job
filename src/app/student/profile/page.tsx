"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Save, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { DAY_NAMES, formatHour } from "@/lib/format-client";

const SKILL_BANK = [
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
  "React / Web Dev",
];

interface AvSlot {
  id: string;
  dayOfWeek: number;
  startHour: number;
  endHour: number;
  isBlocked: boolean;
  label?: string;
}

export default function StudentProfilePage() {
  const [collegeName, setCollegeName] = useState("");
  const [degree, setDegree] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [maxRadiusKm, setMaxRadiusKm] = useState(12);
  const [minHourlyRateRupees, setMinHourlyRateRupees] = useState(180);
  const [monthlyIncomeGoalRupees, setMonthlyIncomeGoalRupees] = useState(15000);
  const [upiId, setUpiId] = useState("");
  const [availability, setAvailability] = useState<AvSlot[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reliabilityScore, setReliabilityScore] = useState(96);

  useEffect(() => {
    fetch("/api/v1/student/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const p = d.profile;
        if (!p) return;
        setCollegeName(p.collegeName);
        setDegree(p.degree);
        setSkills(p.skills);
        setMaxRadiusKm(p.maxRadiusKm);
        setMinHourlyRateRupees(Math.round(p.minHourlyRateMinor / 100));
        setMonthlyIncomeGoalRupees(Math.round(p.monthlyIncomeGoalMinor / 100));
        setUpiId(p.upiId);
        setAvailability(p.availability);
        setReliabilityScore(p.reliabilityScore);
      });
  }, []);

  function toggleSkill(skill: string) {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  }

  function toggleSlotBlocked(id: string) {
    setAvailability((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, isBlocked: !s.isBlocked, label: !s.isBlocked ? "Class / Exam" : "Free" }
          : s
      )
    );
  }

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/v1/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collegeName,
          degree,
          skills,
          maxRadiusKm,
          minHourlyRateRupees,
          monthlyIncomeGoalRupees,
          upiId,
          availability,
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3500);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalShell role="STUDENT">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Schedule, Skills &amp; Goals
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Updating these immediately recalculates your Smart Match scores across the feed.
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving..." : saved ? "Saved!" : "Save Preferences"}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Academic & Payout */}
            <div className="rounded-2xl border bg-white p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Profile &amp; Payout Details</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Student ID Verified
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">College / University</label>
                  <input
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Degree / Stream</label>
                  <input
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">UPI ID (Instant Payouts)</label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Max Travel Radius: {maxRadiusKm} km</label>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    value={maxRadiusKm}
                    onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
                    className="mt-3 w-full accent-indigo-600"
                  />
                </div>
              </div>
            </div>

            {/* Skills Picker */}
            <div className="rounded-2xl border bg-white p-6 shadow-card">
              <h2 className="text-base font-bold text-slate-900">Skills &amp; Interests</h2>
              <p className="text-xs text-slate-500 mt-0.5">Select everything you can confidently work on.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SKILL_BANK.map((skill) => {
                  const active = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weekly Schedule Grid */}
            <div className="rounded-2xl border bg-white p-6 shadow-card">
              <h2 className="text-base font-bold text-slate-900">Weekly Availability (Click to Toggle)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Green slots are open for gigs. Rose slots mark lectures/exams and flag schedule clashes automatically.
              </p>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {availability.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => toggleSlotBlocked(slot.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                      slot.isBlocked
                        ? "border-rose-200 bg-rose-50/70 text-rose-800"
                        : "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">
                        {DAY_NAMES[slot.dayOfWeek]} &bull; {formatHour(slot.startHour)} –{" "}
                        {formatHour(slot.endHour)}
                      </p>
                      <p className="text-[11px] opacity-80">{slot.label ?? (slot.isBlocked ? "Blocked" : "Available")}</p>
                    </div>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold">
                      {slot.isBlocked ? "Class/Exam" : "Open"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <div className="space-y-6">
            <div className="rounded-2xl border bg-white p-6 shadow-card space-y-5">
              <h2 className="text-base font-bold text-slate-900">Income Targets</h2>
              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600">Monthly Income Goal</span>
                  <span className="text-indigo-600">₹{monthlyIncomeGoalRupees.toLocaleString("en-IN")}</span>
                </div>
                <input
                  type="range"
                  min={3000}
                  max={50000}
                  step={500}
                  value={monthlyIncomeGoalRupees}
                  onChange={(e) => setMonthlyIncomeGoalRupees(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600">Min Hourly Target</span>
                  <span className="text-indigo-600">₹{minHourlyRateRupees}/hr</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={20}
                  value={minHourlyRateRupees}
                  onChange={(e) => setMinHourlyRateRupees(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="rounded-2xl border bg-slate-900 p-6 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Reliability Score
              </p>
              <p className="mt-2 text-4xl font-extrabold">{reliabilityScore}/100</p>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                High punctuality and clean QR check-ins unlock instant-confirm shifts and direct
                invites from top event organizers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
