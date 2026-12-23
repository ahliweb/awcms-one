import { describe, expect, test } from "bun:test";

import {
  COMMERCE_ENTITLEMENT_STATUSES,
  isCommerceEntitlementStatus
} from "../src/modules/commerce/domain/commerce-entitlement";

describe("commerce entitlement domain (Issue #267, IRMbyDUS)", () => {
  test("isCommerceEntitlementStatus accepts only the two declared statuses", () => {
    for (const status of COMMERCE_ENTITLEMENT_STATUSES) {
      expect(isCommerceEntitlementStatus(status)).toBe(true);
    }
    expect(isCommerceEntitlementStatus("entitlement_required")).toBe(false);
    expect(isCommerceEntitlementStatus("pending")).toBe(false);
    expect(isCommerceEntitlementStatus(123)).toBe(false);
    expect(isCommerceEntitlementStatus(null)).toBe(false);
  });

  // The stored status is half of the answer: a row whose order was canceled or
  // refunded still says `active` (ADR-0069). The customer's data export copies
  // the row as it is, through a table name that this scan cannot see.
  test("only the directory and the backfill query the table", async () => {
    const root = new URL("..", import.meta.url).pathname;
    const readers: string[] = [];

    // One scan each: braces that hold a slash match nothing in Bun's glob.
    for (const directory of [
      "src/modules/commerce",
      "src/pages/api/v1/commerce",
      "scripts"
    ]) {
      const files = new Bun.Glob(`${directory}/**/*.ts`);
      for await (const file of files.scan({ cwd: root })) {
        const source = await Bun.file(root + file).text();
        if (
          /\b(FROM|JOIN|INTO|UPDATE)\s+awcms_commerce_entitlements\b/.test(
            source
          )
        ) {
          readers.push(file);
        }
      }
    }

    expect(readers.sort()).toEqual([
      "src/modules/commerce/application/commerce-entitlement-backfill.ts",
      "src/modules/commerce/application/commerce-entitlement-directory.ts"
    ]);
  });
});
