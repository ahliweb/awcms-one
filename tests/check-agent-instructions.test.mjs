/**
 * The gate over its own gate — `packages/gerbang/check-agent-instructions.mjs`
 * and `packages/gerbang/lib/instruksi-agen.mjs` (`audit:instruksi-agen`,
 * issue #626).
 *
 * A scanner whose normal answer is green can stop scanning without anyone
 * noticing, so each rule is proven in both directions: the defect fails, and
 * its look-alike that is allowed passes.
 *
 * No padded fixture is committed. Every padded or oversized input is built
 * at run time inside a temporary git tree that the suite removes afterwards
 * (a committed fixture of 12,000 spaces would put the exact pattern the gate
 * guards against back into this repository — and into any agent that reads
 * the file).
 */
import { removeTempTree } from "./support/temp-tree.mjs";
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import {
  MAX_CELL,
  MAX_RUN,
  checkInstructionText,
  isInstructionFile,
  splitTableRow
} from "../packages/gerbang/lib/instruksi-agen.mjs";

// Each case builds a git tree and starts the gate; one took 3.1 s on the busy CI server (24 December 2026).
setDefaultTimeout(60_000);

const SCRIPT = resolve("packages/gerbang/check-agent-instructions.mjs");

/** @type {string[]} */
const cleanup = [];
afterEach(() => {
  while (cleanup.length) removeTempTree(cleanup.pop());
});

/**
 * A fixture git work tree holding `files` (path -> content), all staged.
 *
 * @param {Record<string, string>} files
 * @returns {string} the tree's root
 */
function fixtureTree(files) {
  const root = mkdtempSync(join(tmpdir(), "audit-instruksi-agen-"));
  cleanup.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  expect(Bun.spawnSync(["git", "-C", root, "init", "-q"]).exitCode).toBe(0);
  expect(Bun.spawnSync(["git", "-C", root, "add", "-A"]).exitCode).toBe(0);
  return root;
}

function runGate(root) {
  const result = Bun.spawnSync(["bun", SCRIPT, "--root", root], { stdout: "pipe", stderr: "pipe" });
  return { exitCode: result.exitCode, out: result.stdout.toString() + result.stderr.toString() };
}

/** A two-column table the way a formatter writes it when one cell is `width` wide. */
function paddedTable(width) {
  const long = "x".repeat(width);
  return [
    `| Item${" ".repeat(width - 4)} | Value |`,
    `| ${"-".repeat(width)} | ----- |`,
    `| ${long} | short |`
  ].join("\n");
}

