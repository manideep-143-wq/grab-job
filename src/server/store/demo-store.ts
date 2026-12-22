import fs from "fs";
import path from "path";
import type { GrabJobDatabase } from "../core/types";
import { postBalancedJournal } from "../core/ledger";
import { genId } from "../core/format";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "grabjob-store.json");

function futureIso(daysFromNow: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function pastIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

function dayOfWeekForOffset(daysFromNow: number): number {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.getDay();
}

function createSeedDatabase(): GrabJobDatabase {
  const db: GrabJobDatabase = {
    users: [
      {
        id: "usr_student_aarav",
        name: "Aarav Sharma",
        email: "aarav.sharma@rvce.edu.in",
        phone: "+91 98765 41022",
        role: "STUDENT",
        avatarInitials: "AS",
        verificationStatus: "VERIFIED",
        createdAt: pastIso(720),
      },
      {
        id: "usr_student_diya",
        name: "Diya Nair",
        email: "diya.nair@christuniversity.in",
        phone: "+91 98450 22910",
        role: "STUDENT",
        avatarInitials: "DN",
        verificationStatus: "VERIFIED",
        createdAt: pastIso(540),
      },
      {
        id: "usr_student_kabir",
        name: "Kabir Verma",
        email: "kabir.v@pes.edu",
        phone: "+91 99001 88421",
        role: "STUDENT",
        avatarInitials: "KV",
        verificationStatus: "PENDING",
        createdAt: pastIso(18),
      },
      {
        id: "usr_company_maya",
        name: "Maya Kulkarni",
        email: "maya@pulseevents.in",
        phone: "+91 98800 55410",
        role: "COMPANY",
        avatarInitials: "MK",
        verificationStatus: "VERIFIED",
        createdAt: pastIso(900),
      },
      {
        id: "usr_company_vikram",
        name: "Vikram Rao",
        email: "vikram@beanandbrew.in",
        phone: "+91 98441 33019",
        role: "COMPANY",
        avatarInitials: "VR",
        verificationStatus: "PENDING",
        createdAt: pastIso(36),
      },
      {
        id: "usr_verifier_rohan",
        name: "Rohan Mehta",
        email: "rohan.tl@pulseevents.in",
        phone: "+91 97400 12099",
        role: "VERIFIER",
        avatarInitials: "RM",
        verificationStatus: "VERIFIED",
        createdAt: pastIso(600),
      },
      {
        id: "usr_admin_kavya",
        name: "Kavya Menon",
        email: "kavya@grabjob.in",
        phone: "+91 90080 11100",
        role: "ADMIN",
        avatarInitials: "KM",
        verificationStatus: "VERIFIED",
        createdAt: pastIso(1200),
      },
    ],
    studentProfiles: [
      {
        userId: "usr_student_aarav",
        collegeName: "RV College of Engineering",
        degree: "B.E. Computer Science",
        graduationYear: 2027,
        bio: "3rd-year CS student available evenings & weekends. Experienced with tech events, video editing (Premiere/CapCut), and UI design in Figma.",
        skills: ["Event Staffing", "Video Editing", "Figma", "UI Design", "Hospitality", "Data Entry", "Social Media"],
        preferredLocation: { lat: 12.9352, lng: 77.6245, label: "Koramangala, Bengaluru" },
        maxRadiusKm: 12,
        minHourlyRateMinor: 18000, // ₹180/hr
        monthlyIncomeGoalMinor: 1500000, // ₹15,000
        upiId: "aarav.sharma@okaxis",
        idDocName: "rvce_student_id_2027.pdf",
        reliabilityScore: 96,
        completedGigs: 7,
        avgRating: 4.9,
        availability: [
          { id: "av_1", dayOfWeek: 1, startHour: 9, endHour: 15, isBlocked: true, label: "Classes" },
          { id: "av_2", dayOfWeek: 1, startHour: 17, endHour: 22, isBlocked: false, label: "Free evening" },
          { id: "av_3", dayOfWeek: 2, startHour: 9, endHour: 16, isBlocked: true, label: "Labs" },
          { id: "av_4", dayOfWeek: 2, startHour: 17, endHour: 22, isBlocked: false, label: "Free evening" },
          { id: "av_5", dayOfWeek: 3, startHour: 9, endHour: 15, isBlocked: true, label: "Classes" },
          { id: "av_6", dayOfWeek: 3, startHour: 16, endHour: 22, isBlocked: false, label: "Free" },
          { id: "av_7", dayOfWeek: 4, startHour: 9, endHour: 15, isBlocked: true, label: "Classes" },
          { id: "av_8", dayOfWeek: 4, startHour: 17, endHour: 22, isBlocked: false, label: "Free" },
          { id: "av_9", dayOfWeek: 5, startHour: 9, endHour: 14, isBlocked: true, label: "Classes" },
          { id: "av_10", dayOfWeek: 5, startHour: 15, endHour: 23, isBlocked: false, label: "Free" },
          { id: "av_11", dayOfWeek: 6, startHour: 8, endHour: 23, isBlocked: false, label: "Weekend open" },
          { id: "av_12", dayOfWeek: 0, startHour: 8, endHour: 22, isBlocked: false, label: "Weekend open" },
        ],
      },
      {
        userId: "usr_student_diya",
        collegeName: "Christ University",
        degree: "BBA Marketing",
        graduationYear: 2026,
        bio: "Event host & hospitality lead with 10+ campus fest exhibitions managed. Quick learner and punctual.",
        skills: ["Event Staffing", "Hospitality", "Registration Desk", "Customer Support", "Photography"],
        preferredLocation: { lat: 12.9716, lng: 77.5946, label: "MG Road, Bengaluru" },
        maxRadiusKm: 10,
        minHourlyRateMinor: 16000,
        monthlyIncomeGoalMinor: 1200000,
        upiId: "diya.nair@ybl",
        idDocName: "christ_id_card.pdf",
        reliabilityScore: 98,
        completedGigs: 11,
        avgRating: 4.95,
        availability: [
          { id: "av_d1", dayOfWeek: 6, startHour: 8, endHour: 22, isBlocked: false, label: "Weekend" },
          { id: "av_d2", dayOfWeek: 0, startHour: 8, endHour: 22, isBlocked: false, label: "Weekend" },
        ],
      },
      {
        userId: "usr_student_kabir",
        collegeName: "PES University",
        degree: "B.Des Visual Design",
        graduationYear: 2028,
        bio: "Cinematography enthusiast and Premiere Pro / DaVinci Resolve editor.",
        skills: ["Cinematography", "Video Editing", "Photography"],
        preferredLocation: { lat: 12.9141, lng: 77.6411, label: "HSR Layout, Bengaluru" },
        maxRadiusKm: 15,
        minHourlyRateMinor: 20000,
        monthlyIncomeGoalMinor: 1000000,
        upiId: "kabir.v@ibl",
        idDocName: "pes_student_id_pending.jpg",
        reliabilityScore: 90,
        completedGigs: 0,
        avgRating: 5.0,
        availability: [
          { id: "av_k1", dayOfWeek: 6, startHour: 9, endHour: 21, isBlocked: false },
          { id: "av_k2", dayOfWeek: 0, startHour: 9, endHour: 21, isBlocked: false },
        ],
      },
    ],
    companies: [
      {
        id: "cmp_pulse",
        ownerId: "usr_company_maya",
        name: "Pulse Live Events",
        businessType: "Event Organizer",
        city: "Bengaluru",
        gstOrTaxId: "29AABCP4412F1Z5",
        kybStatus: "VERIFIED",
        description: "Produces tech summits, startup demo days, indie concerts, and brand exhibitions across South India.",
        rating: 4.8,
        createdAt: pastIso(900),
      },
      {
        id: "cmp_framecraft",
        ownerId: "usr_company_maya",
        name: "FrameCraft Media Labs",
        businessType: "Startup / Media",
        city: "Bengaluru",
        gstOrTaxId: "29AAFCF9021K1Z8",
        kybStatus: "VERIFIED",
        description: "Short-form video and creator content studio working with D2C brands and SaaS founders.",
        rating: 4.9,
        createdAt: pastIso(480),
      },
      {
        id: "cmp_beanbrew",
        ownerId: "usr_company_vikram",
        name: "Bean & Brew Roasters",
        businessType: "Restaurant & Cafe",
        city: "Bengaluru",
        gstOrTaxId: "29ABEFB7789M1Z2",
        kybStatus: "PENDING",
        description: "Specialty coffee bar chain hiring weekend hospitality staff and peak-hour baristas.",
        rating: 4.6,
        createdAt: pastIso(36),
      },
    ],
    jobs: [
      {
        id: "job_techsummit",
        companyId: "cmp_pulse",
        verifierIds: ["usr_verifier_rohan", "usr_company_maya"],
        title: "Bengaluru Tech Expo — Registration & Hospitality Crew",
        description:
          "Greet 1,200+ startup founders and developers, manage QR badge printing, guide speakers to stage wings, and keep attendee lounges organized. Meals and event T-shirt provided. Performance bonus for standout guest ratings!",
        category: "Event Staffing",
        jobType: "QUICK_GIG",
        workMode: "ONSITE",
        location: { lat: 12.9719, lng: 77.6412, label: "Indiranagar Convention Center, Bengaluru" },
        payModel: "FIXED",
        payAmountMinor: 160000, // ₹1,600 per shift
        bonusBudgetMinor: 40000, // up to ₹400 bonus
        platformFeeBps: 1000, // 10%
        durationLabel: "6 hours",
        requiredSkills: ["Event Staffing", "Hospitality", "Registration Desk"],
        escrowFundedMinor: 864000,
        status: "OPEN",
        createdAt: pastIso(72),
        shifts: [
          {
            id: "shf_ts_sat",
            jobId: "job_techsummit",
            label: "Saturday Morning Crew",
            startsAt: futureIso(2, 9),
            endsAt: futureIso(2, 15),
            dayOfWeek: dayOfWeekForOffset(2),
            startHour: 9,
            endHour: 15,
            capacity: 4,
            filledCount: 2,
            qrSecret: "secret-ts-sat-991a",
          },
        ],
      },
      {
        id: "job_reels_edit",
        companyId: "cmp_framecraft",
        verifierIds: ["usr_verifier_rohan", "usr_company_maya"],
        title: "Short-Form Video Editor (10 Startup Launch Reels)",
        description:
          "Edit 10 crisp vertical reels (30–45 sec) from raw founder interview footage with kinetic captions, subtle SFX, and brand motion templates. Completely remote — work around your lectures and submit via Drive/Frame.io link.",
        category: "Video Editing",
        jobType: "PROJECT",
        workMode: "REMOTE",
        location: { lat: 12.9352, lng: 77.6245, label: "Remote (Anywhere)" },
        payModel: "FIXED",
        payAmountMinor: 650000, // ₹6,500
        bonusBudgetMinor: 150000, // up to ₹1,500 bonus
        platformFeeBps: 1000,
        durationLabel: "2 weeks",
        requiredSkills: ["Video Editing", "Social Media"],
        escrowFundedMinor: 1730000,
        status: "OPEN",
        createdAt: pastIso(48),
        shifts: [
          {
            id: "shf_reels_1",
            jobId: "job_reels_edit",
            label: "2-Week Deliverable Sprint",
            startsAt: futureIso(1, 10),
            endsAt: futureIso(14, 20),
            dayOfWeek: dayOfWeekForOffset(1),
            startHour: 10,
            endHour: 20,
            capacity: 2,
            filledCount: 1,
            qrSecret: "secret-reels-22b",
          },
        ],
      },
      {
        id: "job_figma_app",
        companyId: "cmp_framecraft",
        verifierIds: ["usr_verifier_rohan", "usr_company_maya"],
        title: "Mobile UI/UX Redesign Sprint (6 Screens in Figma)",
        description:
          "Refresh onboarding, cart, and order tracking screens for an early-stage food delivery startup. Includes component library cleanup and interactive prototype.",
        category: "UI / App Design",
        jobType: "PROJECT",
        workMode: "REMOTE",
        location: { lat: 12.9141, lng: 77.6411, label: "Remote / HSR Hybrid" },
        payModel: "MILESTONE",
        payAmountMinor: 850000, // ₹8,500
        bonusBudgetMinor: 200000, // ₹2,000 bonus
        platformFeeBps: 1000,
        durationLabel: "3 weeks",
        requiredSkills: ["Figma", "UI Design"],
        escrowFundedMinor: 1135000,
        status: "OPEN",
        createdAt: pastIso(24),
        shifts: [
          {
            id: "shf_figma_1",
            jobId: "job_figma_app",
            label: "Design Milestone Cohort",
            startsAt: futureIso(1, 17),
            endsAt: futureIso(21, 21),
            dayOfWeek: 6,
            startHour: 17,
            endHour: 21,
            capacity: 1,
            filledCount: 0,
            qrSecret: "secret-figma-77c",
          },
        ],
      },
      {
        id: "job_roastery_weekend",
        companyId: "cmp_pulse",
        verifierIds: ["usr_verifier_rohan"],
        title: "Pop-Up Coffee & Music Night — Floor Host",
        description:
          "Support guest seating, token counters, and merchandise table during our Friday rooftop acoustic night in Koramangala 4th Block. Friendly, energetic team environment!",
        category: "Restaurants & Cafes",
        jobType: "QUICK_GIG",
        workMode: "ONSITE",
        location: { lat: 12.9344, lng: 77.6285, label: "Koramangala 4th Block, Bengaluru" },
        payModel: "HOURLY",
        payAmountMinor: 26000, // ₹260/hr (note: UI displays total shift payout too)
        bonusBudgetMinor: 30000,
        platformFeeBps: 1000,
        durationLabel: "5 hours",
        requiredSkills: ["Hospitality", "Event Staffing"],
        escrowFundedMinor: 858000,
        status: "OPEN",
        createdAt: pastIso(20),
        shifts: [
          {
            id: "shf_coffee_fri",
            jobId: "job_roastery_weekend",
            label: "Evening Acoustic Shift",
            startsAt: futureIso(0, 17),
            endsAt: futureIso(0, 22),
            dayOfWeek: 5,
            startHour: 17,
            endHour: 22,
            capacity: 3,
            filledCount: 1,
            qrSecret: "secret-coffee-11x",
          },
        ],
      },
      {
        id: "job_cinema_shoot",
        companyId: "cmp_framecraft",
        verifierIds: ["usr_verifier_rohan"],
        title: "Campus Documentary — B-Roll Cinematography Assistant",
        description:
          "Assist our lead cinematographer with gimbal setup, lighting checks, and secondary Sony A7 IV camera angles across a 2-day brand shoot.",
        category: "Cinematography",
        jobType: "PROJECT",
        workMode: "ONSITE",
        location: { lat: 12.9698, lng: 77.7499, label: "Whitefield Studio, Bengaluru" },
        payModel: "FIXED",
        payAmountMinor: 420000, // ₹4,200
        bonusBudgetMinor: 80000,
        platformFeeBps: 1000,
        durationLabel: "1 week (2 shoot days)",
        requiredSkills: ["Cinematography", "Photography"],
        escrowFundedMinor: 542000,
        status: "OPEN",
        createdAt: pastIso(16),
        shifts: [
          {
            id: "shf_cinema_1",
            jobId: "job_cinema_shoot",
            label: "Weekend Shoot Window",
            startsAt: futureIso(4, 10),
            endsAt: futureIso(4, 18),
            dayOfWeek: 6,
            startHour: 10,
            endHour: 18,
            capacity: 1,
            filledCount: 0,
            qrSecret: "secret-cinema-88z",
          },
        ],
      },
      {
        id: "job_data_entry",
        companyId: "cmp_pulse",
        verifierIds: ["usr_verifier_rohan", "usr_company_maya"],
        title: "Exhibition Vendor Catalog Cleanup & Data Entry",
        description:
          "Structure 450 exhibitor profiles from PDF brochures into our clean Airtable/Excel sheet with accurate contact verification and category tags.",
        category: "Data Entry",
        jobType: "PROJECT",
        workMode: "REMOTE",
        location: { lat: 12.9716, lng: 77.5946, label: "Remote" },
        payModel: "FIXED",
        payAmountMinor: 320000, // ₹3,200
        bonusBudgetMinor: 50000,
        platformFeeBps: 1000,
        durationLabel: "10 days",
        requiredSkills: ["Data Entry", "Customer Support"],
        escrowFundedMinor: 804000,
        status: "IN_PROGRESS",
        createdAt: pastIso(96),
        shifts: [
          {
            id: "shf_data_1",
            jobId: "job_data_entry",
            label: "Catalog Sprint Batch 1",
            startsAt: pastIso(48),
            endsAt: futureIso(5, 20),
            dayOfWeek: 1,
            startHour: 17,
            endHour: 21,
            capacity: 2,
            filledCount: 2,
            qrSecret: "secret-data-55p",
          },
        ],
      },
      {
        id: "job_design_expo_done",
        companyId: "cmp_pulse",
        verifierIds: ["usr_verifier_rohan"],
        title: "Design Conclave — Stage & Guest Coordination",
        description: "Coordinated speaker schedules, badge check-in, and mic handoffs across the main auditorium.",
        category: "Event Staffing",
        jobType: "QUICK_GIG",
        workMode: "ONSITE",
        location: { lat: 12.9716, lng: 77.5946, label: "MG Road Auditorium, Bengaluru" },
        payModel: "FIXED",
        payAmountMinor: 180000, // ₹1,800
        bonusBudgetMinor: 50000,
        platformFeeBps: 1000,
        durationLabel: "7 hours",
        requiredSkills: ["Event Staffing", "Hospitality"],
        escrowFundedMinor: 248000,
        status: "COMPLETED",
        createdAt: pastIso(240),
        shifts: [
          {
            id: "shf_done_1",
            jobId: "job_design_expo_done",
            label: "Main Conclave Day",
            startsAt: pastIso(168),
            endsAt: pastIso(161),
            dayOfWeek: 6,
            startHour: 9,
            endHour: 16,
            capacity: 1,
            filledCount: 1,
            qrSecret: "secret-done-00k",
          },
        ],
      },
    ],
    applications: [
      // Completed & paid gig for Aarav
      {
        id: "app_done_aarav",
        jobId: "job_design_expo_done",
        shiftId: "shf_done_1",
        studentId: "usr_student_aarav",
        matchScore: 94,
        status: "PAID",
        appliedAt: pastIso(220),
        idempotencyKey: "idem_seed_done_aarav",
      },
      // Active accepted shift for Aarav (ready to QR check-in!)
      {
        id: "app_ts_aarav",
        jobId: "job_techsummit",
        shiftId: "shf_ts_sat",
        studentId: "usr_student_aarav",
        matchScore: 92,
        status: "ACCEPTED",
        appliedAt: pastIso(30),
        idempotencyKey: "idem_seed_ts_aarav",
      },
      // Active accepted shift for Diya (already checked in on Tech Expo)
      {
        id: "app_ts_diya",
        jobId: "job_techsummit",
        shiftId: "shf_ts_sat",
        studentId: "usr_student_diya",
        matchScore: 96,
        status: "CHECKED_IN",
        appliedAt: pastIso(38),
        idempotencyKey: "idem_seed_ts_diya",
      },
      // Pending verification submission for Aarav (Reels edit project -> TL Rohan can approve + bonus!)
      {
        id: "app_reels_aarav",
        jobId: "job_reels_edit",
        shiftId: "shf_reels_1",
        studentId: "usr_student_aarav",
        matchScore: 95,
        status: "SUBMITTED",
        appliedAt: pastIso(40),
        idempotencyKey: "idem_seed_reels_aarav",
      },
      // Data entry submitted by Diya (one pending dispute demo)
      {
        id: "app_data_diya",
        jobId: "job_data_entry",
        shiftId: "shf_data_1",
        studentId: "usr_student_diya",
        matchScore: 81,
        status: "DISPUTED",
        appliedAt: pastIso(88),
        idempotencyKey: "idem_seed_data_diya",
      },
      // Data entry accepted by Aarav (ready to submit deliverable)
      {
        id: "app_data_aarav",
        jobId: "job_data_entry",
        shiftId: "shf_data_1",
        studentId: "usr_student_aarav",
        matchScore: 88,
        status: "ACCEPTED",
        appliedAt: pastIso(80),
        idempotencyKey: "idem_seed_data_aarav",
      },
      // Pending company review applicant on Coffee Night
      {
        id: "app_coffee_diya",
        jobId: "job_roastery_weekend",
        shiftId: "shf_coffee_fri",
        studentId: "usr_student_diya",
        matchScore: 90,
        status: "APPLIED",
        appliedAt: pastIso(5),
        idempotencyKey: "idem_seed_coffee_diya",
      },
    ],
    workSubmissions: [
      {
        id: "sub_done_aarav",
        applicationId: "app_done_aarav",
        jobId: "job_design_expo_done",
        shiftId: "shf_done_1",
        studentId: "usr_student_aarav",
        checkInAt: pastIso(168),
        checkInDistanceM: 38,
        checkInMethod: "QR_GEO",
        checkOutAt: pastIso(161),
        deliverableUrls: [],
        notes: "Completed full 7-hour auditorium & registration shift.",
        status: "APPROVED",
        updatedAt: pastIso(160),
      },
      {
        id: "sub_ts_diya",
        applicationId: "app_ts_diya",
        jobId: "job_techsummit",
        shiftId: "shf_ts_sat",
        studentId: "usr_student_diya",
        checkInAt: pastIso(2),
        checkInDistanceM: 24,
        checkInMethod: "QR_GEO",
        deliverableUrls: [],
        notes: "Checked in at Gate 2 Registration Desk.",
        status: "CHECKED_IN",
        updatedAt: pastIso(2),
      },
      {
        id: "sub_reels_aarav",
        applicationId: "app_reels_aarav",
        jobId: "job_reels_edit",
        shiftId: "shf_reels_1",
        studentId: "usr_student_aarav",
        checkInMethod: "PROJECT_START",
        deliverableUrls: ["https://frame.io/grabjob-demo/launch-reels-v1"],
        notes: "Uploaded all 10 edited vertical reels (9:16, 4K) with animated captions and licensed BGM.",
        status: "PENDING_VERIFICATION",
        updatedAt: pastIso(4),
      },
      {
        id: "sub_data_diya",
        applicationId: "app_data_diya",
        jobId: "job_data_entry",
        shiftId: "shf_data_1",
        studentId: "usr_student_diya",
        checkInMethod: "PROJECT_START",
        deliverableUrls: ["https://docs.google.com/spreadsheets/d/grabjob-vendor-catalog-demo"],
        notes: "All 450 exhibitor rows entered and double-checked against the brochure PDF.",
        status: "DISPUTED",
        updatedAt: pastIso(10),
      },
    ],
    verifications: [
      {
        id: "ver_done_aarav",
        submissionId: "sub_done_aarav",
        applicationId: "app_done_aarav",
        verifierId: "usr_verifier_rohan",
        decision: "APPROVED",
        approvedAmountMinor: 180000,
        bonusAmountMinor: 35000,
        reason: "Outstanding guest feedback & zero delays during keynote changeover!",
        verifiedAt: pastIso(158),
      },
    ],
    ledgerEntries: [],
    payouts: [
      {
        id: "pay_done_aarav",
        verificationId: "ver_done_aarav",
        applicationId: "app_done_aarav",
        jobId: "job_design_expo_done",
        studentId: "usr_student_aarav",
        baseAmountMinor: 180000,
        bonusAmountMinor: 35000,
        amountMinor: 215000, // ₹2,150
        platformFeeMinor: 18000,
        upiId: "aarav.sharma@okaxis",
        idempotencyKey: "idem_payout_seed_done",
        gatewayRef: "rzp_pout_9X4K21M",
        status: "PAID",
        createdAt: pastIso(158),
        paidAt: pastIso(157),
      },
    ],
    disputes: [
      {
        id: "dsp_data_1",
        jobId: "job_data_entry",
        applicationId: "app_data_diya",
        submissionId: "sub_data_diya",
        raisedById: "usr_student_diya",
        reason: "Submitted 450 complete exhibitor records; TL flagged 18 rows with missing phone numbers even though source PDF did not contain them.",
        status: "OPEN",
        createdAt: pastIso(9),
      },
    ],
    reviews: [
      {
        id: "rev_1",
        jobId: "job_design_expo_done",
        reviewerId: "usr_verifier_rohan",
        revieweeId: "usr_student_aarav",
        rating: 5,
        comment: "Super reliable, proactive with speakers, would re-hire immediately!",
        createdAt: pastIso(155),
      },
    ],
    messages: [
      {
        id: "msg_1",
        jobId: "job_techsummit",
        senderId: "usr_verifier_rohan",
        body: "Hi crew! Please report to Gate 2 by 8:45 AM for QR badge check-in and briefing.",
        createdAt: pastIso(12),
      },
      {
        id: "msg_2",
        jobId: "job_techsummit",
        senderId: "usr_student_aarav",
        body: "Sounds good Rohan! Will be there 15 minutes early.",
        createdAt: pastIso(11),
      },
      {
        id: "msg_3",
        jobId: "job_reels_edit",
        senderId: "usr_student_aarav",
        body: "Just uploaded the final 10 launch reels on Frame.io for your review.",
        createdAt: pastIso(4),
      },
    ],
    notifications: [
      {
        id: "ntf_1",
        userId: "usr_student_aarav",
        title: "95% Match: Mobile UI/UX Redesign Sprint",
        body: "Remote 3-week Figma project paying ₹8,500 + up to ₹2,000 bonus.",
        category: "MATCH",
        read: false,
        createdAt: pastIso(2),
      },
      {
        id: "ntf_2",
        userId: "usr_student_aarav",
        title: "Payout received: ₹2,150",
        body: "Includes ₹350 performance bonus for Design Conclave.",
        category: "PAYOUT",
        read: true,
        createdAt: pastIso(157),
      },
      {
        id: "ntf_3",
        userId: "usr_verifier_rohan",
        title: "Deliverable ready for verification",
        body: "Aarav Sharma submitted 10 reels for Short-Form Video Editor.",
        category: "VERIFICATION",
        read: false,
        createdAt: pastIso(4),
      },
    ],
    auditLogs: [
      {
        id: "aud_1",
        actorId: "usr_company_maya",
        action: "JOB_ESCROW_FUNDED",
        entityType: "JOB",
        entityId: "job_design_expo_done",
        summary: "Funded ₹2,480 escrow for Design Conclave — Stage & Guest Coordination",
        createdAt: pastIso(240),
      },
      {
        id: "aud_2",
        actorId: "usr_verifier_rohan",
        action: "SUBMISSION_VERIFIED",
        entityType: "SUBMISSION",
        entityId: "sub_done_aarav",
        summary: "Approved Aarav Sharma (₹1,800 base + ₹350 bonus)",
        createdAt: pastIso(158),
      },
      {
        id: "aud_3",
        actorId: "usr_student_diya",
        action: "DISPUTE_OPENED",
        entityType: "DISPUTE",
        entityId: "dsp_data_1",
        summary: "Opened dispute on Exhibition Vendor Catalog Cleanup; payout frozen",
        createdAt: pastIso(9),
      },
    ],
    webhookEvents: [],
  };

  // Post balanced double-entry ledger journals for all seeded funded/settled jobs
  for (const job of db.jobs) {
    postBalancedJournal(db, {
      referenceType: "ESCROW_FUND",
      referenceId: job.id,
      description: `Escrow funded for ${job.title}`,
      createdAt: job.createdAt,
      lines: [
        { accountId: "COMPANY_EXTERNAL_CLEARING", direction: "DEBIT", amountMinor: job.escrowFundedMinor },
        { accountId: `JOB_ESCROW:${job.id}`, direction: "CREDIT", amountMinor: job.escrowFundedMinor },
      ],
    });
  }

  // Settlement + payout + unspent bonus refund for completed Design Conclave gig
  postBalancedJournal(db, {
    referenceType: "JOB_SETTLEMENT",
    referenceId: "ver_done_aarav",
    description: "Settled Design Conclave shift (₹1,800 base + ₹350 bonus + ₹180 fee)",
    createdAt: pastIso(158),
    lines: [
      { accountId: "JOB_ESCROW:job_design_expo_done", direction: "DEBIT", amountMinor: 233000 },
      { accountId: "STUDENT_PAYABLE:usr_student_aarav", direction: "CREDIT", amountMinor: 215000 },
      { accountId: "PLATFORM_REVENUE_FEES", direction: "CREDIT", amountMinor: 18000 },
    ],
  });
  postBalancedJournal(db, {
    referenceType: "PAYOUT",
    referenceId: "pay_done_aarav",
    description: "UPI payout settled to aarav.sharma@okaxis (rzp_pout_9X4K21M)",
    createdAt: pastIso(157),
    lines: [
      { accountId: "STUDENT_PAYABLE:usr_student_aarav", direction: "DEBIT", amountMinor: 215000 },
      { accountId: "PLATFORM_BANK_CLEARING", direction: "CREDIT", amountMinor: 215000 },
    ],
  });
  postBalancedJournal(db, {
    referenceType: "BONUS_REFUND",
    referenceId: "job_design_expo_done",
    description: "Unspent ₹150 bonus pool returned to Pulse Live Events wallet",
    createdAt: pastIso(157),
    lines: [
      { accountId: "JOB_ESCROW:job_design_expo_done", direction: "DEBIT", amountMinor: 15000 },
      { accountId: "COMPANY_WALLET:cmp_pulse", direction: "CREDIT", amountMinor: 15000 },
    ],
  });

  return db;
}

declare global {
  // eslint-disable-next-line no-var
  var __grabjobDb: GrabJobDatabase | undefined;
}

export function getDb(): GrabJobDatabase {
  if (global.__grabjobDb) return global.__grabjobDb;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as GrabJobDatabase;
      global.__grabjobDb = parsed;
      return parsed;
    }
  } catch {
    // Fall through to re-seed cleanly
  }

  const seeded = createSeedDatabase();
  saveDb(seeded);
  global.__grabjobDb = seeded;
  return seeded;
}

export function saveDb(db: GrabJobDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(db, null, 2), "utf-8");
    global.__grabjobDb = db;
  } catch {
    global.__grabjobDb = db;
  }
}

export function pushAudit(
  db: GrabJobDatabase,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
) {
  db.auditLogs.unshift({
    id: genId("aud"),
    actorId,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
}

export function pushNotification(
  db: GrabJobDatabase,
  userId: string,
  title: string,
  body: string,
  category: "MATCH" | "BOOKING" | "VERIFICATION" | "PAYOUT" | "DISPUTE" | "SYSTEM"
) {
  db.notifications.unshift({
    id: genId("ntf"),
    userId,
    title,
    body,
    category,
    read: false,
    createdAt: new Date().toISOString(),
  });
}
