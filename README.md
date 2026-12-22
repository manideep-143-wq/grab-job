# Grab Job

Flexible, on-demand part-time job and gig marketplace built specifically for college students.

Connects students directly with local businesses, startups, event organizers, and companies for both **quick few-hour gigs** (events, exhibitions, cafes) and **1–4 week projects** (video editing, cinematography, UI/app design, data entry) — backed by smart schedule matching, rotating QR + GPS attendance verification, escrow, a double-entry ledger, and rapid UPI payouts with performance bonuses.

## Tech Stack

- **Framework:** Next.js 15.5 (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons + Plus Jakarta Sans
- **Validation:** Shared Zod schemas (`src/server/core/schemas.ts`)
- **Auth:** Salted `scrypt` password hashing + signed `httpOnly` session cookies (plus Clerk/Supabase drop-in adapter in `src/server/core/auth.ts`)
- **Database Schema:** PostgreSQL + Drizzle ORM (`src/server/db/schema.ts`, `src/server/db/seed.ts`)
- **Local Demo Persistence:** Zero-config file-backed store (`.data/grabjob-store.json`) with seeded Indian campus gigs, companies, TL verifiers, disputes, and balanced double-entry journals
- **QR Verification:** `qrcode.react` + HMAC-SHA256 rotating 30-second tokens + Haversine 300m geo-fence check
- **Quality & CI:** ESLint 9, TypeScript strict, Node/tsx unit tests (`tests/core.test.ts`), GitHub Actions (`.github/workflows/ci.yml`), Vercel ready (`vercel.json`)

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Sign Up / Log In:** `/auth/signup` and `/auth/login` (demo accounts use password `demo1234`, or use the **Switch Role Demo** menu inside any portal sidebar).
- **Student Portal (`/student`):** Smart match feed, weekly class/exam availability blocks, rotating QR check-in, project deliverable uploads, dispute escalation, and double-entry wallet.
- **Company Portal (`/company`):** Post Quick Gigs or 1–4 Week Projects with auto-calculated 10% fee & escrow funding, accept/decline applicants, and crew chat.
- **Team Lead / HR Portal (`/verifier`):** Live 30-second rotating QR code screen, attendance roster, verify completed work, award performance bonuses (auto-refunds unused bonus pool), request revisions, or open disputes.
- **Admin Console (`/admin`):** Approve student IDs & company KYB, resolve frozen escrow disputes (Release / 50-50 Split / Refund), view append-only audit logs, and verify live **₹0 discrepancy** ledger reconciliation.

## Scripts

```bash
npm run dev          # Start local dev server
npm run build        # Production build
npm run typecheck    # TypeScript check
npm run lint         # ESLint check
npm run test         # Run unit tests (matching, ledger, QR/GPS, passwords)
npm run db:push      # Push Drizzle schema to PostgreSQL
npm run db:seed      # Seed PostgreSQL with starter dataset
```

## Production Setup

Copy `.env.example` to `.env.local` and configure:
- `DATABASE_URL` (PostgreSQL + PostGIS via Supabase/Neon)
- `SESSION_SECRET` & `QR_SIGNING_SECRET`
- Optional: Clerk, Razorpay Route/RazorpayX (`RAZORPAY_*`), Cloudflare R2 (`R2_*`), Upstash Redis, Inngest, Resend, Google Maps.
