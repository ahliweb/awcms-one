/**
 * What `setupIntegrationDatabase()` gives the files of one test process: each
 * its own database, all with the schema of one migration run.
 *
 * Gated on `DATABASE_URL` (harness section Gating).
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import {
  getAdminSql,
  integrationEnabled,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

/** When the migrations of the current database were applied. */
async function migratedAt(): Promise<string> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS files, min(executed_at)::text AS first, max(executed_at)::text AS last
    FROM awcms_schema_migrations
  `) as { files: number; first: string; last: string }[];
  return JSON.stringify(rows[0]);
}

/** The role that owns the tables, and what it may do. */
async function ownerPosture() {
  return (await getAdminSql()`
    SELECT r.rolsuper, r.rolbypassrls, r.rolcreatedb, r.rolcreaterole,
           bool_and(c.relowner = d.datdba) AS owns_every_table,
           EXISTS (
             SELECT 1 FROM pg_default_acl a WHERE a.defaclrole = r.oid AND a.defaclobjtype = 'r'
           ) AS has_default_privileges
    FROM pg_database d
    JOIN pg_roles r ON r.oid = d.datdba
    CROSS JOIN pg_class c
    WHERE d.datname = current_database()
      AND c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
    GROUP BY r.oid, r.rolsuper, r.rolbypassrls, r.rolcreatedb, r.rolcreaterole
  `) as Record<string, boolean>[];
}

suite("the database of an integration test file", () => {
  let first: { migratedAt: string; owner: Record<string, boolean>[] };

  // The life of one file, then the start of the next one.
  beforeAll(async () => {
    await setupIntegrationDatabase();
    first = { migratedAt: await migratedAt(), owner: await ownerPosture() };
    await getAdminSql().unsafe(`
      CREATE TABLE harness_leftover (id int);
      ALTER TABLE awcms_tenants ADD COLUMN harness_leftover int;
      DELETE FROM awcms_permissions;
    `);
    await teardownIntegrationDatabase();
    await setupIntegrationDatabase();
  }, 300_000);

  afterAll(teardownIntegrationDatabase);

  test("comes from the migration run of the first file", async () => {
    expect(await migratedAt()).toBe(first.migratedAt);
  });

  test("has nothing of what the file before it changed", async () => {
    expect(
      await getAdminSql()`
        SELECT
          (SELECT count(*)::int FROM information_schema.columns
           WHERE table_name = 'harness_leftover' OR column_name = 'harness_leftover') AS leftovers,
          (SELECT count(*) > 0 FROM awcms_permissions) AS has_permissions
      `
    ).toEqual([{ leftovers: 0, has_permissions: true }]);
  });

  test("belongs to a role that is no superuser, like the first one", async () => {
    expect(first.owner).toEqual([
      {
        rolsuper: false,
        rolbypassrls: false,
        rolcreatedb: false,
        rolcreaterole: false,
        owns_every_table: true,
        has_default_privileges: true
      }
    ]);
    expect(await ownerPosture()).toEqual(first.owner);
  });

  // A time limit ends a hook but not its work: the clean-up hook and the next
  // file start while the set-up is still at it.
  test("stays whole when the set-up of the file before it ran out of time", async () => {
    await teardownIntegrationDatabase();

    const outcomes = await Promise.allSettled([
      setupIntegrationDatabase(),
      teardownIntegrationDatabase(),
      setupIntegrationDatabase()
    ]);

    expect(
      outcomes.flatMap((outcome) =>
        outcome.status === "rejected" ? [String(outcome.reason)] : []
      )
    ).toEqual([]);
    expect(await migratedAt()).toBe(first.migratedAt);
  });
});
