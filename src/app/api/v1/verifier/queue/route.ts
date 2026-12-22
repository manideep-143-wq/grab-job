import { NextResponse } from "next/server";
import { getDb } from "@/server/store/demo-store";

export async function GET() {
  const db = getDb();

  const shifts = db.jobs
    .filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS")
    .flatMap((job) =>
      job.shifts.map((shift) => {
        const company = db.companies.find((c) => c.id === job.companyId);
        const roster = db.applications
          .filter((a) => a.shiftId === shift.id && ["ACCEPTED", "CHECKED_IN", "SUBMITTED", "VERIFIED", "PAID"].includes(a.status))
          .map((a) => {
            const student = db.users.find((u) => u.id === a.studentId);
            const sub = db.workSubmissions.find((s) => s.applicationId === a.id) ?? null;
            return {
              applicationId: a.id,
              studentId: a.studentId,
              studentName: student?.name ?? "Student",
              initials: student?.avatarInitials ?? "ST",
              status: a.status,
              checkInAt: sub?.checkInAt ?? null,
              checkInDistanceM: sub?.checkInDistanceM ?? null,
            };
          });
        return {
          shiftId: shift.id,
          jobId: job.id,
          jobTitle: job.title,
          jobType: job.jobType,
          workMode: job.workMode,
          companyName: company?.name ?? "Partner",
          label: shift.label,
          locationLabel: job.location.label,
          startsAt: shift.startsAt,
          endsAt: shift.endsAt,
          capacity: shift.capacity,
          filledCount: shift.filledCount,
          roster,
        };
      })
    );

  const submissions = db.workSubmissions.map((sub) => {
    const job = db.jobs.find((j) => j.id === sub.jobId);
    const shift = job?.shifts.find((s) => s.id === sub.shiftId);
    const student = db.users.find((u) => u.id === sub.studentId);
    const profile = db.studentProfiles.find((p) => p.userId === sub.studentId);
    const verification = db.verifications.find((v) => v.submissionId === sub.id) ?? null;
    const hrs = shift ? Math.max(1, shift.endHour - shift.startHour) : 1;
    const baseAmountMinor = job
      ? job.payModel === "HOURLY"
        ? job.payAmountMinor * hrs
        : job.payAmountMinor
      : 0;

    return {
      ...sub,
      jobTitle: job?.title ?? "Job",
      jobType: job?.jobType ?? "QUICK_GIG",
      workMode: job?.workMode ?? "ONSITE",
      payModel: job?.payModel ?? "FIXED",
      baseAmountMinor,
      bonusBudgetMinor: job?.bonusBudgetMinor ?? 0,
      platformFeeBps: job?.platformFeeBps ?? 1000,
      studentName: student?.name ?? "Student",
      studentCollege: profile?.collegeName ?? "",
      studentRating: profile?.avgRating ?? 4.8,
      verification,
    };
  });

  return NextResponse.json({ shifts, submissions });
}
