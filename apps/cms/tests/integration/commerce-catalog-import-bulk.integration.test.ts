/**
 * What PostgreSQL reads per imported row in a large catalog CSV import (Issues
 * #291 and #727).
 *
 * The answer depends on what PostgreSQL knows about the two product tables when
 * the import starts. The file has a database of its own, so that every test
 * decides that itself: nothing at all, or the figures of an empty or small shop.
 *
 * The bounds are on rows read per imported row. They do not measure time, and
 * they do not count index entries that are scanned without leading to a row.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test
} from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { createAttributeDefinition } from "../../src/modules/commerce/application/attribute-definition-directory";
import { setAttributesForTarget } from "../../src/modules/commerce/application/attribute-value-directory";
import {
  applyCatalogImport,
  dryRunCatalogImport
} from "../../src/modules/commerce/application/catalog-import";
import type { AttributeDefinitionInput } from "../../src/modules/commerce/domain/attribute-definition";
import {
  MAX_CATALOG_IMPORT_ROWS,
  type ImportReport
} from "../../src/modules/commerce/domain/catalog-import";
import {
  assertRejected,
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const ACTOR = "33333333-3333-3333-3333-333333333333";
const TABLES = [
  "awcms_commerce_products",
  "awcms_commerce_product_attribute_values"
] as const;
const STATISTICS_FUNCTION = "awcms_commerce_analyze_catalog";
const STATISTICS_OWNER = "awcms_commerce_catalog_analyzer";
/** Enough rows for a lookup without its index to stand out, and still quick. */
const ROWS = 500;
/**
 * An imported row with two attribute values reads 12 to 18 rows (PostgreSQL 18).
 * A lookup that lost its index reads the whole catalog instead, hundreds of rows
 * for every imported one.
 */
const READ_LIMIT = 26;

function inTenant<T>(
  tenantId: string,
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return withTenantOrThrow(getRuntimeSql(), tenantId, fn);
}

async function seedTenant(id: string, code: string): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
}

async function makeDefinition(
  tenantId: string,
  overrides: Partial<AttributeDefinitionInput> & { key: string }
) {
  return inTenant(tenantId, (tx) =>
    createAttributeDefinition(tx, tenantId, ACTOR, {
      label: overrides.key,
      labels: {},
      valueType: "text",
      constraints: {},
      appliesTo: "product",
      isSearchable: false,
      isFilterable: false,
      visibleAdmin: true,
      visiblePublic: false,
      sortOrder: 0,
      ...overrides
    })
  );
}

/** The two attributes of every file below. */
async function makeWeightAndColor(tenantId: string): Promise<void> {
  await makeDefinition(tenantId, {
    key: "weight",
    valueType: "decimal",
    isFilterable: true
  });
  await makeDefinition(tenantId, {
    key: "color",
    isFilterable: true,
    isSearchable: true
  });
}

/** A file of `rows` products with both attributes; `clearWeight` leaves one cell blank. */
function csvOf(
  rows: number,
  { status, clearWeight }: { status?: string; clearWeight?: boolean } = {}
): string {
  const lines = [
    `sku,name,slug,price,stock,${status ? "status," : ""}attr:weight,attr:color`
  ];
  for (let index = 1; index <= rows; index += 1) {
    lines.push(
      [
        `BULK-${index}`,
        `Bulk product ${index}`,
        `bulk-${index}`,
        1000 + index,
        index % 50,
        ...(status ? [status] : []),
        clearWeight ? "" : (index % 97) / 4,
        index % 2 === 0 ? "red" : "blue"
      ].join(",")
    );
  }
  return lines.join("\r\n");
}

/**
 * Products that no import wrote. With the prefix of {@link csvOf} they are the
 * products of that file at another price.
 */
async function seedProducts(
  tenantId: string,
  rows: number,
  prefix = "BULK"
): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_products
      (tenant_id, sku, name, slug, price, stock, status)
    SELECT ${tenantId}::uuid, ${prefix}::text || '-' || n, 'Bulk product ' || n,
           lower(${prefix}::text) || '-' || n, 900 + n, n % 50, 'active'
    FROM generate_series(1, ${rows}::int) n
  `;
}

async function valueCount(tenantId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS n FROM awcms_commerce_product_attribute_values
    WHERE tenant_id = ${tenantId} AND deleted_at IS NULL
  `) as { n: number }[];
  return Number(rows[0]!.n);
}

