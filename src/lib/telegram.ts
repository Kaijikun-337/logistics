import { createHash, createHmac } from "node:crypto";
import type { PoolClient } from "pg";

export function trackingEnabled() {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";
  return (
    !!process.env.DATABASE_URL &&
    /^[A-Za-z0-9_-]{32,128}$/.test(process.env.PLATFORM_ADMIN_KEY || "") &&
    /^[A-Za-z0-9_-]{32,128}$/.test(secret) &&
    secret !== process.env.PLATFORM_ADMIN_KEY &&
    /^[a-zA-Z][a-zA-Z0-9_]{1,28}bot$/i.test(
      process.env.TELEGRAM_BOT_USERNAME || "",
    )
  );
}
export const inviteDigest = (code: string) =>
  createHash("sha256").update(code).digest("hex");
export const cleanup = (pool: PoolClient, org?: string) =>
  org
    ? pool.query(
        "DELETE FROM teams.shares WHERE company_id=$1 AND expires_at<=now()",
        [org],
      )
    : pool.query(
        "DELETE FROM teams.shares s USING teams.companies c WHERE s.company_id=c.id AND (s.expires_at<=now() OR teams.current_state(c) NOT IN ('active','trial') OR c.plan='Essential')",
      );
type Obj = Record<string, unknown>;
function obj(x: unknown): Obj {
  return x && typeof x === "object" && !Array.isArray(x) ? (x as Obj) : {};
}
function validNumber(x: unknown, max: number): x is number {
  return typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= max;
}
function positive(x: unknown): x is number {
  return typeof x === "number" && Number.isSafeInteger(x) && x > 0;
}
export async function processUpdate(
  pool: PoolClient,
  raw: unknown,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  const update = obj(raw),
    edited = !!update.edited_message,
    m = obj(update.edited_message ?? update.message);
  const chat = obj(m.chat),
    from = obj(m.from);
  if (
    chat.type !== "private" ||
    !positive(chat.id) ||
    chat.id !== from.id ||
    from.is_bot ||
    m.forward_origin ||
    m.forward_date ||
    m.via_bot ||
    m.business_connection_id ||
    !positive(m.message_id) ||
    !positive(m.date) ||
    m.date > now + 30 ||
    typeof update.update_id !== "number" ||
    !Number.isSafeInteger(update.update_id) ||
    update.update_id < 0
  )
    return {};
  const driver = createHmac("sha256", secret)
    .update("driver:" + chat.id)
    .digest("hex");
  const reply = (text: string) => ({
    method: "sendMessage",
    chat_id: chat.id,
    text,
  });
  const command = typeof m.text === "string" ? m.text.trim() : "";
  await cleanup(pool);
  if (!edited && /^\/stop(?:@\w+)?$/i.test(command)) {
    await pool.query(
      "DELETE FROM teams.shares WHERE driver_hash=$1 AND last_update < $2",
      [driver, update.update_id],
    );
    return reply(
      "Waypoint has stopped tracking. Also stop sharing in Telegram to end transmission.",
    );
  }
  const start = command.match(/^\/start ([\w-]{32})$/);
  if (!edited && start) {
    const result = await pool.query(
      `UPDATE teams.shares SET driver_hash=$1,invite_hash=NULL,
      bound_at=now(),last_update=$3,expires_at=now()+interval '15 minutes'
      WHERE invite_hash=$2 AND expires_at>now()
      AND company_id IN (SELECT c.id FROM teams.companies c WHERE teams.current_state(c) IN ('active','trial') AND plan!='Essential')
      RETURNING truck,(SELECT name FROM teams.companies c WHERE c.id=shares.company_id) AS company`,
      [driver, inviteDigest(start[1]), update.update_id],
    );
    if (!result.rowCount)
      return reply("Invite used or expired. Request a new link from dispatch.");
    return reply(
      `${result.rows[0].company} · Truck ${result.rows[0].truck}. When parked, share Live Location in this private chat only if you agree. Dispatch will see your phone’s latest position until sharing ends (maximum 12 hours). No route history in Waypoint. Use /stop to disconnect and stop sharing in Telegram. You can decline by sending /stop.`,
    );
  }
  if (!m.location)
    return edited
      ? {}
      : reply(
          "Open the private invitation from dispatch. Use /stop to disconnect.",
        );
  const point = obj(m.location);
  if (edited && !point.live_period) {
    await pool.query(
      "DELETE FROM teams.shares WHERE driver_hash=$1 AND message_id=$2 AND last_update<$3",
      [driver, m.message_id, update.update_id],
    );
    return {};
  }
  if (!positive(point.live_period))
    return edited
      ? {}
      : reply(
          "Static pins are ignored. Use Location → Share Live Location only if you agree.",
        );
  const observed = edited ? m.edit_date : m.date;
  if (
    !positive(observed) ||
    observed < m.date ||
    observed > now + 30 ||
    !validNumber(point.latitude, 90) ||
    !validNumber(point.longitude, 180)
  )
    return {};
  const expires = m.date + Math.min(43200, point.live_period);
  if (expires <= now || observed >= expires) {
    if (edited)
      await pool.query(
        "DELETE FROM teams.shares WHERE driver_hash=$1 AND message_id=$2 AND last_update<$3",
        [driver, m.message_id, update.update_id],
      );
    return {};
  }
  const result = await pool.query(
    `UPDATE teams.shares SET message_id=$2, last_update=$3,
    observed_at=to_timestamp($4), latitude=$5, longitude=$6, expires_at=to_timestamp($7)
    WHERE driver_hash=$1 AND last_update<$3 AND expires_at>now()
    AND company_id IN (SELECT c.id FROM teams.companies c WHERE teams.current_state(c) IN ('active','trial') AND plan!='Essential')
    AND (observed_at IS NULL OR observed_at<=to_timestamp($4))
    AND to_timestamp($8)>=date_trunc('second',bound_at)-interval '5 seconds'
    AND (($9::boolean AND message_id=$2) OR (NOT $9::boolean AND message_id IS NULL))
    RETURNING truck`,
    [
      driver,
      m.message_id,
      update.update_id,
      observed,
      point.latitude,
      point.longitude,
      expires,
      m.date,
      edited,
    ],
  );
  if (edited) return {};
  return reply(
    result.rowCount
      ? `Sharing with dispatch for ${result.rows[0].truck}. Send /stop to disconnect.`
      : "No pending invitation. Ask dispatch for a new link if needed.",
  );
}
