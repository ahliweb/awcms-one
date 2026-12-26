/**
 * `db:adopted-migrations:rename` (ADR-0066 D5): the plan, the arguments and the
 * two facts it takes from other files. No database.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import {
  ADOPTED_MIGRATIONS,
  MIGRATION_LOCK_KEY,
  parseArguments,
  planRenames
} from "../scripts/adopted-migrations-rename";

const ROOT = path.resolve(import.meta.dir, "..");
const [first, second] = ADOPTED_MIGRATIONS as [
  (typeof ADOPTED_MIGRATIONS)[number],
  (typeof ADOPTED_MIGRATIONS)[number]
];
const CHECKSUMS = new Map([
  [first.to, "sha256:one"],
  [second.to, "sha256:two"]
]);

describe("the adopted files", () => {
  test("only the new name is on disk", () => {
    for (const { from, to } of ADOPTED_MIGRATIONS) {
      expect(existsSync(path.join(ROOT, "sql", to)), to).toBe(true);
      expect(existsSync(path.join(ROOT, "sql", from)), from).toBe(false);
      expect(from.replace(/^\d+/, "")).toBe(to.replace(/^\d+/, ""));
    }
  });

  test("the lock key is the one the migration runner holds", () => {
    const runner = readFileSync(
      path.join(ROOT, "scripts", "db-migrate.ts"),
      "utf8"
    );
    const key = /const MIGRATION_LOCK_KEY = ([\d_]+);/.exec(runner)?.[1];

    expect(Number(key?.replaceAll("_", ""))).toBe(MIGRATION_LOCK_KEY);
  });
});

describe("planRenames", () => {
  test("a fresh or already renamed ledger needs nothing", () => {
    expect(planRenames([], CHECKSUMS)).toEqual({ renames: [], problems: [] });
    expect(
      planRenames(
        [
          { migration_name: first.to, checksum: "sha256:one" },
          { migration_name: "001_awcms_foundation.sql", checksum: null }
        ],
        CHECKSUMS
      )
    ).toEqual({ renames: [], problems: [] });
  });

  test("each old name is planned on its own", () => {
    expect(
      planRenames(
        [
          { migration_name: first.from, checksum: "sha256:one" },
          { migration_name: second.from, checksum: "sha256:two" }
        ],
        CHECKSUMS
      ).renames
    ).toEqual([
      { from: first.from, to: first.to },
      { from: second.from, to: second.to }
    ]);
    expect(
      planRenames(
        [{ migration_name: second.from, checksum: "sha256:two" }],
        CHECKSUMS
      ).renames
    ).toEqual([{ from: second.from, to: second.to }]);
  });

  test("a row without a checksum is accepted, as the runner accepts it", () => {
    expect(
      planRenames([{ migration_name: first.from, checksum: null }], CHECKSUMS)
    ).toEqual({ renames: [{ from: first.from, to: first.to }], problems: [] });
  });

  test("both names recorded is a problem, not a rename", () => {
    const plan = planRenames(
      [
        { migration_name: first.from, checksum: "sha256:one" },
        { migration_name: first.to, checksum: "sha256:one" }
      ],
      CHECKSUMS
    );

    expect(plan.renames).toEqual([]);
    expect(plan.problems).toHaveLength(1);
  });

  test("another checksum is a problem, not a rename", () => {
    const plan = planRenames(
      [{ migration_name: first.from, checksum: "sha256:other" }],
      CHECKSUMS
    );

    expect(plan.renames).toEqual([]);
    expect(plan.problems[0]).toContain(first.from);
  });
});

describe("parseArguments", () => {
  test("accepts nothing or --dry-run", () => {
    expect(parseArguments([])).toEqual({ dryRun: false });
    expect(parseArguments(["--dry-run"])).toEqual({ dryRun: true });
  });

  test("refuses anything else, so a mistyped flag never writes", () => {
    for (const argument of ["--dryrun", "--dry-run=false", "880"]) {
      expect(() => parseArguments([argument])).toThrow("unknown argument");
    }
  });
});
