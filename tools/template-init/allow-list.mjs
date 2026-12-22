/**
 * allow-list.mjs - keeps `audit:data-pribadi`'s allow-list in step with what
 * `template:init` changes (issue #651). An entry that covers no finding fails
 * that gate, so an entry is dropped when its path is one the tool removes, or
 * when the tool's rewrite of that file left nothing for it to cover.
 *
 * It only ever drops entries. It never adds or edits one, and it asks the
 * audit's own functions what is a finding instead of repeating its rules.
 */
import * as defaultConfig from "../../packages/gerbang/lib/data-pribadi-config.mjs";
import { applyAllowList, scanText } from "../../packages/gerbang/lib/data-pribadi.mjs";

export const ALLOW_LIST_PATH = "packages/gerbang/data-pribadi-allowlist.json";

/**
 * @param {string} before - the allow-list file as it is on disk
 * @param {object} args
 * @param {{ path: string, kind: "file" | "dir" }[]} args.removals - every removal target, whether or not it still exists
 * @param {{ path: string, after: string }[]} args.rewrites - the content each rewritten file will have
 * @param {typeof defaultConfig} [args.config]
 * @returns {string} the new file content; `before` itself when no entry is dropped
 */
export function pruneAllowList(before, { removals, rewrites, config = defaultConfig }) {
  const list = JSON.parse(before);

  const isRemoved = (path) =>
    removals.some((r) => (r.kind === "dir" ? path === `${r.path}/` || path.startsWith(`${r.path}/`) : path === r.path));

  const coversNothing = (entry) => {
    const rewrite = rewrites.find((r) => r.path === entry.path);
    if (!rewrite) return false;
    const findings = scanText(rewrite.after, config).map((finding) => ({ path: rewrite.path, ...finding }));
    return applyAllowList(findings, [entry]).unused.length > 0;
  };

  const entries = list.entries.filter((entry) => !isRemoved(entry.path) && !coversNothing(entry));
  if (entries.length === list.entries.length) return before;
  return `${JSON.stringify({ ...list, entries }, null, 2)}\n`;
}
