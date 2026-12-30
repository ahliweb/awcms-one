/**
 * The SAST leg's pins and inputs (`tools/ci/lib/opengrep-cli.ts`,
 * `tools/ci/lib/opengrep-json.ts`, `tools/ci/sast/`): the binary pin and its
 * verified download, the vendored rules matching their recorded upstream commit
 * exactly (the failure modes of that check: `local-ci-sast-rules.test.mjs`), the report parser's fail-closed severity handling, and CodeQL
 * staying removed (ADR-0060; internal cross-portfolio standard DL-098). No test
 * here reaches the network: the download tests serve their own bytes from
 * 127.0.0.1 and replace cosign and the signature-file fetch with stand-ins
 * (ADR-0062: the binary's cosign signature is verified, on a download and on a
 * cache hit without a matching verification record). A scan that ran out of
 * time is not a pass (issue #748): the entries used here are copied from the
 * reports of runs on the busy CI server.
 */
import { removeTempTree } from "./support/temp-tree.mjs";
import { afterAll, beforeAll, describe, test } from "bun:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gitRun } from "../packages/gerbang/lib/git.mjs";
import { periksaSpek } from "../tools/ci/l1/verifikasi-tanda-tangan.ts";
import {
  OPENGREP_LINUX_X86_CERT_SHA256,
  OPENGREP_LINUX_X86_SHA256,
  OPENGREP_LINUX_X86_SIG_SHA256,
  OPENGREP_SIGNER_IDENTITY,
  OPENGREP_SIGNER_ISSUER,
  OPENGREP_VERSION,
  SAST_EXCLUDES,
  SAST_RULES_DIR,
  ensureOpengrepCli,
  opengrepCacheDir,
  opengrepScanArgs,
  opengrepScanEnv,
  opengrepSignatureSpec,
  ruleFileLimitSeconds,
  sastJobs,
  sha256File,
  toolCacheDir
} from "../tools/ci/lib/opengrep-cli.ts";
import { normalizeRuleId, parseOpengrepReport, scanProblem } from "../tools/ci/lib/opengrep-json.ts";
import { checkVendoredRules, gitBlobIdNormalized, hasGithubWorkflows, loadRulesLock } from "../tools/ci/lib/sast-rules.ts";

const RULES_COMMIT = "f1d2b562b414783763fd02a6ed2736eaed622efa";
const RULES_FILE_COUNT = 203;

describe("OpenGrep pin", () => {
  test("version and sha256 are the reviewed pair", () => {
    assert.equal(OPENGREP_VERSION, "v2.1.0");
    assert.equal(OPENGREP_LINUX_X86_SHA256, "d6a68a84c01a3d8ee933f60847decf1b4d0fd7791a26833b32b95922baf28974");
    assert.match(OPENGREP_LINUX_X86_SHA256, /^[0-9a-f]{64}$/);
  });

  test("the scan reads only the vendored rules, offline, and excludes them from the target", () => {
    const args = opengrepScanArgs("/tmp/out.json");
    assert.ok(args.includes(`--config=${SAST_RULES_DIR}`));
    assert.ok(args.includes("--disable-version-check"));
    assert.ok(args.includes(`--exclude=${SAST_RULES_DIR}`));
    for (const pattern of SAST_EXCLUDES) assert.ok(args.includes(`--exclude=${pattern}`), pattern);
    assert.equal(args.filter((a) => a.startsWith("--config=")).length, 1);
    assert.ok(!args.some((a) => a.startsWith("--config=p/") || a.startsWith("--config=r/") || a.includes("semgrep.dev")));
    assert.equal(args.at(-1), ".");
  });

  test("telemetry is off through the environment, never through a --metrics flag", () => {
    assert.equal(opengrepScanEnv({ PATH: "/bin" }).SEMGREP_SEND_METRICS, "off");
    assert.equal(opengrepScanEnv({ PATH: "/bin" }).PATH, "/bin");
    assert.equal(opengrepScanEnv({ SEMGREP_SEND_METRICS: "on" }).SEMGREP_SEND_METRICS, "off");
    assert.ok(!opengrepScanArgs("/tmp/o.json").some((a) => a.startsWith("--metrics")));
  });
});

