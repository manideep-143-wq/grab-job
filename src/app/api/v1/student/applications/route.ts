import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { getDb } from "@/server/store/demo-store";

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();

  const items = db.applications
    .filter((a) => a.studentId === user.id)
    .map((app) => {
      const job = db.jobs.find((j) => j.id === app.jobId);
      const shift = job?.shifts.find((s) => s.id === app.shiftId);
      const company = db.companies.find((c) => c.id === job?.companyId);
      const submission = db.workSubmissions.find((s) => s.applicationId === app.id) ?? null;
      const verification = submission
        ? db.verifications.find((v) => v.submissionId === submission.id) ?? null
        : null;
      const payout = db.payouts.find((p) => p.applicationId === app.id) ?? null;
      const dispute = db.disputes.find((d) => d.applicationId === app.id) ?? null;

      return {
        ...app,
        job,
        shift,
        companyName: company?.name ?? "Verified Partner",
        submission,
        verification,
        payout,
        dispute,
      };
    });

  return NextResponse.json({ applications: items });
}
