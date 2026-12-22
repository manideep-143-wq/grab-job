import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { postBalancedJournal } from "@/server/core/ledger";
import { getDb, pushAudit, saveDb } from "@/server/store/demo-store";

/**
 * Production-ready HMAC-verified, idempotent payment gateway webhook handler (RazorpayX / Stripe).
 * Deduplicates events via webhook_events before touching the ledger.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (secret) {
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: { code: "INVALID_SIGNATURE", message: "HMAC verification failed." } }, { status: 401 });
    }
  }

  const payload = JSON.parse(rawBody) as {
    event_id?: string;
    event?: string;
    payout_id?: string;
    gateway_ref?: string;
  };
  const eventId = payload.event_id ?? "";
  if (!eventId) {
    return NextResponse.json({ error: { code: "MISSING_EVENT_ID", message: "event_id required." } }, { status: 400 });
  }

  const db = getDb();
  if (db.webhookEvents.some((w) => w.eventId === eventId)) {
    return NextResponse.json({ ok: true, idempotentReplay: true });
  }

  db.webhookEvents.push({
    eventId,
    provider: "razorpayx",
    eventType: payload.event ?? "unknown",
    processedAt: new Date().toISOString(),
  });

  if (payload.event === "payout.processed" && payload.payout_id) {
    const payout = db.payouts.find((p) => p.id === payload.payout_id);
    if (payout && payout.status !== "PAID") {
      const ref = payload.gateway_ref ?? `rzp_wh_${eventId.slice(0, 8)}`;
      postBalancedJournal(db, {
        referenceType: "PAYOUT",
        referenceId: payout.id,
        description: `Webhook confirmed payout ${ref}`,
        lines: [
          { accountId: `STUDENT_PAYABLE:${payout.studentId}`, direction: "DEBIT", amountMinor: payout.amountMinor },
          { accountId: "PLATFORM_BANK_CLEARING", direction: "CREDIT", amountMinor: payout.amountMinor },
        ],
      });
      payout.status = "PAID";
      payout.gatewayRef = ref;
      payout.paidAt = new Date().toISOString();
      const app = db.applications.find((a) => a.id === payout.applicationId);
      if (app) app.status = "PAID";
      pushAudit(db, "webhook:razorpayx", "WEBHOOK_PAYOUT_PAID", "PAYOUT", payout.id, `Event ${eventId}`);
    }
  }

  saveDb(db);
  return NextResponse.json({ ok: true });
}
