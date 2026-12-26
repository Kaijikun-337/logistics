import { randomBytes, randomUUID } from "node:crypto";

import { access, tenant, noStore } from "@/lib/access";
import { trackingEnabled, inviteDigest, cleanup } from "@/lib/telegram";
export const runtime = "nodejs";
const result = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: noStore });
async function handle(req: Request) {
  const me = await access(req, "fleet");
  if (me instanceof Response) return me;
  if (!trackingEnabled())
    return result({ error: "Tracking is not configured." }, 503);
  try {
    return await tenant(me.company, async (pool) => {
      await cleanup(pool, me.company);
      if (req.method === "GET") {
        const list = await pool.query(
          `SELECT id,truck,latitude,longitude,observed_at,expires_at,
      CASE WHEN driver_hash IS NULL THEN 'Invited' WHEN message_id IS NULL THEN 'Waiting'
        WHEN observed_at < now() - interval '5 minutes' THEN 'Stale' ELSE 'Recent' END AS status
      FROM teams.shares WHERE company_id=$1 AND expires_at>now() ORDER BY truck`,
          [me.company],
        );
        return result({ shares: list.rows, serverTime: Date.now() });
      }
      const data = await req.json().catch(() => null);
      if (req.method === "DELETE") {
        if (
          !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(data?.id))
        )
          return result({ error: "Invalid id" }, 400);
        await pool.query(
          "DELETE FROM teams.shares WHERE id=$1 AND company_id=$2",
          [data.id, me.company],
        );
        return result({ ok: true });
      }
      const truck =
        typeof data?.truck === "string"
          ? data.truck
              .replace(/^\s*#?\s*/, "")
              .trim()
              .toUpperCase()
          : "";
      if (!/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(truck))
        return result(
          { error: "Use a truck number or unit code, e.g. TX-103." },
          400,
        );
      const code = randomBytes(24).toString("base64url");
      const insert = await pool.query(
        "INSERT INTO teams.shares (id,truck,invite_hash,company_id) VALUES ($1,$2,$3,$4) ON CONFLICT(company_id,truck) DO NOTHING RETURNING id,expires_at",
        [randomUUID(), truck, inviteDigest(code), me.company],
      );
      if (!insert.rowCount)
        return result(
          {
            error:
              "This truck is on the board. End the previous session first.",
          },
          409,
        );
      return result(
        {
          ...insert.rows[0],
          truck,
          url: `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}`,
        },
        201,
      );
    });
  } catch {
    return result({ error: "Storage unavailable. Check database setup." }, 503);
  }
}
export const GET = handle;
export const POST = handle;
export const DELETE = handle;
