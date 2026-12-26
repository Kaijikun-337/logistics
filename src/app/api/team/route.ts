import { access, fail, noStore, tenant } from "@/lib/access";
import {
  issue,
  record,
  revoke,
  validEmail,
  handleError,
  idOK,
} from "@/lib/management";
const json = (data: unknown) => Response.json(data, { headers: noStore });
export async function GET(req: Request) {
  const me = await access(req, "owner");
  if (me instanceof Response) return me;
  return tenant(me.company, async (c) => {
    const members = await c.query(
      `SELECT id,email,role, CASE WHEN NOT enabled THEN 'Disabled' WHEN password_hash IS NOT NULL THEN 'Active' WHEN invite_until>now() THEN 'Invited' ELSE 'Expired' END AS status FROM teams.people WHERE company_id=$1 ORDER BY (role='Owner') DESC,created_at DESC`,
      [me.company],
    );
    const events = await c.query(
      "SELECT actor,at,event FROM teams.events WHERE company_id=$1 AND actor!='Platform' ORDER BY id DESC LIMIT 15",
      [me.company],
    );
    return json({ members: members.rows, events: events.rows });
  });
}
export async function POST(req: Request) {
  const me = await access(req, "owner");
  if (me instanceof Response) return me;
  const d = await req.json().catch(() => null);
  if (!d || !["invite", "disable", "role", "reset"].includes(d.action))
    return fail("Invalid action.");
  if (
    ["invite", "role"].includes(d.action) &&
    !["Manager", "Dispatcher"].includes(d.role)
  )
    return fail("Choose Manager or Dispatcher.");
  try {
    return await tenant(me.company, async (c) => {
      if (d.action === "invite") {
        const email = validEmail(d.email);
        if (!email) return fail("Check the email.");
        const link = await issue(c, me.company, email, d.role);
        await record(c, me.company, me.email, `Invited ${email} · ${d.role}`);
        return json({ link });
      }
      if (!idOK(d.id)) return fail("Invalid member.");
      const {
        rows: [target],
      } = await c.query(
        "SELECT * FROM teams.people WHERE company_id=$1 AND id=$2 AND role!='Owner' FOR UPDATE",
        [me.company, d.id],
      );
      if (!target) return fail("Team member not found.", 404);
      if (d.action === "reset") {
        const link = await issue(
          c,
          me.company,
          target.email,
          target.role,
          target.id,
        );
        await record(
          c,
          me.company,
          me.email,
          `New invitation · ${target.email}`,
        );
        return json({ link });
      }
      if (d.action === "disable")
        await c.query(
          "UPDATE teams.people SET enabled=false,password_hash=null,invite_hash=null,invite_until=null WHERE company_id=$1 AND id=$2",
          [me.company, target.id],
        );
      else
        await c.query(
          "UPDATE teams.people SET role=$1 WHERE company_id=$2 AND id=$3",
          [d.role, me.company, target.id],
        );
      await revoke(c, target.id);
      await record(
        c,
        me.company,
        me.email,
        `${target.email} · ${d.action === "disable" ? "Disabled" : d.role}`,
      );
      return json({ ok: true });
    });
  } catch (e) {
    return handleError(e);
  }
}
