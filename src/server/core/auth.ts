import crypto from "crypto";
import { cookies } from "next/headers";
import type { User, UserRole } from "./types";
import { getDb } from "../store/demo-store";

const SESSION_COOKIE = "grabjob_session";

function getSecret() {
  return process.env.SESSION_SECRET ?? "grabjob-dev-session-secret-change-in-production";
}

function sign(value: string): string {
  const sig = crypto.createHmac("sha256", getSecret()).update(value).digest("hex").slice(0, 24);
  return `${value}.${sig}`;
}

function verify(raw: string): string | null {
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const val = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = crypto.createHmac("sha256", getSecret()).update(val).digest("hex").slice(0, 24);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return val;
}

export const DEMO_USER_BY_ROLE: Record<UserRole, string> = {
  STUDENT: "usr_student_aarav",
  COMPANY: "usr_company_maya",
  VERIFIER: "usr_verifier_rohan",
  ADMIN: "usr_admin_kavya",
};

export async function setSessionUser(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, sign(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/**
 * Returns the currently signed-in user.
 * In production, swap this helper to call Clerk `auth()` or Supabase `getUser()`.
 */
export async function getCurrentUser(): Promise<User> {
  const db = getDb();
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (raw) {
    const userId = verify(raw);
    const matched = db.users.find((u) => u.id === userId);
    if (matched) return matched;
  }
  return db.users.find((u) => u.id === DEMO_USER_BY_ROLE.STUDENT) ?? db.users[0];
}
