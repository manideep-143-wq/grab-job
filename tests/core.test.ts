import test from "node:test";
import assert from "node:assert/strict";
import { computeJobMatch } from "../src/server/core/matching";
import { postBalancedJournal, getLedgerReconciliation, getCreditBalance } from "../src/server/core/ledger";
import { generateRotatingQrToken, verifyRotatingQrToken, verifyGeoFence } from "../src/server/core/qr";
import { hashPassword, verifyPassword } from "../src/server/core/password";
import type { GrabJobDatabase, Job, StudentProfile } from "../src/server/core/types";

function makeEmptyDb(): GrabJobDatabase {
  return {
    users: [],
    studentProfiles: [],
    companies: [],
    jobs: [],
    applications: [],
    workSubmissions: [],
    verifications: [],
    ledgerEntries: [],
    payouts: [],
    disputes: [],
    reviews: [],
    messages: [],
    notifications: [],
    auditLogs: [],
    webhookEvents: [],
  };
}

test("Smart Matching detects schedule clash and rewards perfect remote fit", () => {
  const profile: StudentProfile = {
    userId: "u1",
    collegeName: "Test College",
    degree: "B.Tech",
    graduationYear: 2027,
    bio: "",
    skills: ["Figma", "UI Design", "Event Staffing"],
    preferredLocation: { lat: 12.9352, lng: 77.6245, label: "Koramangala" },
    maxRadiusKm: 10,
    minHourlyRateMinor: 15000,
    monthlyIncomeGoalMinor: 1500000,
    upiId: "u1@okaxis",
    idDocName: "id.pdf",
    reliabilityScore: 95,
    completedGigs: 4,
    avgRating: 4.9,
    availability: [
      { id: "a1", dayOfWeek: 1, startHour: 9, endHour: 15, isBlocked: true, label: "Classes" },
      { id: "a2", dayOfWeek: 6, startHour: 9, endHour: 21, isBlocked: false, label: "Weekend" },
    ],
  };

  const clashingJob: Job = {
    id: "j1",
    companyId: "c1",
    verifierIds: [],
    title: "Morning Event",
    description: "",
    category: "Event Staffing",
    jobType: "QUICK_GIG",
    workMode: "ONSITE",
    location: { lat: 12.9352, lng: 77.6245, label: "Koramangala" },
    payModel: "FIXED",
    payAmountMinor: 120000,
    bonusBudgetMinor: 20000,
    platformFeeBps: 1000,
    durationLabel: "4 hours",
    requiredSkills: ["Event Staffing"],
    escrowFundedMinor: 150000,
    status: "OPEN",
    createdAt: new Date().toISOString(),
    shifts: [
      {
        id: "s1",
        jobId: "j1",
        label: "Mon AM",
        startsAt: new Date().toISOString(),
        endsAt: new Date().toISOString(),
        dayOfWeek: 1,
        startHour: 10,
        endHour: 14,
        capacity: 2,
        filledCount: 0,
        qrSecret: "sec",
      },
    ],
  };

  const remoteProject: Job = {
    ...clashingJob,
    id: "j2",
    jobType: "PROJECT",
    workMode: "REMOTE",
    requiredSkills: ["Figma", "UI Design"],
    payAmountMinor: 800000,
  };

  const clashResult = computeJobMatch(clashingJob, profile);
  const remoteResult = computeJobMatch(remoteProject, profile);

  assert.equal(clashResult.hasScheduleConflict, true);
  assert.equal(remoteResult.hasScheduleConflict, false);
  assert.equal(remoteResult.distanceKm, null);
  assert.equal(remoteResult.proximityScore, 25);
  assert.ok(remoteResult.score > clashResult.score);
});

test("Double-entry ledger enforces balanced journals and reconciles to zero discrepancy", () => {
  const db = makeEmptyDb();

  assert.throws(() => {
    postBalancedJournal(db, {
      referenceType: "ESCROW_FUND",
      referenceId: "j1",
      description: "Bad unbalanced journal",
      lines: [
        { accountId: "COMPANY_EXTERNAL_CLEARING", direction: "DEBIT", amountMinor: 1000 },
        { accountId: "JOB_ESCROW:j1", direction: "CREDIT", amountMinor: 900 },
      ],
    });
  }, /Unbalanced ledger journal/);

  postBalancedJournal(db, {
    referenceType: "ESCROW_FUND",
    referenceId: "j1",
    description: "Fund escrow ₹1,300",
    lines: [
      { accountId: "COMPANY_EXTERNAL_CLEARING", direction: "DEBIT", amountMinor: 130000 },
      { accountId: "JOB_ESCROW:j1", direction: "CREDIT", amountMinor: 130000 },
    ],
  });

  postBalancedJournal(db, {
    referenceType: "JOB_SETTLEMENT",
    referenceId: "v1",
    description: "Settle ₹1,000 base + ₹150 bonus + ₹100 fee",
    lines: [
      { accountId: "JOB_ESCROW:j1", direction: "DEBIT", amountMinor: 125000 },
      { accountId: "STUDENT_PAYABLE:s1", direction: "CREDIT", amountMinor: 115000 },
      { accountId: "PLATFORM_REVENUE_FEES", direction: "CREDIT", amountMinor: 10000 },
    ],
  });

  postBalancedJournal(db, {
    referenceType: "BONUS_REFUND",
    referenceId: "j1",
    description: "Refund unused ₹50 bonus",
    lines: [
      { accountId: "JOB_ESCROW:j1", direction: "DEBIT", amountMinor: 5000 },
      { accountId: "COMPANY_WALLET:c1", direction: "CREDIT", amountMinor: 5000 },
    ],
  });

  assert.equal(getCreditBalance(db, "JOB_ESCROW:j1"), 0);
  assert.equal(getCreditBalance(db, "STUDENT_PAYABLE:s1"), 115000);
  assert.equal(getCreditBalance(db, "COMPANY_WALLET:c1"), 5000);
  const rec = getLedgerReconciliation(db);
  assert.equal(rec.isBalanced, true);
  assert.equal(rec.discrepancyMinor, 0);
});

test("Rotating QR verifies valid token, rejects tampered/expired tokens, and enforces 300m geo-fence", () => {
  const now = 1735000000000;
  const qr = generateRotatingQrToken("shf_1234", "my-secret", now);

  assert.equal(verifyRotatingQrToken(qr.token, "shf_1234", "my-secret", now).valid, true);
  assert.equal(verifyRotatingQrToken(qr.token, "shf_1234", "my-secret", now + 20_000).valid, true);
  assert.equal(verifyRotatingQrToken(qr.token, "shf_1234", "my-secret", now + 120_000).valid, false);
  assert.equal(verifyRotatingQrToken(qr.token + "X", "shf_1234", "my-secret", now).valid, false);

  assert.equal(verifyGeoFence(12.9719, 77.6412, 12.9720, 77.6413).allowed, true);
  assert.equal(verifyGeoFence(12.9719, 77.6412, 12.9900, 77.6412).allowed, false);
});

test("Password hashing verifies correct password and rejects wrong password", () => {
  const hash = hashPassword("studentPass#2026");
  assert.ok(hash.includes(":"));
  assert.equal(verifyPassword("studentPass#2026", hash), true);
  assert.equal(verifyPassword("wrongPass", hash), false);
});
