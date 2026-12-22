import {
  pgTable,
  pgEnum,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  doublePrecision,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["STUDENT", "COMPANY", "VERIFIER", "ADMIN"]);
export const verificationStatusEnum = pgEnum("verification_status", ["PENDING", "VERIFIED", "REJECTED"]);
export const jobTypeEnum = pgEnum("job_type", ["QUICK_GIG", "PROJECT"]);
export const workModeEnum = pgEnum("work_mode", ["ONSITE", "REMOTE", "HYBRID"]);
export const payModelEnum = pgEnum("pay_model", ["HOURLY", "FIXED", "MILESTONE"]);
export const jobStatusEnum = pgEnum("job_status", [
  "DRAFT",
  "PENDING_FUNDING",
  "OPEN",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
]);
export const applicationStatusEnum = pgEnum("application_status", [
  "APPLIED",
  "WAITLISTED",
  "SHORTLISTED",
  "ACCEPTED",
  "CHECKED_IN",
  "SUBMITTED",
  "REVISION_REQUESTED",
  "VERIFIED",
  "PAID",
  "REJECTED",
  "WITHDRAWN",
  "NO_SHOW",
  "DISPUTED",
]);
export const ledgerDirectionEnum = pgEnum("ledger_direction", ["DEBIT", "CREDIT"]);
export const payoutStatusEnum = pgEnum("payout_status", [
  "PENDING_LEDGER",
  "QUEUED",
  "PROCESSING",
  "PAID",
  "FAILED_MANUAL",
]);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  authProviderId: text("auth_provider_id").unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  role: userRoleEnum("role").notNull().default("STUDENT"),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studentProfiles = pgTable("student_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  collegeName: text("college_name").notNull(),
  degree: text("degree").notNull(),
  graduationYear: integer("graduation_year").notNull(),
  bio: text("bio").default("").notNull(),
  skills: text("skills").array().notNull(),
  preferredLat: doublePrecision("preferred_lat").notNull(),
  preferredLng: doublePrecision("preferred_lng").notNull(),
  preferredLabel: text("preferred_label").notNull(),
  maxRadiusKm: integer("max_radius_km").notNull().default(10),
  minHourlyRateMinor: bigint("min_hourly_rate_minor", { mode: "number" }).notNull(),
  monthlyIncomeGoalMinor: bigint("monthly_income_goal_minor", { mode: "number" }).notNull(),
  upiId: text("upi_id"),
  idDocKey: text("id_doc_key"),
  reliabilityScore: integer("reliability_score").notNull().default(90),
  completedGigs: integer("completed_gigs").notNull().default(0),
});

export const availabilitySlots = pgTable("availability_slots", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(),
  startHour: integer("start_hour").notNull(),
  endHour: integer("end_hour").notNull(),
  isBlocked: boolean("is_blocked").notNull().default(false),
  label: text("label"),
});

export const companies = pgTable("companies", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  businessType: text("business_type").notNull(),
  city: text("city").notNull(),
  gstOrTaxId: text("gst_or_tax_id"),
  kybStatus: verificationStatusEnum("kyb_status").notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const jobs = pgTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: text("category").notNull(),
    jobType: jobTypeEnum("job_type").notNull(),
    workMode: workModeEnum("work_mode").notNull(),
    locationLabel: text("location_label").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    payModel: payModelEnum("pay_model").notNull(),
    payAmountMinor: bigint("pay_amount_minor", { mode: "number" }).notNull(),
    bonusBudgetMinor: bigint("bonus_budget_minor", { mode: "number" }).notNull().default(0),
    platformFeeBps: integer("platform_fee_bps").notNull().default(1000),
    requiredSkills: text("required_skills").array().notNull(),
    escrowFundedMinor: bigint("escrow_funded_minor", { mode: "number" }).notNull().default(0),
    status: jobStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("jobs_status_type_idx").on(table.status, table.jobType)]
);

export const jobShifts = pgTable("job_shifts", {
  id: text("id").primaryKey(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  capacity: integer("capacity").notNull(),
  filledCount: integer("filled_count").notNull().default(0),
  qrSecretHash: text("qr_secret_hash").notNull(),
});

export const applications = pgTable(
  "applications",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id),
    shiftId: text("shift_id")
      .notNull()
      .references(() => jobShifts.id),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id),
    matchScore: integer("match_score").notNull(),
    status: applicationStatusEnum("status").notNull().default("APPLIED"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    appliedAt: timestamp("applied_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("applications_shift_student_uidx").on(table.shiftId, table.studentId)]
);

export const workSubmissions = pgTable("work_submissions", {
  id: text("id").primaryKey(),
  applicationId: text("application_id")
    .notNull()
    .unique()
    .references(() => applications.id),
  checkInAt: timestamp("check_in_at", { withTimezone: true }),
  checkInDistanceM: integer("check_in_distance_m"),
  checkOutAt: timestamp("check_out_at", { withTimezone: true }),
  deliverableUrls: text("deliverable_urls").array().notNull(),
  notes: text("notes").default("").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id")
    .notNull()
    .unique()
    .references(() => workSubmissions.id),
  verifierId: text("verifier_id")
    .notNull()
    .references(() => users.id),
  decision: text("decision").notNull(),
  approvedAmountMinor: bigint("approved_amount_minor", { mode: "number" }).notNull(),
  bonusAmountMinor: bigint("bonus_amount_minor", { mode: "number" }).notNull().default(0),
  reason: text("reason").default("").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).defaultNow().notNull(),
});

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: text("id").primaryKey(),
    journalId: text("journal_id").notNull(),
    accountId: text("account_id").notNull(),
    direction: ledgerDirectionEnum("direction").notNull(),
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("INR"),
    referenceType: text("reference_type").notNull(),
    referenceId: text("reference_id").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("ledger_account_idx").on(table.accountId)]
);

export const payouts = pgTable("payouts", {
  id: text("id").primaryKey(),
  verificationId: text("verification_id")
    .notNull()
    .unique()
    .references(() => verifications.id),
  studentId: text("student_id")
    .notNull()
    .references(() => users.id),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  platformFeeMinor: bigint("platform_fee_minor", { mode: "number" }).notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  gatewayRef: text("gateway_ref"),
  status: payoutStatusEnum("status").notNull().default("QUEUED"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const webhookEvents = pgTable("webhook_events", {
  eventId: text("event_id").primaryKey(),
  provider: text("provider").notNull(),
  eventType: text("event_type").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