async function productCount(tenantId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS n FROM awcms_commerce_products WHERE tenant_id = ${tenantId}
  `) as { n: number }[];
  return Number(rows[0]!.n);
}

/** Puts both tables back to "never analyzed", which TRUNCATE alone does not do. */
async function forgetStatistics(): Promise<void> {
  const admin = getAdminSql();
  for (const table of TABLES) {
    await admin`SELECT pg_clear_relation_stats('public', ${table})`;
    await admin`
      SELECT pg_clear_attribute_stats('public', ${table}, a.attname::text, false)
      FROM pg_attribute a
      WHERE a.attrelid = ${table}::regclass AND a.attnum > 0 AND NOT a.attisdropped
    `;
  }
}

/** The tables PostgreSQL has column statistics for, of the two. */
async function tablesWithStatistics(): Promise<string[]> {
  const rows = (await getAdminSql()`
    SELECT DISTINCT s.starelid::regclass::text AS name
    FROM pg_statistic s
    WHERE s.starelid = ANY(${getAdminSql().array([...TABLES], "text")}::text[]::regclass[])
    ORDER BY 1
  `) as { name: string }[];
  return rows.map((row) => row.name);
}

/** Rows of the `awcms` tables that the current transaction has read so far. */
async function rowsReadInTransaction(tx: Bun.SQL): Promise<number> {
  const rows = (await tx`
    SELECT COALESCE(SUM(COALESCE(seq_tup_read, 0) + COALESCE(idx_tup_fetch, 0)), 0)::text AS read
    FROM pg_stat_xact_user_tables
    WHERE relname LIKE 'awcms%'
  `) as { read: string }[];
  return Number(rows[0]!.read);
}

/** Applies a file for shop A and answers with the rows read per imported row. */
async function importAndMeasure(
  what: string,
  csv: string,
  rows: number
): Promise<{ report: ImportReport; readPerRow: number }> {
  const { applied, elapsedMs, rowsRead } = await inTenant(
    TENANT_A,
    async (tx) => {
      // The runtime role ends a transaction after 120 s (sql/190), and on a
      // busy server a large import takes longer. That limit measures the
      // server, not the import, so it is off for this transaction only.
      await tx`SET LOCAL transaction_timeout = 0`;
      const readBefore = await rowsReadInTransaction(tx);
      const started = performance.now();
      const applied = await applyCatalogImport(
        tx,
        TENANT_A,
        ACTOR,
        csv,
        `bulk-${what}`
      );
      const elapsedMs = performance.now() - started;
      const rowsRead = (await rowsReadInTransaction(tx)) - readBefore;
      return { applied, elapsedMs, rowsRead };
    }
  );
  const readPerRow = rowsRead / rows;
  console.info(
    `[import evidence] ${what}: ${rows} rows with 2 attributes in ${Math.round(elapsedMs)} ms, ${readPerRow.toFixed(2)} rows read per imported row`
  );
  expect(applied.kind).toBe("applied");
  if (applied.kind !== "applied") throw new Error("the import did not apply");
  return { report: applied.report, readPerRow };
}

/**
 * Holds every product of shop A in another transaction while `start` runs, waits
 * until `waiters` sessions wait for one of them, runs `last` in the holding
 * transaction and then lets go.
 */
async function whileProductsAreHeld<T>(
  waiters: number,
  start: () => Promise<T>,
  last: (tx: Bun.TransactionSQL) => Promise<unknown> = async () => undefined
): Promise<T> {
  let outcome!: Promise<T>;
  await getAdminSql().begin(async (tx) => {
    await tx`
      SELECT id FROM awcms_commerce_products
      WHERE tenant_id = ${TENANT_A} FOR UPDATE
    `;
    outcome = start();
    outcome.catch(() => undefined);
    let waiting = 0;
    for (let attempt = 0; attempt < 600 && waiting < waiters; attempt += 1) {
      if (attempt > 0) await Bun.sleep(50);
      const rows = (await getAdminSql()`
        SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      `) as { n: number }[];
      waiting = Number(rows[0]!.n);
    }
    expect(waiting).toBe(waiters);
    await last(tx);
  });
  return outcome;
}

suite("large catalog imports (Issues #291 and #727)", () => {
  // The setup applies every migration. On a busy server that alone has taken
  // more than two minutes.
  beforeAll(async () => {
    await setupIntegrationDatabase();
    // Autovacuum collects statistics by itself, at a moment no test controls.
    for (const table of TABLES) {
      await getAdminSql().unsafe(
        `ALTER TABLE ${table} SET (autovacuum_enabled = false)`
      );
    }
  }, 300_000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    await resetDatabase();
    await forgetStatistics();
    await seedTenant(TENANT_A, "tenant-a");
  }, 30000);

  test("a file at the row ceiling reads a fixed number of rows per imported row and re-plans as all-unchanged", async () => {
    await makeWeightAndColor(TENANT_A);
    const csv = csvOf(MAX_CATALOG_IMPORT_ROWS);
    const { report, readPerRow } = await importAndMeasure(
      "new products on a new database",
      csv,
      MAX_CATALOG_IMPORT_ROWS
    );
    expect(report.summary.create).toBe(MAX_CATALOG_IMPORT_ROWS);
    expect(report.rowsTruncated).toBe(true);
    expect(await productCount(TENANT_A)).toBe(MAX_CATALOG_IMPORT_ROWS);
    expect(await valueCount(TENANT_A)).toBe(MAX_CATALOG_IMPORT_ROWS * 2);
    expect(readPerRow).toBeGreaterThan(1);
    expect(readPerRow).toBeLessThan(READ_LIMIT);

    const again = await inTenant(TENANT_A, (tx) =>
      dryRunCatalogImport(tx, TENANT_A, csv)
    );
    expect(again.summary).toEqual({
      create: 0,
      update: 0,
      unchanged: MAX_CATALOG_IMPORT_ROWS,
      error: 0
    });

    // One row over the ceiling is refused up front, whatever its content.
    const over = await inTenant(TENANT_A, (tx) =>
      dryRunCatalogImport(tx, TENANT_A, `${csv}\r\nBULK-X,X,bulk-x,1,1,1,red`)
    );
    expect(over.valid).toBe(false);
    expect(over.fatalErrors[0]!.message).toContain("data rows");
  }, 600_000);

  // PostgreSQL reads a table this small from front to back, and rightly so. It
  // must not keep doing that while the import makes the table large.
  test.each([0, 60])(
    "new products read no more in a shop that had %d products when it was analyzed",
    async (before) => {
      await makeWeightAndColor(TENANT_A);
      await seedProducts(TENANT_A, before, "OLD");
      await getAdminSql().unsafe(`ANALYZE ${TABLES.join(", ")}`);
      const { report, readPerRow } = await importAndMeasure(
        `new active products in a shop with ${before}`,
        csvOf(ROWS, { status: "active" }),
        ROWS
      );
      expect(report.summary.create).toBe(ROWS);
      expect(await valueCount(TENANT_A)).toBe(ROWS * 2);
      expect(readPerRow).toBeLessThan(READ_LIMIT);
    },
    600_000
  );

  test("existing products read no more when PostgreSQL has never analyzed them", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, ROWS);
    await getAdminSql()`
      INSERT INTO awcms_commerce_product_attribute_values
        (tenant_id, definition_id, product_id, value_scaled)
      SELECT p.tenant_id, d.id, p.id, 1000000
      FROM awcms_commerce_products p
      JOIN awcms_commerce_attribute_definitions d
        ON d.tenant_id = p.tenant_id AND d.key = 'weight'
    `;
    // Every row changes the price, clears the stored weight and sets the color.
    const { report, readPerRow } = await importAndMeasure(
      "changed products that were never analyzed",
      csvOf(ROWS, { clearWeight: true }),
      ROWS
    );
    expect(report.summary.update).toBe(ROWS);
    const stored = (await getAdminSql()`
      SELECT d.key, count(*) FILTER (WHERE v.deleted_at IS NULL)::int AS live,
             count(*)::int AS total
      FROM awcms_commerce_product_attribute_values v
      JOIN awcms_commerce_attribute_definitions d ON d.id = v.definition_id
      GROUP BY d.key ORDER BY d.key
    `) as { key: string; live: number; total: number }[];
    expect(stored).toEqual([
      { key: "color", live: ROWS, total: ROWS },
      { key: "weight", live: 0, total: ROWS }
    ]);
    expect(readPerRow).toBeLessThan(READ_LIMIT);
  }, 600_000);

  test("a large import leaves statistics behind, and a small one collects none", async () => {
    await makeWeightAndColor(TENANT_A);
    await importAndMeasure("a small file", csvOf(20), 20);
    expect(await tablesWithStatistics()).toEqual([]);

    await importAndMeasure("a larger file", csvOf(200), 200);
    expect(await tablesWithStatistics()).toEqual([...TABLES].sort());
  }, 120_000);

  test("two imports that list the same two products in opposite order both succeed", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, 2);
    // Each file changes the price of its first product and the color of the
    // other one.
    const files = [
      "sku,price,attr:color\nBULK-1,111,\nBULK-2,902,green",
      "sku,price,attr:color\nBULK-2,222,\nBULK-1,901,green"
    ];
    const outcomes = await whileProductsAreHeld(files.length, () =>
      Promise.allSettled(
        files.map((csv, index) =>
          inTenant(TENANT_A, (tx) =>
            applyCatalogImport(tx, TENANT_A, ACTOR, csv, `opposite-${index}`)
          )
        )
      )
    );
    expect(
      outcomes.map((outcome) =>
        outcome.status === "fulfilled"
          ? outcome.value.kind
          : String(outcome.reason)
      )
    ).toEqual(["applied", "applied"]);

    const products = (await getAdminSql()`
      SELECT p.sku, p.price::text AS price, v.value_text AS color
      FROM awcms_commerce_products p
      LEFT JOIN awcms_commerce_product_attribute_values v
        ON v.product_id = p.id AND v.deleted_at IS NULL
      WHERE p.tenant_id = ${TENANT_A} ORDER BY p.sku
    `) as { sku: string; price: string; color: string | null }[];
    expect(products).toEqual([
      { sku: "BULK-1", price: "111.00", color: "green" },
      { sku: "BULK-2", price: "222.00", color: "green" }
    ]);
  }, 120_000);

  test("a product that is deleted while the import waits for it stops the import and is named", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, 2);
    const outcome = await whileProductsAreHeld(
      1,
      () =>
        inTenant(TENANT_A, (tx) =>
          applyCatalogImport(
            tx,
            TENANT_A,
            ACTOR,
            "sku,price,attr:color\nBULK-1,901,green\nBULK-2,902,green",
            "deleted-meanwhile"
          )
        ),
      (tx) => tx`
        UPDATE awcms_commerce_products SET deleted_at = now()
        WHERE tenant_id = ${TENANT_A} AND sku = 'BULK-2'
      `
    );
    expect(outcome).toMatchObject({
      kind: "rolled_back",
      message: "row 2: product no longer exists."
    });
    expect(await valueCount(TENANT_A)).toBe(0);
  }, 120_000);

  test("a value that somebody else has set or cleared meanwhile is not recorded as a change of the import", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, 3);
    const setColor = (tx: Bun.SQL, sku: string, color: string | null) =>
      getAdminSql()<{ id: string }[]>`
        SELECT id FROM awcms_commerce_products
        WHERE tenant_id = ${TENANT_A} AND sku = ${sku}
      `.then(([product]) =>
        setAttributesForTarget(
          tx,
          TENANT_A,
          ACTOR,
          { productId: product!.id },
          { color },
          "somebody-else"
        )
      );
    await inTenant(TENANT_A, (tx) => setColor(tx, "BULK-2", "red"));

    // The file sets green twice and clears one color. While it waits, somebody
    // else sets the same green on BULK-1 and clears the color of BULK-2.
    const outcome = await whileProductsAreHeld(
      1,
      () =>
        inTenant(TENANT_A, (tx) =>
          applyCatalogImport(
            tx,
            TENANT_A,
            ACTOR,
            "sku,attr:color\nBULK-1,green\nBULK-2,\nBULK-3,green",
            "same-values-meanwhile",
            "the-import"
          )
        ),
      async (tx) => {
        await setColor(tx, "BULK-1", "green");
        await setColor(tx, "BULK-2", null);
      }
    );
    expect(outcome.kind).toBe("applied");
    const recorded = (await getAdminSql()`
      SELECT p.sku
      FROM awcms_audit_events a
      JOIN awcms_commerce_products p ON p.id::text = a.resource_id
      WHERE a.tenant_id = ${TENANT_A} AND a.action = 'attributes.update'
        AND a.correlation_id = 'the-import'
      ORDER BY p.sku
    `) as { sku: string }[];
    expect(recorded.map((row) => row.sku)).toEqual(["BULK-3"]);
  }, 120_000);

  test("new products are finished before the import takes a product that others can see", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, 1);
    const outcome = await inTenant(TENANT_A, (tx) =>
      applyCatalogImport(
        tx,
        TENANT_A,
        ACTOR,
        "sku,name,slug,price,stock,status,attr:color\nBULK-1,,,901,,,green\nNEW-1,New product,new-1,5,1,active,red",
        "new-products-first"
      )
    );
    expect(outcome.kind).toBe("applied");
    // In a table that nothing was deleted from, `ctid` is the order of writing.
    const written = (await getAdminSql()`
      SELECT p.sku
      FROM awcms_commerce_product_attribute_values v
      JOIN awcms_commerce_products p ON p.id = v.product_id
      WHERE v.tenant_id = ${TENANT_A}
      ORDER BY v.ctid
    `) as { sku: string }[];
    expect(written.map((row) => row.sku)).toEqual(["NEW-1", "BULK-1"]);
  }, 120_000);

  test("an import that waits too long for a product applies nothing and says why", async () => {
    await makeWeightAndColor(TENANT_A);
    await seedProducts(TENANT_A, 1);
    const outcome = await getAdminSql().begin(async (tx) => {
      await tx`
        SELECT id FROM awcms_commerce_products
        WHERE tenant_id = ${TENANT_A} FOR UPDATE
      `;
      return inTenant(TENANT_A, async (importing) => {
        await importing`SET LOCAL lock_timeout = '300ms'`;
        return applyCatalogImport(
          importing,
          TENANT_A,
          ACTOR,
          "sku,name,slug,price,stock,attr:color\nNEW-1,New product,new-1,5,1,red\nBULK-1,,,901,,green",
          "product-busy"
        );
      });
    });
    expect(outcome).toMatchObject({
      kind: "rolled_back",
      message:
        "another change held a product of this file for too long; nothing was applied. Try again."
    });
    expect(await productCount(TENANT_A)).toBe(1);
    expect(await valueCount(TENANT_A)).toBe(0);
  }, 120_000);

  test("an import whose statistics cannot be refreshed still applies", async () => {
    await makeWeightAndColor(TENANT_A);
    await getAdminSql().unsafe(
      `REVOKE EXECUTE ON FUNCTION ${STATISTICS_FUNCTION}() FROM awcms_app`
    );
    try {
      await importAndMeasure("no statistics", csvOf(150), 150);
    } finally {
      await getAdminSql().unsafe(
        `GRANT EXECUTE ON FUNCTION ${STATISTICS_FUNCTION}() TO awcms_app`
      );
    }
    expect(await productCount(TENANT_A)).toBe(150);
    expect(await valueCount(TENANT_A)).toBe(300);
    expect(await tablesWithStatistics()).toEqual([]);
  }, 120_000);

  test("an import that finds a table locked does not wait for it and says which one stayed without fresh statistics", async () => {
    await makeWeightAndColor(TENANT_A);
    // Both tables hold rows, so that an ANALYZE of either leaves a trace.
    await importAndMeasure("a small file first", csvOf(20), 20);
    const lines: string[] = [];
    const output = spyOn(console, "log").mockImplementation((...args) => {
      lines.push(args.map(String).join(" "));
    });
    try {
      await getAdminSql().begin(async (tx) => {
        // The lock that another import or autovacuum holds while it analyzes.
        await tx.unsafe(
          `LOCK TABLE ${TABLES[0]} IN SHARE UPDATE EXCLUSIVE MODE`
        );
        await importAndMeasure("a locked table", csvOf(150), 150);
      });
    } finally {
      output.mockRestore();
    }
    expect(
      lines
        .filter((line) => line.includes("commerce.catalog_import.statistics"))
        .map((line) => JSON.parse(line) as Record<string, unknown>)
    ).toEqual([
      expect.objectContaining({
        level: "warning",
        message: "commerce.catalog_import.statistics_skipped",
        tenantId: TENANT_A,
        tables: [TABLES[0]]
      })
    ]);
    expect(await tablesWithStatistics()).toEqual([TABLES[1]]);
    expect(await productCount(TENANT_A)).toBe(150);
  }, 120_000);

  test("only the web role may refresh the statistics, and the function's owner can do nothing else", async () => {
    const admin = getAdminSql();
    const functions = (await admin`
      SELECT p.proname, p.pronargs::int AS arguments, p.prosecdef,
             p.proconfig::text AS config, p.proowner::regrole::text AS owner,
             (SELECT array_agg(x.grantee::regrole::text
                     ORDER BY x.grantee::regrole::text COLLATE "C")::text
              FROM aclexplode(p.proacl) x
              WHERE x.privilege_type = 'EXECUTE') AS execute
      FROM pg_proc p
      WHERE p.proname = ${STATISTICS_FUNCTION}
         OR p.proowner = to_regrole(${STATISTICS_OWNER})
    `) as Record<string, unknown>[];
    expect(functions).toEqual([
      {
        proname: STATISTICS_FUNCTION,
        arguments: 0,
        prosecdef: true,
        config: '{"search_path=public, pg_temp"}',
        owner: STATISTICS_OWNER,
        execute: `{awcms_app,${STATISTICS_OWNER}}`
      }
    ]);

    const owner = (await admin`
      SELECT rolcanlogin, rolsuper, rolbypassrls, rolcreatedb, rolcreaterole,
             (SELECT count(*)::int FROM pg_auth_members m
              WHERE m.roleid = r.oid OR m.member = r.oid) AS memberships
      FROM pg_roles r WHERE rolname = ${STATISTICS_OWNER}
    `) as Record<string, unknown>[];
    expect(owner).toEqual([
      {
        rolcanlogin: false,
        rolsuper: false,
        rolbypassrls: false,
        rolcreatedb: false,
        rolcreaterole: false,
        memberships: 0
      }
    ]);

    // MAINTAIN also allows LOCK TABLE, REINDEX and CLUSTER, so no role that
    // connects may hold it. The owner holds it on two tables and nothing else.
    const grants = (await admin`
      SELECT x.grantee::regrole::text || ' ' || x.privilege_type || ' '
               || c.relname AS privilege
      FROM pg_class c
      CROSS JOIN LATERAL aclexplode(c.relacl) x
      WHERE x.grantee <> 0 AND x.grantee <> c.relowner
        AND (x.privilege_type = 'MAINTAIN'
             OR x.grantee = ${STATISTICS_OWNER}::regrole)
      ORDER BY 1
    `) as { privilege: string }[];
    expect(grants.map((row) => row.privilege)).toEqual(
      [...TABLES].sort().map((table) => `${STATISTICS_OWNER} MAINTAIN ${table}`)
    );

    const refusal = await assertRejected(
      getWorkerRoleSql().unsafe(`SELECT ${STATISTICS_FUNCTION}()`),
      "a refresh by the worker role"
    );
    expect(String(refusal)).toContain("permission denied");
  });
});
