export type UserRole = "STUDENT" | "COMPANY" | "VERIFIER" | "ADMIN";
export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type JobType = "QUICK_GIG" | "PROJECT";
export type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";
export type PayModel = "HOURLY" | "FIXED" | "MILESTONE";
export type JobStatus =
  | "DRAFT"
  | "PENDING_FUNDING"
  | "OPEN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "DISPUTED";

export type ApplicationStatus =
  | "APPLIED"
  | "WAITLISTED"
  | "SHORTLISTED"
  | "ACCEPTED"
  | "CHECKED_IN"
  | "SUBMITTED"
  | "REVISION_REQUESTED"
  | "VERIFIED"
  | "PAID"
  | "REJECTED"
  | "WITHDRAWN"
  | "NO_SHOW"
  | "DISPUTED";

export type PayoutStatus =
  | "PENDING_LEDGER"
  | "QUEUED"
  | "PROCESSING"
  | "PAID"
  | "FAILED_MANUAL";

export type DisputeStatus = "OPEN" | "RESOLVED_STUDENT" | "RESOLVED_COMPANY" | "RESOLVED_SPLIT";

export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarInitials: string;
  verificationStatus: VerificationStatus;
  passwordHash?: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  id: string;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  startHour: number; // 0..23
  endHour: number; // 1..24
  isBlocked: boolean; // true = class/exam block
  label?: string;
}

export interface StudentProfile {
  userId: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  bio: string;
  skills: string[];
  preferredLocation: GeoPoint;
  maxRadiusKm: number;
  minHourlyRateMinor: number; // paise
  monthlyIncomeGoalMinor: number; // paise
  upiId: string;
  idDocName: string;
  reliabilityScore: number; // 0..100
  completedGigs: number;
  avgRating: number;
  availability: AvailabilitySlot[];
}

export interface Company {
  id: string;
  ownerId: string;
  name: string;
  businessType: string;
  city: string;
  gstOrTaxId: string;
  kybStatus: VerificationStatus;
  description: string;
  rating: number;
  createdAt: string;
}

export interface JobShift {
  id: string;
  jobId: string;
  label: string;
  startsAt: string; // ISO
  endsAt: string; // ISO
  dayOfWeek: number;
  startHour: number;
  endHour: number;
  capacity: number;
  filledCount: number;
  qrSecret: string;
}

export interface Job {
  id: string;
  companyId: string;
  verifierIds: string[];
  title: string;
  description: string;
  category: string;
  jobType: JobType;
  workMode: WorkMode;
  location: GeoPoint;
  payModel: PayModel;
  payAmountMinor: number; // base pay per student per shift/project (paise)
  bonusBudgetMinor: number; // max bonus pool per student (paise)
  platformFeeBps: number; // 1000 = 10%
  durationLabel: string;
  requiredSkills: string[];
  escrowFundedMinor: number;
  status: JobStatus;
  createdAt: string;
  shifts: JobShift[];
}

export interface MatchBreakdown {
  score: number; // 0..100
  scheduleFit: number; // 0..35
  proximityScore: number; // 0..25
  skillScore: number; // 0..20
  compensationScore: number; // 0..10
  reliabilityScore: number; // 0..10
  distanceKm: number | null;
  matchedSkills: string[];
  reasons: string[];
  hasScheduleConflict: boolean;
}

export interface Application {
  id: string;
  jobId: string;
  shiftId: string;
  studentId: string;
  matchScore: number;
  status: ApplicationStatus;
  appliedAt: string;
  idempotencyKey: string;
  waitlistPosition?: number;
}

export interface WorkSubmission {
  id: string;
  applicationId: string;
  jobId: string;
  shiftId: string;
  studentId: string;
  checkInAt?: string;
  checkInDistanceM?: number;
  checkInMethod?: "QR_GEO" | "PROJECT_START";
  checkOutAt?: string;
  deliverableUrls: string[];
  notes: string;
  status: "CHECKED_IN" | "PENDING_VERIFICATION" | "REVISION_REQUESTED" | "APPROVED" | "REJECTED" | "DISPUTED";
  updatedAt: string;
}

export interface Verification {
  id: string;
  submissionId: string;
  applicationId: string;
  verifierId: string;
  decision: "APPROVED" | "REVISION_REQUESTED" | "REJECTED";
  approvedAmountMinor: number;
  bonusAmountMinor: number;
  reason: string;
  verifiedAt: string;
}

export interface LedgerEntry {
  id: string;
  journalId: string;
  accountId: string;
  direction: "DEBIT" | "CREDIT";
  amountMinor: number; // ALWAYS positive integer paise
  currency: "INR";
  referenceType: "ESCROW_FUND" | "JOB_SETTLEMENT" | "PAYOUT" | "BONUS_REFUND" | "JOB_CANCEL_REFUND" | "DISPUTE_RESOLUTION";
  referenceId: string;
  description: string;
  createdAt: string;
}

export interface Payout {
  id: string;
  verificationId: string;
  applicationId: string;
  jobId: string;
  studentId: string;
  baseAmountMinor: number;
  bonusAmountMinor: number;
  amountMinor: number;
  platformFeeMinor: number;
  upiId: string;
  idempotencyKey: string;
  gatewayRef?: string;
  status: PayoutStatus;
  createdAt: string;
  paidAt?: string;
}

export interface Dispute {
  id: string;
  jobId: string;
  applicationId: string;
  submissionId: string;
  raisedById: string;
  reason: string;
  status: DisputeStatus;
  resolutionNote?: string;
  resolvedById?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface Review {
  id: string;
  jobId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Message {
  id: string;
  jobId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: "MATCH" | "BOOKING" | "VERIFICATION" | "PAYOUT" | "DISPUTE" | "SYSTEM";
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface WebhookEvent {
  eventId: string;
  provider: string;
  eventType: string;
  processedAt: string;
}

export interface GrabJobDatabase {
  users: User[];
  studentProfiles: StudentProfile[];
  companies: Company[];
  jobs: Job[];
  applications: Application[];
  workSubmissions: WorkSubmission[];
  verifications: Verification[];
  ledgerEntries: LedgerEntry[];
  payouts: Payout[];
  disputes: Dispute[];
  reviews: Review[];
  messages: Message[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  webhookEvents: WebhookEvent[];
}
