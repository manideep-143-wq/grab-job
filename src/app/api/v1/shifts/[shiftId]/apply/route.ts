import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { computeJobMatch } from "@/server/core/matching";
import { applyShiftSchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ shiftId: string }> }
) {
  const { shiftId } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  if (user.role !== "STUDENT") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to Student role to apply for shifts." } },
      { status: 403 }
    );
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = applyShiftSchema.safeParse(body);
  const idempotencyKey =
    req.headers.get("idempotency-key") ??
    (parsed.success ? parsed.data.idempotencyKey : undefined) ??
    `apply:${shiftId}:${user.id}`;

  // Idempotency check
  const existingByKey = db.applications.find((a) => a.idempotencyKey === idempotencyKey);
  if (existingByKey) {
    return NextResponse.json({ application: existingByKey, idempotentReplay: true });
  }

  const job = db.jobs.find((j) => j.shifts.some((s) => s.id === shiftId));
  const shift = job?.shifts.find((s) => s.id === shiftId);
  if (!job || !shift) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Shift not found." } }, { status: 404 });
  }

  const duplicate = db.applications.find(
    (a) => a.shiftId === shiftId && a.studentId === user.id && a.status !== "WITHDRAWN"
  );
  if (duplicate) {
    return NextResponse.json(
      { error: { code: "ALREADY_APPLIED", message: "You already applied to this shift." }, application: duplicate },
      { status: 409 }
    );
  }

  const profile = db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];
  const match = computeJobMatch(job, profile, shift);

  // Atomic capacity check: auto-accept when spot available & match >= 70, else waitlist or applied
  let status: "ACCEPTED" | "APPLIED" | "WAITLISTED" = "APPLIED";
  let waitlistPosition: number | undefined;

  if (shift.filledCount >= shift.capacity) {
    status = "WAITLISTED";
    waitlistPosition =
      db.applications.filter((a) => a.shiftId === shiftId && a.status === "WAITLISTED").length + 1;
  } else if (match.score >= 70 && !match.hasScheduleConflict) {
    status = "ACCEPTED";
    shift.filledCount += 1;
  } else {
    status = "APPLIED";
  }

  const application = {
    id: genId("app"),
    jobId: job.id,
    shiftId,
    studentId: user.id,
    matchScore: match.score,
    status,
    appliedAt: new Date().toISOString(),
    idempotencyKey,
    waitlistPosition,
  };

  db.applications.unshift(application);

  pushNotification(
    db,
    user.id,
    status === "ACCEPTED"
      ? `Shift confirmed: ${job.title}`
      : status === "WAITLISTED"
      ? `Added to waitlist (#${waitlistPosition})`
      : `Application submitted`,
    status === "ACCEPTED"
      ? `Your ${match.score}% match unlocked instant confirmation! Show up on time for QR check-in.`
      : status === "WAITLISTED"
      ? `All spots are currently full. You'll be notified immediately if a slot opens.`
      : `Sent to the organizer for quick review.`,
    "BOOKING"
  );

  const company = db.companies.find((c) => c.id === job.companyId);
  if (company) {
    pushNotification(
      db,
      company.ownerId,
      `New ${status === "ACCEPTED" ? "auto-confirmed" : "applicant"}: ${user.name}`,
      `${match.score}% match for ${job.title}`,
      "BOOKING"
    );
  }

  pushAudit(
    db,
    user.id,
    "SHIFT_APPLIED",
    "APPLICATION",
    application.id,
    `${user.name} applied to "${job.title}" → ${status} (${match.score}% match)`
  );

  saveDb(db);
  return NextResponse.json({ application, match }, { status: 201 });
}
