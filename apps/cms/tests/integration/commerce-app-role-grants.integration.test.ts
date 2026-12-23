/**
 * What the web role (`awcms_app`) holds on the narrowed commerce tables and on
 * the report source views is declared, and the declaration is true (issue #685).
 *
 * The upstream database cases of the two `security:readiness` checks live
 * directly under `tests/`; this file is in the directory that `local-ci/check-cms`
 * runs against PostgreSQL. It also covers the one mechanism this repository added
 * to the runtime grant check: a column-level UPDATE on a narrowed table.
 *
 * Failures are asserted with `assertRejected` (try/catch). Never rewrite them as
 * `expect(sqlQuery).rejects`: against a `Bun.SQL` promise that HANGS the process.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import {
  RETIRED_TENANT_TABLE_PRIVILEGES,
  TENANT_TABLE_APP_COLUMN_UPDATE_GRANTS,
  checkNoViewBypassesRls,
  checkRuntimeRoleGrants
} from "../../scripts/security-readiness";
import { REVIEWED_VIEW_GRANTS } from "../../scripts/lib/view-rls-bypass-readiness";
import {
  assertRejected,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  getRuntimeSql,
  integrationEnabled,
  setupIntegrationDatabase,
  teardownHandlerDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "10740000-0000-4000-8000-00000000000a";
const REFUND_DECISIONS = "awcms_commerce_booking_refund_decisions";
const REPORT_VIEWS = [
  ...new Set(REVIEWED_VIEW_GRANTS.map((grant) => grant.view))
].filter((view) => view.startsWith("public.awcms_commerce_"));

describe("the web role's column declarations", () => {
  // The check reads a column declaration only for a narrowed table without a
  // table-level UPDATE. On any other table it would look reviewed and do nothing.
  test.each(Object.entries(TENANT_TABLE_APP_COLUMN_UPDATE_GRANTS))(
    "%s is a narrowed table without a table-level UPDATE",
    (table, columns) => {
      expect(columns.length).toBeGreaterThan(0);
      expect(RETIRED_TENANT_TABLE_PRIVILEGES[table]).toBeDefined();
      expect(RETIRED_TENANT_TABLE_PRIVILEGES[table]).not.toContain("UPDATE");
    }
  );
});

suite("awcms_app and the commerce report source views (sql/1074)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  });

  afterAll(async () => {
    await teardownIntegrationDatabase();
  });

  function asWebRole<T>(
    fn: (tx: Bun.TransactionSQL) => Promise<T>
  ): Promise<T> {
    return getRuntimeSql().begin(async (tx) => {
      await tx`SELECT set_config('app.current_tenant_id', ${TENANT}, true)`;
      return fn(tx);
    }) as Promise<T>;
  }

  test("all six views are covered", () => {
    expect(REPORT_VIEWS.length).toBe(6);
  });

  test.each(REPORT_VIEWS)("%s can be read and not written", async (view) => {
    const rows = (await asWebRole((tx) =>
      tx.unsafe(`SELECT count(*)::int AS total FROM ${view}`)
    )) as { total: number }[];

    expect(rows[0]!.total).toBe(0);

    for (const statement of [
      `INSERT INTO ${view} (id) VALUES (gen_random_uuid())`,
      `UPDATE ${view} SET id = id`,
      `DELETE FROM ${view}`
    ]) {
      const error = await assertRejected(
        asWebRole((tx) => tx.unsafe(statement)),
        statement
      );

      expect(`${(error as { errno?: string }).errno} ${error.message}`).toBe(
        `42501 permission denied for view ${view.replace("public.", "")}`
      );
    }
  });
});

suite("security:readiness and the web role's commerce grants", () => {
  beforeAll(async () => {
    await ensureHandlerDatabaseReady();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  });

  test("the runtime grant check and the view check pass on the migrated schema", async () => {
    const grants = await checkRuntimeRoleGrants();
    const views = await checkNoViewBypassesRls();

    expect(`${grants.status}: ${grants.evidence}`).toStartWith("pass: ");
    expect(`${views.status}: ${views.evidence}`).toStartWith("pass: ");
  });

  test("a column-level UPDATE is refused without a declaration", async () => {
    const result = await checkRuntimeRoleGrants({ columnUpdateGrants: {} });

    expect(result.status).toBe("fail");
    expect(result.evidence).toContain(
      `${REFUND_DECISIONS} (narrowed table holds privileges beyond its declaration: column-level UPDATE)`
    );
  });

  test("the declared columns are compared in both directions", async () => {
    const result = await checkRuntimeRoleGrants({
      columnUpdateGrants: { [REFUND_DECISIONS]: ["final_refund"] }
    });

    expect(result.status).toBe("fail");
    expect(result.evidence).toContain(
      `${REFUND_DECISIONS} (narrowed table holds privileges beyond its declaration: UPDATE on column(s) return_id)`
    );
    expect(result.evidence).toContain(
      `${REFUND_DECISIONS} (missing column-level UPDATE on final_refund)`
    );
  });

  test("a table-level UPDATE on a column-granted table is an over-grant", async () => {
    const admin = getHandlerAdminSql();

    await admin.unsafe(`GRANT UPDATE ON ${REFUND_DECISIONS} TO awcms_app`);
    try {
      const result = await checkRuntimeRoleGrants();

      expect(result.status).toBe("fail");
      expect(result.evidence).toContain(
        `${REFUND_DECISIONS} (narrowed table holds privileges beyond its declaration: UPDATE)`
      );
    } finally {
      // A table-level REVOKE takes the column privilege with it.
      await admin.unsafe(`REVOKE UPDATE ON ${REFUND_DECISIONS} FROM awcms_app`);
      await admin.unsafe(
        `GRANT UPDATE (${TENANT_TABLE_APP_COLUMN_UPDATE_GRANTS[REFUND_DECISIONS]!.join(", ")}) ON ${REFUND_DECISIONS} TO awcms_app`
      );
    }

    expect((await checkRuntimeRoleGrants()).status).toBe("pass");
  });
});
