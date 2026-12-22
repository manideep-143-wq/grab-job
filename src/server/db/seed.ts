import { getPostgresDb } from "./index";
import * as schema from "./schema";
import { getDb } from "../store/demo-store";

/**
 * Seeds PostgreSQL with the same realistic Grab Job dataset used by the local demo store.
 * Usage: DATABASE_URL=... npx tsx src/server/db/seed.ts
 */
async function main() {
  const pg = getPostgresDb();
  const seed = getDb();

  console.log("Seeding Grab Job PostgreSQL database...");

  for (const u of seed.users) {
    await pg
      .insert(schema.users)
      .values({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        verificationStatus: u.verificationStatus,
      })
      .onConflictDoNothing();
  }

  for (const p of seed.studentProfiles) {
    await pg
      .insert(schema.studentProfiles)
      .values({
        userId: p.userId,
        collegeName: p.collegeName,
        degree: p.degree,
        graduationYear: p.graduationYear,
        bio: p.bio,
        skills: p.skills,
        preferredLat: p.preferredLocation.lat,
        preferredLng: p.preferredLocation.lng,
        preferredLabel: p.preferredLocation.label,
        maxRadiusKm: p.maxRadiusKm,
        minHourlyRateMinor: p.minHourlyRateMinor,
        monthlyIncomeGoalMinor: p.monthlyIncomeGoalMinor,
        upiId: p.upiId,
        idDocKey: p.idDocName,
        reliabilityScore: p.reliabilityScore,
        completedGigs: p.completedGigs,
      })
      .onConflictDoNothing();

    for (const s of p.availability) {
      await pg
        .insert(schema.availabilitySlots)
        .values({
          id: s.id,
          userId: p.userId,
          dayOfWeek: s.dayOfWeek,
          startHour: s.startHour,
          endHour: s.endHour,
          isBlocked: s.isBlocked,
          label: s.label,
        })
        .onConflictDoNothing();
    }
  }

  for (const c of seed.companies) {
    await pg
      .insert(schema.companies)
      .values({
        id: c.id,
        ownerId: c.ownerId,
        name: c.name,
        businessType: c.businessType,
        city: c.city,
        gstOrTaxId: c.gstOrTaxId,
        kybStatus: c.kybStatus,
      })
      .onConflictDoNothing();
  }

  for (const j of seed.jobs) {
    await pg
      .insert(schema.jobs)
      .values({
        id: j.id,
        companyId: j.companyId,
        title: j.title,
        description: j.description,
        category: j.category,
        jobType: j.jobType,
        workMode: j.workMode,
        locationLabel: j.location.label,
        lat: j.location.lat,
        lng: j.location.lng,
        payModel: j.payModel,
        payAmountMinor: j.payAmountMinor,
        bonusBudgetMinor: j.bonusBudgetMinor,
        platformFeeBps: j.platformFeeBps,
        requiredSkills: j.requiredSkills,
        escrowFundedMinor: j.escrowFundedMinor,
        status: j.status,
      })
      .onConflictDoNothing();

    for (const sh of j.shifts) {
      await pg
        .insert(schema.jobShifts)
        .values({
          id: sh.id,
          jobId: j.id,
          label: sh.label,
          startsAt: new Date(sh.startsAt),
          endsAt: new Date(sh.endsAt),
          capacity: sh.capacity,
          filledCount: sh.filledCount,
          qrSecretHash: sh.qrSecret,
        })
        .onConflictDoNothing();
    }
  }

  for (const e of seed.ledgerEntries) {
    await pg
      .insert(schema.ledgerEntries)
      .values({
        id: e.id,
        journalId: e.journalId,
        accountId: e.accountId,
        direction: e.direction,
        amountMinor: e.amountMinor,
        currency: e.currency,
        referenceType: e.referenceType,
        referenceId: e.referenceId,
        description: e.description,
      })
      .onConflictDoNothing();
  }

  console.log("Seed completed successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
