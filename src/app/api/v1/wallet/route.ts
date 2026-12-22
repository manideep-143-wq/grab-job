import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { getCreditBalance, getLedgerReconciliation } from "@/server/core/ledger";
import { getDb } from "@/server/store/demo-store";

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();
  const profile = db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];

  const payouts = db.payouts
    .filter((p) => (user.role === "ADMIN" ? true : p.studentId === user.id))
    .map((p) => {
      const job = db.jobs.find((j) => j.id === p.jobId);
      return {
        ...p,
        jobTitle: job?.title ?? "Completed Gig",
      };
    });

  const payableBalanceMinor = getCreditBalance(db, `STUDENT_PAYABLE:${user.id}`);
  const totalEarnedMinor = payouts
    .filter((p) => p.status === "PAID" || p.status === "QUEUED")
    .reduce((sum, p) => sum + p.amountMinor, 0);
  const totalBonusMinor = payouts.reduce((sum, p) => sum + p.bonusAmountMinor, 0);
  const pendingEscrowMinor = db.applications
    .filter((a) => a.studentId === user.id && ["ACCEPTED", "CHECKED_IN", "SUBMITTED", "REVISION_REQUESTED"].includes(a.status))
    .reduce((sum, a) => {
      const job = db.jobs.find((j) => j.id === a.jobId);
      const shift = job?.shifts.find((s) => s.id === a.shiftId);
      if (!job || !shift) return sum;
      const hrs = Math.max(1, shift.endHour - shift.startHour);
      return sum + (job.payModel === "HOURLY" ? job.payAmountMinor * hrs : job.payAmountMinor);
    }, 0);

  const ledgerEntries = db.ledgerEntries
    .filter((e) => e.accountId.includes(user.id) || user.role === "ADMIN")
    .slice(-30)
    .reverse();

  return NextResponse.json({
    profile,
    payableBalanceMinor,
    totalEarnedMinor,
    totalBonusMinor,
    pendingEscrowMinor,
    payouts,
    ledgerEntries,
    reconciliation: getLedgerReconciliation(db),
  });
}
