/**
 * The media registry purge (`sql/870`, ahliweb/awcms#1819) keeps every object
 * that `commerce` still points at (`sql/1076`), against a real PostgreSQL.
 *
 * Upstream's `media-registry-retention` test covers the ages, the legal hold and
 * the batches. This one covers what `commerce` adds: its ten places, for the
 * scheduled job (`awcms_worker`, a real login) and for a single-role deployment
 * (`awcms_app`, which has no DELETE floor, so only the job's own query protects
 * the rows). Every age is written on the database clock.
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
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  reassertRuntimeRoleLogins,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated
} from "./harness";
import type { LegalHoldGuardPort } from "../../src/modules/_shared/ports/legal-hold-guard-port";
import { purgeMediaRegistryForAllTenants } from "../../src/modules/media-library/application/media-registry-purge";

const TENANT_A = "c1819a00-0000-4000-8000-00000000000a";
const TENANT_B = "c1819a00-0000-4000-8000-00000000000b";
const ACTOR = "c1819a00-0000-4000-8000-0000000000cc";
const noHold: LegalHoldGuardPort = { isDescriptorHeld: async () => false };

/** An object soft-deleted 181 days ago: the purge takes it unless something points at it. */
async function seedPurgeableObject(): Promise<string> {
  const id = crypto.randomUUID();

  await getAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, mime_type, status,
       created_by_tenant_user_id, deleted_at, deleted_by)
    VALUES (${id}, ${TENANT_A}, 'it',
            ${`news-media/${TENANT_A}/2026/01/${id}.jpg`},
            ${`https://media.example/${id}.jpg`}, 'image/jpeg', 'verified',
            ${ACTOR}, now() - interval '181 days', ${ACTOR})
  `;

  return id;
}

async function survivors(): Promise<Set<string>> {
  const rows = (await getAdminSql()`
    SELECT id FROM awcms_news_media_objects WHERE tenant_id = ${TENANT_A}
  `) as { id: string }[];

  return new Set(rows.map((row) => row.id));
}

async function seedProduct(sizeChartMediaId: string | null): Promise<string> {
  const id = crypto.randomUUID();

  await getAdminSql()`
    INSERT INTO awcms_commerce_products
      (id, tenant_id, sku, name, slug, price, size_chart_type, size_chart_media_id)
    VALUES (${id}, ${TENANT_A}, ${id}, 'Product', ${id}, 1000,
            ${sizeChartMediaId ? "image" : "none"}, ${sizeChartMediaId})
  `;

  return id;
}

async function seedStoreSettings(
  tenantId: string,
  settings: Record<string, unknown>
): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_store_settings (tenant_id, settings)
    VALUES (${tenantId}, ${JSON.stringify(settings)}::text::jsonb)
  `;
}

