#!/usr/bin/env bun
/**
 * Record which migration in `sql/` belongs to upstream and which is local
 * (ADR-0066 D4 in the repository root). Two lineages share one directory and their
 * numbers interleave, so the number does not say who owns a file.
 *
 * Run it once in every subtree sync, right after the merge commit and BEFORE a
 * new local migration is written:
 *
 *   bun scripts/migration-lineage-record.ts <previous upstream commit> <new upstream commit>
 *
 * It reads the two upstream trees from git and the directory on disk, and writes
 * `tests/support/migration-lineage.json`. The unit test `migration-lineage` and the
 * integration test `migration-order` read that file.
 *
 * A sync without a migration changes no order. The record then keeps what it says
 * and only gets the new commit, so that `migration-order` still has two orders to
 * compare.
 */
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { ADOPTED_MIGRATIONS } from "./adopted-migrations-rename";
import { compareMigrationNames } from "./lib/migrations";

const ROOT = path.resolve(import.meta.dir, "..");
const RECORD_PATH = path.join(ROOT, "tests/support/migration-lineage.json");

export type MigrationLineage = {
  /** The upstream commit of the last sync. */
  upstreamCommit: string;
  /** Every migration of upstream at that commit. */
  upstreamFiles: string[];
  /**
   * Those that an already-migrated database had not applied before the last sync
   * that brought a migration.
   */
  addedByLastSync: string[];
  /** Every local migration that existed before that sync. */
  localFiles: string[];
};

export function buildLineage(input: {
  upstreamCommit: string;
  previousUpstream: readonly string[];
  upstream: readonly string[];
  onDisk: readonly string[];
  /** Upstream names of files that were local before: an existing database has applied them. */
  adopted: readonly string[];
  /** The record of the sync before this one. */
  last?: MigrationLineage;
}): MigrationLineage {
  if (input.previousUpstream.length === 0 || input.upstream.length === 0) {
    throw new Error("upstream has no migration at one of the two commits");
  }

  const known = new Set([...input.previousUpstream, ...input.adopted]);
  const upstream = new Set(input.upstream);
  const missing = input.upstream.filter((name) => !input.onDisk.includes(name));

  if (missing.length > 0) {
    throw new Error(
      `the merge is incomplete, sql/ has no ${missing.slice(0, 5).join(", ")} (${missing.length} missing)`
    );
  }

  const added = input.upstream.filter((name) => !known.has(name));

  if (added.length === 0 && input.last) {
    return { ...input.last, upstreamCommit: input.upstreamCommit };
  }

  return {
    upstreamCommit: input.upstreamCommit,
    upstreamFiles: [...input.upstream].sort(compareMigrationNames),
    addedByLastSync: added.sort(compareMigrationNames),
    localFiles: input.onDisk
      .filter((name) => !upstream.has(name))
      .sort(compareMigrationNames)
  };
}

function migrationsAt(commit: string): string[] {
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`not a full commit id: ${commit}`);
  }

  const result = Bun.spawnSync(
    // Without --full-tree git lists paths below the current directory only.
    ["git", "ls-tree", "--full-tree", "--name-only", `${commit}:sql`],
    { cwd: ROOT }
  );

  if (result.exitCode !== 0) {
    throw new Error(
      `git cannot read sql/ at ${commit}; fetch the upstream commit first`
    );
  }

  return result.stdout
    .toString()
    .split("\n")
    .filter((name) => name.endsWith(".sql"));
}

if (import.meta.main) {
  const [previousCommit, upstreamCommit, ...rest] = process.argv.slice(2);

  if (!previousCommit || !upstreamCommit || rest.length > 0) {
    console.error(
      "usage: bun scripts/migration-lineage-record.ts <previous upstream commit> <new upstream commit>"
    );
    process.exit(2);
  }

  const lineage = buildLineage({
    upstreamCommit,
    previousUpstream: migrationsAt(previousCommit),
    upstream: migrationsAt(upstreamCommit),
    onDisk: (await readdir(path.join(ROOT, "sql"))).filter((name) =>
      name.endsWith(".sql")
    ),
    adopted: ADOPTED_MIGRATIONS.map(({ to }) => to),
    last: await Bun.file(RECORD_PATH).json()
  });

  await writeFile(RECORD_PATH, `${JSON.stringify(lineage, null, 2)}\n`);
  console.log(
    `migration-lineage-record: ${lineage.upstreamFiles.length} upstream (${lineage.addedByLastSync.length} new in the last sync that brought any), ${lineage.localFiles.length} local`
  );
}
