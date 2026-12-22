/**
 * ad-hoc-database-suite.ts — which database-gated test files of `apps/cms`
 * live OUTSIDE `tests/integration/` (issue #682).
 *
 * Upstream has a second database suite: files directly under `tests/` that
 * open `DATABASE_URL` themselves. Without a database they skip. They cannot
 * share a `bun test` process with `tests/integration/` (upstream measured 26
 * collisions), so upstream's CI runs them in a step of their own, from an
 * explicit list in its `ci.yml`.
 *
 * That workflow never runs in this repository (ADR-0021), but its list is
 * still the right source: `apps/cms/tests/db-gated-suite-ci-parity.test.ts`,
 * part of the `bun run check` chain that `local-ci/check-cms` runs first,
 * fails when a database-gated file is missing from the list, and when the
 * list names a file that is gone or no longer needs a database. So a subtree
 * sync that brings a new file needs no change here.
 */

/** Upstream's workflow, relative to `apps/cms`. */
export const AD_HOC_SUITE_SOURCE = ".github/workflows/ci.yml";

/** Every `tests/<name>.test.ts` that the workflow names outside a comment line, sorted, each once. */
export function parseAdHocDatabaseSuite(workflow: string): string[] {
  const files = new Set<string>();
  for (const line of workflow.split("\n")) {
    if (/^\s*#/.test(line)) continue;
    for (const [file] of line.matchAll(/(?<![\w./-])tests\/[\w.-]+\.test\.ts(?![\w.-])/g)) files.add(file);
  }
  return [...files].sort();
}
