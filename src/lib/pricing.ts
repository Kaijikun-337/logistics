/**
 * Client-facing offer content.
 *
 * IMPORTANT: everything in this file is safe to show a customer.
 * Internal notes — floor prices, walk-away rules, objection scripts, margins —
 * must never live here, because this renders as a public page in the demo.
 * Internal guidance belongs in docs/CHEATSHEET.md and CONTEXT.md.
 */

export type Tier = {
  id: string;
  name: string;
  tagline: string;
  build: number;
  monthly: number;
  term: string;
  recommended?: boolean;
  buildNote?: string;
  includes: string[];
  supportIncluded: string;
};

export type FeatureRow = {
  label: string;
  group: "Data" | "Dashboard" | "Access" | "Retention" | "Service";
  values: [string | boolean, string | boolean, string | boolean];
};

export const CURRENCY = "USD";

export const TIERS: Tier[] = [
  {
    id: "essential",
    name: "Essential",
    tagline: "See the week accurately, from any device.",
    build: 3400,
    monthly: 350,
    term: "Month-to-month · cancel with 30 days notice",
    includes: [
      "Direct Google Sheets connection, refresh within 60 seconds",
      "KPI strip, driver leaderboard and week heatmap",
      "Audit grid — the sheet's own Rate / Mile / Load # rows",
      "Owner + manager logins",
      "30 days of history",
      "Reconciliation warnings (daily cells vs Total $)",
    ],
    supportIncluded: "1 month included",
  },
  {
    id: "operations",
    name: "Operations",
    tagline: "The full board your dispatcher and owner work from daily.",
    build: 4200,
    monthly: 500,
    term: "6-month service term",
    recommended: true,
    buildNote: "Prefer no commitment? Month-to-month is $4,600.",
    includes: [
      "Everything in Essential",
      "Installable mobile app (works offline on the home screen)",
      "12 months of history + daily database snapshots",
      "Audit log — who viewed, exported or deleted",
      "Telegram daily digest + weekly summary",
      "Driver drill-down with day-by-day status history",
      "Week-over-week comparison between saved weeks",
      "4 hours of changes each month, CSV export anytime",
    ],
    supportIncluded: "3 months included",
  },
  {
    id: "complete",
    name: "Complete",
    tagline: "For a fleet that wants the board to answer more questions.",
    build: 5900,
    monthly: 650,
    term: "6-month service term",
    includes: [
      "Everything in Operations",
      "One extra dashboard of your choice (lane P&L, driver scorecard or fuel)",
      "Priority support — 4 hour response window",
      "Quarterly review call with a written summary",
      "Guided onboarding session for your team (recorded)",
    ],
    supportIncluded: "6 months included",
  },
];

export const FEATURES: FeatureRow[] = [
  { group: "Data", label: "Direct Google Sheets sync (≤60 s)", values: [true, true, true] },
  { group: "Data", label: "Reconciliation warnings vs Total $", values: [true, true, true] },
  { group: "Data", label: "Daily database snapshots", values: [false, true, true] },
  { group: "Data", label: "Historical backfill of past weeks", values: ["Optional", true, true] },
  { group: "Dashboard", label: "KPI strip, leaderboard, sparklines", values: [true, true, true] },
  { group: "Dashboard", label: "Week heatmap + audit grid", values: [true, true, true] },
  { group: "Dashboard", label: "Driver drill-down", values: ["Basic", true, true] },
  { group: "Dashboard", label: "Week-over-week comparison", values: [false, true, true] },
  { group: "Dashboard", label: "Extra dashboard of your choice", values: [false, false, true] },
  { group: "Access", label: "Logins (owner + manager)", values: [true, true, true] },
  { group: "Access", label: "Audit log of views / exports / deletes", values: [false, true, true] },
  { group: "Access", label: "Installable mobile app (PWA)", values: [false, true, true] },
  { group: "Retention", label: "History retained", values: ["30 days", "12 months", "12 months + export"] },
  { group: "Service", label: "Telegram daily & weekly digest", values: [false, true, true] },
  { group: "Service", label: "Changes included each month", values: ["2 hours", "4 hours", "6 hours"] },
  { group: "Service", label: "Response window", values: ["48 hours", "24 hours", "4 hours"] },
];

export const PAYMENT_STEPS = [
  {
    step: "1",
    title: "When the live connection works",
    amount: 1000,
    body: "Your Google Sheet updates the dashboard automatically, on your data. No spreadsheets to re-upload.",
  },
  {
    step: "2",
    title: "At launch",
    amountLabel: "Balance + first service month",
    body: "The remaining build amount plus the first month of service. Your team starts using it the same day.",
  },
];

