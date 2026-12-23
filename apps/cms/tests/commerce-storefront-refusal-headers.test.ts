/**
 * An answer that a storefront route builds in a `catch` names the page's origin
 * (issue #695).
 *
 * The outcome of `withPublicCommerceTenant`, and `corsHeaders` with it, does not
 * exist in a `catch` around the call, so an answer written there is easily sent
 * without them. The browser then withholds it and the shopper reads that the
 * store could not be reached. A test that looks at status and body only does
 * not notice; `integration/commerce-storefront-readable-refusals.integration.test.ts`
 * sends the real requests.
 */
import { Glob } from "bun";
import { describe, expect, test } from "bun:test";
import path from "node:path";

import { stripComments } from "../scripts/lib/source-text";

const ROUTES = path.join(
  import.meta.dir,
  "../src/pages/api/v1/commerce/storefront"
);

/** The bodies of the `catch` blocks in `code`, which holds no comments. */
function catchBodies(code: string): string[] {
  return [...code.matchAll(/\bcatch\s*(?:\([^)]*\)\s*)?\{/g)].map((match) => {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (depth > 0 && end < code.length) {
      if (code[end] === "{") depth += 1;
      if (code[end] === "}") depth -= 1;
      end += 1;
    }
    return code.slice(start, end - 1);
  });
}

/** `return { kind: … }` hands an outcome to the code after the call, which has the headers. */
const answers = (body: string): boolean => /\breturn\b(?!\s*\{)/.test(body);
const answersWithoutOrigin = (body: string): boolean =>
  answers(body) && !/\bcorsHeaders\b|\bwithPublicCommerceCors\(/.test(body);

describe("a storefront answer built in a catch", () => {
  test("carries the headers the page's origin needs to read it", async () => {
    const files = [...new Glob("**/*.ts").scanSync({ cwd: ROUTES })].sort();
    const blind: string[] = [];
    let answering = 0;
    for (const file of files) {
      const code = stripComments(
        await Bun.file(path.join(ROUTES, file)).text()
      );
      const bodies = catchBodies(code);
      if (bodies.some(answers)) answering += 1;
      if (bodies.some(answersWithoutOrigin)) blind.push(file);
    }

    expect(answering).toBeGreaterThan(2);
    expect(blind).toEqual([]);
  });

  test("the scan sees a refusal without them", () => {
    const [body] = catchBodies(
      'try { a(); } catch (error) { if (b) { return fail(409, "X"); } throw error; }'
    );
    expect(body).toContain("throw error;");
    expect(answersWithoutOrigin(body!)).toBe(true);
    expect(answersWithoutOrigin("throw error;")).toBe(false);
    expect(answersWithoutOrigin('return { kind: "disabled" };')).toBe(false);
    expect(
      answersWithoutOrigin("return withPublicCommerceCors(sql, request, r);")
    ).toBe(false);
  });
});