describe("audit-instruksi-agen over a fixture repository", () => {
  test("a padded table fails, reports path:line, and never prints the run", () => {
    const root = fixtureTree({ "AGENTS.md": `# T\n\n${paddedTable(MAX_RUN + 100)}\n` });
    const { exitCode, out } = runGate(root);
    expect(exitCode).toBe(1);
    expect(out).toContain("FAILED");
    expect(out).toContain("AGENTS.md:3");
    expect(out).toContain("[padding-run]");
    expect(out).toContain("[long-cell]");
    expect(out).toMatch(/run of \d+ (space|hyphen) characters/);
    // The report must stay short: no 100-character stretch of one filler.
    expect(out).not.toMatch(/ {100}/);
    expect(out).not.toMatch(/-{100}/);
    expect(out).not.toMatch(/x{100}/);
  });

  test("a table cell over the cell limit fails even with no padding run", () => {
    const row = `| label | ${"y".repeat(MAX_CELL + 1)} |`;
    const root = fixtureTree({ "AGENTS.md": `${row}\n| - | - |\n` });
    const { exitCode, out } = runGate(root);
    expect(exitCode).toBe(1);
    expect(out).toContain("[long-cell]");
    expect(out).toContain(`${MAX_CELL + 1} characters`);
    expect(out).not.toContain("[padding-run]");
    expect(out).not.toMatch(/y{50}/);
  });

  test("a run of exactly MAX_RUN - 1 passes, MAX_RUN fails, in a non-table line", () => {
    const ok = fixtureTree({ "AGENTS.md": `a${"=".repeat(MAX_RUN - 1)}b\n` });
    expect(runGate(ok).exitCode).toBe(0);
    const bad = fixtureTree({ "AGENTS.md": `a${"=".repeat(MAX_RUN)}b\n` });
    const { exitCode, out } = runGate(bad);
    expect(exitCode).toBe(1);
    expect(out).toContain(`run of ${MAX_RUN} equals sign characters`);
  });

  test("a cell of exactly MAX_CELL characters passes", () => {
    const root = fixtureTree({ "AGENTS.md": `| a | ${"z".repeat(MAX_CELL)} |\n| - | - |\n` });
    expect(runGate(root).exitCode).toBe(0);
  });

  test("an escaped pipe does not split a cell", () => {
    // Two halves of 200 characters joined by `\|`: one 402-character cell if
    // the escape is honoured (fails), two 200-character cells if it is not
    // (would pass). The row failing is the proof the escape was honoured.
    const half = "q".repeat(200);
    const joined = fixtureTree({ "AGENTS.md": `| a | ${half}\\|${half} |\n| - | - |\n` });
    const { exitCode, out } = runGate(joined);
    expect(exitCode).toBe(1);
    expect(out).toContain("402 characters");

    const split = fixtureTree({ "AGENTS.md": `| a | ${half}|${half} |\n| - | - | - |\n` });
    expect(runGate(split).exitCode).toBe(0);
  });

  test("a long list and a long paragraph without padding pass", () => {
    const item = (n) => `- **label ${n}:** ${"word ".repeat(120).trim()}`;
    const root = fixtureTree({
      "AGENTS.md": [item(1), item(2), item(3), "", "word ".repeat(400).trim(), ""].join("\n"),
      "AGENTS.id.md": `${item(1)}\n`
    });
    const { exitCode, out } = runGate(root);
    expect(out).toContain("OK — no violations.");
    expect(exitCode).toBe(0);
  });

  test("a pipe line inside a fenced code block is not a table row", () => {
    const fenced = ["```", `| ${"w".repeat(MAX_CELL + 50)} |`, "```", ""].join("\n");
    expect(runGate(fixtureTree({ "AGENTS.md": fenced })).exitCode).toBe(0);
    // ...but a padding run is a padding run wherever it sits.
    const fencedRun = ["```", " ".repeat(MAX_RUN), "```", ""].join("\n");
    expect(runGate(fixtureTree({ "AGENTS.md": fencedRun })).exitCode).toBe(1);
  });

  test("scope: .claude markdown, nested CLAUDE.md and AGENTS.id.md are checked; apps/cms and other files are not", () => {
    const padded = `${" ".repeat(MAX_RUN)}\n`;
    for (const path of [
      ".claude/skills/x/SKILL.md",
      ".claude/agents/y.md",
      "AGENTS.id.md",
      "packages/z/CLAUDE.md"
    ]) {
      const { exitCode, out } = runGate(fixtureTree({ [path]: padded }));
      expect({ path, exitCode }).toEqual({ path, exitCode: 1 });
      expect(out).toContain(`${path}:1`);
    }
    for (const path of [
      "apps/cms/AGENTS.md",
      "apps/cms/.claude/skills/x/SKILL.md",
      "docs/notes.md",
      "README.md",
      ".claude/settings.json"
    ]) {
      const { exitCode } = runGate(fixtureTree({ [path]: padded }));
      expect({ path, exitCode }).toEqual({ path, exitCode: 0 });
    }
  });

  test("an untracked padded file is not scanned (the gate reads what git tracks)", () => {
    const root = fixtureTree({ "AGENTS.md": "ok\n" });
    writeFileSync(join(root, "CLAUDE.md"), " ".repeat(MAX_RUN));
    expect(runGate(root).exitCode).toBe(0);
  });
});

describe("lib/instruksi-agen.mjs units", () => {
  test("splitTableRow honours \\| and drops the empty edge cells", () => {
    expect(splitTableRow("| a | b |")).toEqual([" a ", " b "]);
    expect(splitTableRow("| a \\| b | c |")).toEqual([" a \\| b ", " c "]);
    expect(splitTableRow("a | b")).toEqual(["a ", " b"]);
  });

  test("isInstructionFile", () => {
    expect(isInstructionFile("AGENTS.md")).toBe(true);
    expect(isInstructionFile("AGENTS.id.md")).toBe(true);
    expect(isInstructionFile("CLAUDE.local.md")).toBe(true);
    expect(isInstructionFile(".claude/skills/a/SKILL.id.md")).toBe(true);
    expect(isInstructionFile("apps/cms/AGENTS.md")).toBe(false);
    expect(isInstructionFile("apps/cms/.claude/a.md")).toBe(false);
    expect(isInstructionFile("docs/AGENTS-notes.txt")).toBe(false);
    expect(isInstructionFile("docs/README.md")).toBe(false);
  });

  test("a padded delimiter row is one padding finding, not also a long cell", () => {
    const findings = checkInstructionText(`| a | b |\n| ${"-".repeat(MAX_RUN + 5)} | - |\n`);
    expect(findings.map((f) => f.kind)).toEqual(["padding-run"]);
  });

  test("findings carry line and length, never the content", () => {
    const findings = checkInstructionText(`ok\n| a | ${"k".repeat(MAX_CELL + 7)} |\n`);
    expect(findings).toHaveLength(1);
    expect(findings[0].line).toBe(2);
    expect(findings[0].length).toBe(MAX_CELL + 7);
    expect(JSON.stringify(findings[0])).not.toContain("kkkkkkkkkk");
  });
});

describe("the current tree", () => {
  test("AGENTS.md and AGENTS.id.md pass, and so does every other covered file", () => {
    const { exitCode, out } = runGate(resolve("."));
    expect(out).toContain("OK — no violations.");
    expect(exitCode).toBe(0);
  });
});
