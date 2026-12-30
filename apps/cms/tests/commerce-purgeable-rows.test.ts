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

  test("a row waits while another row still points at it", () => {
    expect(whereOf("products")).toContain(
      "NOT EXISTS (SELECT 1 FROM awcms_commerce_order_items AS o WHERE o.tenant_id = r.tenant_id AND o.product_id = r.id)"
    );
    expect(whereOf("segment_versions")).toContain(
      "o.segment_id = r.segment_id AND o.segment_version = r.version"
    );
  });

  test("a financial child that can be younger holds its parent", () => {
    for (const [key, child, column] of [
      ["payment_allocations", "refunds", "allocation_id"],
      ["payment_allocations", "refunds", "reversal_allocation_id"],
      ["refunds", "refund_compensations", "refund_id"],
      ["returns", "refunds", "return_id"]
    ] as const) {
      expect(whereOf(key)).toContain(
        `NOT EXISTS (SELECT 1 FROM awcms_commerce_${child} AS o WHERE o.tenant_id = r.tenant_id AND o.${column} = r.id)`
      );
    }
  });

  test("a ledger entry waits for every reversal and for its lot, and keeps its redemption pair", () => {
    const statement = find("loyalty_ledger").purgeableRows;

    if (statement?.rows !== "only") throw new Error("expected conditions");
    // No reversal, times redemption (none, or past). Refund reversals are not
    // unique per entry (sql/995), so "one is past" is never enough.
    expect(statement.anyOf.length).toBe(2);
    for (const group of statement.anyOf) {
      expect(group[0]).toEqual({
        noRowIn: "awcms_commerce_loyalty_ledger",
        match: { reverses_entry_id: "id" }
      });
      // An expire marker names its lot in `source_id` and waits for it.
      expect(group[1]).toEqual({
        noRowIn: "awcms_commerce_loyalty_ledger",
        match: { id: "source_id" }
      });
    }
    expect(statement.anyOf.map((group) => group.slice(2))).toEqual([
      [
        {
          noRowIn: "awcms_commerce_loyalty_redemptions",
          match: { ledger_entry_id: "id" }
        }
      ],
      [
        {
          rowIn: "awcms_commerce_loyalty_redemptions",
          match: { ledger_entry_id: "id" },
          where: [{ column: "created_at", before: "cutoff" }]
        }
      ]
    ]);
  });

  test("a table that keeps rows in use beside deleted ones goes by the soft delete", () => {
    for (const key of ["orders", "customers", "products", "vouchers"]) {
      expect([key, find(key).cursorColumn]).toEqual([key, "deleted_at"]);
    }
  });
});
