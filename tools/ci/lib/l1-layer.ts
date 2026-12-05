/**
 * l1-layer.ts — the per-ecosystem L1 layer of the `local-ci/security` leg, and
 * the non-blocking Betterleaks pilot that rides along with it (ADR-0062;
 * internal cross-portfolio standard DL-122, which layers on DL-098).
 *
 * The tools themselves are vendored verbatim under `tools/ci/l1/` (their pins,
 * signature checks and gate logic are not edited here); this module is only
 * the glue that runs them from the leg, every subprocess through `run()` under
 * a `stepBudgetMs` budget with a log in the leg's evidence directory:
 *
 *   1. `pasang-alat-l1.ts pasang semua`   pinned binaries (sha256 + signature/provenance verified);
 *   2. Bandit / PHPStan                    only when git tracks `*.py` / `*.php` (this repo tracks neither today);
 *   3. `osv-basis-data.ts ambil`          dated OSV snapshot, only the ecosystems of the tracked lockfiles. The
 *                                          directory is an intermediate, NOT evidence: removed in a `finally` (DL-062);
 *   4. `jalankan-l1.ts scan`              OSV-Scanner, zizmor, actionlint, hadolint, ShellCheck, Bandit, PHPStan and the
 *                                          gate. Exit 0 pass, 1 gate failed, 2 tool error: anything but 0 fails the leg.
 *
 * The L1 scripts run from THIS checkout's `tools/ci/l1/` (the one the leg's own
 * runner code comes from, like every other pin in `tools/ci`), against the tree
 * under test via `--root`; the baseline, repo configuration and dated
 * exceptions (`tools/ci/l1/baseline-l1.json`, `l1.config.json`,
 * `pengecualian.json`) are read from that tree, so a change to them is a
 * reviewed change to the tree. The L1 baseline only shrinks and an agent never
 * adds an entry or an exception to pass its own PR.
 *
 * The Betterleaks pilot is informational: `--validation=false` (no request ever
 * leaves for a secret provider), 100% redaction, the repository's own config is
 * not auto-loaded, and ANY failure of the pilot (install, run, report) is
 * recorded and never fails the leg. gitleaks stays the one secret gate.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gitRun } from "../../../packages/gerbang/lib/git.mjs";
import { EXCLUDE_BAWAAN, adalahLockfile, dikecualikan } from "../l1/jalankan-l1.ts";
import { describeFailure, run, stepBudgetMs, type RunResult } from "./exec.ts";
import { toolCacheDir } from "./opengrep-cli.ts";
import { redact } from "./redact.ts";
import { stateRoot } from "./state-dir.ts";

/** The vendored L1 scripts that belong to this checkout. */
export const L1_DIR = join(import.meta.dir, "..", "l1");

export interface LayerResult {
  ok: boolean;
  /** On success a short description of what ran; on failure why the leg failed. */
  summary: string;
}

// ---------------------------------------------------------------- pure helpers

/** The files git tracks in `root` (a NUL-separated listing, so a name can never be mistaken for another). `null` when git fails. */
export function listTrackedFiles(root: string): string[] | null {
  const output = gitRun(root, "ls-files", "-z");
  if (output === null) return null;
  return output.split("\0").filter(Boolean);
}

/** The tracked lockfiles OSV-Scanner supports, minus the L1 default excludes: the same set the L1 runner will scan. */
export function osvLockfiles(files: readonly string[]): string[] {
  return files.filter((file) => adalahLockfile(file) && !dikecualikan(file, EXCLUDE_BAWAAN));
}

/** Whether git tracks at least one file with this extension (`.py`, `.php`): the install condition of Bandit and PHPStan. */
export function tracksExtension(files: readonly string[], extension: ".py" | ".php"): boolean {
  return files.some((file) => file.endsWith(extension));
}

/** The first non-empty line of a child's output that satisfies `pick`, trimmed and redacted, or `fallback`. */
function firstLine(text: string, pick: (line: string) => boolean, fallback: string): string {
  const line = text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l !== "" && pick(l));
  return line ? redact(line).slice(0, 200) : fallback;
}

interface L1Summary {
  alat?: Record<string, { temuan?: number; pemblokir?: number }>;
  osv?: { temuan?: number; memblokir?: number; berkas?: string[]; daftarMemblokir?: Array<{ paket?: string; versi?: string; tingkat?: string }> };
  pemblokirBaru?: Array<{ alat?: string; aturan?: string; path?: string; line?: number }>;
}

