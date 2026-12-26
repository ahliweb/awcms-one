/**
 * ADR-0066 D3 (repository root): a fresh database applies the migrations of both
 * lineages by number, an existing one applies those of the last upstream sync after
 * every local file it already has. Both must end with the same catalog.
 *
 * The real runner builds two databases, in the two orders. Roles belong to the
 * cluster and both databases share one, so an attribute of a role that depended on
 * the order would not show here; their grants do.
 *
 * Gated on `DATABASE_URL` (harness section Gating).
 */
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, test } from "bun:test";

import { listMigrationNames } from "../../scripts/lib/migrations";
import { catalogSnapshot } from "../support/catalog-snapshot";
import lineage from "../support/migration-lineage.json";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const ROOT = path.resolve(import.meta.dir, "..", "..");
const RUNNER = path.join(ROOT, "scripts/db-migrate.ts");
const SUFFIX = crypto.randomUUID().replaceAll("-", "").slice(0, 12);

function urlOf(database: string): string {
  const url = new URL(DATABASE_URL);

  url.pathname = `/${database}`;

  return url.toString();
}

/** Run the migration runner in a directory whose `sql/` holds exactly these files. */
async function migrate(
  database: string,
  directory: string,
  names: readonly string[]
): Promise<void> {
  await mkdir(path.join(directory, "sql"), { recursive: true });
  await Promise.all(
    names.map((name) =>
      copyFile(path.join(ROOT, "sql", name), path.join(directory, "sql", name))
    )
  );

  const runner = Bun.spawn([process.execPath, RUNNER], {
    cwd: directory,
    env: { ...process.env, DATABASE_URL: urlOf(database) },
    stdout: "ignore",
    stderr: "pipe"
  });
  const [exitCode, stderr] = await Promise.all([
    runner.exited,
    new Response(runner.stderr).text()
  ]);

  if (exitCode !== 0) throw new Error(`${database}: ${stderr.trim()}`);
}

describe.skipIf(!DATABASE_URL)("the two orders of the migrations", () => {
  const databases = [`order_fresh_${SUFFIX}`, `order_upgraded_${SUFFIX}`];
  const directories: string[] = [];

  async function asAdmin(run: (sql: Bun.SQL) => Promise<unknown>) {
    const sql = new Bun.SQL(DATABASE_URL, { max: 1 });

    try {
      await run(sql);
    } finally {
      await sql.close({ timeout: 1 });
    }
  }

  async function build(
    database: string,
    steps: readonly (readonly string[])[]
  ): Promise<string[]> {
    await asAdmin((sql) => sql.unsafe(`CREATE DATABASE ${database}`));

    for (const names of steps) {
      const directory = await mkdtemp(path.join(tmpdir(), "migration-order-"));

      directories.push(directory);
      await migrate(database, directory, names);
    }

    const sql = new Bun.SQL(urlOf(database), { max: 1 });

    try {
      return await catalogSnapshot(sql);
    } finally {
      await sql.close({ timeout: 1 });
    }
  }

  afterAll(async () => {
    for (const directory of directories) {
      await rm(directory, { recursive: true, force: true });
    }
    for (const database of databases) {
      await asAdmin((sql) =>
        sql.unsafe(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`)
      );
    }
  });

  test("a fresh database and an upgraded one end with the same catalog", async () => {
    const all = listMigrationNames();
    const added = new Set(lineage.addedByLastSync);
    const beforeTheSync = [
      ...lineage.upstreamFiles.filter((name) => !added.has(name)),
      ...lineage.localFiles
    ];
    const [freshName, upgradedName] = databases as [string, string];
    // One after the other: the runner's advisory lock is per database, but both
    // create the same roles, and roles belong to the cluster.
    const fresh = await build(freshName, [all]);
    const upgraded = await build(upgradedName, [beforeTheSync, all]);
    const missing = (from: string[], other: string[]) => {
      const known = new Set(other);

      return from.filter((line) => !known.has(line)).slice(0, 20);
    };

    expect(added.size).toBeGreaterThan(0);
    expect(fresh.length).toBeGreaterThan(10_000);
    expect({
      onlyInUpgraded: missing(upgraded, fresh),
      onlyInFresh: missing(fresh, upgraded)
    }).toEqual({ onlyInUpgraded: [], onlyInFresh: [] });
    expect(upgraded.length).toBe(fresh.length);
  }, 300_000);
});
