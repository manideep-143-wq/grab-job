import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId, formatINR } from "@/server/core/format";
import { postBalancedJournal, getCreditBalance } from "@/server/core/ledger";
import { createJobSchema } from "@/server/core/schemas";
import { getDb, pushAudit, saveDb } from "@/server/store/demo-store";

export async function GET() {
  const db = getDb();
  const user = await getCurrentUser();

  const jobs = db.jobs.map((job) => {
    const company = db.companies.find((c) => c.id === job.companyId);
    const applications = db.applications
      .filter((a) => a.jobId === job.id)
      .map((a) => {
        const student = db.users.find((u) => u.id === a.studentId);
        const profile = db.studentProfiles.find((p) => p.userId === a.studentId);
        const submission = db.workSubmissions.find((s) => s.applicationId === a.id) ?? null;
        const verification = submission
          ? db.verifications.find((v) => v.submissionId === submission.id) ?? null
          : null;
        return {
          ...a,
          studentName: student?.name ?? "Student",
          studentCollege: profile?.collegeName ?? "",
          studentRating: profile?.avgRating ?? 4.8,
          studentVerified: student?.verificationStatus === "VERIFIED",
          submission,
          verification,
        };
      });

    return {
      ...job,
      companyName: company?.name ?? "Partner",
      escrowBalanceMinor: getCreditBalance(db, `JOB_ESCROW:${job.id}`),
      applications,
    };
  });

  const filtered =
    user.role === "COMPANY"
      ? jobs.filter((j) => {
          const cmp = db.companies.find((c) => c.id === j.companyId);
          return cmp?.ownerId === user.id;
        })
      : jobs;

  return NextResponse.json({ jobs: filtered });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const db = getDb();

    if (user.role !== "COMPANY" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Switch to Company or Admin role to post jobs." } },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = createJobSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid job payload." } },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const company =
      db.companies.find((c) => c.ownerId === user.id && c.kybStatus === "VERIFIED") ??
      db.companies.find((c) => c.kybStatus === "VERIFIED") ??
      db.companies[0];

    const jobId = genId("job");
    const shiftId = genId("shf");
    const payAmountMinor = Math.round(input.payAmountRupees * 100);
    const bonusBudgetMinor = Math.round(input.bonusBudgetRupees * 100);
    const platformFeeBps = 1000; // 10%
    const shiftHours = Math.max(1, input.endHour - input.startHour);
    const basePerStudentMinor =
      input.payModel === "HOURLY" ? payAmountMinor * shiftHours : payAmountMinor;
    const feePerStudentMinor = Math.round((basePerStudentMinor * platformFeeBps) / 10000);
    const escrowFundedMinor =
      input.capacity * (basePerStudentMinor + bonusBudgetMinor + feePerStudentMinor);

    const startDate = new Date(`${input.shiftDate}T00:00:00`);
    const startsAt = new Date(startDate);
    startsAt.setHours(input.startHour, 0, 0, 0);
    const endsAt = new Date(startDate);
    endsAt.setHours(input.endHour, 0, 0, 0);

    const newJob = {
      id: jobId,
      companyId: company.id,
      verifierIds: ["usr_verifier_rohan", user.id],
      title: input.title,
      description: input.description,
      category: input.category,
      jobType: input.jobType,
      workMode: input.workMode,
      location: {
        lat: input.lat,
        lng: input.lng,
        label: input.locationLabel,
      },
      payModel: input.payModel,
      payAmountMinor,
      bonusBudgetMinor,
      platformFeeBps,
      durationLabel: input.durationLabel,
      requiredSkills: input.requiredSkills,
      escrowFundedMinor,
      status: "OPEN" as const,
      createdAt: new Date().toISOString(),
      shifts: [
        {
          id: shiftId,
          jobId,
          label: input.shiftLabel,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          dayOfWeek: startDate.getDay(),
          startHour: input.startHour,
          endHour: input.endHour,
          capacity: input.capacity,
          filledCount: 0,
          qrSecret: `secret-${genId("qr")}`,
        },
      ],
    };

    db.jobs.unshift(newJob);

    // Fund escrow atomically via double-entry journal
    postBalancedJournal(db, {
      referenceType: "ESCROW_FUND",
      referenceId: jobId,
      description: `Escrow funded for ${input.title}`,
      lines: [
        { accountId: "COMPANY_EXTERNAL_CLEARING", direction: "DEBIT", amountMinor: escrowFundedMinor },
        { accountId: `JOB_ESCROW:${jobId}`, direction: "CREDIT", amountMinor: escrowFundedMinor },
      ],
    });

    pushAudit(
      db,
      user.id,
      "JOB_CREATED_AND_FUNDED",
      "JOB",
      jobId,
      `Published "${input.title}" and funded ${formatINR(escrowFundedMinor)} escrow`
    );

    saveDb(db);
    return NextResponse.json({ job: newJob }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: err instanceof Error ? err.message : "Failed to create job." } },
      { status: 500 }
    );
  }
}