export const ADDONS = [
  { label: "Additional dashboard (lane P&L, scorecard, fuel)", price: "$400 – 900 each" },
  { label: "Historical backfill of previous weeks", price: "$500 – 1,200" },
  { label: "Additional company / entity", price: "$1,200 – 2,000" },
  { label: "Driver pay or settlement calculation", price: "$900 – 1,800" },
  { label: "Invoice / accounting export", price: "$500 – 800" },
  { label: "ELD / telematics integration (automatic miles)", price: "$1,500 – 3,000" },
  { label: "Instant refresh via webhook (instead of 60 s)", price: "$700" },
  { label: "Spreadsheet restructure, new column or new KPI", price: "$75 / hour" },
  { label: "Source-code buyout (if you ever want to own and run it yourself)", price: "Quoted on request" },
];

export const EXCLUSIONS = [
  "Maintaining or cleaning up the spreadsheet itself — the board shows what the sheet says",
  "Guaranteeing the underlying data is correct (warnings help you spot problems early)",
  "24/7 support or contractual SLA penalties",
  "Unlimited changes outside the monthly hours",
  "Instant, real-time refresh — the standard is 60 seconds",
];

export const TIMELINE = [
  {
    label: "Live Google Sheets connection",
    detail: "Your sheet updates the dashboard automatically — no uploading files",
    duration: "Days 1–2",
  },
  {
    label: "Core setup",
    detail: "Dashboard on your data, logins for owner and manager, mobile layout",
    duration: "Days 3–4",
  },
  {
    label: "Feedback and launch",
    detail: "Your notes applied, short training, production launch",
    duration: "Day 5",
  },
];

export const TIMELINE_NOTE =
  "Most of the dashboard already exists and is running on your data, so the remaining work is the live connection, the logins and your feedback round — roughly five working days once the requirement list and sheet access are confirmed.";

export const SERVICE_INCLUDED = [
  "Hosting, SSL, uptime monitoring and error alerts",
  "Google Sheets access upkeep — credentials, quotas, column mapping checks",
  "Daily backups and 12 months of history",
  "Included hours of changes each month (extra at $75/hour)",
  "Telegram daily digest and weekly summary",
  "Bug fixes while subscribed — the warranty does not expire",
  "A one-page monthly health report",
];

export const SERVICE_TERMS = [
  "Service is paid monthly — never in one large upfront sum",
  "Price is locked for 12 months, then reviewed with a maximum 10% annual adjustment",
  "Cancel with 30 days notice; there is no long lock-in",
  "If service lapses, the dashboard becomes read-only and syncing pauses — your data is never deleted and remains exportable at any time",
  "One payment restores everything immediately",
];

export const GUARANTEES = [
  {
    title: "A person accountable after launch",
    body: "I host, monitor and maintain the running system, so there is one named person responsible for it staying online — not a file handed over and forgotten.",
  },
  {
    title: "Your data stays yours",
    body: "Export every record to CSV whenever you want. Your data is never held hostage, and access is never blocked to settle an invoice.",
  },
  { title: "60-day bug warranty", body: "If it does not do what the specification says, I fix it free." },
  { title: "Fixed price, fixed scope", body: "The number in this offer does not move unless you ask for more scope." },
];

export const FINDINGS = [
  {
    title: "A total that does not match its own cells",
    body: "On the week I tested, the daily rate cells add up to $45,550 while Total $ shows $45,300. Both numbers are on the same row — impossible to spot by eye.",
  },
  {
    title: "Statuses hidden inside the Load # row",
    body: "HOME, ENROUTE and OOS are recorded in the Load # line, so ordinary summaries silently drop them and the week looks busier than it was.",
  },
  {
    title: "Two rows that look like drivers",
    body: "The fleet totals row and a summary row with a name both sit in the same shape as a driver block, so they get counted as people.",
  },
];

export const TIER_CARDS_NOTE = "Prices in USD. The build is billed once; service is billed monthly.";

/** Totals shown in the payment section, per tier. */
export function paymentSummary(tier: Tier) {
  const balance = tier.build - 1000;
  return {
    first: 1000,
    balance,
    monthly: tier.monthly,
    launchTotal: balance + tier.monthly,
    yearOne: tier.build + tier.monthly * 11,
  };
}

export function money(value: number): string {
  return `$${value.toLocaleString("en-US")}`;
}
