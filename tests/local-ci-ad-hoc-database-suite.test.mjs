/**
 * Which files `local-ci/check-cms` runs as upstream's ad-hoc database suite
 * (`tools/ci/lib/ad-hoc-database-suite.ts`, issue #682). No network, no
 * docker, no subprocess.
 */
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite } from "../tools/ci/lib/ad-hoc-database-suite.ts";

const CMS = new URL("../apps/cms/", import.meta.url);

describe("parseAdHocDatabaseSuite", () => {
  test("reads the files of a bun test command, sorted and each once", () => {
    const workflow = [
      "        run: >-",
      "          bun test",
      "          tests/tenant-selection-e2e.test.ts",
      "          tests/audit-log-purge.test.ts",
      "      - run: bun test tests/audit-log-purge.test.ts --timeout 60000"
    ].join("\n");
    assert.deepEqual(parseAdHocDatabaseSuite(workflow), [
      "tests/audit-log-purge.test.ts",
      "tests/tenant-selection-e2e.test.ts"
    ]);
  });

  test("ignores comment lines, the integration directory and other paths", () => {
    const workflow = [
      "        # `tests/db-gated-suite-ci-parity.test.ts` holds this list to the files on disk",
      "        run: bun test tests/integration/ --shard=1/5",
      "        run: bun test tests/integration/harness.test.ts",
      "        run: bun test apps/other/tests/audit-log-purge.test.ts",
      "        run: bun test shared-rate-limit-redis",
      "        run: bun test tests/audit-log-purge.test.tsx"
    ].join("\n");
    assert.deepEqual(parseAdHocDatabaseSuite(workflow), []);
  });

  test("a workflow that names no file gives an empty list, which the leg refuses", () => {
    assert.deepEqual(parseAdHocDatabaseSuite(""), []);
    const runner = readFileSync(new URL("../tools/ci/runners/check-cms.ts", import.meta.url), "utf8");
    assert.match(runner, /if \(adHocFiles\.length === 0\) \{\s+return fail\(/);
  });

  test("the committed workflow names files that exist, the security-readiness ones among them", () => {
    const files = parseAdHocDatabaseSuite(readFileSync(new URL(AD_HOC_SUITE_SOURCE, CMS), "utf8"));
    assert.deepEqual(
      files.filter((file) => !existsSync(new URL(file, CMS))),
      []
    );
    assert.ok(files.includes("tests/security-readiness-schema-create-and-tenant-policy.test.ts"));
    assert.ok(files.includes("tests/security-readiness-worker-credential-columns.test.ts"));
  });
});
