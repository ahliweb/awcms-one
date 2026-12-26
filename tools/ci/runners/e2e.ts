/**
 * runners/e2e.ts — the `e2e-<profile>` legs, reproducing
 * `.github/workflows/e2e.yml`: `apps/storefront`'s own Playwright suite
 * under `SITE_PROFILE=<profile>`, with the report and screenshots kept
 * under this run's evidence directory instead of uploaded as a CI artifact.
 * No retries beyond what `apps/storefront/playwright.config.ts` already
 * configures.
 */
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { describeFailure, run, stepBudgetMs } from "../lib/exec.ts";
import { freePorts, inOwnNetwork } from "../lib/net.ts";
import type { LegContext, LegOutcome } from "../lib/types.ts";
import type { Profile } from "./check.ts";

/** The environment of one Playwright run, with two free ports: another leg can be running on this host. */
export async function e2eEnvironment(profile: Profile): Promise<Record<string, string | undefined>> {
  const [stubPort, previewPort] = await freePorts(2);
  return {
    ...process.env,
    SITE_PROFILE: profile,
    E2E_SCREENSHOT_DIR: "test-results/screenshots",
    E2E_STUB_PORT: String(stubPort),
    E2E_PREVIEW_PORT: String(previewPort)
  };
}

export async function runE2eLeg(context: string, profile: Profile, ctx: LegContext): Promise<LegOutcome> {
  const start = performance.now();
  const { worktreeRoot, evidenceDir } = ctx;
  const storefrontDir = join(worktreeRoot, "apps", "storefront");
  const screenshotDir = join(evidenceDir, "screenshots");
  mkdirSync(screenshotDir, { recursive: true });

  // This leg's disposable worktree has no node_modules of its own yet —
  // matching e2e.yml's own "Install dependencies" step, run once at the
  // root for the whole workspace before Playwright itself is touched.
  const bunInstall = await run(["bun", "install", "--frozen-lockfile"], {
    cwd: worktreeRoot,
    logFile: join(evidenceDir, "bun-install.log"),
    timeoutMs: stepBudgetMs(20)
  });
  if (bunInstall.exitCode !== 0) {
    return {
      context,
      ok: false,
      summary: describeFailure("bun install", bunInstall),
      durationMs: performance.now() - start,
      evidenceDir
    };
  }

  // Chromium only, matching e2e.yml's own comment: never --with-deps, which
  // needs root this host does not grant.
  const install = await run(["bun", "--bun", "playwright", "install", "chromium"], {
    cwd: storefrontDir,
    logFile: join(evidenceDir, "playwright-install.log"),
    timeoutMs: stepBudgetMs(20)
  });
  if (install.exitCode !== 0) {
    return {
      context,
      ok: false,
      summary: describeFailure("playwright install chromium", install),
      durationMs: performance.now() - start,
      evidenceDir
    };
  }

  const { command, network } = await inOwnNetwork(["bun", "run", "test:e2e"], { logFile: join(evidenceDir, "own-network.log") });
  const test = await run(command, {
    cwd: storefrontDir,
    env: await e2eEnvironment(profile),
    logFile: join(evidenceDir, "playwright-test.log"),
    timeoutMs: stepBudgetMs(60)
  });

  for (const [source, destName] of [
    ["playwright-report", "playwright-report"],
    ["test-results/screenshots", "screenshots"]
  ] as const) {
    const sourcePath = join(storefrontDir, source);
    if (existsSync(sourcePath)) {
      cpSync(sourcePath, join(evidenceDir, destName), { recursive: true });
    }
  }

  return {
    context,
    ok: test.exitCode === 0,
    summary:
      test.exitCode === 0
        ? `Playwright e2e green (SITE_PROFILE=${profile}, ${network})`
        : `${describeFailure("Playwright e2e", test)} — ${network} — report in ${evidenceDir}`,
    durationMs: performance.now() - start,
    evidenceDir
  };
}
