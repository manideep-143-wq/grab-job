import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { getDb, saveDb } from "@/server/store/demo-store";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();

  let notificationId: string | undefined;
  try {
    const body = (await req.json()) as { id?: string };
    notificationId = body?.id;
  } catch {
    notificationId = undefined;
  }

  let updated = 0;
  for (const n of db.notifications) {
    if (n.userId !== user.id) continue;
    if (!notificationId || n.id === notificationId) {
      if (!n.read) {
        n.read = true;
        updated += 1;
      }
    }
  }

  if (updated > 0) saveDb(db);
  return NextResponse.json({ ok: true, updated });
}
