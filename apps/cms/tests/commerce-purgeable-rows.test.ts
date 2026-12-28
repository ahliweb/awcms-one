/**
 * What the retention job may delete from a `commerce` table (upstream `awcms`
 * ADR-0037, addendum of 27 December 2026). The registry gate checks that each
 * descriptor makes a statement; these tests check the ones that would lose data
 * if they were wrong. No database.
 */
import { describe, expect, test } from "bun:test";

import { commerceModule } from "../src/modules/commerce/module";
import { FINANCIAL_RECORD_RETENTION_DAYS } from "../src/modules/_shared/financial-record-retention";
import { purgeCandidates } from "../src/modules/data-lifecycle/domain/purgeable-rows";

const descriptors = commerceModule.dataLifecycle ?? [];
const byKey = new Map(descriptors.map((one) => [one.key, one]));
const find = (key: string) => {
  const descriptor = byKey.get(`commerce.${key}`);
  if (!descriptor) throw new Error(`no descriptor commerce.${key}`);
  return descriptor;
};
const whereOf = (key: string) =>
  purgeCandidates(find(key), crypto.randomUUID(), new Date()).where;

describe("the retention job in commerce", () => {
  test("a payment is kept as long as the refunds and store-credit entries that point at it", () => {
    // `sql/994` deletes a refund with its payment, so the shorter period wins.
    for (const key of ["refunds", "stored_value_ledger", "returns"]) {
      expect([key, find(key).retentionMinDays]).toEqual([
        key,
        FINANCIAL_RECORD_RETENTION_DAYS
      ]);
      expect(
        find("payment_allocations").retentionMinDays
      ).toBeGreaterThanOrEqual(find(key).retentionMaxDays);
    }
  });

  test("a setting in force and a file link in use never go by age", () => {
    for (const key of [
      "loyalty_redemption_settings",
      "protected_media_links"
    ]) {
      expect([key, whereOf(key).endsWith("AND false")]).toEqual([key, true]);
    }
  });

  test("a loyalty account and a program version wait for their history", () => {
    expect(whereOf("loyalty_accounts")).toContain(
      "NOT EXISTS (SELECT 1 FROM awcms_commerce_loyalty_ledger AS o WHERE o.tenant_id = r.tenant_id AND o.account_id = r.id)"
    );
    expect(whereOf("loyalty_programs")).toContain(
      "NOT EXISTS (SELECT 1 FROM awcms_commerce_loyalty_ledger AS o WHERE o.tenant_id = r.tenant_id AND o.program_id = r.id)"
    );
  });

  test("a table that keeps rows in use beside deleted ones goes by the soft delete", () => {
    for (const key of ["orders", "customers", "products", "vouchers"]) {
      expect([key, find(key).cursorColumn]).toEqual([key, "deleted_at"]);
    }
  });
});
