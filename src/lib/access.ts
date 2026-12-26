import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, timingSafeEqual, scrypt } from "node:crypto";
import type { PoolClient } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { poolForWorkspace, isDatabaseConfigured } from "@/db";
import { isOpen, type Workspace } from "./teams";

export const lifetime = 8 * 3600;
export const cookieName = "waypoint_teams";
export const noStore = { "Cache-Control": "private, no-store" };
export const random = () => randomBytes(32).toString("base64url");
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const adminReady = () =>
  !!isDatabaseConfigured &&
  /^[A-Za-z0-9_-]{32,128}$/.test(process.env.PLATFORM_ADMIN_KEY || "") &&
  process.env.PLATFORM_ADMIN_KEY !== process.env.WAYPOINT_ACCESS_KEY &&
  process.env.PLATFORM_ADMIN_KEY !== process.env.TELEGRAM_WEBHOOK_SECRET;
export function same(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}
export function sameOrigin(req: Request) {
  const expected = process.env.APP_ORIGIN || new URL(req.url).origin;
  return (
    req.headers.get("origin") === expected &&
    (expected.startsWith("https://") ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(expected))
  );
}
export function hashPassword(
  password: string,
  salt = random(),
): Promise<string> {
  return new Promise((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, result) =>
        err ? reject(err) : resolve(salt + "." + result.toString("base64url")),
    ),
  );
}
export async function transaction<T>(fn: (c: PoolClient) => Promise<T>) {
  const c = await poolForWorkspace().connect();
  try {
    await c.query("BEGIN");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export async function scope(c: PoolClient, company: string) {
  await c.query("SELECT set_config('waypoint.company',$1,true)", [company]);
}
export const tenant = <T>(id: string, fn: (c: PoolClient) => Promise<T>) =>
  transaction(async (c) => {
    await scope(c, id);
    return fn(c);
  });
export const scopedDb = <T>(
  id: string,
  fn: (db: NodePgDatabase) => Promise<T>,
) => tenant(id, (c) => fn(drizzle<Record<string, never>, PoolClient>(c)));
export type Actor =
  ({ kind: "member"; effective: string } & Workspace) | { kind: "admin" };
export async function session(): Promise<Actor | null> {
  const key = (await cookies()).get(cookieName)?.value;
  if (!isDatabaseConfigured || !key) return null;
  const {
    rows: [u],
  } = await poolForWorkspace().query(
    `SELECT s.admin_fingerprint,p.id AS "user",p.email,p.role,p.enabled,c.id AS company,c.name,c.slug,c.plan,c.through::text,teams.current_state(c) AS effective
 FROM teams.sessions s LEFT JOIN teams.people p ON s.person_id=p.id LEFT JOIN teams.companies c ON c.id=p.company_id
 WHERE s.digest=$1 AND s.expires_at>now()`,
    [digest(key)],
  );
  if (u?.admin_fingerprint)
    return adminReady() &&
      same(digest(process.env.PLATFORM_ADMIN_KEY!), u.admin_fingerprint)
      ? { kind: "admin" }
      : null;
  if (!u?.enabled || !u.company) return null;
  return {
    kind: "member",
    user: u.user,
    email: u.email,
    role: u.role,
    company: u.company,
    name: u.name,
    slug: u.slug,
    plan: u.plan,
    through: u.through,
    effective: u.effective,
  };
}
export async function requireWorkspace() {
  if (!isDatabaseConfigured) return null;
  const u = await session();
  if (!u) redirect("/login");
  if (u.kind === "admin") redirect("/admin");
  if (!isOpen(u.effective)) redirect("/login?error=closed");
  return u;
}
export const fail = (error: string, status = 400) =>
  Response.json({ error, ok: false }, { status, headers: noStore });
export async function access(
  req: Request,
  permission: "member" | "manage" | "owner" | "fleet" = "member",
) {
  if (req.method !== "GET" && !sameOrigin(req))
    return fail("Invalid origin.", 403);
  if (!isDatabaseConfigured)
    return fail("Demo mode. Connect a database to save data.", 503);
  const u = await session();
  if (!u) return fail("Sign in again.", 401);
  if (u.kind !== "member" || !isOpen(u.effective))
    return fail("Workspace access unavailable.", 403);
  const expected = req.headers.get("x-workspace");
  if (expected && expected !== u.company)
    return fail("Account changed. Reload the workspace.", 409);
  if (
    (permission === "owner" && u.role !== "Owner") ||
    (permission === "manage" && u.role === "Dispatcher") ||
    (permission === "fleet" && u.plan === "Essential")
  )
    return fail("Permission denied.", 403);
  return u;
}
export async function reject(req: Request) {
  if (!isDatabaseConfigured)
    return sameOrigin(req) ? null : fail("Invalid origin.", 403);
  const u = await access(req);
  return u instanceof Response ? u : null;
}
