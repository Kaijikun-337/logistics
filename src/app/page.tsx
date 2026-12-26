import { requireWorkspace, scopedDb } from "@/lib/access";
import { desc, eq } from "drizzle-orm";

import { ImportWorkspace } from "@/components/import-workspace";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { columnAliases, importBatches } from "@/db/schema";
import { FIELDS } from "@/lib/fields";
import type { AliasMap } from "@/lib/infer";
import type {
  BatchSummary,
  CanonicalField,
  Layout,
  SourceKind,
} from "@/lib/types";

export const dynamic = "force-dynamic";

async function loadHistory(
  db: NodePgDatabase,
  company: string,
): Promise<BatchSummary[]> {
  if (!db) return [];

  try {
    const batches = await db
      .select({
        id: importBatches.id,
        fileName: importBatches.fileName,
        source: importBatches.source,
        layout: importBatches.layout,
        sheetName: importBatches.sheetName,
        rowCount: importBatches.rowCount,
        columnCount: importBatches.columnCount,
        createdAt: importBatches.createdAt,
      })
      .from(importBatches)
      .where(eq(importBatches.companyId, company))
      .orderBy(desc(importBatches.createdAt))
      .limit(12);

    return batches.map((batch) => ({
      ...batch,
      source: batch.source as SourceKind,
      layout: (batch.layout === "matrix" || batch.layout === "grossboard"
        ? batch.layout
        : "records") as Layout,
      createdAt: batch.createdAt.toISOString(),
    }));
  } catch {
    console.error("Could not load import history");
    return [];
  }
}

async function loadAliases(
  db: NodePgDatabase,
  company: string,
): Promise<AliasMap> {
  if (!db) return {};

  try {
    const rows = await db
      .select({ aliasKey: columnAliases.aliasKey, field: columnAliases.field })
      .from(columnAliases)
      .where(eq(columnAliases.companyId, company));
    const valid = new Set<string>(FIELDS.map((field) => field.key));
    const aliases: AliasMap = {};
    for (const row of rows) {
      if (valid.has(row.field))
        aliases[row.aliasKey] = row.field as CanonicalField;
    }
    return aliases;
  } catch {
    console.error("Could not load learned column names");
    return {};
  }
}

export default async function HomePage() {
  const me = await requireWorkspace();
  const [history, aliases] = me
    ? await scopedDb(
        me.company,
        async (db) =>
          [
            await loadHistory(db, me.company),
            await loadAliases(db, me.company),
          ] as const,
      )
    : [[], {}];

  return (
    <ImportWorkspace
      initialHistory={history}
      initialAliases={aliases}
      demoMode={!me}
      member={me}
    />
  );
}