describe("scan worker count", () => {
  test("follows CI_LOKAL_CPUS when it is an integer >= 1, otherwise 5", () => {
    assert.equal(sastJobs({}), 5);
    assert.equal(sastJobs({ CI_LOKAL_CPUS: "2" }), 2);
    assert.equal(sastJobs({ CI_LOKAL_CPUS: " 5 " }), 5);
    for (const bad of ["0", "-1", "1.5", "abc", ""]) assert.equal(sastJobs({ CI_LOKAL_CPUS: bad }), 5, bad);
  });

  test("the scan argv carries --jobs once, and an explicit count wins", () => {
    assert.ok(opengrepScanArgs("/tmp/o.json", 3).includes("--jobs=3"));
    assert.equal(opengrepScanArgs("/tmp/o.json").filter((a) => a.startsWith("--jobs=")).length, 1);
  });
});

const enc = (text) => new TextEncoder().encode(text);
const sha256Text = (text) => createHash("sha256").update(text).digest("hex");

/** A signature spec for a test asset: real shape (release URLs, exact identity and issuer), fake bytes. */
function fakeSignatureSpec() {
  const base = `https://github.com/opengrep/opengrep/releases/download/${OPENGREP_VERSION}/opengrep_uji`;
  return {
    jenis: "cosign-blob-cert",
    sig: { url: `${base}.sig`, sha256: sha256Text("sig") },
    cert: { url: `${base}.cert`, sha256: sha256Text("cert") },
    identitas: OPENGREP_SIGNER_IDENTITY,
    penerbit: OPENGREP_SIGNER_ISSUER
  };
}
const FAKE_COSIGN = { exe: "/x/cosign", versi: "v3.1.4", sha256: "c".repeat(64) };
const serveSignatureFile = async (url) => (url.endsWith(".sig") ? enc("sig") : url.endsWith(".cert") ? enc("cert") : enc("other"));

/** A cosign stand-in that records every argv it is asked to run and answers with a fixed exit code and output. */
function fakeVerifier(code, stdout) {
  const calls = [];
  return {
    calls,
    runVerifier: async (argv) => {
      calls.push(argv);
      return { kode: code, stdout, stderr: "" };
    }
  };
}

