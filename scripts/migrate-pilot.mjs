// Only on an offline, backed-up copy containing one verified company's Pilot data.
import pg from "pg";
const [slug, confirm] = process.argv.slice(2);
if (!process.env.DATABASE_URL || !slug || confirm !== "--confirm-owner=" + slug)
  throw Error("Supply company code and --confirm-owner=CODE");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("BEGIN");
  const {
    rows: [org],
  } = await c.query("SELECT id FROM teams.companies WHERE slug=$1 FOR UPDATE", [
    slug,
  ]);
  if (!org) throw Error("Unknown company");
  await c.query("SELECT set_config('waypoint.company',$1,true)", [org.id]);
  await c.query(
    "INSERT INTO teams.pilot_migration(singleton,company_id) VALUES(true,$1)",
    [org.id],
  );
  if (
    (
      await c.query(
        "SELECT 1 FROM teams.import_batches UNION ALL SELECT 1 FROM teams.column_aliases LIMIT 1",
      )
    ).rowCount
  )
    throw Error("Target must be empty");
  const history = await c.query(
    "INSERT INTO teams.import_batches(company_id,file_name,source,layout,sheet_name,row_count,column_count,headers,mapping,rows,created_at) SELECT $1,file_name,source,layout,sheet_name,row_count,column_count,headers,mapping,rows,created_at FROM public.import_batches",
    [org.id],
  );
  const aliases = await c.query(
    "INSERT INTO teams.column_aliases(company_id,alias_key,header,field,hits,updated_at) SELECT $1,alias_key,header,field,hits,updated_at FROM public.column_aliases",
    [org.id],
  );
  await c.query("COMMIT");
  console.log("Copied batches and aliases", history.rowCount, aliases.rowCount);
} finally {
  await c.end();
}
