/**
 * `db:adopted-migrations:rename` (ADR-0066 D5) against PostgreSQL.
 *
 * Every case works on a TEMPORARY table named like the ledger. It shadows the
 * real one for this connection only, so the database under test keeps its own.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import path from "node:path";

import {
  ADOPTED_MIGRATIONS,
  MIGRATION_LOCK_KEY,
  renameAdoptedMigrations,
  RenameRefusedError
} from "../../scripts/adopted-migrations-rename";
import { discoverMigrationFiles } from "../../scripts/db-migrate";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const SQL_DIR = path.resolve(import.meta.dir, "..", "..", "sql");

describe.skipIf(!DATABASE_URL)("db:adopted-migrations:rename", () => {
  let sql: Bun.SQL;
  let checksums: Map<string, string>;

  async function record(name: string, checksum: string | null): Promise<void> {
    await sql`
      INSERT INTO awcms_schema_migrations (migration_name, checksum)
      VALUES (${name}, ${checksum})
    `;
  }

  async function names(): Promise<string[]> {
    const rows = (await sql`
      SELECT migration_name FROM awcms_schema_migrations ORDER BY migration_name
    `) as { migration_name: string }[];

    return rows.map((row) => row.migration_name);
  }

  beforeEach(async () => {
    sql = new Bun.SQL(DATABASE_URL, { max: 1 });
    checksums = new Map(
      (await discoverMigrationFiles(SQL_DIR)).map((file) => [
        file.name,
        file.checksum
      ])
    );
    await sql`
      CREATE TEMPORARY TABLE awcms_schema_migrations (
        migration_name text NOT NULL UNIQUE,
        checksum text
      )
    `;
  });

  afterEach(async () => {
    await sql.close({ timeout: 1 });
  });

  test("renames both rows, keeps the checksum and does nothing the second time", async () => {
    for (const { from, to } of ADOPTED_MIGRATIONS) {
      await record(from, checksums.get(to)!);
    }
    await record("001_awcms_foundation.sql", "sha256:untouched");

    expect(await renameAdoptedMigrations(sql)).toHaveLength(2);

    const rows = (await sql`
      SELECT migration_name, checksum FROM awcms_schema_migrations
    `) as { migration_name: string; checksum: string }[];
    const ledger = new Map(rows.map((r) => [r.migration_name, r.checksum]));

    for (const { from, to } of ADOPTED_MIGRATIONS) {
      expect(ledger.has(from)).toBe(false);
      expect(ledger.get(to)).toBe(checksums.get(to)!);
    }
    expect(ledger.get("001_awcms_foundation.sql")).toBe("sha256:untouched");
    expect(await renameAdoptedMigrations(sql)).toEqual([]);
  });

  test("a dry run plans and writes nothing", async () => {
    const { from, to } = ADOPTED_MIGRATIONS[0]!;

    await record(from, checksums.get(to)!);

    expect(await renameAdoptedMigrations(sql, { dryRun: true })).toEqual([
      { from, to }
    ]);
    expect(await names()).toEqual([from]);
  });

  test("one refused row stops the whole command", async () => {
    const [good, bad] = ADOPTED_MIGRATIONS;

    await record(good!.from, checksums.get(good!.to)!);
    await record(bad!.from, "sha256:something-else");

    await expect(renameAdoptedMigrations(sql)).rejects.toThrow(
      RenameRefusedError
    );
    expect(await names()).toEqual([good!.from, bad!.from].sort());
  });

  test("waits for the migration runner's lock", async () => {
    const { from, to } = ADOPTED_MIGRATIONS[0]!;
    const runner = new Bun.SQL(DATABASE_URL, { max: 1 });

    await record(from, checksums.get(to)!);

    try {
      await runner`SELECT pg_advisory_lock(${MIGRATION_LOCK_KEY})`;
      await sql`SELECT set_config('lock_timeout', '300ms', false)`;
      await expect(renameAdoptedMigrations(sql)).rejects.toThrow(
        /lock timeout/i
      );
      expect(await names()).toEqual([from]);

      await runner`SELECT pg_advisory_unlock(${MIGRATION_LOCK_KEY})`;
      expect(await renameAdoptedMigrations(sql)).toEqual([{ from, to }]);
    } finally {
      await runner.close({ timeout: 1 });
    }
  });
});