describe("verified download (ensureOpengrepCli)", () => {
  const payload = new TextEncoder().encode("#!/bin/sh\necho fake-opengrep\n");
  const goodSha = createHash("sha256").update(payload).digest("hex");
  let server;
  let requests = 0;
  let url;
  let state;

  beforeAll(() => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        requests++;
        if (new URL(request.url).pathname !== "/opengrep_linux_x86") return new Response("not found", { status: 404 });
        return new Response(payload);
      }
    });
    url = `http://127.0.0.1:${server.port}/opengrep_linux_x86`;
    state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-test-"));
  });

  afterAll(() => {
    server.stop(true);
    removeTempTree(state);
  });

  const exe = () => join(opengrepCacheDir(state), "opengrep");
  /** The options of every call here: the local server's URL and digest, plus a signature check that always passes. */
  const options = (verifier = fakeVerifier(0, "Verified OK\n"), extra = {}) => ({
    url,
    sha256: goodSha,
    skipPlatformCheck: true,
    signature: fakeSignatureSpec(),
    cosign: FAKE_COSIGN,
    fetchSignatureFile: serveSignatureFile,
    runVerifier: verifier.runVerifier,
    log: () => {},
    ...extra
  });

  test("a digest mismatch keeps nothing: no executable, no .part file", async () => {
    const verifier = fakeVerifier(0, "Verified OK\n");
    await assert.rejects(ensureOpengrepCli(state, options(verifier, { sha256: "0".repeat(64) })), /checksum mismatch/);
    assert.equal(existsSync(exe()), false);
    assert.equal(existsSync(`${exe()}.part`), false);
    assert.equal(verifier.calls.length, 0, "a binary that fails its sha256 is never handed to the signature check");
  });

  test("a matching digest and signature are renamed into place, executable, with no .part left behind", async () => {
    const verifier = fakeVerifier(0, "Verified OK\n");
    const path = await ensureOpengrepCli(state, options(verifier));
    assert.equal(path, exe());
    assert.equal(await sha256File(path), goodSha);
    assert.equal(statSync(path).mode & 0o111, 0o111);
    assert.equal(existsSync(`${path}.part`), false);
    assert.equal(verifier.calls.length, 1);
    const record = JSON.parse(readFileSync(join(opengrepCacheDir(state), "verifikasi.json"), "utf8"));
    assert.equal(record.binerSha256, goodSha);
    assert.equal(record.hasil.identitas, OPENGREP_SIGNER_IDENTITY);
  });

  test("a verified cached binary with a matching record is reused: no download, no signature check", async () => {
    const before = requests;
    const verifier = fakeVerifier(1, "must not be called");
    await ensureOpengrepCli(state, options(verifier));
    assert.equal(requests, before);
    assert.equal(verifier.calls.length, 0);
  });

  test("a tampered cached binary is never run: it is re-downloaded and re-verified (sha256 and signature)", async () => {
    writeFileSync(exe(), "tampered");
    const before = requests;
    const verifier = fakeVerifier(0, "Verified OK\n");
    const path = await ensureOpengrepCli(state, options(verifier));
    assert.equal(requests, before + 1);
    assert.equal(await sha256File(path), goodSha);
    assert.equal(verifier.calls.length, 1);
  });

  test("a failed download fails closed and leaves nothing executable", async () => {
    const empty = mkdtempSync(join(tmpdir(), "local-ci-opengrep-test-"));
    try {
      await assert.rejects(
        ensureOpengrepCli(empty, options(undefined, { url: `http://127.0.0.1:${server.port}/missing` })),
        /Downloading OpenGrep failed: 404/
      );
      assert.deepEqual(readdirSync(opengrepCacheDir(empty)), []);
    } finally {
      removeTempTree(empty);
    }
  });
});

describe("OpenGrep signature pin", () => {
  test("the spec is the reviewed shape: release URLs, pinned sha256, EXACT identity and the GitHub Actions issuer", () => {
    assert.equal(
      OPENGREP_SIGNER_IDENTITY,
      "https://github.com/opengrep/opengrep/.github/workflows/rolling-release.yml@refs/heads/main"
    );
    assert.equal(OPENGREP_SIGNER_ISSUER, "https://token.actions.githubusercontent.com");
    assert.match(OPENGREP_LINUX_X86_SIG_SHA256, /^[0-9a-f]{64}$/);
    assert.match(OPENGREP_LINUX_X86_CERT_SHA256, /^[0-9a-f]{64}$/);
    const spec = opengrepSignatureSpec();
    assert.deepEqual(periksaSpek(spec), []);
    assert.equal(spec.sig.url, `https://github.com/opengrep/opengrep/releases/download/${OPENGREP_VERSION}/opengrep_linux_x86.sig`);
    assert.equal(spec.cert.url, `https://github.com/opengrep/opengrep/releases/download/${OPENGREP_VERSION}/opengrep_linux_x86.cert`);
    assert.equal(spec.sig.sha256, OPENGREP_LINUX_X86_SIG_SHA256);
    assert.equal(spec.cert.sha256, OPENGREP_LINUX_X86_CERT_SHA256);
    assert.equal(spec.identitas, OPENGREP_SIGNER_IDENTITY);
    assert.equal(spec.penerbit, OPENGREP_SIGNER_ISSUER);
  });

  test("the tool cache of cosign lives under the state root, beside the other L1 tools", () => {
    assert.equal(toolCacheDir("/state"), "/state/ci-keamanan");
  });
});

