import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { verifyGeoFence, verifyRotatingQrToken } from "@/server/core/qr";
import { checkInSchema } from "@/server/core/schemas";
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
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Not authorized for this check-in." } }, { status: 403 });
  }

  const job = db.jobs.find((j) => j.id === app.jobId);
  const shift = job?.shifts.find((s) => s.id === app.shiftId);
  if (!job || !shift) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Shift missing." } }, { status: 404 });
  }

  const raw = await req.json();
  const parsed = checkInSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Please provide the live QR token." } },
      { status: 400 }
    );
  }

  const qrCheck = verifyRotatingQrToken(parsed.data.qrToken, shift.id, shift.qrSecret);
  if (!qrCheck.valid) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: qrCheck.reason ?? "Invalid QR code." } },
      { status: 400 }
    );
  }

  const geo = verifyGeoFence(job.location.lat, job.location.lng, parsed.data.lat, parsed.data.lng);
  if (!geo.allowed) {
    return NextResponse.json(
      { error: { code: "OUTSIDE_GEOFENCE", message: `You are ${geo.distanceM}m away. Move within 300m of the venue.` } },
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
      shiftId: shift.id,
      studentId: app.studentId,
      checkInAt: now,
      checkInDistanceM: geo.distanceM,
      checkInMethod: "QR_GEO",
      deliverableUrls: [],
      notes: `Verified QR + GPS check-in (${geo.distanceM}m from venue).`,
      status: "CHECKED_IN",
      updatedAt: now,
    };
    db.workSubmissions.unshift(sub);
  } else {
    sub.checkInAt = now;
    sub.checkInDistanceM = geo.distanceM;
    sub.checkInMethod = "QR_GEO";
    sub.status = "CHECKED_IN";
    sub.updatedAt = now;
  }

  app.status = "CHECKED_IN";

  pushNotification(
    db,
    job.verifierIds[0] ?? "usr_verifier_rohan",
    `Checked in: ${user.name}`,
    `${job.title} — ${geo.distanceM}m from venue`,
    "VERIFICATION"
  );

  pushAudit(
    db,
    user.id,
    "SHIFT_CHECK_IN",
    "SUBMISSION",
    sub.id,
    `${user.name} checked in via rotating QR (${geo.distanceM}m geo-fence pass)`
  );

  saveDb(db);
  return NextResponse.json({ submission: sub, distanceM: geo.distanceM });
}
