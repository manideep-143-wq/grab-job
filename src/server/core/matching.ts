import { haversineKm, formatINR } from "./format";
import type { Job, JobShift, MatchBreakdown, StudentProfile } from "./types";

/**
 * Deterministic Smart Job Matching Engine (v1)
 * - Schedule Fit: 35 pts
 * - Proximity: 25 pts
 * - Skill Match: 20 pts
 * - Compensation Fit: 10 pts
 * - Reliability: 10 pts
 */
export function computeJobMatch(
  job: Job,
  profile: StudentProfile,
  shiftOverride?: JobShift
): MatchBreakdown {
  const shift = shiftOverride ?? job.shifts[0];
  const reasons: string[] = [];

  // 1. Schedule Fit (0..35)
  let scheduleFit = 20;
  let hasScheduleConflict = false;
  if (shift) {
    if (job.jobType === "PROJECT" && job.workMode === "REMOTE") {
      scheduleFit = 33;
      reasons.push("Async-friendly project around classes");
    } else {
      const daySlots = profile.availability.filter((s) => s.dayOfWeek === shift.dayOfWeek);
      const blockedConflict = daySlots.some(
        (s) => s.isBlocked && Math.max(s.startHour, shift.startHour) < Math.min(s.endHour, shift.endHour)
      );
      const freeOverlap = daySlots.some(
        (s) => !s.isBlocked && s.startHour <= shift.startHour && s.endHour >= shift.endHour
      );
      const partialOverlap = daySlots.some(
        (s) => !s.isBlocked && Math.max(s.startHour, shift.startHour) < Math.min(s.endHour, shift.endHour)
      );

      if (blockedConflict) {
        scheduleFit = 5;
        hasScheduleConflict = true;
        reasons.push("Clashes with a blocked class/exam slot");
      } else if (freeOverlap) {
        scheduleFit = 35;
        reasons.push("Fits your free schedule perfectly");
      } else if (partialOverlap) {
        scheduleFit = 24;
        reasons.push("Partially overlaps your availability");
      } else {
        scheduleFit = 16;
      }
    }
  }

  // 2. Proximity (0..25)
  let proximityScore = 25;
  let distanceKm: number | null = null;
  if (job.workMode === "REMOTE") {
    proximityScore = 25;
    reasons.push("100% remote — zero commute");
  } else {
    distanceKm = haversineKm(
      profile.preferredLocation.lat,
      profile.preferredLocation.lng,
      job.location.lat,
      job.location.lng
    );
    if (distanceKm <= 2) {
      proximityScore = 25;
      reasons.push(`Only ${distanceKm} km away`);
    } else if (distanceKm <= profile.maxRadiusKm) {
      const ratio = 1 - distanceKm / Math.max(profile.maxRadiusKm * 1.15, 1);
      proximityScore = Math.max(12, Math.round(25 * ratio));
      reasons.push(`${distanceKm} km within your ${profile.maxRadiusKm} km zone`);
    } else {
      proximityScore = Math.max(4, Math.round(12 - (distanceKm - profile.maxRadiusKm)));
      reasons.push(`${distanceKm} km away (outside preferred radius)`);
    }
  }

  // 3. Skill Match (0..20)
  const studentSkillsLower = new Set(profile.skills.map((s) => s.toLowerCase()));
  const matchedSkills = job.requiredSkills.filter((req) =>
    studentSkillsLower.has(req.toLowerCase())
  );
  const skillRatio = job.requiredSkills.length > 0 ? matchedSkills.length / job.requiredSkills.length : 1;
  const skillScore = Math.round(skillRatio * 20);
  if (matchedSkills.length > 0) {
    reasons.push(`${matchedSkills.length}/${job.requiredSkills.length} required skills matched`);
  }

  // 4. Compensation Fit (0..10)
  let effectiveHourlyMinor = job.payAmountMinor;
  if (job.payModel === "FIXED" && shift) {
    const hrs = Math.max(1, shift.endHour - shift.startHour);
    effectiveHourlyMinor = job.jobType === "PROJECT" ? Math.round(job.payAmountMinor / 20) : Math.round(job.payAmountMinor / hrs);
  }
  const compRatio = effectiveHourlyMinor / Math.max(profile.minHourlyRateMinor, 1);
  const compensationScore = Math.min(10, Math.max(3, Math.round(compRatio * 8)));
  if (compRatio >= 1.1) {
    reasons.push(`Pays above your ${formatINR(profile.minHourlyRateMinor)}/hr target`);
  }

  // 5. Reliability & New-Student Boost (0..10)
  const reliabilityScore =
    profile.completedGigs === 0
      ? 8 // fair boost for verified newcomers
      : Math.min(10, Math.round((profile.reliabilityScore / 100) * 10));

  const score = Math.min(
    99,
    Math.max(10, scheduleFit + proximityScore + skillScore + compensationScore + reliabilityScore)
  );

  return {
    score,
    scheduleFit,
    proximityScore,
    skillScore,
    compensationScore,
    reliabilityScore,
    distanceKm,
    matchedSkills,
    reasons: reasons.slice(0, 4),
    hasScheduleConflict,
  };
}
