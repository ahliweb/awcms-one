/**
 * The glue between the `local-ci/security` leg and the vendored L1 tools
 * (`tools/ci/lib/l1-layer.ts`; ADR-0062, internal cross-portfolio standard
 * DL-122): which files decide what gets installed and fetched, how a green run
 * is described, how the Betterleaks pilot is invoked and reduced, and the
 * invariants the leg promises (every L1 subprocess budgeted and logged, the OSV
 * snapshot removed in a `finally`, the pilot never failing the leg). The vendored
 * tools carry their own tests under `tools/ci/l1/`. No test here runs a tool or
 * reaches the network.
 */
import { describe, setDefaultTimeout, test } from "bun:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  L1_DIR,
  describeL1Failure,
  describeL1Success,
  osvLockfiles,
  pilotArgv,
  summarisePilotReport,
  tracksExtension
} from "../tools/ci/lib/l1-layer.ts";

// Cases here start a process. On the busy CI server one like them needed more than Bun's five seconds (25 December 2026).
setDefaultTimeout(60_000);

describe("which files drive the L1 layer", () => {
  test("OSV lockfiles: every supported lockfile at any depth, requirements files too, pom.xml and excluded trees never", () => {
    const files = [
      "bun.lock",
      "apps/cms/bun.lock",
      "apps/storefront/package.json",
      "services/api/requirements.txt",
      "services/api/requirements-dev.txt",
      "composer.lock",
      "Cargo.lock",
      "pom.xml",
      "node_modules/x/bun.lock",
      "vendor/y/composer.lock",
      "docs/lock.md"
    ];
    assert.deepEqual(osvLockfiles(files).sort(), [
      "Cargo.lock",
      "apps/cms/bun.lock",
      "bun.lock",
      "composer.lock",
      "services/api/requirements-dev.txt",
      "services/api/requirements.txt"
    ]);
  });

  test("this repository's own tracked lockfiles are the two bun.lock files", () => {
    const tracked = Bun.spawnSync(["git", "ls-files", "-z"]).stdout.toString().split("\0").filter(Boolean);
    assert.deepEqual(osvLockfiles(tracked).sort(), ["apps/cms/bun.lock", "bun.lock"]);
  });

  test("Bandit and PHPStan are installed only for a tree that tracks Python or PHP", () => {
    assert.equal(tracksExtension(["a/b.py"], ".py"), true);
    assert.equal(tracksExtension(["a/b.py"], ".php"), false);
    assert.equal(tracksExtension(["src/index.php", "README.md"], ".php"), true);
    assert.equal(tracksExtension(["notpy", "x.pyc", "x.phpt"], ".py"), false);
    assert.equal(tracksExtension(["x.pyc", "x.phpt"], ".php"), false);
    const tracked = Bun.spawnSync(["git", "ls-files", "-z"]).stdout.toString().split("\0").filter(Boolean);
    assert.equal(tracksExtension(tracked, ".py"), false, "this repository tracks no Python today");
    assert.equal(tracksExtension(tracked, ".php"), false, "this repository tracks no PHP today");
  });
});

describe("describing a green run", () => {
  test("from the tool's own summary", () => {
    const summary = JSON.stringify({
      osv: { berkas: ["a", "b"], memblokir: 0, temuan: 0 },
      alat: { hadolint: { temuan: 9, pemblokir: 0 }, shellcheck: { temuan: 11, pemblokir: 0 } }
    });
    assert.equal(describeL1Success(summary), "L1 gate green (osv 2 lockfiles/0 blocking, hadolint 9/0, shellcheck 11/0)");
  });

  test("an unreadable or missing summary degrades to a generic line, never a throw", () => {
    assert.equal(describeL1Success(null), "L1 gate green");
    assert.equal(describeL1Success("{broken"), "L1 gate green");
    assert.equal(describeL1Success("{}"), "L1 gate green (nothing applicable)");
  });
});

describe("describing a red run", () => {
  test("the count and the first blocker, linter or OSV", () => {
    const linter = JSON.stringify({ pemblokirBaru: [{ alat: "hadolint", aturan: "DL3000", path: "Dockerfile", line: 2 }, { alat: "zizmor", aturan: "x", path: ".github/workflows/a.yml" }] });
    assert.equal(describeL1Failure(linter), "2 blocking finding(s), first: hadolint/DL3000 @ Dockerfile:2");
    const osv = JSON.stringify({ osv: { daftarMemblokir: [{ paket: "left-pad", versi: "1.0.0", tingkat: "kritis" }] } });
    assert.equal(describeL1Failure(osv), "1 blocking finding(s), first: osv kritis left-pad@1.0.0");
  });

  test("nothing to say, or an unreadable summary, is null so the caller falls back to the tool's own line", () => {
    assert.equal(describeL1Failure(null), null);
    assert.equal(describeL1Failure("{broken"), null);
    assert.equal(describeL1Failure("{}"), null);
  });
});

