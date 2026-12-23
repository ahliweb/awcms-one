#!/usr/bin/env bun
/**
 * db:adopted-migrations:rename - a one-time step for a database that applied two
 * local migrations before upstream adopted them (ADR-0066 D5 in the repository root).
 *
 * Upstream ships both files with identical bytes under its own numbers.
 * `db-migrate.ts` knows an applied migration by its file name, so without this
 * step it would apply them a second time as `890_...` and `891_...` and stop at
 * the first constraint that already exists.
 *
 * Run it as the migration owner, before the next `db:migrate`:
 *
 *   DATABASE_URL=<owner DSN> bun run db:adopted-migrations:rename -- --dry-run
 *   DATABASE_URL=<owner DSN> bun run db:adopted-migrations:rename
 *
 * A fresh database needs nothing, and a second run changes nothing. The command
 * touches the migration ledger only. It refuses, and writes nothing, when both
 * names of a file are recorded or when a recorded checksum is not that of the file.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { redactSecretsInText } from "../src/modules/_shared/redaction";
import {
  computeMigrationChecksum,
  stripOptionalTransactionWrapper
} from "./db-migrate";

const COMMAND = "db:adopted-migrations:rename";

/** The key `db-migrate.ts` holds for its whole batch: the two never interleave. */
export const MIGRATION_LOCK_KEY = 8_402_017_551;

/** The name this repository gave the file, then the name upstream gave it. */
export const ADOPTED_MIGRATIONS: ReadonlyArray<
  Readonly<{ from: string; to: string }>
> = [
  {
    from: "880_awcms_news_media_objects_visibility.sql",
    to: "890_awcms_news_media_objects_visibility.sql"
  },
  {
    from: "881_awcms_media_library_media_download_permission.sql",
    to: "891_awcms_media_library_media_download_permission.sql"
  }
];

export type LedgerRow = { migration_name: string; checksum: string | null };
export type Rename = { from: string; to: string };
export type RenamePlan = { renames: Rename[]; problems: string[] };

/**
 * What to rename, from the ledger rows and the checksum of each file on disk.
 * A row without a checksum is accepted, as `validateAppliedChecksums` does.
 */
export function planRenames(
  rows: readonly LedgerRow[],
  checksums: ReadonlyMap<string, string>
): RenamePlan {
  const ledger = new Map(rows.map((row) => [row.migration_name, row.checksum]));
  const renames: Rename[] = [];
  const problems: string[] = [];

  for (const { from, to } of ADOPTED_MIGRATIONS) {
    if (!ledger.has(from)) continue;

    if (ledger.has(to)) {
      problems.push(`${from} and ${to} are both recorded as applied`);
      continue;
    }

    const recorded = ledger.get(from) ?? null;

    if (recorded !== null && recorded !== checksums.get(to)) {
      problems.push(`the recorded checksum of ${from} is not that of ${to}`);
      continue;
    }

    renames.push({ from, to });
  }

  return { renames, problems };
}

export class RenameRefusedError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`refused, nothing was written: ${problems.join("; ")}`);
    this.name = "RenameRefusedError";
  }
}

async function readChecksums(sqlDir: string): Promise<Map<string, string>> {
  const entries = await Promise.all(
    ADOPTED_MIGRATIONS.map(async ({ to }) => {
      const text = await readFile(path.join(sqlDir, to), "utf8");

      return [
        to,
        computeMigrationChecksum(stripOptionalTransactionWrapper(text))
      ] as const;
    })
  );

  return new Map(entries);
}

/** One transaction under the runner's lock: every rename is written, or none. */
export async function renameAdoptedMigrations(
  sql: Bun.SQL,
  options: { dryRun?: boolean; sqlDir?: string } = {}
): Promise<Rename[]> {
  const checksums = await readChecksums(
    options.sqlDir ?? path.resolve(import.meta.dir, "..", "sql")
  );
  const names = ADOPTED_MIGRATIONS.flatMap(({ from, to }) => [from, to]);

  return sql.begin(async (tx) => {
    const [state] = (await tx`
      SELECT to_regclass('awcms_schema_migrations') IS NOT NULL AS ledger
    `) as { ledger: boolean }[];

    if (!state?.ledger) return [];

    await tx`SELECT pg_advisory_xact_lock(${MIGRATION_LOCK_KEY})`;

    const rows = (await tx`
      SELECT migration_name, checksum
      FROM awcms_schema_migrations
      WHERE migration_name = ANY(${tx.array(names, "text")})
    `) as LedgerRow[];
    const plan = planRenames(rows, checksums);

    if (plan.problems.length > 0) throw new RenameRefusedError(plan.problems);
    if (options.dryRun) return plan.renames;

    for (const { from, to } of plan.renames) {
      const updated = await tx`
        UPDATE awcms_schema_migrations
        SET migration_name = ${to}
        WHERE migration_name = ${from}
        RETURNING migration_name
      `;

      if (updated.length !== 1) {
        throw new Error(`expected one ledger row for ${from}`);
      }
    }

    return plan.renames;
  });
}

/** `--dry-run` or nothing: a mistyped flag must not turn into a write. */
export function parseArguments(argv: readonly string[]): { dryRun: boolean } {
  const unknown = argv.filter((argument) => argument !== "--dry-run");

  if (unknown.length > 0) {
    throw new Error(`unknown argument: ${unknown.join(" ")}`);
  }

  return { dryRun: argv.includes("--dry-run") };
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  let sql: Bun.SQL | undefined;

  try {
    const { dryRun } = parseArguments(process.argv.slice(2));

    if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
      throw new Error("DATABASE_URL must be a postgres:// connection string");
    }

    sql = new Bun.SQL(databaseUrl, { max: 1 });

    const renames = await renameAdoptedMigrations(sql, { dryRun });

    for (const { from, to } of renames) console.log(`  ${from} -> ${to}`);

    if (renames.length === 0) console.log(`${COMMAND}: nothing to do`);
    else if (dryRun) {
      console.log(
        `${COMMAND}: dry run, ${renames.length} to rename, nothing written`
      );
    } else console.log(`${COMMAND}: ${renames.length} renamed`);
  } catch (error) {
    // tx-swallow-ok: `sql` is a pooled client here, not a transaction; `begin()`
    // has already rolled back.
    const message = error instanceof Error ? error.message : String(error);
    const safe = databaseUrl
      ? message.replaceAll(databaseUrl, "[redacted DATABASE_URL]")
      : message;

    console.error(`${COMMAND} failed: ${redactSecretsInText(safe)}`);
    process.exitCode = 1;
  } finally {
    await sql?.close({ timeout: 1 });
  }
}

if (import.meta.main) await main();
