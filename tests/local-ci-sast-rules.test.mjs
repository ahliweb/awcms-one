/**
 * The vendored SAST rule set as a mandatory, complete, integrity-checked input of
 * `local-ci/security` (`tools/ci/lib/sast-rules.ts`, `tools/ci/lib/opengrep-json.ts`;
 * internal cross-portfolio standard, 2026-12-06 revision; ADR-0060 D3):
 * a missing rule, a changed rule, a foreign file, a partial lock and a CRLF-altered
 * copy; a rule that fails to load, whatever level the engine reports it at; the NUL-safe
 * tracked-file listing; and the wiring that makes the leg stop before the engine runs.
 * Everything here builds its own temporary trees and runs no scanner, no download and no network.
 */
import { removeTempTree } from "./support/temp-tree.mjs";
import { afterAll, describe, test } from "bun:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gitRunOrThrow } from "../packages/gerbang/lib/git.mjs";
import { listTrackedFiles } from "../tools/ci/lib/l1-layer.ts";
import { fatalReason, parseOpengrepReport, scanProblem } from "../tools/ci/lib/opengrep-json.ts";
import {
  RULES_UPSTREAM_GHA,
  RULES_UPSTREAM_JSTS,
  checkVendoredRules,
  generateRulesLock,
  gitBlobIdNormalized,
  hasGithubWorkflows,
  lockCountProblem,
  normalizeLineEndings,
  parseRulesLock,
  renderRulesLock,
  sha256Normalized,
  verifyVendoredRules
} from "../tools/ci/lib/sast-rules.ts";

const COMMIT = "a".repeat(40);
const RULES = "tools/ci/sast/rules";
const dirs = [];
const temp = (prefix) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
};
afterAll(() => {
  for (const dir of dirs) removeTempTree(dir);
});

function put(base, rel, text) {
  const full = join(base, ...rel.split("/"));
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
}

/** `count` fake upstream rules under `javascript/` and `typescript/`, a LICENSE and the provenance README. */
function writeRules(base, { jsts = RULES_UPSTREAM_JSTS, gha = 0, readme = `pinned at ${COMMIT}\n` } = {}) {
  for (let i = 0; i < jsts; i++) put(base, `${i % 2 === 0 ? "javascript" : "typescript"}/group${i % 7}/rule-${i}.yaml`, `rules:\n  - id: r${i}\n`);
  for (let i = 0; i < gha; i++) put(base, `yaml/github-actions/security/gha-${i}.yaml`, `rules:\n  - id: g${i}\n`);
  put(base, "LICENSE", "licence text\n");
  if (readme !== null) put(base, "README.md", readme);
}

/** A repository root holding the fake rules at the real location, and its lock written beside it. */
function fixture(options = {}) {
  const root = temp("sast-rules-");
  const rulesDir = join(root, ...RULES.split("/"));
  writeRules(rulesDir, options);
  const lock = generateRulesLock(rulesDir, COMMIT);
  const lockPath = join(root, "rules.lock");
  writeFileSync(lockPath, renderRulesLock(lock));
  return { root, rulesDir, lock, lockPath };
}

const crlf = (text) => text.replace(/\n/g, "\r\n");

describe("hashing", () => {
  const b = (text) => Buffer.from(text, "latin1");

  test("CRLF becomes LF, a lone CR stays, an LF file is returned byte for byte", () => {
    assert.equal(normalizeLineEndings(b("a\r\nb\r\n")).toString("latin1"), "a\nb\n");
    assert.equal(normalizeLineEndings(b("a\rb\n")).toString("latin1"), "a\rb\n");
    assert.equal(normalizeLineEndings(b("a\r\r\nb")).toString("latin1"), "a\r\nb");
    assert.equal(normalizeLineEndings(b("a\nb\n")).toString("latin1"), "a\nb\n");
    assert.equal(normalizeLineEndings(b("")).length, 0);
  });

  test("both hashes are taken after normalisation, and match sha256 and git's blob id for LF content", () => {
    const lf = b("rules:\n  - id: x\n");
    assert.equal(sha256Normalized(lf), sha256Normalized(b(crlf("rules:\n  - id: x\n"))));
    assert.equal(gitBlobIdNormalized(lf), gitBlobIdNormalized(b(crlf("rules:\n  - id: x\n"))));
    // git hash-object of the same bytes: blob id of "hello\n" is the well-known ce013625...
    assert.equal(gitBlobIdNormalized(b("hello\n")), "ce013625030ba8dba906f756967f9e9ca394464a");
    assert.notEqual(sha256Normalized(lf), sha256Normalized(b("rules:\r  - id: x\n")));
  });
});

