/**
 * Playwright config for the top of this app's own testing pyramid
 * (issue #30) — a REAL browser against a REAL `bun run build` output,
 * served by this app's own preview server, talking to the extended
 * `scripts/stub-awcms.mjs` state machine. Run with `bun run test:e2e`.
 *
 * `globalSetup` (`tests/e2e/global-setup.ts`) does the heavy lifting: start
 * the stub, build the site against it with the right env, start the
 * preview server, and return a teardown that stops both — no `webServer`
 * option here, because this app cannot boot with no CMS to build against
 * (the repo's own `playwright` skill: "`webServer` only when the app can
 * boot itself with no external dependency").
 */
import { defineConfig, devices } from "@playwright/test";
import { PREVIEW_PORT } from "./tests/e2e/ports";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.e2e.ts",
  globalSetup: "./tests/e2e/global-setup.ts",
  // The CI server also does other work. While it was busy, tests that take a few seconds on a quiet machine
  // needed more than the default 30 s, and closing the window counts against the limit as well.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Under CI (`process.env.CI` set): annotations on the run itself
  // ("github" — harmless outside GitHub Actions too, since it only prints
  // a workflow-command-shaped line nothing else reads) PLUS a static HTML
  // report ("html") written to the default `playwright-report/`, which
  // `bun run ci:e2e` (`tools/ci/runners/e2e.ts`) copies into that leg's own
  // evidence directory — there is no GitHub Actions artifact upload any
  // more (issue #225, ADR-0021). `open: "never"`: a CI runner has no
  // browser to open a report in, and `bun run test:e2e` finishing must not
  // block on one either.
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PREVIEW_PORT}`,
    headless: true,
    // No video: the trace of a failed test already shows every step with a picture and the page's markup, and a
    // video has to be encoded for every test, also for those that pass.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Fallback for a host with no root (per this repo's own `playwright`
    // skill): point at the system Chrome instead of a downloaded revision.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {}
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }]
});
