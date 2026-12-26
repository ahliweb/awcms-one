/**
 * The 49 foreign keys of `commerce` that carry `tenant_id` since sql/1079-1082
 * (Issue #722), read from the catalog of a migrated database.
 *
 * A key on `id` alone proves that a row exists, not that it belongs to the same
 * tenant. The core's own check (`tenant-fk-catalogue.integration.test.ts`) fails
 * while a table of `commerce` has a key without the tenant and no validated one
 * beside it. This file proves what that check does not look at:
 *
 *   - what each new key pairs and what it does when the parent row is deleted;
 *   - an index serves the lookup that PostgreSQL runs on such a delete;
 *   - PostgreSQL refuses a reference to another tenant's row by itself. The
 *     connection is the admin one, which row level security does not stop.
 *
 * Gated on `DATABASE_URL` (harness section Gating).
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
  assertRejected,
  getAdminSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "72200000-1079-4000-8000-00000000000a";
const OTHER_TENANT = "72200000-1079-4000-8000-00000000000b";
const UPLOADER = "72200000-1079-4000-8000-0000000000cc";

type Key = {
  name: string;
  /** The column beside `tenant_id`. */
  column: string;
  parent: string;
  /** Names `NOT VALID` and every action that is not the default one. */
  definition: string;
  /** An index that starts with the column, alone or after `tenant_id`. */
  indexed: boolean;
};

async function keysWithTenant(): Promise<Key[]> {
  return (await getAdminSql()`
    SELECT c.conname AS name,
           own.attname AS "column",
           c.confrelid::regclass::text AS parent,
           pg_get_constraintdef(c.oid) AS definition,
           EXISTS (
             SELECT 1 FROM pg_index i
             WHERE i.indrelid = c.conrelid
               AND (i.indkey[0] = own.attnum
                    OR (i.indkey[0] = c.conkey[1] AND i.indkey[1] = own.attnum))
               -- PostgreSQL uses a partial index for this lookup only when the
               -- lookup itself implies the predicate.
               AND (i.indpred IS NULL
                    OR pg_get_expr(i.indpred, i.indrelid)
                       = '(' || own.attname || ' IS NOT NULL)')
           ) AS indexed
    FROM pg_constraint c
    JOIN pg_attribute own
      ON own.attrelid = c.conrelid AND own.attnum = c.conkey[2]
    WHERE c.contype = 'f'
      AND starts_with(c.conname, 'awcms_commerce_')
      AND c.conname LIKE ${"%\\_tenant\\_fk"}
    ORDER BY c.conname
  `) as Key[];
}

type Shop = {
  tenant: string;
  image: string;
  category: string;
  customer: string;
  product: string;
  variant: string;
  otherVariant: string;
  attribute: string;
};