describe("the lock file", () => {
  test("renders and parses back, and an incomplete lock is refused", () => {
    const { lock } = fixture();
    const parsed = parseRulesLock(renderRulesLock(lock));
    assert.equal(parsed.commit, COMMIT);
    assert.equal(parsed.entries.length, RULES_UPSTREAM_JSTS + 1);
    // Drop one rule, never the LICENSE: the entry order follows the file system.
    const dropped = lock.entries.find((entry) => entry.path !== "LICENSE").path;
    const partial = { ...lock, entries: lock.entries.filter((entry) => entry.path !== dropped) };
    assert.throws(() => parseRulesLock(renderRulesLock(partial)), /not the complete rule set/);
  });

  test("the nine workflow rules are all or none", () => {
    const entry = (path) => ({ sha256: "1".repeat(64), blob: "2".repeat(40), path });
    const jsts = Array.from({ length: RULES_UPSTREAM_JSTS }, (_, i) => entry(`javascript/x/${i}.yaml`));
    assert.equal(lockCountProblem(jsts), null);
    const gha = (n) => Array.from({ length: n }, (_, i) => entry(`yaml/github-actions/x/${i}.yaml`));
    assert.equal(lockCountProblem([...jsts, ...gha(RULES_UPSTREAM_GHA)]), null);
    assert.match(lockCountProblem([...jsts, ...gha(4)]), /yaml\/github-actions 4/);
    assert.match(lockCountProblem(jsts.slice(1)), /javascript\+typescript 202/);
  });

  test("a damaged lock fails closed: no commit, a bad line, a duplicate, an unclean path, a foreign directory", () => {
    const { lock } = fixture();
    const text = renderRulesLock(lock);
    assert.throws(() => parseRulesLock(text.replace(/^# commit .*$/m, "")), /no `# commit/);
    assert.throws(() => parseRulesLock(`${text}garbage line\n`), /malformed entry/);
    const first = text.split("\n").find((l) => l.endsWith("javascript/group0/rule-0.yaml"));
    assert.throws(() => parseRulesLock(`${text}${first}\n`), /duplicate path/);
    assert.throws(() => parseRulesLock(`${text}${first.replace("javascript/group0/rule-0.yaml", "javascript/../x.yaml")}\n`), /unclean path/);
    assert.throws(() => parseRulesLock(`${text}${first.replace("javascript/group0/rule-0.yaml", "lokal/mine.yaml")}\n`), /not an upstream rule file/);
    assert.throws(() => parseRulesLock(text.replace(/^.* LICENSE$/m, "")), /LICENSE/);
  });

  test("write mode refuses a directory that is not the complete set or holds anything else", () => {
    const partial = temp("sast-rules-");
    writeRules(partial, { jsts: RULES_UPSTREAM_JSTS - 1 });
    assert.throws(() => generateRulesLock(partial, COMMIT), /not the complete rule set/);
    const polluted = temp("sast-rules-");
    writeRules(polluted);
    put(polluted, "javascript/a/rule.test.yaml", "x: 1\n");
    assert.throws(() => generateRulesLock(polluted, COMMIT), /non-rule files: javascript\/a\/rule\.test\.yaml/);
    const noLicense = temp("sast-rules-");
    writeRules(noLicense);
    gitRunOrThrow(noLicense, "init", "-q");
    assert.throws(() => generateRulesLock(noLicense, "not-a-sha"), /40-hex/);
  });
});

describe("the leg's check of the rule directory", () => {
  test("the complete, unaltered set passes", () => {
    const { root, lockPath } = fixture();
    const result = checkVendoredRules(root, lockPath);
    assert.deepEqual(result.problems, []);
    assert.equal(result.ok, true);
    assert.equal(result.jsts, RULES_UPSTREAM_JSTS);
  });

  test("a missing rule fails", () => {
    const { root, lockPath, rulesDir } = fixture();
    removeTempTree(join(rulesDir, "javascript", "group0", "rule-0.yaml"));
    const result = checkVendoredRules(root, lockPath);
    assert.equal(result.ok, false);
    assert.match(result.problems.join("\n"), /missing 1, changed 0, foreign 0.*missing: javascript\/group0\/rule-0\.yaml/);
  });

  test("a deleted LICENSE, a deleted README and a README that does not name the commit each fail", () => {
    for (const [mutate, expected] of [
      [(dir) => removeTempTree(join(dir, "LICENSE")), /missing: LICENSE/],
      [(dir) => removeTempTree(join(dir, "README.md")), /README\.md is missing/],
      [(dir) => writeFileSync(join(dir, "README.md"), "no commit here\n"), /does not name the pinned commit/]
    ]) {
      const { root, lockPath, rulesDir } = fixture();
      mutate(rulesDir);
      const result = checkVendoredRules(root, lockPath);
      assert.equal(result.ok, false);
      assert.match(result.problems.join("\n"), expected);
    }
  });

  test("a changed rule fails, including a one-byte change and a rule emptied to nothing", () => {
    for (const next of ["rules:\n  - id: rX\n", "rules:\n  - id: r0 \n", ""]) {
      const { root, lockPath, rulesDir } = fixture();
      put(rulesDir, "javascript/group0/rule-0.yaml", next);
      const result = checkVendoredRules(root, lockPath);
      assert.equal(result.ok, false);
      assert.match(result.problems.join("\n"), /changed 1.*changed: javascript\/group0\/rule-0\.yaml/);
    }
  });

  test("a subset copy fails even though it would match a lock listing only that subset", () => {
    const { root, lock, rulesDir } = fixture();
    removeTempTree(join(rulesDir, "typescript"));
    const subsetLock = { ...lock, entries: lock.entries.filter((e) => !e.path.startsWith("typescript/")) };
    const lockPath = join(root, "subset.lock");
    // the subset lock cannot even be loaded: the lock itself must be the complete set
    assert.throws(() => parseRulesLock(renderRulesLock(subsetLock)), /not the complete rule set/);
    writeFileSync(lockPath, renderRulesLock(subsetLock));
    const result = checkVendoredRules(root, lockPath);
    assert.equal(result.ok, false);
    assert.match(result.problems.join("\n"), /not the complete rule set/);
    // and the verifier alone, handed that incomplete lock object, also refuses
    assert.match(verifyVendoredRules(rulesDir, subsetLock).join("\n"), /not the complete rule set/);
  });

  test("a foreign file fails: a fixture, a hand-written rule, a stray file and a symlink are all refused", () => {
    const cases = {
      fixture: (dir) => put(dir, "javascript/group0/rule-0.test.yaml", "x: 1\n"),
      lokal: (dir) => put(dir, "lokal/mine.yaml", "rules: []\n"),
      stray: (dir) => put(dir, "javascript/notes.txt", "hi\n"),
      symlink: (dir) => symlinkSync(join(dir, "LICENSE"), join(dir, "javascript", "link.yaml"))
    };
    for (const [name, mutate] of Object.entries(cases)) {
      const { root, lockPath, rulesDir } = fixture();
      mutate(rulesDir);
      const result = checkVendoredRules(root, lockPath);
      assert.equal(result.ok, false, name);
      assert.match(result.problems.join("\n"), /foreign 1/, name);
    }
  });

  test("a rule replaced by a symlink to identical content still fails: only regular files count", () => {
    const { root, lockPath, rulesDir } = fixture();
    const target = join(rulesDir, "javascript", "group0", "rule-0.yaml");
    const copy = join(root, "outside.yaml");
    writeFileSync(copy, readFileSync(target));
    removeTempTree(target);
    symlinkSync(copy, target);
    const result = checkVendoredRules(root, lockPath);
    assert.equal(result.ok, false);
    assert.match(result.problems.join("\n"), /changed: javascript\/group0\/rule-0\.yaml/);
  });

  test("a missing lock, a missing rules directory and a malformed lock all fail instead of throwing", () => {
    const { root, lockPath } = fixture();
    assert.equal(checkVendoredRules(root, join(root, "absent.lock")).ok, false);
    writeFileSync(lockPath, "not a lock\n");
    assert.equal(checkVendoredRules(root, lockPath).ok, false);
    const empty = temp("sast-rules-");
    const good = fixture();
    const result = checkVendoredRules(empty, good.lockPath);
    assert.equal(result.ok, false);
    assert.match(result.problems.join("\n"), /rules directory is missing/);
  });

  test("a long list of problems is capped at ten examples with the total", () => {
    const { root, lockPath, rulesDir } = fixture();
    for (let i = 0; i < 25; i += 2) removeTempTree(join(rulesDir, "javascript", `group${i % 7}`, `rule-${i}.yaml`));
    const text = checkVendoredRules(root, lockPath).problems.join("\n");
    assert.match(text, /missing 13/);
    assert.match(text, /and 3 more/);
  });
});

describe("CRLF handling", () => {
  test("a CRLF checkout of the whole set passes: the hash is taken after normalisation", () => {
    const { root, lockPath, rulesDir, lock } = fixture();
    for (const entry of lock.entries) put(rulesDir, entry.path, crlf(readFileSync(join(rulesDir, ...entry.path.split("/")), "utf8")));
    const result = checkVendoredRules(root, lockPath);
    assert.deepEqual(result.problems, []);
    // the write mode run on that CRLF checkout produces the same lock as on the LF one
    assert.equal(renderRulesLock(generateRulesLock(rulesDir, COMMIT)), renderRulesLock(lock));
  });

  test("a CRLF file whose content ALSO changed fails, and so does a lone CR", () => {
    const { root, lockPath, rulesDir } = fixture();
    put(rulesDir, "javascript/group0/rule-0.yaml", crlf("rules:\n  - id: other\n"));
    assert.match(checkVendoredRules(root, lockPath).problems.join("\n"), /changed: javascript\/group0\/rule-0\.yaml/);
    put(rulesDir, "javascript/group0/rule-0.yaml", "rules:\r  - id: r0\r");
    assert.match(checkVendoredRules(root, lockPath).problems.join("\n"), /changed: javascript\/group0\/rule-0\.yaml/);
  });
});

describe("workflow rules", () => {
  test("a repository with workflows needs the nine workflow rules: the lock without them fails", () => {
    const { root, lock, rulesDir } = fixture();
    assert.equal(hasGithubWorkflows(root), false);
    put(root, ".github/workflows/ci.yml", "name: ci\n");
    assert.equal(hasGithubWorkflows(root), true);
    assert.match(verifyVendoredRules(rulesDir, lock, { hasWorkflows: true }).join("\n"), /workflows, so the 9 yaml\/github-actions rules are mandatory/);
    assert.equal(checkVendoredRules(root, join(root, "rules.lock")).ok, false);
  });

  test("with the nine vendored and locked, workflows are fine", () => {
    const { root, lockPath } = fixture({ gha: RULES_UPSTREAM_GHA });
    put(root, ".github/workflows/ci.yml", "name: ci\n");
    const result = checkVendoredRules(root, lockPath);
    assert.deepEqual(result.problems, []);
    assert.equal(result.gha, RULES_UPSTREAM_GHA);
  });

  test("a non-workflow file under .github/workflows does not count as a workflow", () => {
    const root = temp("sast-rules-");
    put(root, ".github/workflows/notes.md", "hi\n");
    assert.equal(hasGithubWorkflows(root), false);
  });
});

describe("a rule that fails to load fails the leg (parseOpengrepReport.fatalErrors)", () => {
  const report = (errors) => JSON.stringify({ results: [], errors, paths: { scanned: ["a.ts"] } });
  const fatal = (errors) => parseOpengrepReport(report(errors)).fatalErrors;

  test("the three shapes observed from OpenGrep v2.1.0 are fatal, at any level", () => {
    for (const level of ["error", "warn", "warning", undefined]) {
      assert.equal(fatal([{ level, type: "Rule parse error", rule_id: "x.y", message: "bad pattern" }]).length, 1, `rule parse error @ ${level}`);
      assert.equal(fatal([{ level, type: "InvalidRuleSchemaError", rule_id: "x.y", path: "tools/ci/sast/rules/javascript/a.yaml" }]).length, 1, `schema @ ${level}`);
      assert.equal(fatal([{ level, type: "Invalid YAML", path: "tools/ci/sast/rules/javascript/a.yaml" }]).length, 1, `yaml @ ${level}`);
    }
  });

  test("an error about a file of the rules directory is fatal whatever its type, relative path or absolute", () => {
    assert.equal(fatal([{ level: "warn", type: "Other", path: "tools/ci/sast/rules/typescript/x.yaml" }]).length, 1);
    assert.equal(fatal([{ level: "warn", type: "Other", path: "./tools/ci/sast/rules/typescript/x.yaml" }]).length, 1);
    assert.equal(fatal([{ level: "warn", type: "Other", path: "/work/tree/tools/ci/sast/rules/typescript/x.yaml" }]).length, 1);
    assert.equal(fatal([{ level: "warn", type: "Other", path: "tools/ci/sast/rules-other/x.yaml" }]).length, 0);
  });

  test("an array-typed error is classified by its first element", () => {
    assert.equal(fatal([{ level: "warn", type: ["Rule parse error", ["x"]], rule_id: "r" }]).length, 1);
    assert.equal(fatal([{ level: "warn", type: ["PartialParsing", [{ path: "a.ts" }]], path: "a.ts" }]).length, 0);
  });

  test("a level-error entry stays fatal (first version of the leg), source-file warnings stay informational", () => {
    assert.equal(fatal([{ level: "error", type: "Something new", path: "a.ts" }]).length, 1);
    assert.equal(fatal([{ level: "warn", type: "Syntax error", path: "a.ts", message: "unexpected token" }]).length, 0);
    assert.equal(fatal([{ level: "warn", type: "Lexical error", path: "b.ts" }]).length, 0);
    // Not a loading error, but no pass either: scanProblem refuses it (issue #748, local-ci-opengrep.test.mjs).
    assert.equal(fatal([{ level: "warn", type: "Timeout", path: "c.ts", rule_id: "r" }]).length, 0);
    assert.equal(fatalReason({ level: "warn", type: "Syntax error", path: "a.ts" }), undefined);
  });

  test("the rules directory is configurable for the classification", () => {
    const text = report([{ level: "warn", type: "Other", path: "elsewhere/rules/a.yaml" }]);
    assert.equal(parseOpengrepReport(text).fatalErrors.length, 0);
    assert.equal(parseOpengrepReport(text, "elsewhere/rules").fatalErrors.length, 1);
  });
});

describe("tracked files are listed NUL-separated, so no path can be mistaken for another", () => {
  test("names with a newline, a space, a quote, a tab and non-ASCII characters come back exactly", () => {
    const repo = temp("sast-ls-files-");
    const names = ["plain.ts", "with space.ts", "line\nbreak.ts", 'quote"d.ts', "tab\tname.ts", "café/naïve-日本.ts", "-leading-dash.ts"];
    for (const name of names) put(repo, name, "x\n");
    gitRunOrThrow(repo, "init", "-q");
    gitRunOrThrow(repo, "add", "-A");
    // Without -z git would quote the awkward ones ("line\nbreak.ts"); with -z they are raw, NUL-terminated.
    assert.deepEqual(listTrackedFiles(repo).sort(), [...names].sort());
  });

  test("outside a repository the listing is null, never an empty list", () => {
    assert.equal(listTrackedFiles(temp("sast-no-repo-")), null);
  });
});

describe("the leg wires the check in before the engine, and the baseline generator too", () => {
  const runner = readFileSync("tools/ci/runners/security.ts", "utf8");
  const generator = readFileSync("tools/ci/cli/sast-baseline.ts", "utf8");

  test("runners/security.ts checks the rules first and fails the leg on any problem", () => {
    const check = runner.indexOf("checkVendoredRules(worktreeRoot)");
    assert.ok(check > 0, "the leg never calls checkVendoredRules");
    assert.ok(check < runner.indexOf("ensureOpengrepCli(root"), "the rules are checked after the binary is set up");
    assert.ok(check < runner.indexOf("opengrepScanArgs(reportPath)"), "the rules are checked after the scan starts");
    assert.match(runner.slice(check, check + 800), /if \(!rules\.ok\) return fail\(/);
    assert.match(runner, /const problem = scanProblem\(summary\);\s*if \(problem\) return fail\(problem\);/);
    const bad = parseOpengrepReport(JSON.stringify({ results: [], errors: [{ level: "warn", type: "Rule parse error" }], paths: { scanned: ["a.ts"] } }));
    assert.match(scanProblem(bad), /engine error/);
  });

  test("the baseline generator refuses on a rule set that is not the pinned one, before it runs the engine", () => {
    const check = generator.indexOf("checkVendoredRules(root)");
    assert.ok(check > 0 && check < generator.indexOf("ensureOpengrepCli(stateRoot())"));
    assert.match(generator.slice(check, check + 300), /if \(!rules\.ok\)/);
  });

  test("the scan still reads only the vendored directory: the lock check and the engine look at the same path", () => {
    const cli = readFileSync("tools/ci/lib/opengrep-cli.ts", "utf8");
    assert.ok(cli.includes('export const SAST_RULES_DIR = "tools/ci/sast/rules"'));
    assert.ok(readFileSync("tools/ci/lib/sast-rules.ts", "utf8").includes("SAST_RULES_DIR"));
  });
});
