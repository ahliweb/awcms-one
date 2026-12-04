/**
 * instruksi-agen.mjs — the checks behind `audit:instruksi-agen`.
 *
 * ## Why this exists
 *
 * An agent instruction file (`AGENTS.md`, `.claude/**` markdown) is loaded
 * into every request an agent makes. On 2026-11-30 every Opus 5.5 and
 * Sonnet 5.5 request in this repository started being refused ("safeguards
 * flagged this message", `[reasoning_extraction]`). The cause was isolated
 * to formatter padding: one cell of a two-column Markdown table in
 * `AGENTS.md` grew to about 10,600 characters, and the Markdown formatter
 * padded EVERY row of that table to the width of its widest cell, leaving
 * runs of about 12,100 spaces and hyphens in a file loaded into every
 * request (issue #626). Nothing in the diff looked wrong to a reviewer — a
 * padded table is what a formatter is supposed to produce.
 *
 * ## The two rules
 *
 *   1. **No padding run.** A run of {@link MAX_RUN} or more of one filler
 *      character (space, `-`, `=`, `_`, `.`) fails, wherever it is.
 *   2. **No long table cell.** A Markdown table cell longer than
 *      {@link MAX_CELL} characters (after trimming) fails. This is the
 *      CAUSE of rule 1's pattern: long text belongs in a list or a
 *      paragraph, never in a cell.
 *
 * ## What this module is, and is not
 *
 * Pure functions over strings and path lists: no filesystem, no git, no
 * output. A finding carries a line number, a kind and a length — **never the
 * run or the cell**, because a report that echoed 12,000 spaces would put
 * the very thing the gate guards against into a CI log and into the next
 * agent's context.
 */

/** A run of this many identical filler characters or more fails. */
export const MAX_RUN = 500;

/** A table cell longer than this many characters (trimmed) fails. */
export const MAX_CELL = 300;

/** Filler characters, with the name a finding prints instead of the character. */
const FILLER_NAMES = new Map([
  [" ", "space"],
  ["-", "hyphen"],
  ["=", "equals sign"],
  ["_", "underscore"],
  [".", "period"]
]);

const RUN_PATTERN = new RegExp(`([ \\-=_.])\\1{${MAX_RUN - 1},}`, "g");

/**
 * The embedded upstream subtree. Its markdown is tracked in `ahliweb/awcms`
 * (the upstream repository) and changes here only through a subtree sync,
 * so this gate neither reads nor reports it; the same long-run pattern
 * there is tracked upstream.
 */
export const SKIPPED_PREFIX = "apps/cms/";

/**
 * Is `path` an agent-loaded instruction file this gate covers?
 *
 *   - `AGENTS*.md` / `CLAUDE*.md` anywhere outside the subtree
 *     (`AGENTS.md`, `AGENTS.id.md`, a nested `CLAUDE.md`);
 *   - `.claude/**` markdown at the repository root (agents, skills), not a
 *     `.claude/` inside the subtree.
 *
 * @param {string} path - repo-relative, forward slashes
 * @returns {boolean}
 */
export function isInstructionFile(path) {
  if (path.startsWith(SKIPPED_PREFIX)) return false;
  if (!path.endsWith(".md")) return false;
  const base = path.slice(path.lastIndexOf("/") + 1);
  if (/^(AGENTS|CLAUDE).*\.md$/.test(base)) return true;
  return path.startsWith(".claude/");
}

/**
 * Split one Markdown table row into its cells on every pipe that is not
 * escaped (`\|` is part of a cell, not a separator). The outer pipes of a
 * `| a | b |` row yield no empty edge cells.
 *
 * @param {string} line
 * @returns {string[]} the cells, untrimmed
 */
export function splitTableRow(line) {
  const cells = [];
  let current = "";
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === "\\" && i + 1 < line.length) {
      current += char + line[i + 1];
      i += 1;
    } else if (char === "|") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);

  // `| a | b |` splits to ["", " a ", " b ", ""]: the empty strings outside
  // the outer pipes are not cells.
  if (cells.length > 0 && cells[0].trim() === "") cells.shift();
  if (cells.length > 0 && cells[cells.length - 1].trim() === "") cells.pop();
  return cells;
}

/** A table delimiter cell: `---`, `:--`, `--:`, `:-:` of any width. */
const DELIMITER_CELL = /^:?-+:?$/;

/**
 * @typedef {{ line: number, kind: "padding-run" | "long-cell", length: number, detail: string }} Finding
 */

/**
 * Check one file's text.
 *
 * Padding runs are looked for on every line, fenced or not: a fenced block
 * is loaded into the request like any other text. Table cells are looked
 * for only outside fenced code blocks, where a line starting with a pipe is
 * a table row rather than a shell pipeline.
 *
 * A delimiter cell (`| --- |`) is not measured as a cell: a padded
 * delimiter row is reported once, as the padding run it is, not a second
 * time as a "long cell".
 *
 * @param {string} text
 * @returns {Finding[]}
 */
export function checkInstructionText(text) {
  /** @type {Finding[]} */
  const findings = [];
  let fence = null;

  text.split(/\r?\n/).forEach((line, index) => {
    const lineNumber = index + 1;

    for (const match of line.matchAll(RUN_PATTERN)) {
      findings.push({
        line: lineNumber,
        kind: "padding-run",
        length: match[0].length,
        detail: `run of ${match[0].length} ${FILLER_NAMES.get(match[1])} characters (limit: fewer than ${MAX_RUN})`
      });
    }

    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      return;
    }
    if (fence !== null) return;

    if (!/^\s*\|/.test(line)) return;
    splitTableRow(line).forEach((cell, cellIndex) => {
      const trimmed = cell.trim();
      if (DELIMITER_CELL.test(trimmed)) return;
      if (trimmed.length > MAX_CELL) {
        findings.push({
          line: lineNumber,
          kind: "long-cell",
          length: trimmed.length,
          detail: `table cell ${cellIndex + 1} is ${trimmed.length} characters (limit: ${MAX_CELL}) — use a list or a paragraph, not a table`
        });
      }
    });
  });

  return findings;
}
