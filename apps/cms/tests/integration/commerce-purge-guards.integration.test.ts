/**
 * The age purge and the foreign keys of `commerce` (upstream `awcms` Issue
 * #2434). `WAITS_FOR` in `commerce/domain/purgeable-rows.ts` names, column by
 * column, what keeps an old row. This suite holds it to the catalog and to the
 * grants of `awcms_worker`, and runs the purge on the cases where a missing
 * condition would delete a financial record early. Gated on `DATABASE_URL`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { commerceModule } from "../../src/modules/commerce/module";
import { runGenericPurgePass } from "../../src/modules/data-lifecycle/application/archive-purge-job";
import {
  getAdminSql,
  getWorkerRoleSql,
  integrationEnabled,
  reassertRuntimeRoleLogins,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated
} from "./harness";

const TENANT = "12110000-0000-4000-8000-00000000000a";
const DAY_MS = 24 * 60 * 60 * 1000;

const generic = (commerceModule.dataLifecycle ?? []).filter(
  (descriptor) => descriptor.executionMode === "generic"
);

/**
 * Cascading keys that need no condition: the child was written with its parent,
 * or means nothing without it.
 */
const CASCADES_WITH_PARENT = [
  "awcms_commerce_order_item_components(order_item_id)",
  "awcms_commerce_product_attribute_values(definition_id)",
  "awcms_commerce_product_attribute_values(product_id)",
  "awcms_commerce_product_attribute_values(variant_id,product_id)",
  "awcms_commerce_push_devices(account_id)",
  "awcms_commerce_push_messages(account_id)",
  "awcms_commerce_push_preferences(account_id)",
  "awcms_commerce_register_close_lines(close_request_id)",
  "awcms_commerce_return_lines(return_id)"
];

type ForeignKey = {
  parent: string;
  child: string;
  on_delete: string;
  columns: string;
  targets: string;
};

async function foreignKeys(): Promise<ForeignKey[]> {
  return (await getAdminSql()`
    SELECT c.confrelid::regclass::text AS parent,
           c.conrelid::regclass::text AS child,
           c.confdeltype::text AS on_delete,
           (SELECT string_agg(a.attname, ',' ORDER BY k.ord)
              FROM unnest(c.conkey) WITH ORDINALITY AS k(num, ord)
              JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.num) AS columns,
           (SELECT string_agg(a.attname, ',' ORDER BY k.ord)
              FROM unnest(c.confkey) WITH ORDINALITY AS k(num, ord)
              JOIN pg_attribute a ON a.attrelid = c.confrelid AND a.attnum = k.num) AS targets
    FROM pg_constraint c WHERE c.contype = 'f'
  `) as ForeignKey[];
}

/** The references a statement waits for, in every one of its groups. */
function guards(tableName: string): { child: string; pairs: string[] }[] {
  const statement = generic.find(
    (one) => one.tableName === tableName
  )?.purgeableRows;
  if (statement?.rows !== "only") return [];

  return statement.anyOf[0]!.flatMap((condition) =>
    "noRowIn" in condition
      ? [
          {
            child: condition.noRowIn,
            pairs: Object.entries(condition.match).map(
              ([theirs, ours]) => `${theirs}=${ours}`
            )
          }
        ]
      : []
  );
}

const suite = integrationEnabled ? describe : describe.skip;