describe("OpenGrep signature verification (ensureOpengrepCli, no network)", () => {
  const BINARY = "#!/bin/sh\necho opengrep\n";
  const binarySha = sha256Text(BINARY);
  const dirs = [];
  let server;
  let url;

  beforeAll(() => {
    server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response(BINARY) });
    url = `http://127.0.0.1:${server.port}/opengrep_linux_x86`;
  });
  afterAll(() => {
    server.stop(true);
    for (const dir of dirs) removeTempTree(dir);
  });

  /** A state root holding a cached binary, optionally with a verification record already beside it. */
  function cachedState(record) {
    const state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-sig-"));
    dirs.push(state);
    const cache = opengrepCacheDir(state);
    mkdirSync(cache, { recursive: true });
    writeFileSync(join(cache, "opengrep"), BINARY);
    if (record !== undefined) writeFileSync(join(cache, "verifikasi.json"), record);
    return { state, cache };
  }
  const goodRecord = (overrides = {}, sha = binarySha) =>
    JSON.stringify({
      binerSha256: sha,
      versi: OPENGREP_VERSION,
      diverifikasi: "2026-12-01T00:00:00Z",
      hasil: {
        jenis: "cosign-blob-cert",
        mode: "online-rekor-tuf",
        identitas: OPENGREP_SIGNER_IDENTITY,
        pemverifikasi: { alat: "cosign", versi: "v3.1.4", sha256: "c".repeat(64) },
        rincian: ["x"],
        ...overrides
      }
    });
  const options = (verifier, extra = {}) => ({
    url,
    sha256: binarySha,
    skipPlatformCheck: true,
    signature: fakeSignatureSpec(),
    cosign: FAKE_COSIGN,
    fetchSignatureFile: serveSignatureFile,
    runVerifier: verifier.runVerifier,
    log: () => {},
    ...extra
  });

  test("a download is verified with cosign verify-blob: exact identity, exact issuer, transparency log NOT ignored", async () => {
    const state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-sig-"));
    dirs.push(state);
    const verifier = fakeVerifier(0, "Verified OK\n");
    await ensureOpengrepCli(state, options(verifier));
    assert.equal(verifier.calls.length, 1);
    const argv = verifier.calls[0];
    assert.equal(argv[0], FAKE_COSIGN.exe);
    assert.equal(argv[1], "verify-blob");
    assert.equal(argv[argv.indexOf("--certificate-identity") + 1], OPENGREP_SIGNER_IDENTITY);
    assert.equal(argv[argv.indexOf("--certificate-oidc-issuer") + 1], OPENGREP_SIGNER_ISSUER);
    assert.ok(!argv.some((a) => /insecure-ignore|--offline|--certificate-identity-regexp/.test(a)), argv.join(" "));
    assert.ok(argv.at(-1).endsWith("opengrep.part"), "the unrenamed .part file is what gets verified");
  });

  test("a rejected signature on download: the leg fails closed and the binary never enters the cache", async () => {
    const state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-sig-"));
    dirs.push(state);
    const verifier = fakeVerifier(1, "Error: none of the expected identities matched what was in the certificate");
    await assert.rejects(ensureOpengrepCli(state, options(verifier)), /GAGAL/);
    assert.deepEqual(readdirSync(opengrepCacheDir(state)), []);
  });

  test("a wrong identity is rejected (the real cosign says no when the certificate carries another one)", async () => {
    const state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-sig-"));
    dirs.push(state);
    const wrong = { ...fakeSignatureSpec(), identitas: "https://github.com/someone/else/.github/workflows/a.yml@refs/heads/main" };
    // Our verifier stands in for cosign: it fails whenever the identity it is asked to match is not the exact pin.
    const calls = [];
    const runVerifier = async (argv) => {
      calls.push(argv);
      const identity = argv[argv.indexOf("--certificate-identity") + 1];
      return identity === OPENGREP_SIGNER_IDENTITY
        ? { kode: 0, stdout: "Verified OK\n", stderr: "" }
        : { kode: 1, stdout: "Error: none of the expected identities matched", stderr: "" };
    };
    await assert.rejects(ensureOpengrepCli(state, options({ runVerifier }, { signature: wrong })), /GAGAL/);
    assert.equal(calls.length, 1);
    assert.deepEqual(readdirSync(opengrepCacheDir(state)), []);
  });

  test("a signature file that does not match its pinned sha256 is refused before cosign runs", async () => {
    const state = mkdtempSync(join(tmpdir(), "local-ci-opengrep-sig-"));
    dirs.push(state);
    const verifier = fakeVerifier(0, "Verified OK\n");
    await assert.rejects(
      ensureOpengrepCli(state, options(verifier, { fetchSignatureFile: async () => enc("swapped") })),
      /sha256 tidak cocok pin/
    );
    assert.equal(verifier.calls.length, 0);
    assert.deepEqual(readdirSync(opengrepCacheDir(state)), []);
  });

  test("a cache hit WITHOUT a record verifies the cached binary in full and then records it", async () => {
    const { state, cache } = cachedState();
    const verifier = fakeVerifier(0, "Verified OK\n");
    const lines = [];
    const path = await ensureOpengrepCli(state, options(verifier, { log: (line) => lines.push(line) }));
    assert.equal(path, join(cache, "opengrep"));
    assert.equal(verifier.calls.length, 1);
    assert.equal(verifier.calls[0].at(-1), join(cache, "opengrep"), "the binary in the cache, not a download, is what is verified");
    assert.equal(JSON.parse(readFileSync(join(cache, "verifikasi.json"), "utf8")).binerSha256, binarySha);
    assert.ok(lines.some((l) => /no matching verification record/.test(l)), lines.join("\n"));
    // the next use finds a matching record and does not verify again
    const again = fakeVerifier(1, "must not be called");
    await ensureOpengrepCli(state, options(again));
    assert.equal(again.calls.length, 0);
  });

  test("a cache hit whose verification fails: error, binary left in place (not deleted, not recorded, not run)", async () => {
    const { state, cache } = cachedState();
    const verifier = fakeVerifier(1, "Error: none of the expected identities matched");
    await assert.rejects(ensureOpengrepCli(state, options(verifier)), /GAGAL/);
    assert.equal(verifier.calls.length, 1);
    assert.equal(existsSync(join(cache, "opengrep")), true);
    assert.equal(existsSync(join(cache, "verifikasi.json")), false);
  });

  test("a record that matches the binary and the pinned identity needs no verification", async () => {
    const { state } = cachedState(goodRecord());
    const verifier = fakeVerifier(1, "must not be called");
    await ensureOpengrepCli(state, options(verifier));
    assert.equal(verifier.calls.length, 0);
  });

  test("a record for another sha256, another identity, or a corrupt one triggers a full verification", async () => {
    const records = [
      goodRecord({}, "a".repeat(64)),
      goodRecord({ identitas: "https://github.com/attacker/x/.github/workflows/a.yml@refs/heads/main" }),
      goodRecord({ jenis: "slsa-provenance" }),
      goodRecord({ rincian: "not-an-array" }),
      "{broken"
    ];
    for (const record of records) {
      const { state } = cachedState(record);
      const verifier = fakeVerifier(0, "Verified OK\n");
      await ensureOpengrepCli(state, options(verifier));
      assert.equal(verifier.calls.length, 1, record.slice(0, 60));
    }
  });

  test("a cached binary whose sha256 is wrong is never verified or run: it falls to the download path", async () => {
    const { state, cache } = cachedState(goodRecord());
    writeFileSync(join(cache, "opengrep"), "replaced");
    const verifier = fakeVerifier(0, "Verified OK\n");
    // the stand-in server serves the pinned bytes again, so the download repairs the cache and is verified
    await ensureOpengrepCli(state, options(verifier));
    assert.equal(readFileSync(join(cache, "opengrep"), "utf8"), BINARY);
    assert.equal(verifier.calls.length, 1);
  });
});

