/**
 * runners/security.ts — the `local-ci/security` leg, in place of
 * `.github/workflows/codeql.yml`.
 *
 * Four checks: a SAST scan with OpenGrep (JS/TS, rules vendored at a pinned
 * commit, see `lib/opengrep-cli.ts`), gitleaks (a container image pinned BY
 * DIGEST, never a moving tag), `bun audit` over every tracked `bun.lock`
 * (`lib/lockfile-audit.ts`), and the per-ecosystem L1 layer
 * (OSV-Scanner, zizmor, actionlint, hadolint, ShellCheck, plus Bandit and
 * PHPStan when the tree tracks Python or PHP; see `lib/l1-layer.ts` and
 * `tools/ci/l1/`). CodeQL is NOT used and must not be reintroduced here
 * (ADR-0060; internal cross-portfolio standard DL-098; the L1 layer is
 * ADR-0062 and internal cross-portfolio standard DL-122).
 * Fails closed when the vendored rule set is not exactly the pinned one
 * (`lib/sast-rules.ts`: complete, unaltered, nothing foreign), the scanner cannot
 * be fetched/verified, exits non-zero, reports an engine error (a rule that fails
 * to load is one, whatever level the engine gave it: `lib/opengrep-json.ts`),
 * produces no report, scans zero files, or runs out of time on a rule or a file
 * (issue #748: the engine only warns about it and exits 0); fails on
 * any ERROR-severity finding not in `tools/ci/security-baseline.json`
 * (ruleId + path); and fails while the one-time adoption baseline has not been
 * generated (`lib/sast-baseline.ts`).
 *
 * Every subprocess step (the OpenGrep scan, gitleaks, `bun audit`, each L1
 * step) runs under a wall-clock budget (`stepBudgetMs`, issue #532): a step
 * that outlives it has its whole process group terminated and fails the leg.
 * The one-time download of the pinned OpenGrep binary is not a subprocess; it
 * carries its own fetch timeout in `lib/opengrep-cli.ts`. That binary is also
 * signature-verified (cosign, exact signer identity, transparency log checked)
 * and the decision is written to `opengrep-verification.log` in the evidence
 * directory; a rejected signature fails the leg closed.
 *
 * The L1 layer runs last, after `bun audit`: any exit other than 0 (1 = gate
 * failed, 2 = tool error) fails the leg. Its temporary OSV snapshot is removed
 * in a `finally` (DL-062); its summary `l1/ringkasan-l1.json` stays in the
 * evidence. A Betterleaks pilot then runs over the tree, informational only:
 * its count goes into the leg summary and its failure never fails the leg.
 *
 * ## Honest blind spots — this is not CodeQL- or GHAS-equivalent
 *
 *   - OpenGrep is pattern/taint matching on the syntax tree, not CodeQL's
 *     whole-program dataflow: it finds fewer inter-procedural flows, so a
 *     clean run is weaker evidence than a clean CodeQL run was.
 *   - The rules are the vendored JS/TS subset of opengrep-rules (a frozen,
 *     pinned snapshot, no updates until deliberately bumped). Rule quality is
 *     uneven and some rules target frameworks this repo does not use.
 *   - `.astro` files are not scanned (the same limit CodeQL had); JS/TS only.
 *   - A file with a syntax the engine does not know is read in part or not at
 *     all, however long it takes. The leg's result says how many there are;
 *     the `errors` of `opengrep-results.json` name them.
 *   - L1 checks only what the tree tracks: Dockerfiles, shell scripts and the
 *     lockfiles OSV-Scanner supports today. The OSV snapshot is dated, not
 *     signed by its source, and only critical or high advisories that already
 *     have a fix block (no tier below). Bandit and PHPStan have nothing to scan
 *     in this tree. The root `.github/workflows/ci.yml` (ADR-0063) is the only
 *     workflow zizmor and actionlint check; `apps/cms`'s own workflows are
 *     upstream's and are not checked by them. ShellCheck and hadolint warnings, and Betterleaks
 *     findings, are reported, not gated.
 *   - Only ERROR findings block; WARNING/INFO ones are counted and kept in the
 *     evidence report, not gated.
 *   - No GitHub code-scanning upload and no alert lifecycle: the scan result
 *     lives in this leg's evidence directory only.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadAuditIgnoreArgs } from "../lib/audit-exceptions.ts";
import { partitionBlockingFindings, parseBaseline } from "../lib/baseline.ts";
import { describeFailure, run, stepBudgetMs } from "../lib/exec.ts";
import { runBetterleaksPilot, runL1Layer } from "../lib/l1-layer.ts";
import { auditBunLockfiles } from "../lib/lockfile-audit.ts";
import { SAST_BASELINE_PATH, ensureOpengrepCli, opengrepScanArgs, opengrepScanEnv } from "../lib/opengrep-cli.ts";
import { parseOpengrepReport, scanProblem } from "../lib/opengrep-json.ts";
import { checkVendoredRules } from "../lib/sast-rules.ts";
import { adoptionBaselinePending } from "../lib/sast-baseline.ts";
import { stateRoot } from "../lib/state-dir.ts";
import type { LegContext, LegOutcome } from "../lib/types.ts";

const GITLEAKS_IMAGE =
  "docker.io/zricethezav/gitleaks@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f";

export async function runSecurityLeg(
  context: string,
  ctx: LegContext
): Promise<LegOutcome> {
  const start = performance.now();
  const { worktreeRoot, evidenceDir } = ctx;
  const log = (name: string) => join(evidenceDir, `${name}.log`);
  const root = stateRoot();

  // ---- 1. SAST (OpenGrep) ------------------------------------------------
  // The vendored rule set is mandatory and whole (203 JS/TS rules + LICENSE, nothing foreign, every hash equal to
  // `rules.lock` after CRLF normalisation; the workflow rules too when the tree has workflows). Checked BEFORE the
  // binary is fetched or run: a tree whose rules are incomplete or altered never reaches the engine.
  const rules = checkVendoredRules(worktreeRoot);
  await Bun.write(
    log("sast-rules"),
    rules.ok
      ? `ok: ${rules.jsts} JS/TS rules + ${rules.gha} workflow rules + LICENSE match rules.lock at ${rules.commit}\n`
      : `FAILED:\n${rules.problems.join("\n")}\n`
  );
  if (!rules.ok) return fail(`vendored SAST rules are not the pinned set: ${rules.problems.join(" | ")} (sast-rules.log)`);

  // The binary's sha256 AND signature decisions go to the evidence directory (one line each), pass or fail.
  const verification: string[] = [];
  const writeVerification = async () => {
    if (verification.length > 0) await Bun.write(log("opengrep-verification"), `${verification.join("\n")}\n`);
  };
  let opengrep: string;
  try {
    opengrep = await ensureOpengrepCli(root, { log: (line) => verification.push(line) });
  } catch (error) {
    verification.push(`OpenGrep setup failed: ${(error as Error).message}`);
    await writeVerification();
    return fail(`OpenGrep setup failed: ${(error as Error).message}`);
  }
  await writeVerification();

  // The report is the leg's evidence (kept); the engine writes nothing else here.
  const reportPath = join(evidenceDir, "opengrep-results.json");
  const scan = await run([opengrep, ...opengrepScanArgs(reportPath)], {
    cwd: worktreeRoot,
    env: opengrepScanEnv(),
    logFile: log("opengrep-scan"),
    timeoutMs: stepBudgetMs(60)
  });
  // Exit 0 = scan completed (findings are read from the report, not the exit
  // code); anything else, a timeout included (exit 124), is an engine failure.
  if (scan.exitCode !== 0) return fail(describeFailure("opengrep scan", scan));
  if (!existsSync(reportPath)) return fail("opengrep scan produced no report (exit 0)");

  let summary: ReturnType<typeof parseOpengrepReport>;
  let baseline: ReturnType<typeof parseBaseline>;
  try {
    summary = parseOpengrepReport(await Bun.file(reportPath).text());
    baseline = parseBaseline(await Bun.file(join(worktreeRoot, SAST_BASELINE_PATH)).text());
  } catch (error) {
    return fail(`opengrep report or security baseline unreadable: ${(error as Error).message}`);
  }
  const problem = scanProblem(summary);
  if (problem) return fail(problem);

  const { blocking, baselined, advisory } = partitionBlockingFindings(summary.findings, baseline);

  if (adoptionBaselinePending(worktreeRoot)) {
    return fail(
      `SAST adoption baseline not generated yet (${blocking.length} ERROR finding(s) in ${summary.scannedFiles} files): ` +
        "run `bun tools/ci/cli/sast-baseline.ts` once on the CI server and commit its result (ADR-0060 D4)"
    );
  }

  if (blocking.length > 0) {
    const detail = blocking
      .slice(0, 5)
      .map((f) => `${f.ruleId} @ ${f.path}${f.line ? `:${f.line}` : ""}`)
      .join("; ");
    return fail(`${blocking.length} OpenGrep ERROR finding(s) not in the baseline: ${detail}`);
  }

  // ---- 2. gitleaks (pinned by digest) ------------------------------------
  const gitleaksReport = join(evidenceDir, "gitleaks-report.json");
  const gitleaks = await run(
    [
      "docker",
      "run",
      "--rm",
      "-v",
      `${worktreeRoot}:/repo`,
      "-v",
      `${join(worktreeRoot, "tools", "ci", "gitleaks.toml")}:/gitleaks.toml:ro`,
      GITLEAKS_IMAGE,
      // The image's own ENTRYPOINT is already ["gitleaks"] — an argv
      // element repeating that name makes the container try to run the
      // subcommand "gitleaks" ("unknown command \"gitleaks\" for
      // \"gitleaks\""), so this argv starts directly at the subcommand.
      "detect",
      "--source=/repo",
      "--config=/gitleaks.toml",
      "--no-git",
      "--report-format=json",
      "--report-path=/repo/.gitleaks-report.json",
      "--exit-code=2"
    ],
    { logFile: log("gitleaks"), timeoutMs: stepBudgetMs(20) }
  );
  // A timeout reports exit 124, which the 0/1/2 convention below would read as "not 1 or 2", i.e. clean.
  if (gitleaks.timedOut) return fail(describeFailure("gitleaks", gitleaks));
  // gitleaks own convention: exit 0 = clean, 1 = error, our chosen 2 = leaks found.
  if (gitleaks.exitCode === 1) return fail("gitleaks failed to run (exit 1)");
  const reportInWorktree = join(worktreeRoot, ".gitleaks-report.json");
  if (existsSync(reportInWorktree)) {
    await Bun.write(gitleaksReport, await Bun.file(reportInWorktree).text());
  }
  if (gitleaks.exitCode === 2) {
    return fail(`gitleaks found potential secret(s) — see ${gitleaksReport}`);
  }

  // ---- 3. bun audit -------------------------------------------------------
  // Same dated, reasoned exceptions `local-ci/check-toko` applies — one list
  // for both legs, read from the commit under test (lib/audit-exceptions.ts).
  // The root lockfile and the one the CMS production image installs from
  // (lib/lockfile-audit.ts, issue #723).
  const ignore = loadAuditIgnoreArgs(worktreeRoot);
  if (!ignore.ok) {
    return fail(`dependency-audit exception(s) past reviewDate: ${ignore.expired.map((e) => e.advisory).join(", ")}`);
  }
  const audit = await auditBunLockfiles(worktreeRoot, ignore.args, log);
  if (!audit.ok) return fail(audit.summary);

  // ---- 4. L1 layer (per-ecosystem pinned checkers; ADR-0062) ---------------
  const l1 = await runL1Layer(worktreeRoot, evidenceDir);
  if (!l1.ok) return fail(l1.summary);

  // ---- 5. Betterleaks pilot (informational; never fails the leg) -----------
  const pilot = await runBetterleaksPilot(worktreeRoot, evidenceDir);

  return {
    context,
    ok: true,
    summary: `OpenGrep ${rules.jsts} rules, ${summary.scannedFiles} files, ${summary.unreadable.length} not read in full (0 blocking, ${baselined.length} baselined, ${advisory.length} advisory) + gitleaks + ${audit.summary} + L1 green; ${pilot}`,
    durationMs: performance.now() - start,
    evidenceDir
  };

  function fail(summary: string): LegOutcome {
    return { context, ok: false, summary, durationMs: performance.now() - start, evidenceDir };
  }
}
