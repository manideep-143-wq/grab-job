import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { formatINR } from "@/server/core/format";
import { postBalancedJournal } from "@/server/core/ledger";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  const payout = db.payouts.find((p) => p.id === id);
  if (!payout) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Payout not found." } }, { status: 404 });
  }
  if (payout.status === "PAID") {
    return NextResponse.json({ payout, idempotentReplay: true });
  }

  const gatewayRef = `rzp_pout_${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  const now = new Date().toISOString();

  postBalancedJournal(db, {
    referenceType: "PAYOUT",
    referenceId: payout.id,
    description: `Instant UPI payout to ${payout.upiId} (${gatewayRef})`,
    createdAt: now,
    lines: [
      { accountId: `STUDENT_PAYABLE:${payout.studentId}`, direction: "DEBIT", amountMinor: payout.amountMinor },
      { accountId: "PLATFORM_BANK_CLEARING", direction: "CREDIT", amountMinor: payout.amountMinor },
    ],
  });

  payout.status = "PAID";
  payout.gatewayRef = gatewayRef;
  payout.paidAt = now;

  const app = db.applications.find((a) => a.id === payout.applicationId);
  if (app) app.status = "PAID";

  pushNotification(
    db,
    payout.studentId,
    `Paid out: ${formatINR(payout.amountMinor)}`,
    `Transferred to ${payout.upiId} (Ref: ${gatewayRef}).`,
    "PAYOUT"
  );

  pushAudit(
    db,
    user.id,
    "PAYOUT_SETTLED",
    "PAYOUT",
    payout.id,
    `Settled ${formatINR(payout.amountMinor)} to ${payout.upiId} via ${gatewayRef}`
  );

  saveDb(db);
  return NextResponse.json({ payout });
}
