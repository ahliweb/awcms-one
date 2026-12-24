/**
 * `awcms_worker` cannot read a commerce credential column (sql/1073), and every
 * job that touches one of those five tables still runs as that role.
 *
 * The commerce counterpart of upstream's `worker-credential-columns` suite
 * (Issue #1078, sql/304). Both directions are proved against a real PostgreSQL:
 * the hash columns are refused with SQLSTATE 42501, and the REAL job functions
 * (the customer-auth purge, the generic retention engine and its dry run, the
 * stored-value report stream) run on the narrowed grants. The customer push jobs
 * are not repeated here: `commerce-customer-push-fanout.integration.test.ts`
 * drives them as the worker already.
 *
 * One case covers four tables of the core on which commerce migrations had
 * granted the whole table (sql/1084, Issue #725). The jobs behind those grants
 * run as the worker in `commerce-commission-attribution` (time zone),
 * `commerce-loyalty` (feature flags), `commerce-tax-adapter` (reversal of an
 * expired order) and `commerce-campaigns` (e-mail template).
 *
 * The second suite runs the two `security:readiness` checks this repository
 * failed before sql/1073. Their own database cases live directly under `tests/`,
 * where `local-ci/check-cms` runs them without a database, so nothing in CI
 * noticed; this file is in the directory that CI runs against PostgreSQL.
 *
 * Failures are asserted with `assertRejected` (try/catch). Never rewrite them as
 * `expect(sqlQuery).rejects`: against a `Bun.SQL` promise that HANGS the process.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  CREDENTIAL_COLUMNS,
  checkTenantIsolationPoliciesCanonical,
  checkWorkerCredentialColumnsUnreadable
} from "../../scripts/security-readiness";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import type { HighVolumeTableDescriptor } from "../../src/modules/_shared/module-contract";
import { purgeCustomerAuthForTenant } from "../../src/modules/commerce/application/customer-account-store";
import { loadStoredValueDeltas } from "../../src/modules/commerce/application/operational-report-projection";
import { commerceModule } from "../../src/modules/commerce/module";
import { runGenericPurgePass } from "../../src/modules/data-lifecycle/application/archive-purge-job";
import { planLifecycleDryRun } from "../../src/modules/data-lifecycle/application/dry-run-planner";
import {
  assertRejected,
  ensureHandlerDatabaseReady,
  getAdminSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownHandlerDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "10730000-0000-4000-8000-00000000000a";
const OTHER_TENANT = "10730000-0000-4000-8000-00000000000b";
const NOW = new Date("2026-12-22T05:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

/** The commerce half of the central list: what the worker must not read. */
const COMMERCE_CREDENTIAL_COLUMNS = CREDENTIAL_COLUMNS.filter((qualified) =>
  qualified.startsWith("awcms_commerce_")
);
const NARROWED_TABLES = COMMERCE_CREDENTIAL_COLUMNS.map(
  (qualified) => qualified.split(".")[0]!
);

const NARROWED_DESCRIPTORS: HighVolumeTableDescriptor[] = (
  commerceModule.dataLifecycle ?? []
).filter((descriptor) => NARROWED_TABLES.includes(descriptor.tableName));

function daysFromNow(days: number): Date {
  return new Date(NOW.getTime() + days * DAY_MS);
}

/**
 * A plain transaction with the tenant GUC set, NOT `withTenantOrThrow`: that
 * helper trips the process-wide circuit breaker after a few errors, and these
 * probes provoke `permission denied` on purpose.
 */
function probeAsWorker<T>(
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return getWorkerRoleSql().begin(async (tx) => {
    await tx`SELECT set_config('app.current_tenant_id', ${TENANT}, true)`;
    return fn(tx);
  }) as Promise<T>;
}

async function expectDenied(
  promise: Promise<unknown>,
  what: string
): Promise<void> {
  const error = await assertRejected(promise, what);

  expect(
    `${(error as { errno?: string }).errno} ${error.message} [${what}]`
  ).toStartWith("42501");
}

/**
 * Fixture rows without their parents: triggers and foreign keys are off for this
 * superuser transaction only. The subject here is what a role may read, not how
 * a session or a gift card comes to exist.
 */
function asFixtureTx<T>(
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return getAdminSql().begin(async (tx) => {
    await tx`SET LOCAL session_replication_role = replica`;
    return fn(tx);
  }) as Promise<T>;
}

