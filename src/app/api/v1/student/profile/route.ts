import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { updateProfileSchema } from "@/server/core/schemas";
import { getDb, saveDb } from "@/server/store/demo-store";

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();
  const profile = db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];
  return NextResponse.json({ user, profile });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();
  const profile = db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];

  const raw = await req.json();
  const parsed = updateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid profile data." } },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.collegeName !== undefined) profile.collegeName = data.collegeName;
  if (data.degree !== undefined) profile.degree = data.degree;
  if (data.graduationYear !== undefined) profile.graduationYear = data.graduationYear;
  if (data.bio !== undefined) profile.bio = data.bio;
  if (data.skills !== undefined) profile.skills = data.skills;
  if (data.maxRadiusKm !== undefined) profile.maxRadiusKm = data.maxRadiusKm;
  if (data.minHourlyRateRupees !== undefined) profile.minHourlyRateMinor = Math.round(data.minHourlyRateRupees * 100);
  if (data.monthlyIncomeGoalRupees !== undefined)
    profile.monthlyIncomeGoalMinor = Math.round(data.monthlyIncomeGoalRupees * 100);
  if (data.upiId !== undefined) profile.upiId = data.upiId;
  if (data.preferredLocation !== undefined) profile.preferredLocation = data.preferredLocation;
  if (data.availability !== undefined) profile.availability = data.availability;

  saveDb(db);
  return NextResponse.json({ profile });
}
