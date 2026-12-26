import pg from "pg";
import { readFile } from "node:fs/promises";
if (!process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL before running db:init");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    await readFile(new URL("./teams.sql", import.meta.url), "utf8"),
  );
  const {
    rows: [role],
  } = await client.query(
    "SELECT row_security_active('teams.import_batches'::regclass) AS protected",
  );
  if (!role.protected)
    console.warn(
      "Do not run the app under this role. Use a runtime role with NOSUPERUSER NOBYPASSRLS.",
    );
  console.log("Waypoint tables ready");
} finally {
  await client.end();
}