async function seedCustomerAuth(tenantId: string, prefix: string) {
  await asFixtureTx(async (tx) => {
    for (const [name, expiresAt] of [
      ["expired", daysFromNow(-1)],
      ["live", daysFromNow(1)]
    ] as const) {
      await tx`
        INSERT INTO awcms_commerce_customer_otps
          (tenant_id, email_normalized, purpose, code_hash, expires_at)
        VALUES (${tenantId}, ${`${prefix}-${name}@example.test`}, 'login',
                ${`sha256:${prefix}-${name}`}, ${expiresAt})
      `;
    }
    for (const [name, expiresAt, revokedAt] of [
      ["expired", daysFromNow(-1), null],
      ["revoked-long-ago", daysFromNow(20), daysFromNow(-8)],
      ["revoked-lately", daysFromNow(20), daysFromNow(-1)],
      ["live", daysFromNow(20), null]
    ] as const) {
      await tx`
        INSERT INTO awcms_commerce_customer_sessions
          (tenant_id, account_id, token_hash, expires_at, revoked_at)
        VALUES (${tenantId}, gen_random_uuid(), ${`sha256:${prefix}-${name}`},
                ${expiresAt}, ${revokedAt})
      `;
    }
  });
}

suite("awcms_worker and the commerce credential columns (sql/1073)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  });

  afterAll(async () => {
    await teardownIntegrationDatabase();
  });

  beforeEach(async () => {
    await resetDatabase();
    for (const [id, code] of [
      [TENANT, "t-1073-a"],
      [OTHER_TENANT, "t-1073-b"]
    ] as const) {
      await getAdminSql()`
        INSERT INTO awcms_tenants (id, tenant_code, tenant_name)
        VALUES (${id}, ${code}, ${code})
      `;
    }
  });

  test("the role exists and five commerce tables are covered", () => {
    // Every other case returns early without the role, so its absence must fail.
    expect(workerRoleActivated).toBe(true);
    expect([...NARROWED_TABLES].sort()).toEqual([
      "awcms_commerce_customer_otps",
      "awcms_commerce_customer_sessions",
      "awcms_commerce_document_deliveries",
      "awcms_commerce_stored_value_accounts",
      "awcms_commerce_webhook_endpoints"
    ]);
  });

  test("each credential column, and SELECT *, is refused with 42501", async () => {
    if (!workerRoleActivated) return;

    for (const qualified of COMMERCE_CREDENTIAL_COLUMNS) {
      const [table, column] = qualified.split(".") as [string, string];

      await expectDenied(
        probeAsWorker((tx) => tx.unsafe(`SELECT ${column} FROM ${table}`)),
        `SELECT ${qualified}`
      );
      await expectDenied(
        probeAsWorker((tx) =>
          tx.unsafe(`SELECT count(*) FROM ${table} WHERE ${column} = 'x'`)
        ),
        `filter on ${qualified}`
      );
      await expectDenied(
        probeAsWorker((tx) => tx.unsafe(`SELECT * FROM ${table}`)),
        `SELECT * FROM ${table}`
      );
    }
  });

  test("four tables of the core refuse the columns that no store job uses", async () => {
    if (!workerRoleActivated) return;

    const statements = {
      awcms_tenant_settings: [
        "SELECT feature_flags FROM awcms_tenant_settings",
        "SELECT * FROM awcms_tenant_settings"
      ],
      awcms_module_settings: [
        "SELECT updated_by FROM awcms_module_settings",
        "SELECT * FROM awcms_module_settings"
      ],
      awcms_tax_snapshots: [
        // The trigger would refuse the change as well, but only with a row to change.
        "UPDATE awcms_tax_snapshots SET reason = 'changed'",
        // `created_at` decides when the retention purge may delete a row.
        "INSERT INTO awcms_tax_snapshots (tenant_id, created_at) VALUES (gen_random_uuid(), now())"
      ],
      awcms_email_templates: [
        "INSERT INTO awcms_email_templates (tenant_id, html_body_template) VALUES (gen_random_uuid(), '{}')",
        "INSERT INTO awcms_email_templates (tenant_id, is_active) VALUES (gen_random_uuid(), true)"
      ]
    };
    const answers: Record<string, string> = {};
    const refusals: Record<string, string> = {};
    for (const [table, tries] of Object.entries(statements)) {
      for (const statement of tries) {
        // The message and not the code: a row that breaks a row-level security
        // policy has the code 42501 as well.
        answers[statement] = await probeAsWorker((tx) =>
          tx.unsafe(statement)
        ).then(
          () => "accepted",
          (error: Error) => error.message
        );
        refusals[statement] = `permission denied for table ${table}`;
      }
    }

    expect(answers).toEqual(refusals);
  });

  test("commerce:customer-auth:purge removes what is due and leaves the rest", async () => {
    if (!workerRoleActivated) return;
    await seedCustomerAuth(TENANT, "a");
    await seedCustomerAuth(OTHER_TENANT, "b");

    const result = await purgeCustomerAuthForTenant(
      getWorkerRoleSql(),
      TENANT,
      NOW
    );
    expect(result).toEqual({ otpsDeleted: 1, sessionsDeleted: 2 });

    const admin = getAdminSql();
    const left = async (table: string, column: string) =>
      (
        (await admin.unsafe(
          `SELECT ${column} AS hash FROM ${table} ORDER BY ${column}`
        )) as { hash: string }[]
      ).map((row) => row.hash);

    expect(await left("awcms_commerce_customer_otps", "code_hash")).toEqual([
      "sha256:a-live",
      "sha256:b-expired",
      "sha256:b-live"
    ]);
    expect(
      await left("awcms_commerce_customer_sessions", "token_hash")
    ).toEqual([
      "sha256:a-live",
      "sha256:a-revoked-lately",
      "sha256:b-expired",
      "sha256:b-live",
      "sha256:b-revoked-lately",
      "sha256:b-revoked-long-ago"
    ]);
  });

  test("the retention engine and its dry run read only granted columns", async () => {
    if (!workerRoleActivated) return;

    // A descriptor whose cursor moves to another column needs a new grant; this
    // is where that shows, instead of in the nightly job of a deployment.
    expect(NARROWED_DESCRIPTORS.map((d) => d.tableName).sort()).toEqual(
      [...NARROWED_TABLES].sort()
    );
    const generic = NARROWED_DESCRIPTORS.filter(
      (descriptor) => descriptor.executionMode === "generic"
    );
    expect(generic.length).toBe(3);

    await asFixtureTx(
      (tx) => tx`
        INSERT INTO awcms_commerce_webhook_endpoints
          (tenant_id, provider, token_hash, label, revoked_at)
        VALUES (${TENANT}, 'midtrans', 'sha256:old', 'old', ${daysFromNow(-400)}),
               (${TENANT}, 'midtrans', 'sha256:live', 'live', NULL)
      `
    );

    for (const descriptor of NARROWED_DESCRIPTORS) {
      const plan = await withTenantOrThrow(getWorkerRoleSql(), TENANT, (tx) =>
        planLifecycleDryRun(tx, descriptor, TENANT, [], NOW)
      );
      expect(plan.eligibleCount, descriptor.key).toBe(
        descriptor.key === "commerce.webhook_endpoints" ? 1 : 0
      );
    }
    for (const descriptor of generic) {
      const purged = await runGenericPurgePass(
        getWorkerRoleSql(),
        descriptor,
        TENANT,
        daysFromNow(-365),
        "sql-1073-test"
      );
      expect(purged.count, descriptor.key).toBe(
        descriptor.key === "commerce.webhook_endpoints" ? 1 : 0
      );
    }

    const kept = (await getAdminSql()`
      SELECT label FROM awcms_commerce_webhook_endpoints
    `) as { label: string }[];
    expect(kept.map((row) => row.label)).toEqual(["live"]);
  });

  test("the stored-value report stream still learns the kind of an account", async () => {
    if (!workerRoleActivated) return;

    const entryId = await asFixtureTx(async (tx) => {
      const [account] = (await tx`
        INSERT INTO awcms_commerce_stored_value_accounts
          (tenant_id, program_id, kind, code_hash, code_last4, balance, version)
        VALUES (${TENANT}, gen_random_uuid(), 'gift_card',
                ${`sha256:${"ab".repeat(32)}`}, 'K7QX', 50000, 1)
        RETURNING id
      `) as { id: string }[];
      const [entry] = (await tx`
        INSERT INTO awcms_commerce_stored_value_ledger
          (tenant_id, account_id, kind, amount, account_seq, balance_after,
           source_key, actor_kind, created_at)
        VALUES (${TENANT}, ${account!.id}, 'issue', 50000, 1, 50000,
                'sql-1073-issue', 'system', ${NOW})
        RETURNING id
      `) as { id: string }[];
      return entry!.id;
    });

    const deltas = await withTenantOrThrow(getWorkerRoleSql(), TENANT, (tx) =>
      loadStoredValueDeltas(tx, TENANT, [entryId])
    );

    expect(deltas.length).toBe(1);
    expect(deltas[0]!.accountKind).toBe("gift_card");
    expect(deltas[0]!.entries).toBe(1);
    expect(deltas[0]!.cents).toBe(5_000_000n);
  });
});

suite("security:readiness on this repository's migrated schema", () => {
  let handlerReady = false;

  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
  }, 120_000);

  afterAll(async () => {
    if (handlerReady) await teardownHandlerDatabase();
  }, 60_000);

  test("no worker or setup role reads a credential column, and every lookalike is classified", async () => {
    expect(handlerReady).toBe(true);
    const result = await checkWorkerCredentialColumnsUnreadable();

    expect(`${result.status}: ${result.evidence}`).toStartWith("pass: ");
  }, 60_000);

  test("every permissive policy beside the tenant isolation policy is a reviewed one", async () => {
    expect(handlerReady).toBe(true);
    const result = await checkTenantIsolationPoliciesCanonical();

    expect(`${result.status}: ${result.evidence}`).toStartWith("pass: ");
  }, 60_000);
});
