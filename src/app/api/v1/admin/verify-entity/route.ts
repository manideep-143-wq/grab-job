import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { adminVerifySchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to Admin role to approve verifications." } },
      { status: 403 }
    );
  }

  const raw = await req.json();
  const parsed = adminVerifySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid verification request." } },
      { status: 400 }
    );
  }

  const { entityType, entityId, status } = parsed.data;
  if (entityType === "USER") {
    const target = db.users.find((u) => u.id === entityId);
    if (!target) return NextResponse.json({ error: { code: "NOT_FOUND", message: "User not found." } }, { status: 404 });
    target.verificationStatus = status;
    pushNotification(
      db,
      target.id,
      `Account verification: ${status}`,
      status === "VERIFIED" ? "Your student ID is verified! Instant-confirm gigs unlocked." : "Please re-upload a clear student ID.",
      "SYSTEM"
    );
    pushAudit(db, user.id, `USER_${status}`, "USER", target.id, `Marked ${target.name} as ${status}`);
  } else {
    const cmp = db.companies.find((c) => c.id === entityId);
    if (!cmp) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Company not found." } }, { status: 404 });
    cmp.kybStatus = status;
    pushNotification(
      db,
      cmp.ownerId,
      `Company KYB ${status}`,
      status === "VERIFIED" ? `${cmp.name} can now publish verified jobs.` : `KYB review requires updates for ${cmp.name}.`,
      "SYSTEM"
    );
    pushAudit(db, user.id, `COMPANY_${status}`, "COMPANY", cmp.id, `Marked ${cmp.name} KYB as ${status}`);
  }

  saveDb(db);
  return NextResponse.json({ ok: true });
}
