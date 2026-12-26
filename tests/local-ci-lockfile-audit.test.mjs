/**
 * `tools/ci/lib/lockfile-audit.ts` (issue #723): the `local-ci/security` leg
 * audits every tracked `bun.lock`, not only the root one. Inside the workspace
 * `bun audit` always reads the root file, also when it is started in
 * `apps/cms`, so any other lockfile is audited on a copy outside the workspace.
 *
 * No test here reaches the network: the audit command itself is a stand-in that
 * records what it was given.
 */
import { removeTempTree } from "./support/temp-tree.mjs";
import { afterAll, beforeAll, describe, setDefaultTimeout, test } from "bun:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { auditBunLockfiles } from "../tools/ci/lib/lockfile-audit.ts";

// Cases here start a process. On the busy CI server one like them needed more than Bun's five seconds (25 December 2026).
setDefaultTimeout(60_000);

const IGNORE = ["--ignore=GHSA-ch52-4w7c-c8xp"];
const logFile = (name) => `/evidence/${name}.log`;

/** A repository that tracks exactly `files` (path -> content). */
function repository(files) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "lockfile-audit-")));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  for (const argv of [["init", "-q"], ["add", "-A"]]) {
    assert.equal(Bun.spawnSync(["git", ...argv], { cwd: root }).exitCode, 0);
  }
  return root;
}

/** Records every audit it is asked for, with the files it could read at that moment. */
function recorder(exitCodeFor = () => 0) {
  const calls = [];
  const runStep = async (argv, options) => {
    const files = Object.fromEntries(
      readdirSync(options.cwd, { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => [entry.name, readFileSync(join(options.cwd, entry.name), "utf8")])
    );
    calls.push({ argv, cwd: options.cwd, logFile: options.logFile, timeoutMs: options.timeoutMs, files });
    return { exitCode: exitCodeFor(calls.length), stdout: "", stderr: "" };
  };
  return { calls, runStep };
}

describe("the lockfiles local-ci/security audits", () => {
  let root;

  beforeAll(() => {
    root = repository({
      "package.json": '{"name":"root","workspaces":["apps/*"]}',
      "bun.lock": "root lockfile",
      "apps/cms/package.json": '{"name":"cms"}',
      "apps/cms/bun.lock": "cms lockfile",
      "apps/storefront/package.json": '{"name":"storefront"}'
    });
  });

  afterAll(() => removeTempTree(root));

  test("the root one in place, and the one of apps/cms on a copy outside the workspace", async () => {
    const { calls, runStep } = recorder();
    const result = await auditBunLockfiles(root, IGNORE, logFile, runStep);

    assert.equal(result.ok, true, result.summary);
    assert.equal(result.summary, "audit of 2 lockfiles");
    assert.equal(calls.length, 2);
    for (const call of calls) {
      assert.deepEqual(call.argv, ["bun", "audit", "--audit-level=low", ...IGNORE]);
      assert.ok(call.timeoutMs > 0, "every step runs under a budget");
    }

    const [first, second] = calls;
    assert.equal(first.cwd, root);
    assert.equal(first.logFile, "/evidence/bun-audit.log");
    assert.ok(!realpathSync(dirname(second.cwd)).startsWith(root), "the copy must not sit inside the workspace");
    assert.deepEqual(second.files, { "package.json": '{"name":"cms"}', "bun.lock": "cms lockfile" });
    assert.equal(second.logFile, "/evidence/bun-audit-apps-cms.log");
    assert.equal(existsSync(second.cwd), false, "the copy is removed afterwards");
  });

  test("a finding in either lockfile fails, and the summary names the lockfile", async () => {
    const inRoot = await auditBunLockfiles(root, [], logFile, recorder(() => 1).runStep);
    assert.deepEqual(inRoot, { ok: false, summary: "bun audit of bun.lock failed (exit 1)" });

    const { calls, runStep } = recorder((call) => (call === 2 ? 1 : 0));
    const inCms = await auditBunLockfiles(root, [], logFile, runStep);
    assert.deepEqual(inCms, { ok: false, summary: "bun audit of apps/cms/bun.lock failed (exit 1)" });
    assert.equal(existsSync(calls[1].cwd), false, "the copy is removed after a finding too");
  });

  test("the copy is removed when the audit itself throws", async () => {
    let copy;
    const runStep = async (_argv, options) => {
      if (options.cwd === root) return { exitCode: 0, stdout: "", stderr: "" };
      copy = options.cwd;
      throw new Error("spawn failed");
    };
    await assert.rejects(auditBunLockfiles(root, [], logFile, runStep), /spawn failed/);
    assert.ok(copy);
    assert.equal(existsSync(copy), false);
  });
});

describe("a tree the audit cannot judge", () => {
  test("no root lockfile fails instead of passing with nothing audited", async () => {
    const root = repository({ "package.json": "{}", "README.md": "x" });
    try {
      const { calls, runStep } = recorder();
      const result = await auditBunLockfiles(root, [], logFile, runStep);
      assert.deepEqual(result, { ok: false, summary: "bun audit: the tree tracks no bun.lock at its root" });
      assert.equal(calls.length, 0);
    } finally {
      removeTempTree(root);
    }
  });

  test("a directory git cannot list fails", async () => {
    const root = mkdtempSync(join(tmpdir(), "lockfile-audit-plain-"));
    try {
      writeFileSync(join(root, "bun.lock"), "x");
      const result = await auditBunLockfiles(root, [], logFile, recorder().runStep);
      assert.equal(result.ok, false);
      assert.match(result.summary, /git/);
    } finally {
      removeTempTree(root);
    }
  });
});

describe("the leg", () => {
  test("this repository tracks two lockfiles, and both reach the audit", async () => {
    const { calls, runStep } = recorder();
    const result = await auditBunLockfiles(process.cwd(), [], logFile, runStep);
    assert.equal(result.summary, "audit of 2 lockfiles");
    assert.deepEqual(calls.map((call) => call.files["bun.lock"]), [
      readFileSync("bun.lock", "utf8"),
      readFileSync("apps/cms/bun.lock", "utf8")
    ]);
  });

  test("local-ci/security runs it with the dated exceptions, before the L1 layer, and fails on its answer", () => {
    const security = readFileSync("tools/ci/runners/security.ts", "utf8");
    assert.match(security, /const audit = await auditBunLockfiles\(worktreeRoot, ignore\.args, log\);\s*if \(!audit\.ok\) return fail\(audit\.summary\);/);
    assert.ok(security.indexOf("auditBunLockfiles(") < security.indexOf("runL1Layer("));
    assert.ok(!/"bun",\s*"audit"/.test(security), "one place builds the command");
  });
});
