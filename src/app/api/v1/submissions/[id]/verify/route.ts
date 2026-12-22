import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId, formatINR } from "@/server/core/format";
import { postBalancedJournal } from "@/server/core/ledger";
import { verifySubmissionSchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  if (user.role !== "VERIFIER" && user.role !== "COMPANY" && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to Team Lead (Verifier), Company, or Admin to verify work." } },
      { status: 403 }
    );
  }

  const sub = db.workSubmissions.find((s) => s.id === id);
  if (!sub) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }

  const app = db.applications.find((a) => a.id === sub.applicationId);
  const job = db.jobs.find((j) => j.id === sub.jobId);
  const shift = job?.shifts.find((s) => s.id === sub.shiftId);
  if (!app || !job || !shift) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Linked job record missing." } }, { status: 404 });
  }

  const raw = await req.json();
  const parsed = verifySubmissionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid review input." } },
      { status: 400 }
    );
  }

  const { decision, bonusRupees, reason } = parsed.data;
  const existingVerification = db.verifications.find((v) => v.submissionId === sub.id && v.decision === "APPROVED");
  if (existingVerification) {
    return NextResponse.json(
      { error: { code: "ALREADY_VERIFIED", message: "This submission has already been approved and settled." } },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();

  if (decision === "REVISION_REQUESTED") {
    sub.status = "REVISION_REQUESTED";
    sub.updatedAt = now;
    app.status = "REVISION_REQUESTED";
    pushNotification(db, sub.studentId, `Revision requested: ${job.title}`, reason || "Please update and resubmit.", "VERIFICATION");
    pushAudit(db, user.id, "REVISION_REQUESTED", "SUBMISSION", sub.id, reason || "Requested edits");
    saveDb(db);
    return NextResponse.json({ submission: sub });
  }

  if (decision === "REJECTED") {
    sub.status = "DISPUTED";
    sub.updatedAt = now;
    app.status = "DISPUTED";
    const dispute = {
      id: genId("dsp"),
      jobId: job.id,
      applicationId: app.id,
      submissionId: sub.id,
      raisedById: user.id,
      reason: reason || "Verifier rejected submission; escalated to Admin dispute review.",
      status: "OPEN" as const,
      createdAt: now,
    };
    db.disputes.unshift(dispute);
    pushNotification(db, sub.studentId, `Submission flagged: ${job.title}`, "Escrow is locked until Admin reviews.", "DISPUTE");
    pushAudit(db, user.id, "SUBMISSION_REJECTED_DISPUTED", "DISPUTE", dispute.id, dispute.reason);
    saveDb(db);
    return NextResponse.json({ submission: sub, dispute });
  }

  // APPROVED -> Calculate base + bonus + fee, commit balanced double-entry journal & queue payout
  const shiftHours = Math.max(1, shift.endHour - shift.startHour);
  const baseAmountMinor =
    job.payModel === "HOURLY" ? job.payAmountMinor * shiftHours : job.payAmountMinor;
  const bonusAmountMinor = Math.min(Math.round(bonusRupees * 100), job.bonusBudgetMinor);
  const platformFeeMinor = Math.round((baseAmountMinor * job.platformFeeBps) / 10000);
  const studentTotalMinor = baseAmountMinor + bonusAmountMinor;
  const escrowReleaseMinor = studentTotalMinor + platformFeeMinor;
  const unspentBonusMinor = Math.max(0, job.bonusBudgetMinor - bonusAmountMinor);

  const verificationId = genId("ver");
  const verification = {
    id: verificationId,
    submissionId: sub.id,
    applicationId: app.id,
    verifierId: user.id,
    decision: "APPROVED" as const,
    approvedAmountMinor: baseAmountMinor,
    bonusAmountMinor,
    reason: reason || "Verified and approved by Team Lead.",
    verifiedAt: now,
  };
  db.verifications.unshift(verification);

  // Double-entry ledger settlement
  postBalancedJournal(db, {
    referenceType: "JOB_SETTLEMENT",
    referenceId: verificationId,
    description: `Settled ${job.title} (${formatINR(baseAmountMinor)} base + ${formatINR(bonusAmountMinor)} bonus + ${formatINR(platformFeeMinor)} fee)`,
    lines: [
      { accountId: `JOB_ESCROW:${job.id}`, direction: "DEBIT", amountMinor: escrowReleaseMinor },
      { accountId: `STUDENT_PAYABLE:${sub.studentId}`, direction: "CREDIT", amountMinor: studentTotalMinor },
      { accountId: "PLATFORM_REVENUE_FEES", direction: "CREDIT", amountMinor: platformFeeMinor },
    ],
  });

  if (unspentBonusMinor > 0) {
    postBalancedJournal(db, {
      referenceType: "BONUS_REFUND",
      referenceId: job.id,
      description: `Unspent ${formatINR(unspentBonusMinor)} bonus returned to company wallet`,
      lines: [
        { accountId: `JOB_ESCROW:${job.id}`, direction: "DEBIT", amountMinor: unspentBonusMinor },
        { accountId: `COMPANY_WALLET:${job.companyId}`, direction: "CREDIT", amountMinor: unspentBonusMinor },
      ],
    });
  }

  const studentProfile = db.studentProfiles.find((p) => p.userId === sub.studentId);
  const payoutId = genId("pay");
  const payout = {
    id: payoutId,
    verificationId,
    applicationId: app.id,
    jobId: job.id,
    studentId: sub.studentId,
    baseAmountMinor,
    bonusAmountMinor,
    amountMinor: studentTotalMinor,
    platformFeeMinor,
    upiId: studentProfile?.upiId ?? "student@okaxis",
    idempotencyKey: `idem_payout_${verificationId}`,
    status: "QUEUED" as const,
    createdAt: now,
  };
  db.payouts.unshift(payout);

  sub.status = "APPROVED";
  sub.updatedAt = now;
  app.status = "VERIFIED";

  if (studentProfile) {
    studentProfile.completedGigs += 1;
    studentProfile.reliabilityScore = Math.min(100, studentProfile.reliabilityScore + 1);
  }

  pushNotification(
    db,
    sub.studentId,
    `Work verified! ${formatINR(studentTotalMinor)} queued`,
    bonusAmountMinor > 0
      ? `Includes ${formatINR(bonusAmountMinor)} performance bonus! Settle payout anytime from Wallet.`
      : `Approved for "${job.title}".`,
    "PAYOUT"
  );

  pushAudit(
    db,
    user.id,
    "SUBMISSION_VERIFIED",
    "PAYOUT",
    payoutId,
    `Approved ${formatINR(baseAmountMinor)} + ${formatINR(bonusAmountMinor)} bonus for "${job.title}"`
  );

  saveDb(db);
  return NextResponse.json({ verification, payout });
}
