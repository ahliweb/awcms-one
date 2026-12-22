/**
 * Parity between the leg table (`tools/ci/legs.ts`) and the documents that
 * describe the twelve `local-ci/*` status contexts, plus the `ci:pr` exit-code
 * table. No network, no docker, no subprocess: it reads the leg table and
 * plain files.
 *
 * Why: ADR-0021 makes `legs.ts` the single source of truth for the contexts a
 * pull request needs. A document that names a context the table no longer has
 * (or omits one it gained) misleads the person deciding whether a PR waits on
 * the CI server, so the documents are held to the table in both directions.
 */
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEMPLATE_LEGS } from "../tools/ci/legs.ts";

const read = (relativePath) => readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

// The documents describe the template, so they are held to the inherited table
// (a derived product may disable groups in `tools/ci/derived-product.ts`).
const TEMPLATE_CONTEXTS = TEMPLATE_LEGS.map((leg) => leg.context);

const DOCUMENTS_NAMING_CONTEXTS = [
  "AGENTS.md",
  "AGENTS.id.md",
  "docs/adr/0021-zero-github-actions-local-ci-with-exact-sha-statuses.md",
  "docs/adr/0021-zero-github-actions-local-ci-with-exact-sha-statuses.id.md",
  "docs/pengujian.md",
  "docs/pengujian.id.md",
  "docs/alur-kerja-pengembangan.md",
  "docs/alur-kerja-pengembangan.id.md"
];

const CONTEXT_DOCUMENTS = ["docs/pengujian.md", "docs/pengujian.id.md"];

/** The text between `<!-- name:begin -->` and `<!-- name:end -->`, or throws. */
function marked(text, name, file) {
  const begin = `<!-- ${name}:begin -->`;
  const end = `<!-- ${name}:end -->`;
  const from = text.indexOf(begin);
  const to = text.indexOf(end);
  assert.ok(from !== -1 && to > from, `${file}: missing the ${begin} ... ${end} markers`);
  return text.slice(from + begin.length, to);
}

describe("local-ci contexts named in the documents", () => {
  test("the template leg table has twelve distinct contexts", () => {
    assert.equal(TEMPLATE_CONTEXTS.length, 12);
    assert.equal(new Set(TEMPLATE_CONTEXTS).size, 12);
  });

  for (const file of CONTEXT_DOCUMENTS) {
    test(`${file} lists exactly the contexts of the leg table, in order`, () => {
      const block = marked(read(file), "local-ci-contexts", file);
      const listed = [...block.matchAll(/^\|\s*`(local-ci\/[a-z0-9-]+)`\s*\|\s*$/gm)].map((match) => match[1]);
      assert.deepEqual(listed, TEMPLATE_CONTEXTS);
    });
  }

  for (const file of DOCUMENTS_NAMING_CONTEXTS) {
    test(`${file} names no concrete context that the leg table lacks`, () => {
      // A trailing `-*` or `/*` is a family or wildcard (`local-ci/e2e-*`), not a context.
      const named = [...read(file).matchAll(/local-ci\/([a-z0-9]+(?:-[a-z0-9]+)*)(?![-a-z0-9*])/g)].map(
        (match) => `local-ci/${match[1]}`
      );
      const unknown = [...new Set(named)].filter((context) => !TEMPLATE_CONTEXTS.includes(context));
      assert.deepEqual(unknown, [], `${file} names contexts that are not in tools/ci/legs.ts`);
    });
  }
});

describe("ci:pr exit codes", () => {
  /** Every exit code `tools/ci/cli/ci-pr.ts` can set, as the literal expression it assigns. */
  const source = read("tools/ci/cli/ci-pr.ts");
  const assigned = [...source.matchAll(/process\.exitCode\s*=\s*([^;]+);/g)].map((match) => match[1].trim());

  test("the CLI only ever sets 0 or 1", () => {
    assert.ok(assigned.length > 0, "no process.exitCode assignment found; the parity test needs updating");
    for (const expression of assigned) {
      assert.ok(
        expression === "failed ? 1 : 0" || expression === "1",
        `ci-pr.ts assigns exitCode = ${expression}; the documented table (0 and 1) must be extended first`
      );
    }
  });

  test("a PR head that moved is a failure, checked before the final statuses are decided", () => {
    assert.ok(source.includes("assertHeadUnchanged"), "ci-pr.ts no longer re-checks the PR head");
    assert.ok(
      source.indexOf("assertHeadUnchanged") < source.indexOf("failed ? 1 : 0"),
      "the head re-check must come before the pass/fail exit decision"
    );
  });

  for (const file of CONTEXT_DOCUMENTS) {
    test(`${file} documents exactly exit codes 0 and 1`, () => {
      const block = marked(read(file), "local-ci-pr-exit-codes", file);
      const codes = [...block.matchAll(/^\|\s*`(\d+)`\s*\|/gm)].map((match) => Number(match[1]));
      assert.deepEqual(codes, [0, 1]);
    });
  }
});
