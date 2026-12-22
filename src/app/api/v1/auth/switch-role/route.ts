import { NextRequest, NextResponse } from "next/server";
import { DEMO_USER_BY_ROLE, setSessionUser } from "@/server/core/auth";
import { userRoleSchema } from "@/server/core/schemas";
import { getDb } from "@/server/store/demo-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = userRoleSchema.safeParse(body?.role);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "INVALID_ROLE", message: "Invalid role." } }, { status: 400 });
    }
    const db = getDb();
    const targetId = DEMO_USER_BY_ROLE[parsed.data];
    const user = db.users.find((u) => u.id === targetId);
    if (!user) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Demo user not found." } }, { status: 404 });
    }
    await setSessionUser(user.id);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid JSON payload." } }, { status: 400 });
  }
}