/** One entry per place where commerce keeps a media id; `sql/1076` names the same ten. */
const PLACES: Readonly<Record<string, (mediaId: string) => Promise<void>>> = {
  "products.size_chart_media_id": async (id) => {
    await seedProduct(id);
  },
  "product_images.media_object_id": async (id) => {
    const product = await seedProduct(null);

    await getAdminSql()`
      INSERT INTO awcms_commerce_product_images (tenant_id, product_id, media_object_id)
      VALUES (${TENANT_A}, ${product}, ${id})`;
  },
  "product_variants.image_media_object_id": async (id) => {
    const product = await seedProduct(null);

    await getAdminSql()`
      INSERT INTO awcms_commerce_product_variants (tenant_id, product_id, name, value, image_media_object_id)
      VALUES (${TENANT_A}, ${product}, 'Size', 'L', ${id})`;
  },
  "sliders.media_object_id": async (id) => {
    await getAdminSql()`
      INSERT INTO awcms_commerce_sliders (tenant_id, title, media_object_id)
      VALUES (${TENANT_A}, 'Slider', ${id})`;
  },
  "testimonials.avatar_media_object_id": async (id) => {
    await getAdminSql()`
      INSERT INTO awcms_commerce_testimonials (tenant_id, author_name, body, avatar_media_object_id)
      VALUES (${TENANT_A}, 'Author', 'Body', ${id})`;
  },
  "popups.media_object_id": async (id) => {
    await getAdminSql()`
      INSERT INTO awcms_commerce_popups (tenant_id, title, media_object_id)
      VALUES (${TENANT_A}, 'Popup', ${id})`;
  },
  "protected_media_links.media_object_id": async (id) => {
    const product = await seedProduct(null);

    await getAdminSql()`
      INSERT INTO awcms_commerce_protected_media_links (tenant_id, product_id, media_object_id)
      VALUES (${TENANT_A}, ${product}, ${id})`;
  },
  "expenses.receipt_media_object_id": async (id) => {
    const category = crypto.randomUUID();

    await getAdminSql()`
      INSERT INTO awcms_commerce_expense_categories (id, tenant_id, code, name)
      VALUES (${category}, ${TENANT_A}, 'OFFICE', 'Office')`;
    await getAdminSql()`
      INSERT INTO awcms_commerce_expenses
        (tenant_id, category_id, amount, tender_type, occurred_on, description,
         receipt_media_object_id, created_by_tenant_user_id)
      VALUES (${TENANT_A}, ${category}, 1000, 'manual_bank_transfer',
              CURRENT_DATE, 'Paper', ${id}, ${ACTOR})`;
  },
  "payment_confirmations.proof_media_object_id": async (id) => {
    const customer = crypto.randomUUID();
    const order = crypto.randomUUID();

    await getAdminSql()`
      INSERT INTO awcms_commerce_customers (id, tenant_id, name, phone)
      VALUES (${customer}, ${TENANT_A}, 'Customer', '6280000000000')`;
    await getAdminSql()`
      INSERT INTO awcms_commerce_orders
        (id, tenant_id, order_code, customer_id, payment_method, shipping_method, subtotal, total)
      VALUES (${order}, ${TENANT_A}, 'ORDER-1', ${customer}, 'manual_bank', 'self_pickup', 1000, 1000)`;
    await getAdminSql()`
      INSERT INTO awcms_commerce_payment_confirmations (tenant_id, order_id, method, amount, proof_media_object_id)
      VALUES (${TENANT_A}, ${order}, 'manual_bank', 1000, ${id})`;
  },
  "store_settings.settings": async (id) => {
    await seedStoreSettings(TENANT_A, {
      payment: { manualQris: { active: true, mediaObjectId: id } }
    });
  }
};

const suite = integrationEnabled ? describe : describe.skip;

suite("the media registry purge keeps what commerce points at", () => {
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
      VALUES (${TENANT_A}, 'commerce-media-a', 'Tenant A', 'active'),
             (${TENANT_B}, 'commerce-media-b', 'Tenant B', 'active')
      ON CONFLICT (id) DO NOTHING
    `;
  });

  for (const [role, client] of [
    ["awcms_worker", getWorkerRoleSql],
    ["awcms_app", getRuntimeSql]
  ] as const) {
    test(`as ${role}: all ten places hold their object, and an object nothing points at goes`, async () => {
      if (role === "awcms_worker" && !workerRoleActivated) {
        console.warn("SKIPPED (awcms_worker is not activated)");

        return;
      }

      const held = new Map<string, string>();

      for (const [place, seed] of Object.entries(PLACES)) {
        const id = await seedPurgeableObject();

        await seed(id);
        held.set(place, id);
      }

      const free = await seedPurgeableObject();
      const summary = await purgeMediaRegistryForAllTenants(client(), noHold);
      const kept = await survivors();

      expect(summary.failedTenants).toEqual([]);
      expect(summary.purged).toBe(1);
      expect(kept.has(free)).toBe(false);
      expect(
        [...held].filter(([, id]) => !kept.has(id)).map(([place]) => place)
      ).toEqual([]);
      expect(held.size).toBe(10);
    });
  }

  test("a soft-deleted commerce row still holds the object; once the row is gone the next run takes it", async () => {
    const id = await seedPurgeableObject();

    await PLACES["sliders.media_object_id"]!(id);
    await getAdminSql()`
      UPDATE awcms_commerce_sliders SET deleted_at = now() WHERE media_object_id = ${id}`;

    const first = await purgeMediaRegistryForAllTenants(
      getRuntimeSql(),
      noHold
    );

    // The foreign key does not look at deleted_at, so neither may the purge.
    expect(first.failedTenants).toEqual([]);
    expect(first.purged).toBe(0);

    await getAdminSql()`
      DELETE FROM awcms_commerce_sliders WHERE media_object_id = ${id}`;

    const second = await purgeMediaRegistryForAllTenants(
      getRuntimeSql(),
      noHold
    );

    expect(second.purged).toBe(1);
  });

  test("another tenant's store settings do not hold an object of this tenant", async () => {
    const id = await seedPurgeableObject();

    await seedStoreSettings(TENANT_B, { logoMediaObjectId: id });

    const summary = await purgeMediaRegistryForAllTenants(
      getRuntimeSql(),
      noHold
    );

    expect(summary.purged).toBe(1);
  });
});