describe("vendored rules (the real tree)", () => {
  test("the tree holds exactly the pinned set: 203 JS/TS rules, the 9 workflow rules and the LICENSE, every hash equal to rules.lock", () => {
    const result = checkVendoredRules(".");
    assert.deepEqual(result.problems, []);
    assert.equal(result.ok, true);
    assert.equal(result.jsts, RULES_FILE_COUNT);
    assert.equal(result.gha, 9);
    assert.equal(result.commit, RULES_COMMIT);
  });

  test("the lock is the complete set: 203 JS/TS rules, the 9 workflow rules and the LICENSE, no fixture", () => {
    const lock = loadRulesLock();
    assert.equal(lock.commit, RULES_COMMIT);
    assert.equal(lock.entries.length, RULES_FILE_COUNT + 9 + 1);
    const rules = lock.entries.filter((e) => e.path !== "LICENSE");
    for (const e of rules) assert.ok(e.path.startsWith("javascript/") || e.path.startsWith("typescript/") || e.path.startsWith("yaml/github-actions/"), e.path);
    for (const e of rules) assert.ok(!/\.(test|fixed)\.ya?ml$/.test(e.path), `test fixture locked as a rule: ${e.path}`);
    assert.ok(rules.some((e) => e.path.endsWith(".yml")), "the .yml rule files are included");
  });

  test("the lock's git blob ids are the upstream tree's: the committed files are byte-identical to upstream's", () => {
    // Re-derived from the files, not trusted from the lock: the blob id of an LF file is what `git ls-tree` prints.
    for (const e of loadRulesLock().entries) {
      assert.equal(gitBlobIdNormalized(readFileSync(join(SAST_RULES_DIR, e.path))), e.blob, e.path);
    }
  });

  test("git stores the rules as they are: .gitattributes marks the directory -text", () => {
    const attributes = readFileSync(".gitattributes", "utf8").split("\n");
    assert.ok(attributes.includes("tools/ci/sast/rules/** -text"), ".gitattributes line missing");
    const out = gitRun(".", "check-attr", "text", "--", `${SAST_RULES_DIR}/LICENSE`, `${SAST_RULES_DIR}/${loadRulesLock().entries[1].path}`);
    assert.ok(out !== null);
    for (const line of out.trim().split("\n")) assert.match(line, /: text: unset$/, line);
  });

  test("the provenance README records the commit, the count and the licence", () => {
    const readme = readFileSync(join(SAST_RULES_DIR, "README.md"), "utf8");
    assert.ok(readme.includes(RULES_COMMIT));
    assert.ok(readme.includes(`${RULES_FILE_COUNT} JS/TS rule files`));
    assert.match(readFileSync(join(SAST_RULES_DIR, "LICENSE"), "utf8"), /Commons Clause/);
  });

  test("this repository has a root GitHub Actions workflow (ADR-0063), so the nine workflow rules are vendored and required", () => {
    assert.equal(existsSync(".github/workflows/ci.yml"), true);
    assert.equal(existsSync(join(SAST_RULES_DIR, "yaml", "github-actions")), true);
    assert.equal(hasGithubWorkflows("."), true);
  });
});

