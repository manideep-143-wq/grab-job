import { NextResponse } from "next/server";
import { getLedgerReconciliation } from "@/server/core/ledger";
import { getDb } from "@/server/store/demo-store";

export async function GET() {
  const db = getDb();
  const reconciliation = getLedgerReconciliation(db);

  return NextResponse.json({
    metrics: {
      totalStudents: db.users.filter((u) => u.role === "STUDENT").length,
      totalCompanies: db.companies.length,
      openJobs: db.jobs.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS").length,
      pendingVerifications:
        db.users.filter((u) => u.verificationStatus === "PENDING").length +
        db.companies.filter((c) => c.kybStatus === "PENDING").length,
      openDisputes: db.disputes.filter((d) => d.status === "OPEN").length,
      ...reconciliation,
    },
    users: db.users.map(({ passwordHash: _omitted, ...u }) => {
      void _omitted;
      return {
        ...u,
        studentProfile: db.studentProfiles.find((p) => p.userId === u.id) ?? null,
      };
    }),
    companies: db.companies,
    disputes: db.disputes.map((d) => ({
      ...d,
      jobTitle: db.jobs.find((j) => j.id === d.jobId)?.title ?? "Job",
      raisedByName: db.users.find((u) => u.id === d.raisedById)?.name ?? "User",
    })),
    payouts: db.payouts.map((p) => ({
      ...p,
      studentName: db.users.find((u) => u.id === p.studentId)?.name ?? "Student",
      jobTitle: db.jobs.find((j) => j.id === p.jobId)?.title ?? "Job",
    })),
    auditLogs: db.auditLogs.slice(0, 40).map((a) => ({
      ...a,
      actorName: db.users.find((u) => u.id === a.actorId)?.name ?? "System",
    })),
  });
}
