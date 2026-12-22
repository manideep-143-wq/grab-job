import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { getDb } from "@/server/store/demo-store";

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();
  const studentProfile =
    user.role === "STUDENT"
      ? db.studentProfiles.find((p) => p.userId === user.id) ?? null
      : null;
  const companies =
    user.role === "COMPANY"
      ? db.companies.filter((c) => c.ownerId === user.id)
      : [];
  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === user.id && !n.read
  ).length;

  return NextResponse.json({
    user,
    studentProfile,
    companies,
    unreadNotifications,
    notifications: db.notifications.filter((n) => n.userId === user.id).slice(0, 10),
  });
}
