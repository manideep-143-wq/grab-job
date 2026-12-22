import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { applicationActionSchema } from "@/server/core/schemas";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  const raw = await req.json();
  const parsed = applicationActionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_STATUS", message: "Invalid status transition." } },
      { status: 400 }
    );
  }

  const app = db.applications.find((a) => a.id === id);
  if (!app) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Application not found." } }, { status: 404 });
  }

  const job = db.jobs.find((j) => j.id === app.jobId);
  const shift = job?.shifts.find((s) => s.id === app.shiftId);
  const nextStatus = parsed.data.status;

  if (nextStatus === "WITHDRAWN" && app.studentId !== user.id) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Cannot withdraw another student." } }, { status: 403 });
  }
  if (nextStatus !== "WITHDRAWN" && user.role === "STUDENT") {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Only organizers can change hiring status." } }, { status: 403 });
  }

  const prevStatus = app.status;
  if (nextStatus === "ACCEPTED" && prevStatus !== "ACCEPTED" && shift) {
    if (shift.filledCount >= shift.capacity) {
      return NextResponse.json(
        { error: { code: "SHIFT_FULL", message: "This shift has reached full capacity." } },
        { status: 409 }
      );
    }
    shift.filledCount += 1;
  } else if ((nextStatus === "WITHDRAWN" || nextStatus === "REJECTED") && prevStatus === "ACCEPTED" && shift) {
    shift.filledCount = Math.max(0, shift.filledCount - 1);
  }

  app.status = nextStatus;

  pushNotification(
    db,
    app.studentId,
    `Application update: ${nextStatus.replaceAll("_", " ")}`,
    `For "${job?.title ?? "your gig"}"`,
    "BOOKING"
  );

  pushAudit(
    db,
    user.id,
    `APPLICATION_${nextStatus}`,
    "APPLICATION",
    app.id,
    `Transitioned ${app.id} from ${prevStatus} → ${nextStatus}`
  );

  saveDb(db);
  return NextResponse.json({ application: app });
}
