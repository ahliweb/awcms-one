#!/usr/bin/env bun
/**
 * `bun tools/ci/cli/sast-rules-lock.ts [--write --commit <sha>]` — check, or
 * regenerate, `tools/ci/sast/rules.lock`, the pin of the vendored OpenGrep
 * rules (`lib/sast-rules.ts`; ADR-0060 D3).
 *
 *   (default)   check the rule directory against the lock, exactly as the
 *               `local-ci/security` leg does. Exit 0 pinned and complete, 1 not.
 *   --write     maintainer only, after a deliberate bump (new upstream commit,
 *               rules re-vendored, README.md updated): hash the directory as
 *               it is and rewrite the lock. Refuses (exit 2) unless the
 *               directory is exactly the complete set (203 JS/TS rules, the
 *               LICENSE, nothing else; the nine workflow rules all or none). It
 *               never reaches the network: the git blob id column is what lets
 *               a reviewer confirm the result against `git ls-tree` of the
 *               upstream commit. `--commit` defaults to the commit already in
 *               the lock; a bump passes the new one.
 *
 * Run from the repository root. Exit codes: 0 ok, 1 check failed, 2 refused or tool failure.
 */
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SAST_RULES_DIR } from "../lib/opengrep-cli.ts";
import {
  SAST_RULES_LOCK_PATH,
  checkVendoredRules,
  generateRulesLock,
  loadRulesLock,
  renderRulesLock
} from "../lib/sast-rules.ts";

function parseArgs(argv: readonly string[]): { write: boolean; commit?: string } {
  let write = false;
  let commit: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--write") write = true;
    else if (arg === "--commit") {
      commit = argv[++i];
      if (commit === undefined) throw new Error("--commit needs a value");
    } else if (arg.startsWith("--commit=")) commit = arg.slice("--commit=".length);
    else throw new Error(`unknown option: ${arg}`);
  }
  if (commit !== undefined && !write) throw new Error("--commit only applies to --write");
  return { write, commit };
}

function main(): number {
  const root = process.cwd();
  if (!existsSync(join(root, "tools", "ci", "legs.ts"))) {
    console.error("sast-rules-lock: run this from the repository root.");
    return 2;
  }
  const { write, commit } = parseArgs(process.argv.slice(2));
  if (!write) {
    const result = checkVendoredRules(root);
    if (!result.ok) {
      console.error(`sast-rules-lock: FAILED: ${result.problems.join(" | ")}`);
      return 1;
    }
    console.log(`sast-rules-lock: ok: ${result.jsts} JS/TS rules (+ ${result.gha} workflow rules) and the LICENSE match rules.lock at ${result.commit?.slice(0, 12)}`);
    return 0;
  }
  const pinned = commit ?? loadRulesLock().commit;
  const lock = generateRulesLock(join(root, SAST_RULES_DIR), pinned);
  writeFileSync(SAST_RULES_LOCK_PATH, renderRulesLock(lock));
  const rules = lock.entries.length - 1;
  console.log(`sast-rules-lock: wrote ${rules} rules + LICENSE at ${pinned.slice(0, 12)} to ${SAST_RULES_LOCK_PATH}`);
  console.log("sast-rules-lock: next: review the lock diff against `git ls-tree` of the upstream commit, then commit it with the rules and a changeset");
  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`sast-rules-lock: ${(error as Error).message}`);
  process.exitCode = 2;
}
