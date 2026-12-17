/**
 * sast-rules.ts — the vendored OpenGrep rule set as a pinned, complete,
 * integrity-checked input of the `local-ci/security` leg.
 *
 * The leg runs `opengrep scan --config=tools/ci/sast/rules`, and the engine
 * loads EVERY rule file it finds under that directory. So the set the leg
 * trusts has to be the set a reviewer pinned, whole:
 *
 *   - Complete: exactly {@link RULES_UPSTREAM_JSTS} rule files under
 *     `javascript/` and `typescript/` (the upstream files at the pinned commit,
 *     test fixtures excluded), plus the upstream `LICENSE`. A subset that
 *     matches a lock listing only that subset must not pass: the lock itself is
 *     checked for its count. The nine `yaml/github-actions/` rules are required
 *     only when the repository has workflows (it has one since ADR-0063, so
 *     they are vendored); when it does, the lock must list all nine, or the
 *     check fails.
 *   - Unaltered: every file's sha256, taken over its content with CRLF turned
 *     into LF, must equal the lock's. The normalisation keeps a checkout made
 *     with `core.autocrlf` or `eol=crlf` from being refused; any other change
 *     of content, a lone `\r` included, still changes the hash. `.gitattributes`
 *     marks the directory `-text` so a checkout stores the exact upstream bytes
 *     in the first place.
 *   - Nothing else: a file under the rule directories that the lock does not
 *     list (a test fixture, a symlink, a hand-written rule) is refused as
 *     "foreign", because the engine would load it as a rule. Only `README.md`
 *     (the provenance note, which must name the pinned commit) sits outside
 *     the lock.
 *
 * `rules.lock` is read from this checkout's `tools/ci/sast/` (next to the code
 * that runs, like every other pin in `tools/ci`), while the rule directory
 * checked is the one of the tree under test. A change to a rule therefore
 * needs the lock change beside it, and a tree that edits both is a reviewed
 * diff, never a silent one.
 *
 * Every function here is side-effect free on import. The leg only ever checks;
 * `tools/ci/cli/sast-rules-lock.ts --write` is the maintainer's way to
 * regenerate the lock after a deliberate bump (ADR-0060 D3).
 */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { SAST_RULES_DIR } from "./opengrep-cli.ts";

/** The upstream rule files the leg requires: `javascript/` + `typescript/` at the pinned commit. */
export const RULES_UPSTREAM_JSTS = 203;
/** The `yaml/github-actions/` rule files, required (and then vendored) only when the repository has workflows. */
export const RULES_UPSTREAM_GHA = 9;

/** Where the lock lives: beside this checkout's CI code, not inside the tree under test. */
export const SAST_RULES_LOCK_PATH = join(import.meta.dir, "..", "sast", "rules.lock");

const GHA_DIR = "yaml/github-actions";
const UPSTREAM_DIRS = ["javascript", "typescript", GHA_DIR] as const;
/** The provenance note next to the rules; the one file in the directory that is not a rule and not hashed. */
const PROVENANCE_FILE = "README.md";
const LICENSE_FILE = "LICENSE";
const MAX_EXAMPLES = 10;

const SHA256_RE = /^[0-9a-f]{64}$/;
const BLOB_RE = /^[0-9a-f]{40}$/;

export interface RulesLockEntry {
  /** sha256 of the content with CRLF normalised to LF. */
  sha256: string;
  /** The git blob id of the same normalised content: equals the upstream tree's blob id, so `git ls-tree` on the pinned commit confirms it. */
  blob: string;
  /** Path relative to the rules directory, `/`-separated. */
  path: string;
}

export interface RulesLock {
  commit: string;
  entries: RulesLockEntry[];
}

// ---------------------------------------------------------------- hashing

/**
 * Turn every CRLF into LF before hashing (a lone `\r` is NOT touched, and a file that is already LF is returned
 * byte for byte), so a hash never depends on `core.autocrlf` or an `eol` attribute of the checkout.
 */
export function normalizeLineEndings(data: Uint8Array): Buffer {
  const out = Buffer.allocUnsafe(data.length);
  let n = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 0x0d && data[i + 1] === 0x0a) continue;
    out[n++] = data[i]!;
  }
  return out.subarray(0, n);
}

export function sha256Normalized(data: Uint8Array): string {
  return createHash("sha256").update(normalizeLineEndings(data)).digest("hex");
}

/** The git blob id (`sha1("blob <size>\0" + content)`) of the line-ending-normalised content. */
export function gitBlobIdNormalized(data: Uint8Array): string {
  const content = normalizeLineEndings(data);
  return createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex");
}

// ---------------------------------------------------------------- the lock file

const LOCK_HEADER_LINES = [
  "# SAST rules lock (tools/ci/lib/sast-rules.ts; ADR-0060 D3). Regenerate with `bun tools/ci/cli/sast-rules-lock.ts --write`, never by hand.",
  "# One line per vendored upstream file, sorted by path: <sha256> <git blob id> <path>.",
  "# Both hashes are taken over the content with CRLF normalised to LF; the blob id is the one in the upstream tree at the commit below."
];