describe("report parsing", () => {
  const report = (results, extra = {}) => JSON.stringify({ results, errors: [], paths: { scanned: ["a.ts"] }, ...extra });

  test("strips the config-directory prefix from rule ids", () => {
    assert.equal(normalizeRuleId("tools.ci.sast.rules.javascript.x.y"), "javascript.x.y");
    assert.equal(normalizeRuleId("other.rule"), "other.rule");
  });

  test("maps severities, and treats an unknown severity as ERROR", () => {
    const { findings } = parseOpengrepReport(
      report([
        { check_id: "r1", path: "a.ts", start: { line: 3 }, extra: { severity: "WARNING", message: "m" } },
        { check_id: "r2", path: "b.ts", extra: { severity: "ERROR" } },
        { check_id: "r3", path: "c.ts", extra: { severity: "CRITICAL" } },
        { check_id: "r4", path: "d.ts", extra: {} }
      ])
    );
    assert.deepEqual(findings.map((f) => f.severity), ["WARNING", "ERROR", "ERROR", "ERROR"]);
    assert.equal(findings[0].line, 3);
  });

  test("only level-error engine errors are fatal; syntax-error warnings are not", () => {
    const summary = parseOpengrepReport(
      report([], { errors: [{ level: "warn", type: "Syntax error", path: "x.ts" }, { level: "error", type: "Rule parse error", message: "bad" }] })
    );
    assert.equal(summary.fatalErrors.length, 1);
    assert.match(summary.fatalErrors[0], /Rule parse error/);
  });

  test("counts scanned files so an empty scan can fail closed", () => {
    assert.equal(parseOpengrepReport(report([])).scannedFiles, 1);
    assert.equal(parseOpengrepReport(JSON.stringify({ results: [] })).scannedFiles, 0);
  });

  test("a report that is not JSON throws, so the leg fails closed", () => {
    assert.throws(() => parseOpengrepReport("not json"));
  });
});

