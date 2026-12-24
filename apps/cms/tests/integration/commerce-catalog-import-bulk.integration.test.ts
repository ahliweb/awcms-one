/**
 * Catalog CSV import at the row ceiling (Issue #291), in a file of its own. In
 * the shared attributes file earlier tests leave the two product tables with
 * statistics that say "empty", and then PostgreSQL reads all products for every
 * imported row; a fresh database gives the same plan every time.
 *
 * The bound is on rows read per imported row. It does not measure time, and it
 * does not count index entries that are scanned without leading to a row.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { createAttributeDefinition } from "../../src/modules/commerce/application/attribute-definition-directory";
import {
  applyCatalogImport,
  dryRunCatalogImport
} from "../../src/modules/commerce/application/catalog-import";
import type { AttributeDefinitionInput } from "../../src/modules/commerce/domain/attribute-definition";
import { MAX_CATALOG_IMPORT_ROWS } from "../../src/modules/commerce/domain/catalog-import";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const ACTOR = "33333333-3333-3333-3333-333333333333";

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

function definitionInput(
  overrides: Partial<AttributeDefinitionInput> & { key: string }
): AttributeDefinitionInput {
  return {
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
  };
}

async function makeDefinition(
  tenantId: string,
  overrides: Partial<AttributeDefinitionInput> & { key: string }
) {
  return inTenant(tenantId, (tx) =>
    createAttributeDefinition(tx, tenantId, ACTOR, definitionInput(overrides))
  );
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

/** Rows of the `awcms` tables that the current transaction has read so far. */
async function rowsReadInTransaction(tx: Bun.SQL): Promise<number> {
  const rows = (await tx`
    SELECT COALESCE(SUM(COALESCE(seq_tup_read, 0) + COALESCE(idx_tup_fetch, 0)), 0)::text AS read
    FROM pg_stat_xact_user_tables
    WHERE relname LIKE 'awcms%'
  `) as { read: string }[];
  return Number(rows[0]!.read);
}

suite("commerce catalog import at the row ceiling (Issue #291)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    await resetDatabase();
    await seedTenant(TENANT_A, "tenant-a");
  }, 30000);

  test("a large import at the row ceiling reads a fixed number of rows per imported row and re-plans as all-unchanged", async () => {
    await makeDefinition(TENANT_A, {
      key: "weight",
      valueType: "decimal",
      isFilterable: true
    });
    await makeDefinition(TENANT_A, {
      key: "color",
      isFilterable: true,
      isSearchable: true
    });
    const lines = ["sku,name,slug,price,stock,attr:weight,attr:color"];
    for (let index = 1; index <= MAX_CATALOG_IMPORT_ROWS; index += 1) {
      lines.push(
        `BULK-${index},Bulk product ${index},bulk-${index},${1000 + index},${index % 50},${(index % 97) / 4},${index % 2 === 0 ? "red" : "blue"}`
      );
    }
    const csv = lines.join("\r\n");

    const { applied, elapsedMs, rowsRead } = await inTenant(
      TENANT_A,
      async (tx) => {
        // The runtime role ends a transaction after 120 s (sql/190), and on a
        // busy server this one import takes longer. That limit measures the
        // server, not the import, so it is off for this transaction only.
        await tx`SET LOCAL transaction_timeout = 0`;
        const readBefore = await rowsReadInTransaction(tx);
        const started = performance.now();
        const applied = await applyCatalogImport(
          tx,
          TENANT_A,
          ACTOR,
          csv,
          "bulk-key"
        );
        const elapsedMs = performance.now() - started;
        const rowsRead = (await rowsReadInTransaction(tx)) - readBefore;
        return { applied, elapsedMs, rowsRead };
      }
    );
    const rowsReadPerRow = rowsRead / MAX_CATALOG_IMPORT_ROWS;
    console.info(
      `[#291 evidence] applied ${MAX_CATALOG_IMPORT_ROWS} rows (2 attribute values each) in ${Math.round(elapsedMs)} ms, ${rowsReadPerRow.toFixed(2)} rows read per imported row`
    );
    expect(applied.kind).toBe("applied");
    if (applied.kind !== "applied") return;
    expect(applied.report.summary.create).toBe(MAX_CATALOG_IMPORT_ROWS);
    expect(applied.report.rowsTruncated).toBe(true);
    expect(await productCount(TENANT_A)).toBe(MAX_CATALOG_IMPORT_ROWS);
    expect(await valueCount(TENANT_A)).toBe(MAX_CATALOG_IMPORT_ROWS * 2);
    // The work per imported row, not the speed of the server: a lookup that
    // loses its index reads more rows as the file grows. Measured: 13.0
    // (PostgreSQL 18, 5,000 new products with two attribute values each).
    expect(rowsReadPerRow).toBeGreaterThan(1);
    expect(rowsReadPerRow).toBeLessThan(26);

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
});
