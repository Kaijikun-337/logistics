import { poolForWorkspace } from "@/db";
import {
  fail,
  noStore,
  sameOrigin,
  scope,
  session,
  transaction,
} from "@/lib/access";
import { plans, states, isOpen } from "@/lib/teams";
import { issue, record, handleError, validEmail, idOK } from "@/lib/management";
function describe(plan: string, state: string, cents: number, through: string) {
  const label: Record<string, string> = {
    active: "Активна",
    trial: "Пробная",
    suspended: "На паузе",
    cancelled: "Отменена",
  };
  return `${plan} · ${label[state]} · $${cents / 100} в месяц · до ${through}`;
}
const json = (data: unknown) => Response.json(data, { headers: noStore });
export async function GET() {
  if ((await session())?.kind !== "admin")
    return fail("Войди как администратор.", 403);
  const db = poolForWorkspace();
  const companies =
    await db.query(`SELECT c.id,c.name,c.slug,c.plan,c.state,c.through::text,c.cents,c.version,teams.current_state(c) AS effective,
 p.email AS owner,p.password_hash IS NULL AS pending,(SELECT count(*)::int FROM teams.people WHERE company_id=c.id AND enabled AND password_hash IS NOT NULL) AS seats
 FROM teams.companies c JOIN teams.people p ON p.company_id=c.id AND p.role='Owner' ORDER BY c.created_at DESC`);
  const events = await db.query(
    "SELECT c.name,e.at,e.event,e.actor FROM teams.events e JOIN teams.companies c ON e.company_id=c.id WHERE e.actor='Platform' ORDER BY e.id DESC LIMIT 20",
  );
  return json({ companies: companies.rows, events: events.rows });
}
export async function POST(req: Request) {
  if (!sameOrigin(req) || (await session())?.kind !== "admin")
    return fail("Войди как администратор.", 403);
  const d = await req.json().catch(() => null);
  if (!d || !["create", "save", "ownerLink"].includes(d.action))
    return fail("Неизвестное действие.");
  const name = typeof d.name === "string" ? d.name.trim() : "";
  const slug = typeof d.slug === "string" ? d.slug.trim().toLowerCase() : "";
  const owner = validEmail(d.owner);
  if (d.action !== "ownerLink") {
    if (
      !name ||
      name.length > 90 ||
      !plans.includes(d.plan) ||
      !states.includes(d.state) ||
      !Number.isSafeInteger(d.cents) ||
      d.cents < 0 ||
      d.cents > 100000000
    )
      return fail("Проверь название, тариф, статус и цену.");
    if (
      typeof d.through !== "string" ||
      !/^20\d\d-\d\d-\d\d$/.test(d.through) ||
      !Number.isFinite(Date.parse(d.through)) ||
      new Date(d.through).toISOString().slice(0, 10) !== d.through
    )
      return fail("Проверь дату окончания.");
    if (isOpen(d.state) && d.through < new Date().toISOString().slice(0, 10))
      return fail("Для доступа выбери сегодняшнюю или будущую дату.");
  }
  if (
    d.action === "create" &&
    (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug) || !owner || !isOpen(d.state))
  )
    return fail("Проверь код компании, адрес владельца и статус.");
  if (d.action !== "create" && (!idOK(d.id) || !Number.isInteger(d.version)))
    return fail("Обнови список компаний.");
  try {
    return await transaction(async (c) => {
      if (d.action === "create") {
        const {
          rows: [org],
        } = await c.query(
          "INSERT INTO teams.companies(name,slug,plan,state,cents,through) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
          [name, slug, d.plan, d.state, d.cents, d.through],
        );
        const link = await issue(c, org.id, owner, "Owner");
        await record(
          c,
          org.id,
          "Platform",
          "Компания создана · " + describe(d.plan, d.state, d.cents, d.through),
        );
        return json({ id: org.id, link });
      }
      const {
        rows: [org],
      } = await c.query(
        "SELECT c.*,teams.current_state(c) AS effective FROM teams.companies c WHERE id=$1 FOR UPDATE",
        [d.id],
      );
      if (!org || org.version !== d.version)
        return fail(
          "Данные изменились. Нажми «Обновить» и повтори действие.",
          409,
        );
      if (d.action === "ownerLink") {
        if (!isOpen(org.effective)) return fail("Сначала активируй подписку.");
        const {
          rows: [p],
        } = await c.query(
          "SELECT id,email FROM teams.people WHERE company_id=$1 AND role='Owner' FOR UPDATE",
          [org.id],
        );
        const link = await issue(c, org.id, p.email, "Owner", p.id);
        await c.query(
          "UPDATE teams.companies SET version=version+1 WHERE id=$1",
          [org.id],
        );
        await record(
          c,
          org.id,
          "Platform",
          "Доступ Owner перевыпущен, прежние сеансы завершены",
        );
        return json({ link });
      }
      await c.query(
        "UPDATE teams.companies SET name=$1,plan=$2,state=$3,cents=$4,through=$5,version=version+1 WHERE id=$6",
        [name, d.plan, d.state, d.cents, d.through, org.id],
      );
      await scope(c, org.id);
      const revoke = !isOpen(d.state) || !isOpen(org.effective);
      if (revoke) {
        await c.query(
          "DELETE FROM teams.sessions WHERE person_id IN (SELECT id FROM teams.people WHERE company_id=$1)",
          [org.id],
        );
        await c.query(
          "UPDATE teams.people SET invite_hash=null,invite_until=null WHERE company_id=$1 AND invite_hash IS NOT NULL",
          [org.id],
        );
      }
      if (revoke || d.plan === "Essential")
        await c.query("DELETE FROM teams.shares WHERE company_id=$1", [org.id]);
      await record(
        c,
        org.id,
        "Platform",
        describe(d.plan, d.state, d.cents, d.through),
      );
      return json({ ok: true });
    });
  } catch (e) {
    return handleError(e, true);
  }
}
