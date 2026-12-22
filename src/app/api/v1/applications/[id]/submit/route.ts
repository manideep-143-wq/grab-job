import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { submitWorkSchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  const app = db.applications.find((a) => a.id === id);
  if (!app) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Application not found." } }, { status: 404 });
  }
  if (app.studentId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Not authorized." } }, { status: 403 });
  }

  const job = db.jobs.find((j) => j.id === app.jobId);
  if (!job) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Job not found." } }, { status: 404 });
  }

  const raw = await req.json();
  const parsed = submitWorkSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid submission." } },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  let sub = db.workSubmissions.find((s) => s.applicationId === app.id);
  if (!sub) {
    sub = {
      id: genId("sub"),
      applicationId: app.id,
      jobId: job.id,
      shiftId: app.shiftId,
      studentId: app.studentId,
      checkInMethod: job.jobType === "PROJECT" ? "PROJECT_START" : "QR_GEO",
      checkOutAt: now,
      deliverableUrls: parsed.data.deliverableUrls,
      notes: parsed.data.notes,
      status: "PENDING_VERIFICATION",
      updatedAt: now,
    };
    db.workSubmissions.unshift(sub);
  } else {
    sub.checkOutAt = now;
    sub.deliverableUrls = parsed.data.deliverableUrls;
    sub.notes = parsed.data.notes;
    sub.status = "PENDING_VERIFICATION";
    sub.updatedAt = now;
  }

  app.status = "SUBMITTED";

  pushNotification(
    db,
    job.verifierIds[0] ?? "usr_verifier_rohan",
    `Work ready for verification`,
    `${user.name} submitted "${job.title}" for approval.`,
    "VERIFICATION"
  );

  pushAudit(
    db,
    user.id,
    "WORK_SUBMITTED",
    "SUBMISSION",
    sub.id,
    `${user.name} submitted completion proof for "${job.title}"`
  );

  saveDb(db);
  return NextResponse.json({ submission: sub });
}
