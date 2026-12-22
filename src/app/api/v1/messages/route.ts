import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { messageSchema } from "@/server/core/schemas";
import { getDb, saveDb } from "@/server/store/demo-store";

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId");
  const db = getDb();
  const list = db.messages
    .filter((m) => (jobId ? m.jobId === jobId : true))
    .map((m) => {
      const sender = db.users.find((u) => u.id === m.senderId);
      return {
        ...m,
        senderName: sender?.name ?? "Member",
        senderRole: sender?.role ?? "STUDENT",
        senderInitials: sender?.avatarInitials ?? "GJ",
      };
    });
  return NextResponse.json({ messages: list });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();
  const raw = await req.json();
  const parsed = messageSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Message cannot be empty." } }, { status: 400 });
  }

  const msg = {
    id: genId("msg"),
    jobId: parsed.data.jobId,
    senderId: user.id,
    body: parsed.data.body.trim(),
    createdAt: new Date().toISOString(),
  };
  db.messages.push(msg);
  saveDb(db);
  return NextResponse.json({
    message: {
      ...msg,
      senderName: user.name,
      senderRole: user.role,
      senderInitials: user.avatarInitials,
    },
  });
}
