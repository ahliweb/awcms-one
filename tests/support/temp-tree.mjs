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
 * Every root-owned suite that creates a temp tree removes it through this
 * helper; declare it here only (AGENTS.md: a helper is declared once).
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
