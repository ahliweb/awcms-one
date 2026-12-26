/**
 * ADR-0066 (repository root): `sql/` holds the migrations of upstream and of this
 * repository, and their numbers interleave. The name says who owns a file, and a
 * new local migration takes the next number above every file.
 *
 * The record `tests/support/migration-lineage.json` is written once per subtree
 * sync by `scripts/migration-lineage-record.ts`. This test replaces the range test
 * of ADR-0015 and ADR-0037.
 *
 * Pure: reads `sql/` and the record only.
 */
import { describe, expect, test } from "bun:test";

import { listMigrationNames, migrationPrefix } from "../scripts/lib/migrations";
import {
  buildLineage,
  type MigrationLineage
} from "../scripts/migration-lineage-record";
import record from "./support/migration-lineage.json";

const LINEAGE: MigrationLineage = record;
const COMMERCE = /^\d{3,4}_awcms_commerce_[a-z0-9_]+\.sql$/;

/** Local migrations that change an upstream module. A new one is added here and named in AGENTS.md. */
const LOCAL_CHANGES_TO_UPSTREAM_MODULES: readonly string[] = [
  "882_awcms_idn_population_stats.sql",
  "883_awcms_idn_population_kepmendagri_source.sql"
];

const numberOf = (name: string): number => Number(migrationPrefix(name));

/** Why a file that the record does not know is not acceptable, or null. */
function problemWithNewFile(name: string, highest: number): string | null {
  if (
    !COMMERCE.test(name) &&
    !LOCAL_CHANGES_TO_UPSTREAM_MODULES.includes(name)
  ) {
    return `${name}: neither an upstream file of the last sync nor a commerce file`;
  }

  return numberOf(name) > highest
    ? null
    : `${name}: take a number above ${highest}; a gap is applied in a different order on a fresh database and on an existing one`;
}

/** Names whose number another name in the list has too. */
function sharingANumber(names: readonly string[]): string[] {
  return names.filter((name) =>
    names.some((other) => other !== name && numberOf(other) === numberOf(name))
  );
}

describe("migrations of two lineages in one directory (ADR-0066)", () => {
  const onDisk = listMigrationNames();
  const recorded = [...LINEAGE.upstreamFiles, ...LINEAGE.localFiles];
  const highest = Math.max(...recorded.map(numberOf));

  test("every recorded file is still there under its name", () => {
    expect(recorded.filter((name) => !onDisk.includes(name))).toEqual([]);
  });

  test("a new file is local, says so in its name and comes after every recorded file", () => {
    const known = new Set(recorded);
    const problems = onDisk
      .filter((name) => !known.has(name))
      .map((name) => problemWithNewFile(name, highest))
      .filter((problem) => problem !== null);

    expect(problems).toEqual([]);
  });

  test("the rule refuses a gap number and a name that hides its owner", () => {
    expect(problemWithNewFile("1009_awcms_commerce_x.sql", highest)).toContain(
      "take a number above"
    );
    expect(
      problemWithNewFile(`${highest + 1}_awcms_media_x.sql`, highest)
    ).toContain("neither an upstream file");
    expect(
      problemWithNewFile(`${highest + 1}_awcms_commerce_x.sql`, highest)
    ).toBeNull();
  });

  test("two local files never share a number, although an upstream file may have it too", () => {
    const upstream = new Set(LINEAGE.upstreamFiles);

    expect(
      sharingANumber(onDisk.filter((name) => !upstream.has(name)))
    ).toEqual([]);
    expect(
      sharingANumber([
        "1099_awcms_commerce_a.sql",
        "1099_awcms_commerce_b.sql",
        "1100_awcms_commerce_c.sql"
      ])
    ).toEqual(["1099_awcms_commerce_a.sql", "1099_awcms_commerce_b.sql"]);
  });

  test("a recorded local file is a commerce file or a listed change to an upstream module", () => {
    expect(
      LINEAGE.localFiles.filter((name) => !COMMERCE.test(name)).sort()
    ).toEqual([...LOCAL_CHANGES_TO_UPSTREAM_MODULES].sort());
  });

  test("the record is one split of one directory", () => {
    const upstream = new Set(LINEAGE.upstreamFiles);

    expect(LINEAGE.upstreamCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(LINEAGE.localFiles.filter((name) => upstream.has(name))).toEqual([]);
    expect(
      LINEAGE.addedByLastSync.filter((name) => !upstream.has(name))
    ).toEqual([]);
    // A record that lost most of its rows would make the checks above vacuous,
    // and one without a new file gives `migration-order` no second order.
    expect(LINEAGE.upstreamFiles.length).toBeGreaterThan(400);
    expect(LINEAGE.localFiles.length).toBeGreaterThan(140);
    expect(LINEAGE.addedByLastSync.length).toBeGreaterThan(0);
  });
});

describe("buildLineage", () => {
  const input = {
    upstreamCommit: "a".repeat(40),
    previousUpstream: ["001_awcms_a.sql"],
    upstream: ["001_awcms_a.sql", "1000_awcms_b.sql", "890_awcms_c.sql"],
    onDisk: [
      "001_awcms_a.sql",
      "890_awcms_c.sql",
      "901_awcms_commerce_x.sql",
      "1000_awcms_b.sql"
    ],
    adopted: ["890_awcms_c.sql"]
  };

  test("splits the directory, in numeric order, and does not call an adopted file new", () => {
    expect(buildLineage(input)).toEqual({
      upstreamCommit: "a".repeat(40),
      upstreamFiles: ["001_awcms_a.sql", "890_awcms_c.sql", "1000_awcms_b.sql"],
      addedByLastSync: ["1000_awcms_b.sql"],
      localFiles: ["901_awcms_commerce_x.sql"]
    });
  });

  test("a sync without a migration keeps the record and changes its commit", () => {
    const last = buildLineage(input);

    expect(
      buildLineage({
        ...input,
        upstreamCommit: "b".repeat(40),
        previousUpstream: input.upstream,
        onDisk: [...input.onDisk, "1001_awcms_commerce_later.sql"],
        last
      })
    ).toEqual({ ...last, upstreamCommit: "b".repeat(40) });
  });

  test("refuses an upstream tree without migrations", () => {
    expect(() => buildLineage({ ...input, upstream: [] })).toThrow(
      "upstream has no migration"
    );
    expect(() => buildLineage({ ...input, previousUpstream: [] })).toThrow(
      "upstream has no migration"
    );
  });

  test("refuses a directory that lacks a file of upstream", () => {
    expect(() =>
      buildLineage({ ...input, onDisk: ["001_awcms_a.sql"] })
    ).toThrow("the merge is incomplete");
  });
});
