/**
 * Removes a temporary directory tree and PROVES it is gone (issues #592, #593).
 *
 * Under `bun test` (Bun 1.4.4) with `TMPDIR` on a disk filesystem, a single
 * `rmSync(…, { recursive: true, force: true })` was observed to return without
 * an error while leaving a whole tree in place (#592: five of six ~13.9k-file
 * copies per run; #593: smaller `awcms-one-csp-*`, `i18n-stamp-*` and
 * `run-job-compose-*` trees on the same host). The mechanism inside Bun is not
 * proven, so instead of trusting the call this checks the result, falls back
 * to `rm -rf` (argv array, never a shell), and throws if the tree still
 * survives. A leak then fails the suite instead of passing silently.
 *
 * Every suite the ROOT `bun test` runs removes its temp tree through this
 * helper; declare it here only (AGENTS.md: a helper is declared once). That
 * includes `apps/storefront/tests/**`, which the root run executes too
 * (`bunfig.toml` excludes only `apps/cms/**`), so one storefront suite
 * imports this file by relative path — the one place a workspace suite
 * reaches into root `tests/`, and the alternative would be a second
 * declaration of the same logic. `bun --bun astro check` accepts the untyped
 * import (0 errors, checked 1 December 2026).
 *
 * NOT used by `tools/**`: `tools/ci/lib/worktree.ts` and
 * `tools/ci/lib/sast-baseline.ts` still remove their temp trees with an
 * unverified `rmSync`. They are tool code that `bun test` never runs, and
 * importing a root TEST helper from `tools/` would be a new dependency
 * direction, so issue #593 deliberately left them alone.
 */
import { existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";

/**
 * @param {string} dir absolute path of a temp tree the calling suite created
 */
export function removeTempTree(dir) {
  rmSync(dir, { recursive: true, force: true });
  if (!existsSync(dir)) return;
  const fallback = spawnSync("rm", ["-rf", "--", dir], { stdio: "ignore" });
  if (existsSync(dir)) {
    throw new Error(
      `could not remove temp tree ${dir} (rmSync left it in place; rm -rf exited ${fallback.status})`,
    );
  }
}
