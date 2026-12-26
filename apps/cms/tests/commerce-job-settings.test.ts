import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { WEB_ONLY } from "../scripts/jobs-env-allowlist";

/**
 * A scheduled job sees only the settings that `ops/awcms-jobs.env-global` and
 * `ops/awcms-jobs.env-scoped` name. Both files are generated from the reads that
 * the generator can see in the source. It does not see a name that is read
 * through a constant (`env[NAME]`): such a setting is missing from both files,
 * and a job on the host runner works with the default without an error.
 */
const lines = (file: string) =>
  readFileSync(join(import.meta.dir, "..", file), "utf8").split("\n");

const documented = lines(".env.example").flatMap(
  (line) => /^#?\s*(COMMERCE_[A-Z0-9_]+)=/.exec(line)?.[1] ?? []
);
const forJobs = new Set([
  ...lines("ops/awcms-jobs.env-global"),
  ...lines("ops/awcms-jobs.env-scoped").map((line) => line.split(/\s+/)[1])
]);
const webOnly = new Set(WEB_ONLY.map((entry) => entry.name));

describe("store settings and scheduled jobs", () => {
  test("every documented store setting reaches the jobs, or is declared web-only", () => {
    expect(documented.length).toBeGreaterThan(20);
    expect(
      documented.filter((name) => !forJobs.has(name) && !webOnly.has(name))
    ).toEqual([]);
  });
});
