export const plans = ["Essential", "Operations", "Enterprise"] as const;
export const states = ["trial", "active", "suspended", "cancelled"] as const;
export type Role = "Owner" | "Manager" | "Dispatcher";
export type Subscription = {
  id: string;
  name: string;
  slug: string;
  plan: (typeof plans)[number];
  state: (typeof states)[number];
  effective: string;
  through: string;
  cents: number;
  version: number;
};
export type Company = Subscription & {
  owner: string;
  seats: number;
  pending: boolean;
};
export type Member = {
  id: string;
  email: string;
  role: Role;
  status: "Active" | "Disabled" | "Invited" | "Expired";
};
export type Entry = { actor: string; event: string; at: string; name: string };
export type Workspace = {
  company: string;
  name: string;
  slug: string;
  role: Role;
  email: string;
  plan: string;
  through: string;
  user: string;
};
export const isOpen = (state: string) =>
  state === "active" || state === "trial";
export function usd(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
export function future(days: number, base?: string) {
  const d = base ? new Date(base + "T00:00:00Z") : new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
