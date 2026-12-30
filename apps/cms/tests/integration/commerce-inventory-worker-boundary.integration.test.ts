/**
 * The inventory reconcile boundary of `security:readiness` with the worker
 * grants of `commerce` (issue #790, ADR-0038 D9). `sql/947` lets `awcms_worker`
 * read and post the ledger, so the check compares each verb with the worker's
 * row of `WORKER_ROLE_GRANTS`; these cases show that it still fails on a verb
 * beyond that row. In the directory that `local-ci/check-cms` runs against
 * PostgreSQL.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { checkInventoryReconcileBoundary } from "../../scripts/security-readiness";
import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  teardownHandlerDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

suite("security:readiness and the worker's inventory grants", () => {
  beforeAll(async () => {
    await ensureHandlerDatabaseReady();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  });

  test("the check passes on the migrated schema", async () => {
    const result = await checkInventoryReconcileBoundary();

    expect(`${result.status}: ${result.evidence}`).toStartWith("pass: ");
  });

  test.each([
    ["DELETE", "DELETE", "awcms_inventory_balances"],
    ["UPDATE (note)", "UPDATE", "awcms_inventory_movements"],
    ["SELECT", "SELECT", "awcms_inventory_reconciliation_verdicts"]
  ])("GRANT %s fails the check as %s on %s", async (grant, verb, table) => {
    const admin = getHandlerAdminSql();

    await admin.unsafe(`GRANT ${grant} ON ${table} TO awcms_worker`);
    try {
      const result = await checkInventoryReconcileBoundary();

      expect(result.status).toBe("fail");
      expect(result.evidence).toBe(
        `awcms_worker holds ${verb} on ${table}, which is not in its WORKER_ROLE_GRANTS row`
      );
    } finally {
      await admin.unsafe(`REVOKE ${grant} ON ${table} FROM awcms_worker`);
    }

    expect((await checkInventoryReconcileBoundary()).status).toBe("pass");
  });
});