describe("a scan that did not finish is not a pass (issue #748)", () => {
  const report = (errors, scanned = ["a.ts"]) => parseOpengrepReport(JSON.stringify({ results: [], errors, paths: { scanned } }));
  const TIMED_OUT = {
    code: 2,
    level: "warn",
    type: "Timeout",
    rule_id: "tools.ci.sast.rules.javascript.lang.security.audit.detect-non-literal-fs-filename",
    path: "apps/cms/scripts/security-readiness.ts",
    message:
      "Timeout when running tools.ci.sast.rules.javascript.lang.security.audit.detect-non-literal-fs-filename on apps/cms/scripts/security-readiness.ts:\n "
  };
  const NOT_READ = {
    code: 3,
    level: "warn",
    type: "Other syntax error",
    path: "apps/cms/tests/integration/crm-leads-scope.integration.test.ts",
    message:
      "Other syntax error at line apps/cms/tests/integration/crm-leads-scope.integration.test.ts:1:\n Memprof_limits.Limit_reached: token set"
  };
  /** The same on every machine: more time does not help, so these must not fail the leg. */
  const UNREADABLE = [
    { code: 3, level: "warn", type: "Syntax error", path: "tools/seed-cms.ts", message: "Syntax error at line tools/seed-cms.ts:1:\n `/** ...` was unexpected" },
    { code: 3, level: "warn", type: "Lexical error", path: "b.ts" },
    { code: 3, level: "warn", type: ["PartialParsing", [{ path: "c.ts" }]], path: "c.ts", message: "Syntax error at line c.ts:496:\n `\\u12` was unexpected" },
    { code: 2, level: "warn", type: "Internal matching error", path: "d.yml", rule_id: "r", message: "Internal matching error when running r on d.yml" }
  ];

  test("a rule that ran out of time, and a file that was not read to its end, are unfinished work", () => {
    const { unfinished, unreadable, fatalErrors } = report([TIMED_OUT, NOT_READ]);
    assert.deepEqual(unfinished, [
      "javascript.lang.security.audit.detect-non-literal-fs-filename @ apps/cms/scripts/security-readiness.ts",
      "every rule @ apps/cms/tests/integration/crm-leads-scope.integration.test.ts"
    ]);
    assert.deepEqual(unreadable, []);
    assert.deepEqual(fatalErrors, []);
  });

  test("what the engine cannot read however long it takes is named, not gated", () => {
    const summary = report(UNREADABLE);
    assert.deepEqual(summary.unreadable, ["tools/seed-cms.ts", "b.ts", "c.ts", "d.yml"]);
    assert.deepEqual(summary.unfinished, []);
    assert.equal(scanProblem(summary), undefined);
    assert.deepEqual(report([UNREADABLE[0], UNREADABLE[0]]).unreadable, ["tools/seed-cms.ts"], "a file is named once");
  });

  test("a warning of a kind that is not known counts as unfinished work, and says its kind", () => {
    const { unfinished, unreadable } = report([
      { code: 2, level: "warn", type: "Out of memory", rule_id: "r", path: "a.ts" },
      { code: 2, level: "warn", path: "b.ts" }
    ]);
    assert.deepEqual(unfinished, ["Out of memory: r @ a.ts", "unknown error: every rule @ b.ts"]);
    assert.deepEqual(unreadable, []);
  });

  test("scanProblem accepts a complete scan and names what is wrong with any other", () => {
    assert.equal(scanProblem(report([])), undefined);

    const unfinished = scanProblem(report([TIMED_OUT, NOT_READ, ...UNREADABLE]));
    assert.match(unfinished, /did not finish/);
    assert.match(unfinished, /\b2\b/);
    assert.ok(unfinished.includes("apps/cms/scripts/security-readiness.ts") && unfinished.includes("crm-leads-scope"), unfinished);
    assert.match(unfinished, /LOCAL_CI_TIMEOUT_SCALE/);

    const many = scanProblem(report(Array.from({ length: 71 }, (_, i) => ({ ...TIMED_OUT, path: `file-${i}.ts` }))));
    assert.match(many, /\b71\b/);
    assert.ok(many.includes("file-0.ts") && many.includes("file-2.ts") && !many.includes("file-3.ts"), "it names the first three");

    assert.match(scanProblem(report([{ level: "error", type: "Rule parse error", message: "bad" }, TIMED_OUT])), /1 engine error\(s\): Rule parse error/);
    assert.match(scanProblem(report([], [])), /scanned 0 files/);
  });

  test("a rule gets a minute per file, scaled like the budget of every step, and no file is given up or left out", () => {
    assert.equal(ruleFileLimitSeconds({}), 60);
    assert.equal(ruleFileLimitSeconds({ LOCAL_CI_TIMEOUT_SCALE: "3" }), 180);
    assert.equal(ruleFileLimitSeconds({ LOCAL_CI_TIMEOUT_SCALE: "0.5" }), 30);
    // 0 means "no limit" to the engine, so a tiny scale must not round down to it.
    assert.equal(ruleFileLimitSeconds({ LOCAL_CI_TIMEOUT_SCALE: "0.001" }), 1);
    assert.throws(() => ruleFileLimitSeconds({ LOCAL_CI_TIMEOUT_SCALE: "soon" }), /LOCAL_CI_TIMEOUT_SCALE/);

    const args = opengrepScanArgs("/tmp/out.json", 5, { LOCAL_CI_TIMEOUT_SCALE: "2" });
    assert.deepEqual(args.filter((a) => a.startsWith("--timeout") || a.startsWith("--max-target-bytes")), [
      "--timeout=120",
      "--timeout-threshold=0",
      "--max-target-bytes=0"
    ]);
    assert.equal(args.at(-1), ".");
  });

  test("the leg and the baseline generator ask scanProblem before they use a finding", () => {
    const runner = readFileSync("tools/ci/runners/security.ts", "utf8");
    const asked = runner.indexOf("scanProblem(summary)");
    assert.ok(asked > 0 && asked < runner.indexOf("partitionBlockingFindings(summary.findings"), "the leg uses the findings first");
    assert.match(runner.slice(asked, asked + 120), /if \(problem\) return fail\(problem\)/);

    const generator = readFileSync("tools/ci/cli/sast-baseline.ts", "utf8");
    const refused = generator.indexOf("scanProblem(summary)");
    assert.ok(refused > 0 && refused < generator.indexOf("buildAdoptionBaseline(summary.findings"), "the generator uses the findings first");
    assert.match(generator.slice(refused, refused + 160), /if \(problem\) \{[\s\S]*return 2;/);
  });
});

describe("CodeQL stays removed", () => {
  test("no CodeQL CLI module, config, SARIF upload or import remains in the CI tooling", () => {
    assert.equal(existsSync("tools/ci/lib/codeql-cli.ts"), false);
    assert.equal(existsSync("tools/ci/lib/sarif.ts"), false);
    assert.equal(existsSync(".github/codeql"), false);
    const security = readFileSync("tools/ci/runners/security.ts", "utf8");
    assert.ok(!/from "\.\.\/lib\/codeql/.test(security));
    assert.ok(!/ensureCodeqlCli|database create|uploadSarif|code-scanning\/sarifs/.test(security));
    const cli = readFileSync("tools/ci/cli/ci.ts", "utf8");
    assert.ok(!/upload-sarif|uploadSarif/.test(cli));
  });
});
