import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { getDb } from "@/server/store/demo-store";
import { formatINR } from "@/server/core/format";
import { computeJobMatch } from "@/server/core/matching";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const db = getDb();
  const sampleProfile = db.studentProfiles[0];
  const featuredJobs = db.jobs
    .filter((j) => j.status === "OPEN")
    .slice(0, 6)
    .map((job) => {
      const company = db.companies.find((c) => c.id === job.companyId);
      const match = computeJobMatch(job, sampleProfile);
      return { job, company, match };
    });

  const openCount = db.jobs.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS").length;
  const totalEscrowMinor = db.jobs.reduce((sum, j) => sum + j.escrowFundedMinor, 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Zap className="h-5 w-5 fill-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Grab<span className="text-indigo-600">Job</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900 transition">
              How It Works
            </a>
            <a href="#featured" className="hover:text-slate-900 transition">
              Live Gigs
            </a>
            <a href="#portals" className="hover:text-slate-900 transition">
              Portals
            </a>
            <a href="#benefits" className="hover:text-slate-900 transition">
              Benefits
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/company"
              className="hidden sm:inline-flex items-center rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Hire Students
            </Link>
            <Link
              href="/student"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              Find Flexible Gigs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b bg-white hero-grid">
        <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-indigo-100/70 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-emerald-100/60 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Built exclusively for college students &bull; Zero rigid shifts
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.08]">
                Earn on your <span className="text-indigo-600">schedule</span>.
                <br />
                Build real experience.
              </h1>

              <p className="mt-5 max-w-xl text-base text-slate-600 sm:text-lg leading-relaxed">
                Grab Job connects students directly with verified local businesses, startups, and
                event organizers for few-hour gigs and 1–4 week projects—backed by escrow, TL
                verification, and rapid UPI payouts with performance bonuses.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/student"
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition"
                >
                  Open Student Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/company/post"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-card hover:bg-slate-50 transition"
                >
                  Post a Gig or Project
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
                <div className="rounded-2xl border bg-white/90 p-3.5 shadow-card">
                  <p className="text-2xl font-extrabold text-slate-900">{openCount}+</p>
                  <p className="text-xs font-medium text-slate-500">Live verified roles</p>
                </div>
                <div className="rounded-2xl border bg-white/90 p-3.5 shadow-card">
                  <p className="text-2xl font-extrabold text-emerald-600">
                    {formatINR(totalEscrowMinor)}
                  </p>
                  <p className="text-xs font-medium text-slate-500">Protected in escrow</p>
                </div>
                <div className="rounded-2xl border bg-white/90 p-3.5 shadow-card">
                  <p className="text-2xl font-extrabold text-indigo-600">24h</p>
                  <p className="text-xs font-medium text-slate-500">Avg. verified payout</p>
                </div>
              </div>
            </div>

            {/* Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl shadow-slate-200/70">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                    <Sparkles className="h-3.5 w-3.5" />
                    Smart Match Engine
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {featuredJobs[0]?.match.score ?? 94}% Match
                  </span>
                </div>

                {featuredJobs[0] && (
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {featuredJobs[0].job.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {featuredJobs[0].company?.name} &bull; Verified Partner
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {featuredJobs[0].match.reasons.map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          {r}
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-100">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Base Payout</p>
                        <p className="text-xl font-extrabold text-slate-900">
                          {formatINR(featuredJobs[0].job.payAmountMinor)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Bonus Pool</p>
                        <p className="text-xl font-extrabold text-amber-600">
                          +{formatINR(featuredJobs[0].job.bonusBudgetMinor)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {featuredJobs[0].job.durationLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Escrow Pre-funded
                      </span>
                    </div>

                    <Link
                      href="/student"
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-indigo-600 transition"
                    >
                      Try Live Smart Feed
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">How It Works</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            From class schedule to verified payout in 4 steps
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Create Student Profile",
              desc: "Set free hours around classes & exams, preferred campus radius, skills, and monthly income goal.",
              icon: CalendarClock,
            },
            {
              step: "02",
              title: "Smart Job Matching",
              desc: "Our weighted scoring engine ranks nearby shifts and remote 1–4 week projects tailored to your week.",
              icon: Sparkles,
            },
            {
              step: "03",
              title: "Flexible Work & Check-in",
              desc: "Clock in with a rotating TL QR + 300m geo-fence for events, or upload deliverables for project sprints.",
              icon: QrCode,
            },
            {
              step: "04",
              title: "Verify & Get Paid",
              desc: "Once a Team Lead or HR approves completion, double-entry escrow releases your pay + performance bonus.",
              icon: Wallet,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border bg-white p-6 shadow-card hover:shadow-card-hover transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Opportunities */}
      <section id="featured" className="border-y bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Live Marketplace
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Quick gigs &amp; 1–4 week projects
              </h2>
            </div>
            <Link
              href="/student"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700"
            >
              Browse all with match scores
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map(({ job, company, match }) => (
              <Link
                key={job.id}
                href="/student"
                className="group flex flex-col justify-between rounded-2xl border bg-slate-50/50 p-5 hover:bg-white hover:shadow-card-hover transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        job.jobType === "QUICK_GIG"
                          ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                          : "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
                      }`}
                    >
                      {job.jobType === "QUICK_GIG" ? "Quick Gig" : "1–4 Week Project"}
                    </span>
                    <span className="text-xs font-bold text-emerald-700">{match.score}% match</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition line-clamp-2">
                    {job.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {company?.name ?? "Verified Partner"} &bull; {job.workMode}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{job.location.label}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <div>
                    <p className="text-lg font-extrabold text-slate-900">
                      {formatINR(job.payAmountMinor)}
                      {job.payModel === "HOURLY" ? (
                        <span className="text-xs font-semibold text-slate-500">/hr</span>
                      ) : null}
                    </p>
                    {job.bonusBudgetMinor > 0 && (
                      <p className="text-[11px] font-semibold text-amber-600">
                        Up to +{formatINR(job.bonusBudgetMinor)} bonus
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600 transition">
                    {job.durationLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Explore All 4 Portals */}
      <section id="portals" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Interactive Full-Stack Demo
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Explore all four role workspaces
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every action persists to a real double-entry escrow ledger so you can test the full
            end-to-end flow from posting a job to UPI payout settlement.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/student",
              title: "Student Portal",
              desc: "Smart-matched feed, weekly class availability grid, rotating QR check-in, deliverables & wallet.",
              icon: Users,
              accent: "bg-indigo-600",
            },
            {
              href: "/company",
              title: "Company & Organizers",
              desc: "Post gigs or 1–4 week projects, auto-fund escrow with fee preview, review & hire top matches.",
              icon: Building2,
              accent: "bg-slate-900",
            },
            {
              href: "/verifier",
              title: "Team Lead / HR",
              desc: "Live 30-second rotating QR code screen, attendance roster, verify work & award bonuses.",
              icon: QrCode,
              accent: "bg-emerald-600",
            },
            {
              href: "/admin",
              title: "Platform Admin",
              desc: "Approve student IDs & company KYB, resolve disputes, audit logs & live ₹0 ledger reconciliation.",
              icon: ShieldCheck,
              accent: "bg-amber-600",
            },
          ].map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.href}
                href={portal.href}
                className="group flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-card hover:shadow-card-hover transition"
              >
                <div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${portal.accent} text-white`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{portal.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{portal.desc}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 group-hover:translate-x-0.5 transition">
                  Open workspace
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Benefits Split */}
      <section id="benefits" className="border-t bg-slate-900 text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl bg-white/5 border border-white/10 p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
                <TrendingUp className="h-3.5 w-3.5" />
                For Students
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Financial freedom without sacrificing grades</h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-300">
                {[
                  "Block lectures, labs, and exam weeks so clashing shifts never appear.",
                  "Rapid per-task, daily, or weekly UPI payouts once TL/HR verifies.",
                  "Earn performance bonuses and build verified real-world work experience.",
                  "Zero payment ghosting — companies pre-fund escrow before posting.",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-white/5 border border-white/10 p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                <Building2 className="h-3.5 w-3.5" />
                For Companies &amp; Organizers
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">On-demand vetted talent, zero hiring overhead</h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-300">
                {[
                  "Fill event crews, cafe shifts, or video/UI sprints within hours.",
                  "Rotating QR + 300m GPS check-in guarantees genuine on-site attendance.",
                  "Assign Team Leads or HR verifiers scoped directly to each job.",
                  "Transparent 10% fee with automatic refund of unspent bonus pools.",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-indigo-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">Grab Job &mdash; Student Gig Marketplace</p>
          <p>Next.js App Router &bull; TypeScript &bull; Drizzle PostgreSQL/PostGIS &bull; Double-Entry Ledger</p>
        </div>
      </footer>
    </div>
  );
}
