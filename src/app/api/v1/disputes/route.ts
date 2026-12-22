import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { createDisputeSchema } from "@/server/core/schemas";
import { getDb, pushAudit, saveDb } from "@/server/store/demo-store";

export async function GET() {
  const db = getDb();
  const disputes = db.disputes.map((d) => {
    const job = db.jobs.find((j) => j.id === d.jobId);
    const raiser = db.users.find((u) => u.id === d.raisedById);
    const sub = db.workSubmissions.find((s) => s.id === d.submissionId);
    return {
      ...d,
      jobTitle: job?.title ?? "Job",
      raisedByName: raiser?.name ?? "User",
      raisedByRole: raiser?.role ?? "STUDENT",
      submissionNotes: sub?.notes ?? "",
      deliverableUrls: sub?.deliverableUrls ?? [],
    };
  });
  return NextResponse.json({ disputes });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();
  const raw = await req.json();
  const parsed = createDisputeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid dispute." } },
      { status: 400 }
    );
  }

  const sub = db.workSubmissions.find((s) => s.id === parsed.data.submissionId);
  if (!sub) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }

  const app = db.applications.find((a) => a.id === sub.applicationId);
  const dispute = {
    id: genId("dsp"),
    jobId: sub.jobId,
    applicationId: sub.applicationId,
    submissionId: sub.id,
    raisedById: user.id,
    reason: parsed.data.reason,
    status: "OPEN" as const,
    createdAt: new Date().toISOString(),
  };

  sub.status = "DISPUTED";
  if (app) app.status = "DISPUTED";
  db.disputes.unshift(dispute);

  pushAudit(db, user.id, "DISPUTE_OPENED", "DISPUTE", dispute.id, parsed.data.reason);
  saveDb(db);
  return NextResponse.json({ dispute }, { status: 201 });
}
