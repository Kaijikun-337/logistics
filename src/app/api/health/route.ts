import { isDatabaseConfigured, poolForWorkspace } from "@/db";
import { adminReady } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured) {
    return Response.json({ ok: true, database: false, mode: "demo" });
  }
  try {
    const {
      rows: [db],
    } = await poolForWorkspace().query(`
      SELECT row_security_active('teams.import_batches'::regclass)
        AND row_security_active('teams.column_aliases'::regclass)
        AND row_security_active('teams.shares'::regclass) AS protected
    `);
    if (adminReady() && db.protected)
      return Response.json({ ok: true, database: true, mode: "connected" });
  } catch {
    // Do not leak database diagnostics.
  }
  return Response.json(
    { ok: false, database: true, mode: "error" },
    { status: 503 },
  );
}