/** A one-line description of a green L1 run, from the tool's own `ringkasan-l1.json`; a generic line when it cannot be read. */
export function describeL1Success(summaryJson: string | null): string {
  if (summaryJson === null) return "L1 gate green";
  try {
    const parsed = JSON.parse(summaryJson) as L1Summary;
    const parts: string[] = [];
    if (parsed.osv) parts.push(`osv ${parsed.osv.berkas?.length ?? 0} lockfiles/${parsed.osv.memblokir ?? 0} blocking`);
    for (const [name, tool] of Object.entries(parsed.alat ?? {})) parts.push(`${name} ${tool.temuan ?? 0}/${tool.pemblokir ?? 0}`);
    return parts.length > 0 ? `L1 gate green (${parts.join(", ")})` : "L1 gate green (nothing applicable)";
  } catch {
    return "L1 gate green";
  }
}

/**
 * Why a red L1 gate is red, in our own words, from the tool's `ringkasan-l1.json`: the number of blocking findings and
 * the first one (`tool/rule @ path:line`, or `package@version` for an OSV advisory). `null` when the summary cannot be read.
 */
export function describeL1Failure(summaryJson: string | null): string | null {
  if (summaryJson === null) return null;
  try {
    const parsed = JSON.parse(summaryJson) as L1Summary;
    const linter = (parsed.pemblokirBaru ?? []).map((f) => `${f.alat}/${f.aturan} @ ${f.path}${f.line ? `:${f.line}` : ""}`);
    const osv = (parsed.osv?.daftarMemblokir ?? []).map((a) => `osv ${a.tingkat} ${a.paket}@${a.versi}`);
    const all = [...linter, ...osv];
    if (all.length === 0) return null;
    return `${all.length} blocking finding(s), first: ${redact(all[0] as string).slice(0, 120)}`;
  } catch {
    return null;
  }
}

export interface PilotSummary {
  count: number;
  perRule: Array<[string, number]>;
  /** `file:line (rule)` only: never a value, a match or an author. */
  locations: string[];
}

/**
 * Reduce a Betterleaks JSON report to counts and `file:line`; only `RuleID`, `File` and `StartLine` are ever read.
 * `root`, when given, is stripped from the front of each path so the evidence names repository paths, not a worktree's.
 */
export function summarisePilotReport(report: unknown, maxLocations = 25, root?: string): PilotSummary {
  const list = Array.isArray(report) ? (report as Array<{ RuleID?: unknown; File?: unknown; StartLine?: unknown }>) : [];
  const counts = new Map<string, number>();
  const locations: string[] = [];
  for (const finding of list) {
    const rule = String(finding.RuleID ?? "no-rule");
    counts.set(rule, (counts.get(rule) ?? 0) + 1);
    if (locations.length < maxLocations) {
      const file = String(finding.File ?? "?");
      const relative = root && file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file;
      locations.push(`${relative}:${Number(finding.StartLine ?? 0)} (${rule})`);
    }
  }
  const perRule = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { count: list.length, perRule, locations };
}

/** The Betterleaks argv: a directory scan, validation off, full redaction, no auto-loaded repository config. */
export function pilotArgv(binary: string, root: string, reportPath: string): string[] {
  return [
    binary,
    "dir",
    "--no-banner",
    "--no-color",
    "--redact",
    "--validation=false",
    "--report-format",
    "json",
    "--report-path",
    reportPath,
    root
  ];
}

// ---------------------------------------------------------------- the layer

/**
 * Run the L1 layer against `worktreeRoot`. Never throws for a tool failure: the
 * returned result carries the reason, so the leg can return a failed outcome.
 */
