#!/usr/bin/env bun
/**
 * check-agent-instructions.mjs — `bun run audit:instruksi-agen`. Fails when
 * a tracked agent-instruction file holds a run of 500 or more identical
 * filler characters, or a Markdown table cell longer than 300 characters.
 *
 * ## Why this gate exists
 *
 * Opus 5.5 and Sonnet 5.5 refused every request made in this repository
 * from 2026-11-30 because `AGENTS.md` — loaded into each request — held
 * runs of about 12,100 spaces and hyphens. The runs were not written by
 * anyone: a table cell grew to about 10,600 characters and the Markdown
 * formatter padded every row to match. Issue #626 turned the table into a
 * list; this gate keeps the pattern from returning. The checks themselves
 * (and the longer account) are in `lib/instruksi-agen.mjs`.
 *
 * ## Scope
 *
 * Only files git tracks, and only the ones an agent loads:
 *   - `AGENTS*.md` and `CLAUDE*.md` (any directory) outside `apps/cms/`;
 *   - `.claude/**` markdown at the repository root.
 *
 * `apps/cms/**` is excluded on purpose: it is the `ahliweb/awcms` subtree,
 * tracked in that upstream repository, and changes here only through a
 * subtree sync (see "What is, and is not, this repo's to edit" in
 * `AGENTS.md`). Long runs there are an upstream matter, tracked upstream.
 *
 * ## Output
 *
 * `path:line: <kind> — <length>`, never the run or the cell itself.
 *
 * Run: `bun run audit:instruksi-agen`. Needs no build and no network.
 * `--root <dir>` checks another git work tree (what the tests use).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { gitRun } from "./lib/git.mjs";
import { MAX_CELL, MAX_RUN, checkInstructionText, isInstructionFile } from "./lib/instruksi-agen.mjs";
import { createReporter } from "./lib/reporter.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const rootFlag = process.argv.indexOf("--root");
const ROOT = rootFlag >= 0 ? resolve(process.argv[rootFlag + 1] ?? ".") : resolve(HERE, "..", "..");

const reporter = createReporter("audit:instruksi-agen");

const listing = gitRun(ROOT, "ls-files", "-z");
if (listing === null) {
  reporter.note("scan: SKIPPED — not a git repository, `git ls-files` unavailable");
  reporter.finish();
}

const tracked = listing.split("\0").filter(Boolean);
const files = tracked.filter(isInstructionFile);

let scanned = 0;
for (const path of files) {
  const absolute = join(ROOT, path);
  if (!existsSync(absolute)) continue; // tracked but deleted in the working tree
  if (!statSync(absolute).isFile()) continue;
  scanned += 1;
  for (const { line, kind, detail } of checkInstructionText(readFileSync(absolute, "utf8"))) {
    reporter.violation(kind, `${path}:${line}`, detail);
  }
}

reporter.note(
  `${scanned} agent-instruction file(s) checked (limits: run of ${MAX_RUN} identical filler ` +
    `characters, table cell of ${MAX_CELL} characters); apps/cms/** is the upstream subtree and is skipped`
);

reporter.finish();
