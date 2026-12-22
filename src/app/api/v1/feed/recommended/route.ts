import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { computeJobMatch } from "@/server/core/matching";
import { getDb } from "@/server/store/demo-store";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();
  const url = req.nextUrl;
  const type = url.searchParams.get("type"); // QUICK_GIG | PROJECT
  const mode = url.searchParams.get("mode"); // ONSITE | REMOTE | HYBRID
  const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();
  const includeAll = url.searchParams.get("all") === "true";

  const profile =
    db.studentProfiles.find((p) => p.userId === user.id) ?? db.studentProfiles[0];

  const results = db.jobs
    .filter((job) => (includeAll ? true : job.status === "OPEN" || job.status === "IN_PROGRESS"))
    .filter((job) => (type ? job.jobType === type : true))
    .filter((job) => (mode ? job.workMode === mode : true))
    .filter((job) => {
      if (!search) return true;
      return (
        job.title.toLowerCase().includes(search) ||
        job.category.toLowerCase().includes(search) ||
        job.description.toLowerCase().includes(search) ||
        job.location.label.toLowerCase().includes(search) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(search))
      );
    })
    .map((job) => {
      const company = db.companies.find((c) => c.id === job.companyId);
      const match = computeJobMatch(job, profile);
      const myApplication = db.applications.find(
        (a) => a.jobId === job.id && a.studentId === user.id
      );
      return {
        ...job,
        companyName: company?.name ?? "Verified Partner",
        companyType: company?.businessType ?? "Employer",
        companyVerified: company?.kybStatus === "VERIFIED",
        companyRating: company?.rating ?? 4.7,
        match,
        myApplication: myApplication ?? null,
      };
    })
    .sort((a, b) => b.match.score - a.match.score);

  return NextResponse.json({
    jobs: results,
    studentProfile: profile,
  });
}
