import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setSessionUser } from "@/server/core/auth";
import { verifyPassword } from "@/server/core/password";
import { getDb } from "@/server/store/demo-store";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: "Enter a valid email and password." } },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "No account found for that email." } },
        { status: 401 }
      );
    }

    // Seeded demo users accept "demo1234"; registered users verify scrypt hash
    const valid = user.passwordHash
      ? verifyPassword(parsed.data.password, user.passwordHash)
      : parsed.data.password === "demo1234";

    if (!valid) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Incorrect password." } },
        { status: 401 }
      );
    }

    await setSessionUser(user.id);
    const { passwordHash: _omitted, ...safeUser } = user;
    void _omitted;
    return NextResponse.json({ user: safeUser });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Invalid JSON payload." } },
      { status: 400 }
    );
  }
}
