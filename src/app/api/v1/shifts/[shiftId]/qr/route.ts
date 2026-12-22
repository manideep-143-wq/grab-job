import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { generateRotatingQrToken } from "@/server/core/qr";
import { getDb } from "@/server/store/demo-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ shiftId: string }> }
) {
  const { shiftId } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  if (user.role !== "VERIFIER" && user.role !== "COMPANY" && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Only Team Leads, HR, or Admins can generate check-in QR codes." } },
      { status: 403 }
    );
  }

  const job = db.jobs.find((j) => j.shifts.some((s) => s.id === shiftId));
  const shift = job?.shifts.find((s) => s.id === shiftId);
  if (!job || !shift) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Shift not found." } }, { status: 404 });
  }

  const qr = generateRotatingQrToken(shift.id, shift.qrSecret);
  return NextResponse.json({
    shiftId: shift.id,
    jobId: job.id,
    jobTitle: job.title,
    shiftLabel: shift.label,
    venue: job.location,
    ...qr,
  });
}