async function seedShop(tenant: string, code: string): Promise<Shop> {
  const sql = getAdminSql();
  const one = async (rows: Promise<unknown>): Promise<string> =>
    ((await rows) as { id: string }[])[0]!.id;
  const file = crypto.randomUUID();
  const product = (sku: string) =>
    one(sql`
      INSERT INTO awcms_commerce_products (tenant_id, sku, name, slug, price)
      VALUES (${tenant}, ${sku}, ${sku}, ${sku.toLowerCase()}, 1000)
      RETURNING id
    `);
  const variant = (productId: string) =>
    one(sql`
      INSERT INTO awcms_commerce_product_variants
        (tenant_id, product_id, name, value)
      VALUES (${tenant}, ${productId}, 'Size', 'L') RETURNING id
    `);

  await sql`
    INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
    VALUES (${tenant}, ${code}, ${code}, 'active')
  `;
  const shirt = await product("SHIRT");

  return {
    tenant,
    product: shirt,
    variant: await variant(shirt),
    otherVariant: await variant(await product("JACKET")),
    image: await one(sql`
      INSERT INTO awcms_news_media_objects
        (id, tenant_id, bucket_name, object_key, public_url, mime_type, status,
         created_by_tenant_user_id)
      VALUES (${file}, ${tenant}, 'it',
              ${`news-media/${tenant}/2026/12/${file}.jpg`},
              ${`https://media.example.test/${file}.jpg`}, 'image/jpeg',
              'verified', ${UPLOADER})
      RETURNING id
    `),
    category: await one(sql`
      INSERT INTO awcms_commerce_categories (tenant_id, name, slug)
      VALUES (${tenant}, 'Clothes', 'clothes') RETURNING id
    `),
    customer: await one(sql`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${tenant}, 'Siti', '+628110000722') RETURNING id
    `),
    attribute: await one(sql`
      INSERT INTO awcms_commerce_attribute_definitions
        (tenant_id, key, label, value_type)
      VALUES (${tenant}, 'fabric', 'Fabric', 'text') RETURNING id
    `)
  };
}

/** A row of `own` that names a row of `shop`: one of each kind of parent. */
const REFERENCES: Readonly<
  Record<string, (own: Shop, shop: Shop) => Promise<unknown>>
> = {
  awcms_commerce_popups_media_object_tenant_fk: (own, shop) => getAdminSql()`
    INSERT INTO awcms_commerce_popups (tenant_id, title, media_object_id)
    VALUES (${own.tenant}, 'Sale', ${shop.image})
  `,
  awcms_commerce_products_category_tenant_fk: (own, shop) => getAdminSql()`
    UPDATE awcms_commerce_products SET category_id = ${shop.category}
    WHERE id = ${own.product}
  `,
  awcms_commerce_orders_customer_tenant_fk: (own, shop) => getAdminSql()`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, payment_method, shipping_method,
       subtotal, total)
    VALUES (${own.tenant}, 'ORD-722', ${shop.customer}, 'manual_bank',
            'self_pickup', 1000, 1000)
  `,
  awcms_commerce_protected_media_links_product_tenant_fk: (own, shop) =>
    getAdminSql()`
      INSERT INTO awcms_commerce_protected_media_links
        (tenant_id, product_id, media_object_id)
      VALUES (${own.tenant}, ${shop.product}, ${own.image})
    `
};

function describeVariant(shop: Shop, variant: string): Promise<unknown> {
  return getAdminSql()`
    INSERT INTO awcms_commerce_product_attribute_values
      (tenant_id, product_id, variant_id, definition_id, value_text)
    VALUES (${shop.tenant}, ${shop.product}, ${variant}, ${shop.attribute},
            'Linen')
  `;
}

async function refusedBy(statement: Promise<unknown>): Promise<unknown[]> {
  const error = (await assertRejected(statement, "the reference")) as {
    errno?: string;
    constraint?: string;
  };

  return [error.errno, error.constraint];
}

suite("foreign keys of commerce that carry the tenant (Issue #722)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  });
  afterAll(async () => {
    await teardownIntegrationDatabase();
  });

  describe("read from the catalog", () => {
    test("49 keys pair the tenant, and cover the rows that were there before", async () => {
      const keys = await keysWithTenant();
      const plain = (key: Key) =>
        `FOREIGN KEY (tenant_id, ${key.column}) REFERENCES ${key.parent}(tenant_id, id)`;

      expect(keys).toHaveLength(49);
      // A variant belongs to a product, and three tables name both.
      expect(
        keys
          .filter((key) => key.definition !== plain(key))
          .map((key) => `${key.name}: ${key.definition}`)
      ).toEqual([
        "awcms_commerce_bundle_components_variant_tenant_fk: FOREIGN KEY (tenant_id, component_variant_id, component_product_id) REFERENCES awcms_commerce_product_variants(tenant_id, id, product_id)",
        "awcms_commerce_order_item_components_variant_tenant_fk: FOREIGN KEY (tenant_id, component_variant_id, component_product_id) REFERENCES awcms_commerce_product_variants(tenant_id, id, product_id)",
        "awcms_commerce_product_attribute_values_variant_tenant_fk: FOREIGN KEY (tenant_id, variant_id, product_id) REFERENCES awcms_commerce_product_variants(tenant_id, id, product_id) ON DELETE CASCADE"
      ]);
    });

    test("an index serves the lookup when a parent row is deleted", async () => {
      const keys = await keysWithTenant();

      expect(keys).not.toEqual([]);
      expect(keys.filter((key) => !key.indexed).map((key) => key.name)).toEqual(
        []
      );
    });
  });

  describe("PostgreSQL itself", () => {
    let own: Shop;
    let other: Shop;

    beforeEach(async () => {
      await resetDatabase();
      own = await seedShop(TENANT, "keys-own");
      other = await seedShop(OTHER_TENANT, "keys-other");
    });

    for (const [constraint, refer] of Object.entries(REFERENCES)) {
      test(`refuses a row of another tenant: ${constraint}`, async () => {
        expect(await refusedBy(refer(own, other))).toEqual([
          "23503",
          constraint
        ]);
        await refer(own, own);
      });
    }

    test("refuses a variant of another tenant or of another product", async () => {
      const refused = [
        "23503",
        "awcms_commerce_product_attribute_values_variant_tenant_fk"
      ];

      expect(await refusedBy(describeVariant(own, other.variant))).toEqual(
        refused
      );
      expect(await refusedBy(describeVariant(own, own.otherVariant))).toEqual(
        refused
      );
    });

    test("still deletes the attribute values of a variant with the variant", async () => {
      const sql = getAdminSql();
      const values = () => sql`
        SELECT value_text FROM awcms_commerce_product_attribute_values
      `;

      await describeVariant(own, own.variant);
      expect(await values()).toHaveLength(1);

      await sql`
        DELETE FROM awcms_commerce_product_variants WHERE id = ${own.variant}
      `;

      expect(await values()).toHaveLength(0);
    });
  });
});
