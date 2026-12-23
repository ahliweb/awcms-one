/**
 * Which commerce routes accept a write-class machine credential (`awcms`
 * ADR-0092): the catalog, and nothing else. Owner decision of 23 December 2026,
 * recorded on awcms-one issue #647: plain business data that an integration
 * fills is admitted; sales, money, settings and permissions are not.
 *
 * Refused on purpose although their guard belongs to the products: deleting an
 * image or a variant (such a credential never deletes) and the file behind a
 * paid product. A new route fails here until somebody decides.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "bun:test";

import { extractMachineWritePostures } from "../scripts/lib/machine-write-posture-gate";
import { listFilesRecursive } from "../scripts/lib/repo-files";

const ROOT = path.resolve(import.meta.dir, "../src/pages/api/v1/commerce");

const CATALOG = [
  "categories/[id].ts PATCH",
  "categories/index.ts POST",
  "products/[id].ts PATCH",
  "products/[id]/attributes.ts PUT",
  "products/[id]/images/[imageId].ts PATCH",
  "products/[id]/images/index.ts POST",
  "products/[id]/variants/[variantId].ts PATCH",
  "products/[id]/variants/[variantId]/attributes.ts PUT",
  "products/[id]/variants/index.ts POST",
  "products/index.ts POST"
];

test("a write-class machine credential reaches the catalog routes of commerce only", () => {
  const admitted: string[] = [];
  let refused = 0;
  for (const file of listFilesRecursive(ROOT, {
    extensions: [".ts"],
    relativeTo: ROOT
  })) {
    const { routes, unparseable } = extractMachineWritePostures(
      file,
      readFileSync(path.join(ROOT, file), "utf8")
    );
    expect(unparseable).toEqual([]);
    for (const { where, declaration } of routes) {
      if (declaration?.kind === "refuse") refused += 1;
      if (declaration?.kind === "admit") {
        admitted.push(`${file} ${/\((\w+)\)$/.exec(where)?.[1]}`);
      }
    }
  }

  expect(admitted.sort()).toEqual(CATALOG);
  expect(refused).toBeGreaterThan(80);
});
