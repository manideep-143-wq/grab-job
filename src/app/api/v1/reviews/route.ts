import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/core/auth";
import { genId } from "@/server/core/format";
import { reviewSchema } from "@/server/core/schemas";
import { getDb, pushAudit, saveDb } from "@/server/store/demo-store";

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId");
  const revieweeId = req.nextUrl.searchParams.get("revieweeId");
  const db = getDb();

  const reviews = db.reviews
    .filter((r) => (jobId ? r.jobId === jobId : true))
    .filter((r) => (revieweeId ? r.revieweeId === revieweeId : true))
    .map((r) => ({
      ...r,
      reviewerName: db.users.find((u) => u.id === r.reviewerId)?.name ?? "Member",
      revieweeName: db.users.find((u) => u.id === r.revieweeId)?.name ?? "Member",
    }));

  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const db = getDb();
  const raw = await req.json();
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid review." } },
      { status: 400 }
    );
  }

  const { jobId, revieweeId, rating, comment } = parsed.data;
  const duplicate = db.reviews.find(
    (r) => r.jobId === jobId && r.reviewerId === user.id && r.revieweeId === revieweeId
  );
  if (duplicate) {
    return NextResponse.json(
      { error: { code: "ALREADY_REVIEWED", message: "You already reviewed this participant for this job." } },
      { status: 409 }
    );
  }

  const review = {
    id: genId("rev"),
    jobId,
    reviewerId: user.id,
    revieweeId,
    rating,
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);

  // Recalculate student average rating & reliability score
  const profile = db.studentProfiles.find((p) => p.userId === revieweeId);
  if (profile) {
    const received = db.reviews.filter((r) => r.revieweeId === revieweeId);
    const avg = received.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, received.length);
    profile.avgRating = Math.round(avg * 100) / 100;
    if (rating >= 4) profile.reliabilityScore = Math.min(100, profile.reliabilityScore + 1);
    else if (rating <= 2) profile.reliabilityScore = Math.max(40, profile.reliabilityScore - 3);
  }

  pushAudit(db, user.id, "REVIEW_CREATED", "REVIEW", review.id, `Rated ${revieweeId} ${rating}/5`);
  saveDb(db);
  return NextResponse.json({ review }, { status: 201 });
}
