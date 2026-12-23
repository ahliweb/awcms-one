/**
 * Counts parent tables before their children are loaded in bulk (Issue #608).
 *
 * Autovacuum can visit a table while its bulk load is not committed yet. It
 * then records the pages but no rows, and PostgreSQL believes that until the
 * next visit. For a foreign key on `(tenant_id, id)` it may then prefer a
 * smaller index that starts with `tenant_id` to the unique one, and read every
 * row of the tenant for each child: 54 s instead of 2 s for 30,000 children of
 * 90,000 rows. With 50,000 children of 100,000 rows it was stopped after 60 s.
 *
 * `ANALYZE` cannot run beside such a visit, so what it records is final.
 */
export async function analyzeParents(
  connection: Bun.SQL,
  tables: readonly string[]
): Promise<void> {
  for (const table of tables) await connection.unsafe(`ANALYZE ${table}`);
}