function isCleanRelativePath(path: string): boolean {
  return !path.includes("\\") && path.split("/").every((part) => part !== "" && part !== "." && part !== "..");
}

function isUpstreamRulePath(path: string): boolean {
  return /\.ya?ml$/.test(path) && !/\.(test|fixed)\.ya?ml$/.test(path) && UPSTREAM_DIRS.some((dir) => path.startsWith(`${dir}/`));
}

/** Count of the lock's rule files outside `yaml/github-actions/` and inside it. */
export function countLockEntries(entries: readonly RulesLockEntry[]): { jsts: number; gha: number } {
  const gha = entries.filter((e) => e.path.startsWith(`${GHA_DIR}/`)).length;
  const jsts = entries.filter((e) => e.path.startsWith("javascript/") || e.path.startsWith("typescript/")).length;
  return { jsts, gha };
}

/** Why a list of entries is not a complete lock, or `null`: exactly 203 JS/TS rules, the nine workflow rules all or none. */
export function lockCountProblem(entries: readonly RulesLockEntry[]): string | null {
  const { jsts, gha } = countLockEntries(entries);
  if (jsts === RULES_UPSTREAM_JSTS && (gha === 0 || gha === RULES_UPSTREAM_GHA)) return null;
  return (
    `the lock is not the complete rule set (javascript+typescript ${jsts}, required ${RULES_UPSTREAM_JSTS}; ` +
    `yaml/github-actions ${gha}, required 0 or ${RULES_UPSTREAM_GHA})`
  );
}

/** Parse and validate the lock. Throws on anything malformed, so a damaged lock fails the leg closed. */
export function parseRulesLock(text: string): RulesLock {
  let commit: string | undefined;
  const entries: RulesLockEntry[] = [];
  const seen = new Set<string>();
  for (const [index, line] of text.split("\n").entries()) {
    if (line === "") continue;
    const where = `rules.lock line ${index + 1}`;
    if (line.startsWith("#")) {
      const match = /^# commit ([0-9a-f]{40})$/.exec(line);
      if (match) {
        if (commit !== undefined) throw new Error(`${where}: a second commit line`);
        commit = match[1];
      }
      continue;
    }
    const match = /^([0-9a-f]{64}) ([0-9a-f]{40}) (\S+)$/.exec(line);
    if (!match || !SHA256_RE.test(match[1]!) || !BLOB_RE.test(match[2]!)) throw new Error(`${where}: malformed entry`);
    const path = match[3]!;
    if (!isCleanRelativePath(path)) throw new Error(`${where}: unclean path ${path}`);
    if (path !== LICENSE_FILE && !isUpstreamRulePath(path)) throw new Error(`${where}: not an upstream rule file or the LICENSE: ${path}`);
    if (seen.has(path)) throw new Error(`${where}: duplicate path ${path}`);
    seen.add(path);
    entries.push({ sha256: match[1]!, blob: match[2]!, path });
  }
  if (commit === undefined) throw new Error("rules.lock has no `# commit <40 hex>` line");
  if (!seen.has(LICENSE_FILE)) throw new Error("rules.lock does not list the upstream LICENSE");
  const rules = entries.filter((e) => e.path !== LICENSE_FILE);
  const count = lockCountProblem(rules);
  if (count) throw new Error(`rules.lock: ${count}`);
  return { commit, entries };
}

export function loadRulesLock(path: string = SAST_RULES_LOCK_PATH): RulesLock {
  if (!existsSync(path)) throw new Error(`rules.lock is missing: ${path}`);
  return parseRulesLock(readFileSync(path, "utf8"));
}

export function renderRulesLock(lock: RulesLock): string {
  const entries = [...lock.entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return [
    ...LOCK_HEADER_LINES,
    `# commit ${lock.commit}`,
    ...entries.map((e) => `${e.sha256} ${e.blob} ${e.path}`)
  ].join("\n") + "\n";
}

// ---------------------------------------------------------------- the directory

interface DirEntry {
  rel: string;
  /** A regular file (not a symlink, not a device): the only kind that may be a rule. */
  regular: boolean;
}

/** Every non-directory entry under `dir`, as a `/`-separated path relative to `base`. Symlinks are listed, never followed. */
function walk(dir: string, base: string, acc: DirEntry[] = []): DirEntry[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, acc);
    else acc.push({ rel: relative(base, full).split(sep).join("/"), regular: entry.isFile() });
  }
  return acc;
}

/** The repository has GitHub Actions workflows at the root (`.github/workflows/*.yml|yaml`). */
export function hasGithubWorkflows(root: string): boolean {
  const dir = join(root, ".github", "workflows");
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((name) => /\.ya?ml$/.test(name));
}

function sample(label: string, items: readonly string[]): string[] {
  return items.slice(0, MAX_EXAMPLES).map((item) => `${label}: ${item}`);
}

export interface VerifyOptions {
  /** Whether the repository has workflows, which makes the nine `yaml/github-actions/` rules mandatory. */
  hasWorkflows?: boolean;
}