describe("Betterleaks pilot", () => {
  test("a directory scan with validation off, full redaction, a report path and no auto-loaded repository config", () => {
    const argv = pilotArgv("/cache/betterleaks", "/work/tree", "/evidence/r.json");
    assert.deepEqual(argv.slice(0, 2), ["/cache/betterleaks", "dir"]);
    assert.ok(argv.includes("--validation=false"), "no request may ever leave for a secret provider");
    assert.ok(argv.includes("--redact"));
    assert.ok(!argv.includes("--unsafe-auto-load-config"));
    assert.ok(!argv.some((a) => a === "--validation" || a === "--validation=true"));
    assert.equal(argv[argv.indexOf("--report-path") + 1], "/evidence/r.json");
    assert.equal(argv.at(-1), "/work/tree");
  });

  test("the report is reduced to counts and file:line; only RuleID, File and StartLine are read", () => {
    const report = [
      { RuleID: "generic-api-key", File: "a.ts", StartLine: 3, Secret: "REDACTED-but-never-read", Match: "x", Author: "someone", Email: "a@b.c" },
      { RuleID: "generic-api-key", File: "b.ts", StartLine: 9 },
      { RuleID: "aws-access-token", File: "c.ts", StartLine: 1 }
    ];
    const summary = summarisePilotReport(report);
    assert.equal(summary.count, 3);
    assert.deepEqual(summary.perRule, [
      ["generic-api-key", 2],
      ["aws-access-token", 1]
    ]);
    assert.deepEqual(summary.locations, ["a.ts:3 (generic-api-key)", "b.ts:9 (generic-api-key)", "c.ts:1 (aws-access-token)"]);
    const text = JSON.stringify(summary);
    for (const leaked of ["REDACTED-but-never-read", "someone", "a@b.c"]) assert.ok(!text.includes(leaked), leaked);
  });

  test("a worktree prefix is stripped from the locations", () => {
    const report = [{ RuleID: "r", File: "/work/tree/docs/a.md", StartLine: 4 }, { RuleID: "r", File: "/elsewhere/b.md", StartLine: 1 }];
    assert.deepEqual(summarisePilotReport(report, 25, "/work/tree").locations, ["docs/a.md:4 (r)", "/elsewhere/b.md:1 (r)"]);
  });

  test("locations are capped, and a report that is not a list counts as zero", () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ RuleID: "r", File: `f${i}.ts`, StartLine: i }));
    assert.equal(summarisePilotReport(many, 5).locations.length, 5);
    assert.equal(summarisePilotReport(many, 5).count, 40);
    assert.equal(summarisePilotReport({ not: "a list" }).count, 0);
    assert.equal(summarisePilotReport(null).count, 0);
  });
});

describe("the leg's promises, read from the sources", () => {
  const layer = readFileSync("tools/ci/lib/l1-layer.ts", "utf8");
  const security = readFileSync("tools/ci/runners/security.ts", "utf8");

  test("the L1 scripts are the ones vendored in this checkout", () => {
    assert.equal(L1_DIR, join(process.cwd(), "tools", "ci", "l1"));
    for (const script of ["pasang-alat-l1.ts", "pasang-bandit-phpstan.ts", "osv-basis-data.ts", "jalankan-l1.ts"]) {
      assert.ok(existsSync(join(L1_DIR, script)), script);
    }
  });

  test("every subprocess goes through run() with a budget and a log, never a shell", () => {
    assert.ok(!/execSync|child_process|\bspawn\(/.test(layer), "use exec.ts run()");
    assert.ok(!/Bun\.\$|sh -c/.test(layer));
    const calls = layer.match(/\brun\(/g) ?? [];
    assert.ok(calls.length >= 3);
    assert.equal((layer.match(/timeoutMs: stepBudgetMs\(/g) ?? []).length >= 3, true);
    assert.equal((layer.match(/logFile:/g) ?? []).length >= 3, true);
  });

  test("the OSV snapshot is an intermediate: created under the state root and removed in a finally", () => {
    assert.match(layer, /mkdtempSync\(join\(scratch, "osv-db-"\)\)/);
    assert.match(layer, /finally \{\s*if \(osvDir\) rmSync\(osvDir, \{ recursive: true, force: true \}\);/);
    assert.ok(!/tmpdir\(\)/.test(layer), "not the RAM-backed system temp directory");
  });

  test("the pilot never gates: no path of runBetterleaksPilot returns a failure, only notes", () => {
    const pilot = layer.slice(layer.indexOf("export async function runBetterleaksPilot"));
    assert.ok(!/ok: false|fail\(/.test(pilot));
    assert.match(pilot, /catch \(error\)/);
    assert.match(security, /const pilot = await runBetterleaksPilot\(/);
    assert.ok(!/if \(!pilot/.test(security));
  });

  test("the leg runs the L1 layer after bun audit, and any failure of it fails the leg", () => {
    const audit = security.indexOf("auditBunLockfiles(");
    const l1 = security.indexOf("runL1Layer(");
    assert.ok(audit > 0 && l1 > audit);
    assert.match(security, /if \(!l1\.ok\) return fail\(l1\.summary\);/);
  });
});
