import { z } from "zod";

export const userRoleSchema = z.enum(["STUDENT", "COMPANY", "VERIFIER", "ADMIN"]);

export const createJobSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(15).max(2000),
  category: z.string().min(2).max(60),
  jobType: z.enum(["QUICK_GIG", "PROJECT"]),
  workMode: z.enum(["ONSITE", "REMOTE", "HYBRID"]),
  locationLabel: z.string().min(2).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  payModel: z.enum(["HOURLY", "FIXED", "MILESTONE"]),
  payAmountRupees: z.number().positive().max(200000),
  bonusBudgetRupees: z.number().min(0).max(50000).default(0),
  durationLabel: z.string().min(2).max(60),
  requiredSkills: z.array(z.string().min(1).max(40)).min(1).max(10),
  shiftLabel: z.string().min(2).max(80),
  shiftDate: z.string().min(8),
  startHour: z.number().int().min(0).max(23),
  endHour: z.number().int().min(1).max(24),
  capacity: z.number().int().min(1).max(100),
});

export const applyShiftSchema = z.object({
  idempotencyKey: z.string().min(4).max(120).optional(),
});

export const applicationActionSchema = z.object({
  status: z.enum(["SHORTLISTED", "ACCEPTED", "REJECTED", "WITHDRAWN", "NO_SHOW"]),
});

export const checkInSchema = z.object({
  qrToken: z.string().min(6).max(200),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const submitWorkSchema = z.object({
  deliverableUrls: z.array(z.string().url()).max(5).default([]),
  notes: z.string().min(3).max(1500),
});

export const verifySubmissionSchema = z.object({
  decision: z.enum(["APPROVED", "REVISION_REQUESTED", "REJECTED"]),
  bonusRupees: z.number().min(0).max(50000).default(0),
  reason: z.string().max(1000).default(""),
});

export const updateProfileSchema = z.object({
  collegeName: z.string().min(2).max(120).optional(),
  degree: z.string().min(2).max(80).optional(),
  graduationYear: z.number().int().min(2024).max(2034).optional(),
  bio: z.string().max(500).optional(),
  skills: z.array(z.string().min(1).max(40)).min(1).max(15).optional(),
  maxRadiusKm: z.number().min(1).max(100).optional(),
  minHourlyRateRupees: z.number().min(50).max(10000).optional(),
  monthlyIncomeGoalRupees: z.number().min(1000).max(200000).optional(),
  upiId: z.string().min(4).max(80).optional(),
  preferredLocation: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      label: z.string().min(2).max(100),
    })
    .optional(),
  availability: z
    .array(
      z.object({
        id: z.string(),
        dayOfWeek: z.number().int().min(0).max(6),
        startHour: z.number().int().min(0).max(23),
        endHour: z.number().int().min(1).max(24),
        isBlocked: z.boolean(),
        label: z.string().optional(),
      })
    )
    .optional(),
});

export const createDisputeSchema = z.object({
  submissionId: z.string().min(2),
  reason: z.string().min(10).max(1000),
});

export const resolveDisputeSchema = z.object({
  resolution: z.enum(["RESOLVED_STUDENT", "RESOLVED_COMPANY", "RESOLVED_SPLIT"]),
  resolutionNote: z.string().min(5).max(1000),
});

export const messageSchema = z.object({
  jobId: z.string().min(2),
  body: z.string().min(1).max(1500),
});

export const reviewSchema = z.object({
  jobId: z.string().min(2),
  revieweeId: z.string().min(2),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(600).default(""),
});

export const adminVerifySchema = z.object({
  entityType: z.enum(["USER", "COMPANY"]),
  entityId: z.string().min(2),
  status: z.enum(["VERIFIED", "REJECTED"]),
});
