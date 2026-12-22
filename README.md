# Grab Job

Flexible, on-demand part-time job and gig marketplace built specifically for college students.

Connects students directly with local businesses, startups, event organizers, and companies for both **quick few-hour gigs** (events, exhibitions, cafes) and **1–4 week projects** (video editing, cinematography, UI/app design, data entry) — backed by smart schedule matching, rotating QR + GPS attendance verification, escrow, a double-entry ledger, and rapid UPI payouts with performance bonuses.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons + Plus Jakarta Sans
- **Validation:** Shared Zod schemas (`src/server/core/schemas.ts`)
- **Database Schema:** PostgreSQL + Drizzle ORM (`src/server/db/schema.ts`, PostGIS-ready)
- **Local Demo Persistence:** Zero-config file-backed store (`.data/grabjob-store.json`) with seeded Indian campus gigs, companies, TL verifiers, disputes, and balanced double-entry journals
- **QR Verification:** `qrcode.react` + HMAC-SHA256 rotating 30-second tokens + Haversine 300m geo-fence check

## Architecture (Modular Monolith)

```text
src/
├── app/
│   ├── page.tsx                  # Public landing page with live featured gigs
│   ├── student/                  # Smart Match Feed, My Gigs & QR, Schedule & Skills, Wallet
│   ├── company/                  # Organizer Hub, Applicant Review, Post Job w/ Escrow Calc
│   ├── verifier/                 # Live Rotating QR + Crew Roster, Verify Work & Bonuses
│   ├── admin/                    # Platform KPIs, Reconciliation, ID/KYB Queue, Disputes & Audit
│   └── api/v1/                   # Versioned REST API & HMAC-verified payment webhook handler
├── components/                   # PortalShell (role switcher + mobile bottom nav), StatusBadge, Chat
└── server/
    ├── core/                     # types, schemas, matching, ledger, qr, auth, format
    ├── db/                       # Drizzle PostgreSQL schema & client factory
    └── store/                    # Persistent seeded runtime store
```

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the **Switch Role Demo** menu inside any portal sidebar (or mobile dropdown) to seamlessly test all four workspaces:

1. **Student (`/student`):** Browse ranked matches with score breakdowns, toggle weekly class/exam blocks, apply for shifts, check in with the live rotating QR token, submit project deliverables, and inspect your double-entry wallet.
2. **Company (`/company`):** Post new Quick Gigs or 1–4 Week Projects with auto-calculated 10% fee and escrow funding; accept/decline applicants; chat with crew.
3. **Team Lead / HR (`/verifier`):** Project the live 30-second rotating QR code, monitor check-in roster, approve completed work, award performance bonuses (auto-refunds unused bonus pool!), request revisions, or open disputes.
4. **Admin (`/admin`):** Verify student IDs and company KYB, resolve frozen escrow disputes (Release / 50-50 Split / Refund), review append-only audit logs, and confirm the live **₹0 discrepancy** ledger reconciliation check.

## Production Integrations (`.env.example`)

Copy `.env.example` to `.env.local` when wiring live infrastructure:
- **PostgreSQL + PostGIS** (`DATABASE_URL`) — run `npm run db:push`
- **Clerk / Supabase Auth** — swap `getCurrentUser()` in `src/server/core/auth.ts`
- **Razorpay Route / RazorpayX** — wire payout dispatch into `/api/v1/webhooks/payments`
- **Cloudflare R2** — pre-signed URLs for private student ID docs & deliverables
- **Upstash Redis & Inngest** — rate limiting, shift locks, reminders & SLA auto-escalation