suite("the age purge and the foreign keys of commerce", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  });
  afterAll(async () => {
    await teardownIntegrationDatabase();
  });
  beforeEach(async () => {
    await resetDatabase();
    await reassertRuntimeRoleLogins();
    await getAdminSql()`
      INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
      VALUES (${TENANT}, 'tenant-1211', 'Tenant 1211', 'active')
      ON CONFLICT (id) DO NOTHING
    `;
  });

  test("every key into a purged table is waited for, or cascades on purpose", async () => {
    const tables = new Set(
      generic
        .filter((one) => one.purgeableRows?.rows !== "none")
        .map((one) => one.tableName)
    );
    const missing: string[] = [];

    for (const key of await foreignKeys()) {
      if (!tables.has(key.parent) || key.on_delete === "n") continue;

      const targets = key.targets.split(",");
      const pairs = key.columns
        .split(",")
        .map((column, index) => `${column}=${targets[index]}`);
      const own = pairs.filter((pair) => !pair.startsWith("tenant_id="));
      // The ledger states its two cascading keys group by group (unit test).
      const waited =
        key.parent === "awcms_commerce_loyalty_ledger" ||
        guards(key.parent).some(
          (guard) =>
            guard.child === key.child &&
            guard.pairs.every((pair) => own.includes(pair))
        );
      const name = `${key.child}(${own.map((pair) => pair.split("=")[0]).join(",")})`;

      if (waited) continue;
      if (key.on_delete === "c" && CASCADES_WITH_PARENT.includes(name)) {
        continue;
      }
      missing.push(`${key.parent} <- ${name} (${key.on_delete})`);
    }

    expect(missing).toEqual([]);
  });

  test("the worker reads every column a commerce condition matches on", async () => {
    const unreadable: string[] = [];

    for (const { tableName, purgeableRows } of generic) {
      if (purgeableRows?.rows !== "only") continue;

      for (const condition of purgeableRows.anyOf.flat()) {
        if ("column" in condition) continue;

        const other =
          "noRowIn" in condition ? condition.noRowIn : condition.rowIn;
        const read = [
          ...["tenant_id", ...Object.keys(condition.match)].map(
            (column) => [other, column] as const
          ),
          ...Object.values(condition.match).map(
            (column) => [tableName, column] as const
          )
        ];

        for (const [table, column] of read) {
          const [row] = (await getAdminSql()`
            SELECT has_column_privilege('awcms_worker', ${table}, ${column}, 'SELECT') AS readable
          `) as { readable: boolean }[];
          if (!row!.readable) unreadable.push(`${table}.${column}`);
        }
      }
    }

    expect(unreadable).toEqual([]);
  });

  /** A row without its parents: the foreign keys are what is under test later. */
  async function seed(
    table: string,
    values: Record<string, unknown>
  ): Promise<string> {
    return getAdminSql().begin(async (tx) => {
      await tx`SET LOCAL session_replication_role = replica`;
      const columns = Object.keys(values);
      const rows = (await tx.unsafe(
        `INSERT INTO ${table} (tenant_id, ${columns.join(", ")})
         VALUES ($1, ${columns.map((_, i) => `$${i + 2}`).join(", ")})
         RETURNING id`,
        [TENANT, ...Object.values(values)] as never[]
      )) as { id: string }[];

      return rows[0]!.id;
    });
  }

  async function purge(tableName: string): Promise<void> {
    if (!workerRoleActivated) {
      throw new Error("awcms_worker is not activated; apply sql/ first.");
    }
    const descriptor = generic.find((one) => one.tableName === tableName)!;

    await runGenericPurgePass(
      getWorkerRoleSql(),
      descriptor,
      TENANT,
      new Date(Date.now() - descriptor.defaultRetentionDays * DAY_MS),
      "commerce-purge-guards"
    );
  }

  async function left(
    table: string,
    rows: Record<string, string>
  ): Promise<string[]> {
    const found = (await getAdminSql().unsafe(
      `SELECT id FROM ${table} WHERE tenant_id = '${TENANT}'`
    )) as { id: string }[];
    const ids = new Set(found.map((row) => row.id));

    return Object.keys(rows).filter((name) => ids.has(rows[name]!));
  }

  const old = (): Date => new Date(Date.now() - 4100 * DAY_MS);
  const young = (): Date => new Date(Date.now() - 100 * DAY_MS);

  let sequence = 0;

  test("an old payment stays while a younger refund names it", async () => {
    const payment = () =>
      seed("awcms_commerce_payment_allocations", {
        order_id: crypto.randomUUID(),
        tender_type: "cash",
        amount: 10,
        source: "pos",
        source_key: `p-${++sequence}`,
        actor_kind: "system",
        settled_at: old(),
        created_at: old()
      });
    const payments = { refunded: await payment(), plain: await payment() };
    await seed("awcms_commerce_refunds", {
      return_id: crypto.randomUUID(),
      order_id: crypto.randomUUID(),
      allocation_id: payments.refunded,
      tender_type: "cash",
      amount: 1,
      source_key: "r-1",
      actor_tenant_user_id: crypto.randomUUID(),
      created_at: young()
    });

    await purge("awcms_commerce_payment_allocations");

    expect(await left("awcms_commerce_payment_allocations", payments)).toEqual([
      "refunded"
    ]);
  });

  test("a ledger entry leaves with its reversal or redemption, never before them", async () => {
    const account = crypto.randomUUID();
    const entry = (
      kind: "earn" | "redeem" | "reversal",
      createdAt: Date,
      reverses: string | null = null
    ) =>
      seed("awcms_commerce_loyalty_ledger", {
        account_id: account,
        account_seq: ++sequence,
        kind,
        points: kind === "earn" ? 5 : -5,
        balance_after: 0,
        source_type: "manual",
        idempotency_key: `l-${sequence}`,
        reverses_entry_id: reverses,
        created_at: createdAt
      });

    const earnHeld = await entry("earn", old());
    const earnPast = await entry("earn", old());
    const redeemed = await entry("redeem", old());
    const rows = {
      alone: await entry("earn", old()),
      earnHeld,
      youngReversal: await entry("reversal", young(), earnHeld),
      earnPast,
      oldReversal: await entry("reversal", old(), earnPast),
      redeemed
    };
    await seed("awcms_commerce_loyalty_redemptions", {
      order_id: crypto.randomUUID(),
      account_id: account,
      ledger_entry_id: redeemed,
      channel: "pos",
      points: 5,
      rupiah_per_point: 1,
      goods_basis: 5,
      discount: 5,
      created_at: young()
    });

    await purge("awcms_commerce_loyalty_ledger");

    expect(await left("awcms_commerce_loyalty_ledger", rows)).toEqual([
      "earnHeld",
      "youngReversal",
      "redeemed"
    ]);
  });

  test("a deleted parent waits for its child and goes one pass later", async () => {
    const category = (name: string, parentId: string | null) =>
      seed("awcms_commerce_categories", {
        name,
        slug: name,
        parent_id: parentId,
        deleted_at: old()
      });
    const parent = await category("parent", null);
    const rows = { parent, child: await category("child", parent) };

    await purge("awcms_commerce_categories");
    expect(await left("awcms_commerce_categories", rows)).toEqual(["parent"]);

    await purge("awcms_commerce_categories");
    expect(await left("awcms_commerce_categories", rows)).toEqual([]);
  });
});
