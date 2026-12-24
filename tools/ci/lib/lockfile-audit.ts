/**
 * lockfile-audit.ts — `bun audit` over every `bun.lock` git tracks, for the
 * `local-ci/security` leg (issue #723).
 *
 * Inside the workspace `bun audit` reads the ROOT `bun.lock`, also when it is
 * started in `apps/cms`. The CMS production image does not install from that
 * file: `apps/cms/Dockerfile.production` copies `apps/cms/bun.lock`, which is
 * upstream's own lockfile and resolves other versions. An advisory in it was
 * therefore invisible here below the OSV scan's high/critical bar. So every
 * lockfile other than the root one is audited on a copy of its two files, in a
 * temporary directory outside the workspace.
 *
 * The list comes from git, not from a constant: a lockfile added later is
 * audited without a change here. A tree git cannot list, or one without a root
 * lockfile, fails instead of passing with nothing audited.
 */
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { describeFailure, run, stepBudgetMs, type RunOptions, type RunResult } from "./exec.ts";
import { listTrackedFiles, osvLockfiles, type LayerResult } from "./l1-layer.ts";

const ROOT_LOCKFILE = "bun.lock";

/**
 * @param ignoreArgs the `--ignore=<GHSA>` arguments of the dated exceptions; one list for every lockfile
 * @param logFile the evidence file for a step name
 * @param runStep replaced by tests, so that no test reaches the network
 */
export async function auditBunLockfiles(
  worktreeRoot: string,
  ignoreArgs: readonly string[],
  logFile: (name: string) => string,
  runStep: (argv: string[], options: RunOptions) => Promise<RunResult> = run
): Promise<LayerResult> {
  const tracked = listTrackedFiles(worktreeRoot);
  if (tracked === null) return { ok: false, summary: "bun audit: git could not list the tracked files" };
  const lockfiles = osvLockfiles(tracked).filter((file) => basename(file) === ROOT_LOCKFILE);
  if (!lockfiles.includes(ROOT_LOCKFILE)) {
    return { ok: false, summary: "bun audit: the tree tracks no bun.lock at its root" };
  }
  const others = lockfiles.filter((file) => file !== ROOT_LOCKFILE).sort();

  const audit = (cwd: string, logName: string) =>
    runStep(["bun", "audit", "--audit-level=low", ...ignoreArgs], {
      cwd,
      logFile: logFile(logName),
      timeoutMs: stepBudgetMs(10)
    });

  const root = await audit(worktreeRoot, "bun-audit");
  if (root.exitCode !== 0) return { ok: false, summary: describeFailure(`bun audit of ${ROOT_LOCKFILE}`, root) };

  for (const lockfile of others) {
    const directory = dirname(lockfile);
    const copy = mkdtempSync(join(tmpdir(), "awcms-one-lockfile-audit-"));
    try {
      for (const name of ["package.json", ROOT_LOCKFILE]) {
        copyFileSync(join(worktreeRoot, directory, name), join(copy, name));
      }
      const result = await audit(copy, `bun-audit-${directory.replaceAll("/", "-")}`);
      if (result.exitCode !== 0) return { ok: false, summary: describeFailure(`bun audit of ${lockfile}`, result) };
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  }

  return { ok: true, summary: `audit of ${lockfiles.length} lockfiles` };
}
