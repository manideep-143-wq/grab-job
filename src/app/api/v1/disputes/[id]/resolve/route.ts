import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { postBalancedJournal } from "@/server/core/ledger";
import { resolveDisputeSchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to Platform Admin to resolve disputes." } },
      { status: 403 }
    );
  }

  const dispute = db.disputes.find((d) => d.id === id);
  if (!dispute) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Dispute not found." } }, { status: 404 });
  }
  if (dispute.status !== "OPEN") {
    return NextResponse.json({ error: { code: "ALREADY_RESOLVED", message: "Dispute already resolved." } }, { status: 409 });
  }

  const raw = await req.json();
  const parsed = resolveDisputeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid resolution." } },
      { status: 400 }
    );
  }

  const job = db.jobs.find((j) => j.id === dispute.jobId);
  const app = db.applications.find((a) => a.id === dispute.applicationId);
  const sub = db.workSubmissions.find((s) => s.id === dispute.submissionId);
  if (!job || !app || !sub) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Linked record missing." } }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { resolution, resolutionNote } = parsed.data;
  dispute.status = resolution;
  dispute.resolutionNote = resolutionNote;
  dispute.resolvedById = user.id;
  dispute.resolvedAt = now;

  const base = job.payAmountMinor;
  if (resolution === "RESOLVED_STUDENT") {
    postBalancedJournal(db, {
      referenceType: "DISPUTE_RESOLUTION",
      referenceId: dispute.id,
      description: `Dispute ${dispute.id} ruled for student`,
      lines: [
        { accountId: `JOB_ESCROW:${job.id}`, direction: "DEBIT", amountMinor: base },
        { accountId: `STUDENT_PAYABLE:${app.studentId}`, direction: "CREDIT", amountMinor: base },
      ],
    });
    const prof = db.studentProfiles.find((p) => p.userId === app.studentId);
    db.payouts.unshift({
      id: genId("pay"),
      verificationId: genId("ver_dsp"),
      applicationId: app.id,
      jobId: job.id,
      studentId: app.studentId,
      baseAmountMinor: base,
      bonusAmountMinor: 0,
      amountMinor: base,
      platformFeeMinor: 0,
      upiId: prof?.upiId ?? "student@okaxis",
      idempotencyKey: `idem_dsp_${dispute.id}`,
      status: "QUEUED",
      createdAt: now,
    });
    sub.status = "APPROVED";
    app.status = "VERIFIED";
  } else if (resolution === "RESOLVED_COMPANY") {
    postBalancedJournal(db, {
      referenceType: "DISPUTE_RESOLUTION",
      referenceId: dispute.id,
      description: `Dispute ${dispute.id} refunded to company wallet`,
      lines: [
        { accountId: `JOB_ESCROW:${job.id}`, direction: "DEBIT", amountMinor: base },
        { accountId: `COMPANY_WALLET:${job.companyId}`, direction: "CREDIT", amountMinor: base },
      ],
    });
    sub.status = "REJECTED";
    app.status = "REJECTED";
  } else {
    const studentShare = Math.round(base / 2);
    const companyShare = base - studentShare;
    postBalancedJournal(db, {
      referenceType: "DISPUTE_RESOLUTION",
      referenceId: dispute.id,
      description: `Dispute ${dispute.id} resolved 50/50 split`,
      lines: [
        { accountId: `JOB_ESCROW:${job.id}`, direction: "DEBIT", amountMinor: base },
        { accountId: `STUDENT_PAYABLE:${app.studentId}`, direction: "CREDIT", amountMinor: studentShare },
        { accountId: `COMPANY_WALLET:${job.companyId}`, direction: "CREDIT", amountMinor: companyShare },
      ],
    });
    const prof = db.studentProfiles.find((p) => p.userId === app.studentId);
    db.payouts.unshift({
      id: genId("pay"),
      verificationId: genId("ver_dsp"),
      applicationId: app.id,
      jobId: job.id,
      studentId: app.studentId,
      baseAmountMinor: studentShare,
      bonusAmountMinor: 0,
      amountMinor: studentShare,
      platformFeeMinor: 0,
      upiId: prof?.upiId ?? "student@okaxis",
      idempotencyKey: `idem_dsp_${dispute.id}`,
      status: "QUEUED",
      createdAt: now,
    });
    sub.status = "APPROVED";
    app.status = "VERIFIED";
  }

  pushNotification(db, app.studentId, `Dispute resolved: ${resolution.replaceAll("_", " ")}`, resolutionNote, "DISPUTE");
  pushAudit(db, user.id, "DISPUTE_RESOLVED", "DISPUTE", dispute.id, `${resolution}: ${resolutionNote}`);
  saveDb(db);
  return NextResponse.json({ dispute });
}
