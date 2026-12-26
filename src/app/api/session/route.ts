import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { poolForWorkspace, isDatabaseConfigured } from "@/db";
import {
  adminReady,
  cookieName,
  digest,
  fail,
  hashPassword,
  lifetime,
  noStore,
  random,
  same,
  sameOrigin,
  transaction,
} from "@/lib/access";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  if (!isDatabaseConfigured) return fail("Database required.", 503);
  if (Number(req.headers.get("content-length")) > 8192)
    return fail("Form too large.", 413);
  const f = await req.formData().catch(() => null);
  if (!f) return fail("Invalid form");
  const value = (k: string) => String(f.get(k) ?? "");
  const platform = value("mode") === "platform";
  const activation = value("mode") === "join";
  const slug = value("slug").trim().toLowerCase().slice(0, 40);
  const email = value("email").trim().toLowerCase().slice(0, 254);
  const pass = value("password");
  const token = value("token");
  const origin = req.headers.get("origin")!;
  const old = (await cookies()).get(cookieName)?.value;
  const response = (path: string, key?: string) => {
    const r = NextResponse.redirect(new URL(path, origin), {
      status: 303,
      headers: noStore,
    });
    if (key !== undefined)
      r.cookies.set(cookieName, key, {
        httpOnly: true,
        sameSite: "lax",
        secure: origin.startsWith("https://"),
        path: "/",
        maxAge: key ? lifetime : 0,
      });
    return r;
  };
  const deny = () =>
    response(
      activation
        ? "/join?error=1"
        : platform
          ? "/login?platform=1&error=1"
          : "/login?error=1&org=" + encodeURIComponent(slug),
    );
  const db = poolForWorkspace();
  if (value("logout") === "1") {
    if (old)
      await db.query("DELETE FROM teams.sessions WHERE digest=$1", [
        digest(old),
      ]);
    return response("/login", "");
  }
  if (!adminReady()) return deny();
  const key = random();
  let person: string | null = null;
  let expectedHash: string | null = null;
  if (platform) {
    if (!same(value("key"), process.env.PLATFORM_ADMIN_KEY!)) return deny();
  } else {
    if (!pass || pass.length > 128) return deny();
    if (activation) {
      if (!/^[\w-]{43}$/.test(token) || pass.length < 12) return deny();
      const {
        rows: [invite],
      } = await db.query(
        `SELECT p.id FROM teams.people p JOIN teams.companies c ON c.id=p.company_id
    WHERE p.invite_hash=$1 AND p.invite_until>now() AND p.enabled AND teams.current_state(c) IN ('trial','active')`,
        [digest(token)],
      );
      if (!invite) return deny();
      person = invite.id;
      expectedHash = await hashPassword(pass);
    } else {
      const {
        rows: [p],
      } = await db.query(
        `SELECT p.id,p.password_hash FROM teams.people p JOIN teams.companies c ON p.company_id=c.id
    WHERE c.slug=$1 AND p.email=$2 AND p.enabled AND p.password_hash IS NOT NULL`,
        [slug, email],
      );
      if (!p) return deny();
      const {
        rows: [bucket],
      } = await db.query(
        `INSERT INTO teams.logins VALUES($1,1,now()+interval '10 minutes') ON CONFLICT(bucket) DO UPDATE SET
    attempts=CASE WHEN logins.until_at<=now() THEN 1 ELSE logins.attempts+1 END,
    until_at=CASE WHEN logins.until_at<=now() THEN now()+interval '10 minutes' ELSE logins.until_at END RETURNING attempts`,
        [p.id],
      );
      if (bucket.attempts > 10) return deny();
      if (
        !same(
          await hashPassword(pass, p.password_hash.split(".")[0]),
          p.password_hash,
        )
      )
        return deny();
      person = p.id;
      expectedHash = p.password_hash;
    }
  }
  const ok = await transaction(async (c) => {
    if (person) {
      if (activation) {
        const open = await c.query(
          `SELECT 1 FROM teams.companies c JOIN teams.people p ON c.id=p.company_id
           WHERE p.id=$1 AND teams.current_state(c) IN ('active','trial') FOR SHARE OF c`,
          [person],
        );
        if (!open.rowCount) return false;
        const res = await c.query(
          `UPDATE teams.people SET password_hash=$1,invite_hash=null,invite_until=null WHERE id=$2 AND enabled AND invite_hash=$3 AND invite_until>now() RETURNING company_id`,
          [expectedHash, person, digest(token)],
        );
        if (!res.rowCount) return false;
        await c.query("DELETE FROM teams.sessions WHERE person_id=$1", [
          person,
        ]);
      }
      const found = await c.query(
        `SELECT 1 FROM teams.people p JOIN teams.companies c ON c.id=p.company_id WHERE p.id=$1 AND p.password_hash=$2 AND p.enabled AND teams.current_state(c) IN ('active','trial') FOR SHARE OF p,c`,
        [person, expectedHash],
      );
      if (!found.rowCount) return false;
      await c.query("DELETE FROM teams.logins WHERE bucket=$1", [person]);
    }
    if (old)
      await c.query("DELETE FROM teams.sessions WHERE digest=$1", [
        digest(old),
      ]);
    await c.query(
      "INSERT INTO teams.sessions VALUES($1,$2,$3,now()+interval '8 hours')",
      [
        digest(key),
        person,
        platform ? digest(process.env.PLATFORM_ADMIN_KEY!) : null,
      ],
    );
    return true;
  });
  return ok
    ? response(platform ? "/admin" : activation ? "/team" : "/", key)
    : deny();
}