export async function runL1Layer(worktreeRoot: string, evidenceDir: string): Promise<LayerResult> {
  const fail = (summary: string): LayerResult => ({ ok: false, summary });
  const log = (name: string) => join(evidenceDir, `${name}.log`);
  const cache = toolCacheDir(stateRoot());
  const l1Out = join(evidenceDir, "l1");

  const files = listTrackedFiles(worktreeRoot);
  if (files === null) return fail("L1: git ls-files failed in the worktree");

  const l1 = (name: string, script: string, args: string[], minutes: number): Promise<RunResult> =>
    run(["bun", join(L1_DIR, script), ...args], { cwd: worktreeRoot, logFile: log(name), timeoutMs: stepBudgetMs(minutes) });

  // 1. Pinned binaries; sha256 and signature/provenance are verified by the tool (exit 2 on any mismatch).
  const install = await l1("l1-install", "pasang-alat-l1.ts", ["pasang", "semua", "--cache", cache], 10);
  if (install.exitCode !== 0) return fail(`L1 tool install: ${describeFailure("pasang semua", install)} (l1-install.log)`);

  // 2. Bandit and PHPStan only for an ecosystem the tree really has.
  for (const [extension, tool] of [
    [".py", "bandit"],
    [".php", "phpstan"]
  ] as const) {
    if (!tracksExtension(files, extension)) continue;
    const installed = await l1(`l1-install-${tool}`, "pasang-bandit-phpstan.ts", ["pasang", tool, "--cache", cache], 10);
    if (installed.exitCode !== 0) return fail(`L1 ${tool} install: ${describeFailure(`pasang ${tool}`, installed)} (l1-install-${tool}.log)`);
  }

  // 3 + 4. The OSV snapshot is an intermediate under the state root (not the RAM-backed /tmp), removed whatever happens.
  const lockfiles = osvLockfiles(files);
  let osvDir: string | undefined;
  try {
    const args = ["scan", "--root", worktreeRoot, "--keluaran", l1Out, "--cache", cache];
    if (lockfiles.length > 0) {
      const scratch = join(stateRoot(), "tmp");
      mkdirSync(scratch, { recursive: true });
      osvDir = mkdtempSync(join(scratch, "osv-db-"));
      const fetched = await l1("l1-osv-database", "osv-basis-data.ts", ["ambil", "--ke", osvDir, "--dari-lockfile", ...lockfiles], 10);
      if (fetched.exitCode !== 0) return fail(`L1 OSV snapshot: ${describeFailure("osv-basis-data ambil", fetched)} (l1-osv-database.log)`);
      args.push("--osv-db", osvDir);
    }
    const scan = await l1("l1-scan", "jalankan-l1.ts", args, 15);
    if (scan.exitCode === 0) {
      const summaryPath = join(l1Out, "ringkasan-l1.json");
      return { ok: true, summary: describeL1Success(existsSync(summaryPath) ? readFileSync(summaryPath, "utf8") : null) };
    }
    if (scan.timedOut) return fail(`L1 scan: ${describeFailure("jalankan-l1 scan", scan)} (l1-scan.log)`);
    if (scan.exitCode === 1) {
      const summaryPath = join(l1Out, "ringkasan-l1.json");
      const why = describeL1Failure(existsSync(summaryPath) ? readFileSync(summaryPath, "utf8") : null);
      return fail(`L1 gate failed: ${why ?? firstLine(scan.stdout, (l) => l.startsWith("GAGAL:"), "blocking finding(s) outside the baseline")} (l1-scan.log)`);
    }
    return fail(`L1 tool error (exit ${scan.exitCode}): ${firstLine(`${scan.stderr}\n${scan.stdout}`, (l) => l.startsWith("-") || l.startsWith("GALAT"), "see l1-scan.log")}`);
  } finally {
    if (osvDir) rmSync(osvDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- the pilot

/**
 * Run the Betterleaks pilot over the tree. Returns a SHORT note for the leg's
 * summary (a commit-status description is capped at 140 characters) and NEVER
 * fails the leg: whatever goes wrong is returned as a note and its detail is
 * written to `betterleaks-pilot-note.txt` in the evidence directory instead.
 */
export async function runBetterleaksPilot(worktreeRoot: string, evidenceDir: string): Promise<string> {
  const log = (name: string) => join(evidenceDir, `${name}.log`);
  const cache = toolCacheDir(stateRoot());
  const note = (short: string, detail: string): string => {
    try {
      writeFileSync(join(evidenceDir, "betterleaks-pilot-note.txt"), `${redact(detail)}\n`);
    } catch {
      // The note file is a courtesy; the pilot never fails the leg, not even for this.
    }
    return short;
  };
  try {
    const install = await run(["bun", join(L1_DIR, "pasang-alat-l1.ts"), "pasang", "betterleaks", "--cache", cache], {
      cwd: worktreeRoot,
      logFile: log("betterleaks-install"),
      timeoutMs: stepBudgetMs(5)
    });
    if (install.exitCode !== 0) return note("betterleaks pilot skipped", `install failed: ${describeFailure("pasang betterleaks", install)}`);
    // Stdout of `pasang`: `<tool>\t<version>\t<binary path>\t<sha256>`.
    const binary = install.stdout.split("\n").find((l) => l.startsWith("betterleaks\t"))?.split("\t")[2];
    if (!binary || !existsSync(binary)) return note("betterleaks pilot skipped", "the installed binary was not reported");

    const reportPath = join(evidenceDir, "betterleaks-report.json");
    const scan = await run(pilotArgv(binary, worktreeRoot, reportPath), {
      cwd: worktreeRoot,
      logFile: log("betterleaks-pilot"),
      timeoutMs: stepBudgetMs(5)
    });
    // Betterleaks (like gitleaks): 0 clean, 1 findings; anything else, a timeout included, is a tool problem.
    if (scan.timedOut || (scan.exitCode !== 0 && scan.exitCode !== 1)) {
      return note("betterleaks pilot failed", describeFailure("betterleaks dir", scan));
    }
    const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8") || "[]") : [];
    const summary = summarisePilotReport(report, 25, worktreeRoot);
    writeFileSync(join(evidenceDir, "betterleaks-summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
    return `betterleaks pilot ${summary.count} finding(s)`;
  } catch (error) {
    return note("betterleaks pilot failed", `unexpected error: ${(error as Error).message}`);
  }
}
