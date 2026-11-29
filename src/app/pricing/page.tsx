import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Clock,
  Compass,
  FileSheet,
  Grid,
  Layers,
  RouteMark,
  Sparkle,
  Truck,
  X,
} from "@/components/icons";
import { PrintButton } from "@/components/print-button";
import {
  ADDONS,
  EXCLUSIONS,
  FEATURES,
  FINDINGS,
  GUARANTEES,
  PAYMENT_STEPS,
  SERVICE_INCLUDED,
  SERVICE_TERMS,
  TIERS,
  TIER_CARDS_NOTE,
  TIMELINE,
  money,
  paymentSummary,
  type Tier,
} from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Waypoint — Offer & packages",
  description:
    "Packages, scope and terms for the Waypoint Gross Board dashboard: direct Google Sheets sync, driver leaderboard, week heatmap and mobile access for owners and managers.",
};

const GROUP_ORDER = ["Data", "Dashboard", "Access", "Retention", "Service"] as const;

function Value({ value }: { value: string | boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Check className="h-3 w-3" strokeWidth={2.6} />
      </span>
    );
  }
  if (value === false) {
    return <span className="text-muted/40">—</span>;
  }
  return <span className="text-[11px] font-medium text-ink-soft">{value}</span>;
}

function TierCard({ tier }: { tier: Tier }) {
  const summary = paymentSummary(tier);
  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-surface p-5 shadow-card ${
        tier.recommended ? "border-brand/45 ring-1 ring-brand/15" : "border-line"
      }`}
    >
      {tier.recommended ? (
        <span className="absolute -top-2.5 left-5 rounded-full bg-brand px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.1em] text-white uppercase">
          Recommended
        </span>
      ) : null}

      <p className="text-[13px] font-semibold tracking-[-0.01em] text-ink">{tier.name}</p>
      <p className="mt-1 min-h-[32px] text-[11.5px] leading-snug text-muted">{tier.tagline}</p>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="num text-[30px] leading-none font-semibold tracking-[-0.03em] text-ink">{money(tier.build)}</span>
        <span className="text-[11px] text-muted">one-time</span>
      </div>
      <p className="num mt-1 text-[12.5px] font-medium text-brand">
        then {money(tier.monthly)}<span className="font-normal text-muted"> / month</span>
      </p>
      <p className="mt-1 text-[10.5px] text-muted">{tier.term}</p>
      {tier.buildNote ? <p className="mt-1 text-[10.5px] text-muted">{tier.buildNote}</p> : null}

      <div className="mt-3 rounded-lg border border-line bg-canvas/60 px-2.5 py-2">
        <p className="text-[9.5px] font-semibold tracking-[0.1em] text-muted uppercase">Payment schedule</p>
        <p className="num mt-0.5 text-[11px] leading-relaxed text-ink-soft">
          {money(summary.first)} when sync works
          <br />
          {money(summary.balance)} + {money(summary.monthly)} at launch
        </p>
      </div>

      <ul className="mt-4 space-y-1.5">
        {tier.includes.map((item) => (
          <li key={item} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-soft">
            <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand" strokeWidth={2.4} />
            {item}
          </li>
        ))}
      </ul>

      <p className="mt-auto pt-4 text-[10.5px] text-muted">
        Support: {tier.supportIncluded}, then {money(tier.monthly)}/month.
      </p>
      <a
        href="/#top"
        className={`mt-2 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-medium transition ${
          tier.recommended ? "bg-brand text-white hover:bg-brand-deep" : "border border-line text-ink-soft hover:border-brand/40 hover:text-brand"
        }`}
      >
        See it on your data
        <ArrowRight className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

export default function PricingPage() {
  const validUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-brand-soft">
              <RouteMark className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[14px] leading-tight font-semibold tracking-[-0.01em] text-ink">Waypoint</p>
              <p className="text-[9.5px] tracking-[0.12em] text-muted uppercase">Gross board dashboard · offer</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PrintButton />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-2 text-[12px] font-medium text-white transition hover:bg-brand-deep"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Open the demo
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6">
        {/* Intro */}
        <div className="animate-rise">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pr-3 pl-1.5 text-[10.5px] font-medium tracking-[0.14em] text-muted uppercase">
            <span className="rounded-full bg-brand px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.12em] text-white">Offer</span>
            Prepared for your fleet · valid until {validUntil}
          </div>
          <h1 className="mt-4 max-w-3xl text-[clamp(1.9rem,3.8vw,2.8rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-ink">
            Your weekly Gross Board, turned into a dashboard your team opens every morning.
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-ink-soft">
            The board you already keep stays exactly as it is. Waypoint reads it directly from Google Sheets and
            presents the same week so that a driver&apos;s gross, miles and per-mile rate can be read in seconds — on a
            phone, behind a login.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: <Banknote className="h-3.5 w-3.5" />, label: "Fleet gross, current week", value: "$40,825", hint: "≈ $2.1M per year" },
              { icon: <Clock className="h-3.5 w-3.5" />, label: "Manual consolidation", value: "≈200 h / year", hint: "4 hours every week" },
              { icon: <Compass className="h-3.5 w-3.5" />, label: "Reconciliation gap found", value: "$250", hint: "on one week alone" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-line bg-surface p-3.5">
                <div className="flex items-center gap-1.5 text-muted">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md border border-brand/15 bg-brand-soft text-brand">
                    {item.icon}
                  </span>
                  <p className="text-[9.5px] font-semibold tracking-[0.1em] uppercase">{item.label}</p>
                </div>
                <p className="num mt-2 text-[20px] leading-none font-semibold text-ink">{item.value}</p>
                <p className="mt-1 text-[10.5px] text-muted">{item.hint}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Three packages */}
        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Three ways to start</h2>
              <p className="mt-1 text-[12px] text-muted">{TIER_CARDS_NOTE}</p>
            </div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand-soft px-2.5 py-1 text-[10.5px] font-medium text-brand">
              <Sparkle className="h-3 w-3" />
              Operations is what most fleets of your size choose
            </p>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {TIERS.map((tier) => (
              <TierCard key={tier.id} tier={tier} />
            ))}
          </div>
        </section>

        {/* Payment schedule */}
        <section className="mt-8 rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-brand" />
            <h2 className="text-[15px] font-semibold text-ink">How payment works</h2>
          </div>
          <p className="mt-1 text-[12px] text-muted">
            Two payments, each tied to something you can see working. No large upfront sum.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PAYMENT_STEPS.map((step) => (
              <div key={step.step} className="rounded-xl border border-line bg-canvas/50 p-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand font-mono text-[10px] text-white">
                    {step.step}
                  </span>
                  <p className="text-[12px] font-semibold text-ink">{step.title}</p>
                </div>
                <p className="num mt-2 text-[19px] leading-none font-semibold text-brand">
                  {"amount" in step && step.amount ? money(step.amount) : step.amountLabel}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">{step.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-line">
            <table className="w-full border-collapse text-[11.5px]">
              <thead>
                <tr className="bg-canvas/80 text-left">
                  <th className="px-3 py-2 text-[9.5px] font-semibold tracking-[0.08em] text-muted uppercase">Package</th>
                  <th className="px-3 py-2 text-right text-[9.5px] font-semibold tracking-[0.08em] text-muted uppercase">When sync works</th>
                  <th className="px-3 py-2 text-right text-[9.5px] font-semibold tracking-[0.08em] text-muted uppercase">At launch</th>
                  <th className="px-3 py-2 text-right text-[9.5px] font-semibold tracking-[0.08em] text-muted uppercase">First year</th>
                </tr>
              </thead>
              <tbody>
                {TIERS.map((tier) => {
                  const summary = paymentSummary(tier);
                  return (
                    <tr key={`pay-${tier.id}`} className="border-t border-line/70">
                      <td className="px-3 py-2 font-medium text-ink">{tier.name}</td>
                      <td className="num px-3 py-2 text-right text-ink-soft">{money(summary.first)}</td>
                      <td className="num px-3 py-2 text-right text-ink-soft">
                        {money(summary.balance)} + {money(summary.monthly)}
                      </td>
                      <td className="num px-3 py-2 text-right font-semibold text-ink">{money(summary.yearOne)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10.5px] text-muted">
            First year = build + 11 service months (the first month is included at launch). Invoices are issued per
            milestone; work pauses if a milestone stays unpaid beyond 10 days.
          </p>
        </section>

        {/* What we found */}
        <section className="mt-8">
          <h2 className="text-[15px] font-semibold text-ink">What we already found in your sheet</h2>
          <p className="mt-1 text-[12px] text-muted">
            Found while testing the parser on your data — these are the first things the dashboard fixes for you.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {FINDINGS.map((finding, index) => (
              <div key={finding.title} className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5">
                <p className="flex items-center gap-1.5 text-[9.5px] font-semibold tracking-[0.1em] text-amber-700 uppercase">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-200/70 font-mono text-[9px] text-amber-900">
                    {index + 1}
                  </span>
                  Finding
                </p>
                <p className="mt-1.5 text-[12px] font-semibold text-ink">{finding.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-amber-950/80">{finding.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature comparison */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <Grid className="h-4 w-4 text-brand" />
              <h2 className="text-[15px] font-semibold text-ink">What is included, side by side</h2>
            </div>
            <p className="text-[10.5px] text-muted">Ask if anything is missing from this list</p>
          </div>
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[11.5px]">
              <thead>
                <tr className="bg-canvas/80">
                  <th className="px-3 py-2 text-left text-[9.5px] font-semibold tracking-[0.08em] text-muted uppercase">Capability</th>
                  {TIERS.map((tier) => (
                    <th key={`head-${tier.id}`} className={`px-3 py-2 text-center text-[10px] font-semibold ${tier.recommended ? "text-brand" : "text-ink"}`}>
                      {tier.name}
                      <span className="num block text-[9px] font-normal text-muted">{money(tier.build)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GROUP_ORDER.map((group) => {
                  const rows = FEATURES.filter((row) => row.group === group);
                  if (rows.length === 0) return null;
                  return (
                    <Fragment key={`group-${group}`}>
                      <tr className="bg-canvas/50">
                        <td colSpan={4} className="px-3 py-1.5 text-[9px] font-semibold tracking-[0.12em] text-muted uppercase">
                          {group}
                        </td>
                      </tr>
                      {rows.map((row) => (
                        <tr key={row.label} className="border-t border-line/60">
                          <td className="px-3 py-2 text-ink-soft">{row.label}</td>
                          {row.values.map((value, index) => (
                            <td key={`${row.label}-${index}`} className="px-3 py-2 text-center">
                              <Value value={value} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Timeline + add-ons */}
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand" />
              <h2 className="text-[15px] font-semibold text-ink">Timeline</h2>
            </div>
            <ol className="mt-3 space-y-2.5">
              {TIMELINE.map((phase, index) => (
                <li key={phase.label} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-canvas font-mono text-[10px] text-brand">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <p className="text-[12px] font-medium text-ink">{phase.label}</p>
                      <span className="num rounded-full bg-canvas px-1.5 py-0.5 text-[9.5px] text-muted">{phase.weeks}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">{phase.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-3 rounded-lg border border-line bg-canvas/50 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
              Dates start once the requirement list and sheet access are confirmed. The live connection appears first, so
              there is something working for you within two weeks.
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand" />
              <h2 className="text-[15px] font-semibold text-ink">Optional additions</h2>
            </div>
            <p className="mt-1 text-[11px] text-muted">Priced upfront, so there is never a surprise later.</p>
            <ul className="mt-3 divide-y divide-line/70">
              {ADDONS.map((addon) => (
                <li key={addon.label} className="flex items-start justify-between gap-3 py-1.5">
                  <span className="text-[11px] leading-snug text-ink-soft">{addon.label}</span>
                  <span className="num shrink-0 text-[11px] font-medium text-ink">{addon.price}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Service plan */}
        <section className="mt-8 rounded-2xl border border-brand/25 bg-brand-soft/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand" />
              <h2 className="text-[15px] font-semibold text-ink">Monthly service</h2>
            </div>
            <p className="num rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-brand">
              $350 · $500 · $650 / month
            </p>
          </div>
          <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-ink-soft">
            A spreadsheet-connected dashboard needs care: sheet access, backups and small changes. Service keeps it
            running rather than handing you a file and walking away.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[9.5px] font-semibold tracking-[0.12em] text-muted uppercase">Included every month</p>
              <ul className="mt-2 space-y-1.5">
                {SERVICE_INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-soft">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand" strokeWidth={2.4} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[9.5px] font-semibold tracking-[0.12em] text-muted uppercase">How it works</p>
              <ul className="mt-2 space-y-1.5">
                {SERVICE_TERMS.map((item) => (
                  <li key={item} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-soft">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Guarantees */}
        <section className="mt-8">
          <h2 className="text-[15px] font-semibold text-ink">What protects you</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUARANTEES.map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-surface p-3.5">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                  <Check className="h-3.5 w-3.5 text-brand" strokeWidth={2.4} />
                  {item.title}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Exclusions */}
        <section className="mt-8 rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-[15px] font-semibold text-ink">Deliberately not included</h2>
          <p className="mt-1 text-[11.5px] text-muted">So that expectations are clear from day one.</p>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {EXCLUSIONS.map((item) => (
              <li key={item} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-soft">
                <X className="mt-0.5 h-3 w-3 shrink-0 text-muted/60" strokeWidth={2.4} />
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* Next steps */}
        <section className="mt-8 rounded-2xl border border-line bg-canvas-deep/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Next three steps</h2>
              <ol className="mt-2 space-y-1 text-[11.5px] text-ink-soft">
                <li>1. Confirm the package and the requirement list.</li>
                <li>2. Share read access to the Google Sheet — the live connection is built first.</li>
                <li>3. You see your own data updating within two weeks.</li>
              </ol>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/#top"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-[12.5px] font-medium text-white transition hover:bg-brand-deep"
              >
                <FileSheet className="h-3.5 w-3.5" />
                Open the live demo
              </a>
              <PrintButton label="Save this offer" />
            </div>
          </div>
          <p className="mt-3 text-[10.5px] text-muted">
            Offer valid until {validUntil}. Prices in USD; the build is billed once and service monthly. Demo data shown
            in the application is used with your permission and stays on your infrastructure once launched.
          </p>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-2 px-4 pb-8 text-[11px] text-muted sm:px-6">
        <p className="flex items-center gap-1.5">
          <RouteMark className="h-4 w-4 text-brand" />
          Waypoint · Gross board dashboard
        </p>
        <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-brand">
          Back to the demo
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </div>
  );
}