/**
 * Compare the rule directory with the lock. Returns the problems (empty = the pinned set, whole and unaltered).
 * Fails closed on a missing directory, file, LICENSE or provenance note; a changed, foreign or non-regular file;
 * an incomplete lock; and workflows present without their rules vendored.
 */
export function verifyVendoredRules(rulesDir: string, lock: RulesLock, options: VerifyOptions = {}): string[] {
  const problems: string[] = [];
  if (!existsSync(rulesDir)) return [`the rules directory is missing: ${rulesDir}`];

  const ruleEntries = lock.entries.filter((e) => e.path !== LICENSE_FILE);
  const countProblem = lockCountProblem(ruleEntries);
  if (countProblem) problems.push(countProblem);
  if (options.hasWorkflows && countLockEntries(ruleEntries).gha !== RULES_UPSTREAM_GHA) {
    problems.push(
      `the repository has GitHub Actions workflows, so the ${RULES_UPSTREAM_GHA} yaml/github-actions rules are mandatory, but the lock does not list them`
    );
  }

  const present = new Map(walk(rulesDir, rulesDir).map((e) => [e.rel, e]));
  const missing: string[] = [];
  const changed: string[] = [];
  for (const entry of lock.entries) {
    const found = present.get(entry.path);
    if (!found) {
      missing.push(entry.path);
      continue;
    }
    if (!found.regular || sha256Normalized(readFileSync(join(rulesDir, ...entry.path.split("/")))) !== entry.sha256) changed.push(entry.path);
  }
  const listed = new Set(lock.entries.map((e) => e.path));
  const foreign = [...present.keys()].filter((rel) => rel !== PROVENANCE_FILE && !listed.has(rel)).sort();
  // A symlink or special file under a listed name was caught above as `changed`; a listed name that is a directory is `missing`.
  const total = missing.length + changed.length + foreign.length;
  if (total > 0) {
    const lines = [
      `${total} file(s) differ from rules.lock (missing ${missing.length}, changed ${changed.length}, foreign ${foreign.length})`,
      ...sample("missing", missing),
      ...sample("changed", changed),
      ...sample("foreign", foreign)
    ];
    problems.push(lines.slice(0, 1 + MAX_EXAMPLES).join("; ") + (total > MAX_EXAMPLES ? `; and ${total - MAX_EXAMPLES} more` : ""));
  }

  const provenance = join(rulesDir, PROVENANCE_FILE);
  if (!existsSync(provenance)) problems.push(`${PROVENANCE_FILE} is missing`);
  else if (!readFileSync(provenance, "utf8").includes(lock.commit)) {
    problems.push(`${PROVENANCE_FILE} does not name the pinned commit ${lock.commit.slice(0, 12)}`);
  }
  return problems;
}

export interface RulesCheck {
  ok: boolean;
  problems: string[];
  /** The counts of the lock the directory was checked against. */
  jsts: number;
  gha: number;
  commit?: string;
}

/**
 * The leg's check: load the lock (a missing or malformed one is a failure, not an exception for the caller)
 * and verify `<root>/tools/ci/sast/rules` against it.
 */
export function checkVendoredRules(root: string, lockPath: string = SAST_RULES_LOCK_PATH): RulesCheck {
  let lock: RulesLock;
  try {
    lock = loadRulesLock(lockPath);
  } catch (error) {
    return { ok: false, problems: [(error as Error).message], jsts: 0, gha: 0 };
  }
  const { jsts, gha } = countLockEntries(lock.entries);
  const problems = verifyVendoredRules(join(root, SAST_RULES_DIR), lock, { hasWorkflows: hasGithubWorkflows(root) });
  return { ok: problems.length === 0, problems, jsts, gha, commit: lock.commit };
}

/**
 * Build a lock from the rule directory as it is now (the maintainer's write mode). Refuses, throwing, when the
 * directory is not the complete set: it cannot record a partial or polluted copy as the pin.
 */
export function generateRulesLock(rulesDir: string, commit: string): RulesLock {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`the commit is not a 40-hex SHA-1: ${commit}`);
  if (!existsSync(rulesDir)) throw new Error(`the rules directory is missing: ${rulesDir}`);
  const entries: RulesLockEntry[] = [];
  const unexpected: string[] = [];
  for (const entry of walk(rulesDir, rulesDir)) {
    if (entry.rel === PROVENANCE_FILE) continue;
    if (!entry.regular || (entry.rel !== LICENSE_FILE && !isUpstreamRulePath(entry.rel))) {
      unexpected.push(entry.rel);
      continue;
    }
    const data = readFileSync(join(rulesDir, ...entry.rel.split("/")));
    entries.push({ sha256: sha256Normalized(data), blob: gitBlobIdNormalized(data), path: entry.rel });
  }
  if (unexpected.length > 0) throw new Error(`cannot lock a directory holding non-rule files: ${unexpected.sort().slice(0, MAX_EXAMPLES).join(", ")}`);
  if (!entries.some((e) => e.path === LICENSE_FILE)) throw new Error("the upstream LICENSE is missing from the rules directory");
  const count = lockCountProblem(entries.filter((e) => e.path !== LICENSE_FILE));
  if (count) throw new Error(count);
  return { commit, entries };
}
