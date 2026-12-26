import pg from "pg";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("BEGIN");
  await c.query("SET LOCAL waypoint.bot='on'");
  await c.query(
    "DELETE FROM teams.shares s USING teams.companies c WHERE c.id=s.company_id AND (s.expires_at<=now() OR teams.current_state(c) NOT IN ('active','trial') OR c.plan='Essential')",
  );
  await c.query("DELETE FROM teams.sessions WHERE expires_at<=now()");
  await c.query("DELETE FROM teams.logins WHERE until_at<=now()");
  await c.query(
    "UPDATE teams.people SET invite_hash=null,invite_until=null WHERE invite_until<=now()",
  );
  await c.query("COMMIT");
  console.log("Expired records cleared.");
} finally {
  await c.end();
}
