"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Copy, MapPin, RefreshCw, Users } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatShortDate } from "@/lib/format-client";

interface ShiftItem {
  shiftId: string;
  jobId: string;
  jobTitle: string;
  jobType: string;
  workMode: string;
  companyName: string;
  label: string;
  locationLabel: string;
  startsAt: string;
  capacity: number;
  filledCount: number;
  roster: Array<{
    applicationId: string;
    studentName: string;
    initials: string;
    status: string;
    checkInAt: string | null;
    checkInDistanceM: number | null;
  }>;
}

interface QrPayload {
  token: string;
  secondsRemaining: number;
  jobTitle: string;
  shiftLabel: string;
}

export default function VerifierQrPage() {
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [activeShiftId, setActiveShiftId] = useState<string>("");
  const [qr, setQr] = useState<QrPayload | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [copied, setCopied] = useState(false);

  const loadShifts = useCallback(async () => {
    const res = await fetch("/api/v1/verifier/queue", { cache: "no-store" });
    const data = await res.json();
    const list = (data.shifts ?? []) as ShiftItem[];
    setShifts(list);
    setActiveShiftId((prev) => prev || list[0]?.shiftId || "");
  }, []);

  const loadQr = useCallback(async (shiftId: string) => {
    if (!shiftId) return;
    const res = await fetch(`/api/v1/shifts/${shiftId}/qr`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as QrPayload;
      setQr(data);
      setSecondsLeft(data.secondsRemaining);
    }
  }, []);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  useEffect(() => {
    if (!activeShiftId) return;
    loadQr(activeShiftId);
  }, [activeShiftId, loadQr]);

  useEffect(() => {
    if (!activeShiftId) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          loadQr(activeShiftId);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeShiftId, loadQr]);

  const activeShift = shifts.find((s) => s.shiftId === activeShiftId);

  function copyToken() {
    if (!qr) return;
    navigator.clipboard.writeText(qr.token).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <PortalShell role="VERIFIER">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Live Rotating QR &amp; Attendance Roster
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            This HMAC-signed QR rotates every 30 seconds to prevent screenshot sharing and proxy check-ins.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Shift Picker & Roster */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border bg-white p-5 shadow-card space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Select Active Shift
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {shifts.map((s) => (
                  <button
                    key={s.shiftId}
                    onClick={() => setActiveShiftId(s.shiftId)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      s.shiftId === activeShiftId
                        ? "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{s.jobTitle}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{s.label}</p>
                    <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                      {s.filledCount}/{s.capacity} assigned &bull; {s.workMode}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {activeShift && (
              <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
                <div className="flex items-center justify-between border-b px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-600" />
                    <h2 className="text-base font-bold text-slate-900">Shift Crew Roster</h2>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {activeShift.roster.length} students
                  </span>
                </div>
                <div className="divide-y">
                  {activeShift.roster.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-400">No accepted students yet.</p>
                  ) : (
                    activeShift.roster.map((r) => (
                      <div key={r.applicationId} className="flex items-center justify-between px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                            {r.initials}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{r.studentName}</p>
                            <p className="text-xs text-slate-500">
                              {r.checkInAt
                                ? `Checked in ${formatShortDate(r.checkInAt)} (${r.checkInDistanceM ?? 15}m)`
                                : "Awaiting check-in"}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={r.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Live Rotating QR Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border bg-white p-7 shadow-card text-center sticky top-24">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: "6s" }} />
                Rotates in {secondsLeft}s
              </div>

              <h3 className="mt-4 text-base font-extrabold text-slate-900">
                {activeShift?.jobTitle ?? "Select a shift"}
              </h3>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                {activeShift?.locationLabel}
              </p>

              <div className="my-6 inline-flex rounded-3xl border-4 border-slate-900 bg-white p-5 shadow-lg">
                {qr ? (
                  <QRCodeSVG value={qr.token} size={200} level="M" />
                ) : (
                  <div className="h-[200px] w-[200px] bg-slate-100 animate-pulse rounded-xl" />
                )}
              </div>

              {qr && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-100 px-3 py-2.5 font-mono text-xs font-bold text-slate-800 break-all">
                    {qr.token}
                  </div>
                  <button
                    onClick={copyToken}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-emerald-600 transition"
                  >
                    {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied! Paste in Student Check-In" : "Copy Active Token (For Demo Check-In)"}
                  </button>
                </div>
              )}

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-emerald-500 transition-all duration-1000 linear"
                  style={{ width: `${(secondsLeft / 30) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
