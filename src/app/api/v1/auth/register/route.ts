import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setSessionUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { hashPassword } from "@/server/core/password";
import { getDb, pushAudit, pushNotification, saveDb } from "@/server/store/demo-store";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  phone: z.string().min(8).max(20),
  password: z.string().min(6).max(120),
  role: z.enum(["STUDENT", "COMPANY", "VERIFIER"]),
  collegeName: z.string().max(120).optional(),
  degree: z.string().max(80).optional(),
  companyName: z.string().max(120).optional(),
  businessType: z.string().max(60).optional(),
  city: z.string().max(60).optional(),
  upiId: z.string().max(80).optional(),
});

function makeInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "GJ";
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid registration details." } },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const email = input.email.trim().toLowerCase();
    const db = getDb();

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: { code: "EMAIL_EXISTS", message: "An account with this email already exists." } },
        { status: 409 }
      );
    }

    const userId = genId("usr");
    const now = new Date().toISOString();
    const user = {
      id: userId,
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      role: input.role,
      avatarInitials: makeInitials(input.name),
      verificationStatus: "PENDING" as const,
      passwordHash: hashPassword(input.password),
      createdAt: now,
    };

    db.users.push(user);

    if (input.role === "STUDENT") {
      db.studentProfiles.push({
        userId,
        collegeName: input.collegeName?.trim() || "Verified College",
        degree: input.degree?.trim() || "Undergraduate",
        graduationYear: 2027,
        bio: "New student on Grab Job ready for flexible shifts and short-term projects.",
        skills: ["Event Staffing", "Hospitality", "Data Entry"],
        preferredLocation: { lat: 12.9352, lng: 77.6245, label: `${input.city?.trim() || "Bengaluru"}` },
        maxRadiusKm: 12,
        minHourlyRateMinor: 16000,
        monthlyIncomeGoalMinor: 1200000,
        upiId: input.upiId?.trim() || `${email.split("@")[0]}@okaxis`,
        idDocName: "pending_upload.pdf",
        reliabilityScore: 92,
        completedGigs: 0,
        avgRating: 5.0,
        availability: [
          { id: genId("av"), dayOfWeek: 1, startHour: 9, endHour: 15, isBlocked: true, label: "Classes" },
          { id: genId("av"), dayOfWeek: 1, startHour: 17, endHour: 22, isBlocked: false, label: "Evening open" },
          { id: genId("av"), dayOfWeek: 5, startHour: 16, endHour: 23, isBlocked: false, label: "Friday open" },
          { id: genId("av"), dayOfWeek: 6, startHour: 8, endHour: 22, isBlocked: false, label: "Weekend open" },
          { id: genId("av"), dayOfWeek: 0, startHour: 8, endHour: 22, isBlocked: false, label: "Weekend open" },
        ],
      });
    } else if (input.role === "COMPANY") {
      db.companies.push({
        id: genId("cmp"),
        ownerId: userId,
        name: input.companyName?.trim() || `${input.name.trim()} Org`,
        businessType: input.businessType?.trim() || "Event Organizer",
        city: input.city?.trim() || "Bengaluru",
        gstOrTaxId: "PENDING-KYB",
        kybStatus: "PENDING",
        description: "New partner account pending KYB approval.",
        rating: 5.0,
        createdAt: now,
      });
    }

    pushNotification(
      db,
      userId,
      "Welcome to Grab Job!",
      input.role === "STUDENT"
        ? "Complete your schedule & skills profile to unlock Smart Matching."
        : "Your account is live and queued for verification.",
      "SYSTEM"
    );

    pushAudit(db, userId, "USER_REGISTERED", "USER", userId, `Registered ${input.role} account (${email})`);
    saveDb(db);
    await setSessionUser(userId);

    const { passwordHash: _omitted, ...safeUser } = user;
    void _omitted;
    return NextResponse.json({ user: safeUser }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Invalid JSON payload." } },
      { status: 400 }
    );
  }
}
