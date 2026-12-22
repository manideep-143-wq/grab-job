import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { computeJobMatch } from "@/server/core/matching";
import { getCreditBalance } from "@/server/core/ledger";
import { getDb } from "@/server/store/demo-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const user = await getCurrentUser();
  const job = db.jobs.find((j) => j.id === id);

  if (!job) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Job not found." } }, { status: 404 });
  }

  const company = db.companies.find((c) => c.id === job.companyId);
  const profile = db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];
  const match = computeJobMatch(job, profile);
  const messages = db.messages
    .filter((m) => m.jobId === job.id)
    .map((m) => {
      const sender = db.users.find((u) => u.id === m.senderId);
      return {
        ...m,
        senderName: sender?.name ?? "Member",
        senderRole: sender?.role ?? "STUDENT",
        senderInitials: sender?.avatarInitials ?? "GJ",
      };
    });

  return NextResponse.json({
    job: {
      ...job,
      companyName: company?.name ?? "Verified Partner",
      companyType: company?.businessType ?? "Employer",
      companyRating: company?.rating ?? 4.7,
      companyVerified: company?.kybStatus === "VERIFIED",
      escrowBalanceMinor: getCreditBalance(db, `JOB_ESCROW:${job.id}`),
    },
    match,
    myApplication: db.applications.find((a) => a.jobId === job.id && a.studentId === user.id) ?? null,
    messages,
  });
}
