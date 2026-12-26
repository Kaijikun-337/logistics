import type { PoolClient } from "pg";
import { digest, random, fail } from "./access";
import type { Role } from "./teams";
export function validEmail(v: unknown) {
  if (typeof v !== "string") return "";
  const email = v.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? email
    : "";
}
export function idOK(id: unknown) {
  return (
    typeof id === "string" &&
    /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)
  );
}
export async function issue(
  c: PoolClient,
  org: string,
  email: string,
  role: Role,
  id?: string,
) {
  const token = random();
  if (id) {
    await c.query(
      "UPDATE teams.people SET enabled=true,password_hash=null,invite_hash=$1,invite_until=now()+interval '48 hours' WHERE id=$2 AND company_id=$3",
      [digest(token), id, org],
    );
    await revoke(c, id);
  } else {
    await c.query(
      "INSERT INTO teams.people(company_id,email,role,invite_hash,invite_until) VALUES($1,$2,$3,$4,now()+interval '48 hours')",
      [org, email, role, digest(token)],
    );
  }
  return { token, email };
}
export async function revoke(c: PoolClient, id: string) {
  await c.query("DELETE FROM teams.sessions WHERE person_id=$1", [id]);
  await c.query("DELETE FROM teams.logins WHERE bucket=$1", [id]);
}
export const record = (
  c: PoolClient,
  org: string,
  actor: string,
  event: string,
) =>
  c.query("INSERT INTO teams.events(company_id,actor,event) VALUES($1,$2,$3)", [
    org,
    actor,
    event,
  ]);
export function handleError(e: unknown, admin = false) {
  if (admin)
    return (e as { code?: string })?.code === "23505"
      ? fail("Код компании уже занят.", 409)
      : fail("Ошибка сохранения. Обнови страницу и попробуй ещё раз.", 500);
  return (e as { code?: string })?.code === "23505"
    ? fail("This code or email is already in use.", 409)
    : fail("Change failed. Reload and try again.", 500);
}
