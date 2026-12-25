/**
 * Two people change different fields of one stored record at the same moment:
 * both changes stay. A change reads the record, checks itself against it and
 * writes it back, so the record has to be locked before it is read. The store's
 * own functions, real PostgreSQL.
 *
 * Gated on `DATABASE_URL`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { updateAttributeDefinition } from "../../src/modules/commerce/application/attribute-definition-directory";
import { applyCatalogImport } from "../../src/modules/commerce/application/catalog-import";
import { updateCategory } from "../../src/modules/commerce/application/category-directory";
import { lockInventoryModeExclusive } from "../../src/modules/commerce/application/commerce-inventory";
import { updateCustomer } from "../../src/modules/commerce/application/customer-directory";
import {
  updateFlashSale,
  updateFlashSaleProduct
} from "../../src/modules/commerce/application/flash-sale-directory";
import { updateLoyaltyProgram } from "../../src/modules/commerce/application/loyalty-program-directory";
import { updatePopup } from "../../src/modules/commerce/application/popup-directory";
import { updateProduct } from "../../src/modules/commerce/application/product-directory";
import { updateProductImage } from "../../src/modules/commerce/application/product-image-directory";
import { updateProductVariant } from "../../src/modules/commerce/application/product-variant-directory";
import { updateSlider } from "../../src/modules/commerce/application/slider-directory";
import { updateTestimonial } from "../../src/modules/commerce/application/testimonial-directory";
import { updateVoucher } from "../../src/modules/commerce/application/voucher-directory";
import { mediaLibraryPortAdapter } from "../../src/modules/media-library/application/media-library-port-adapter";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "11111111-1111-1111-1111-111111111111";
const ACTOR = "33333333-3333-3333-3333-333333333333";
const PRODUCT = "44444444-4444-4444-4444-444444444444";
const SALE = "55555555-5555-5555-5555-555555555555";
const IMAGE = "66666666-6666-6666-6666-666666666666";

type Save = (tx: Bun.TransactionSQL, id: string) => Promise<unknown>;
/** A column and its value as text. */
type Field = [column: string, value: string];

/** One kind of record: its columns when it is added, what somebody else changes, and what we save. */
type Kind = {
  added: Record<string, unknown>;
  theirs: Field;
  ours: Field;
  save: Save;
};

const KINDS: Record<string, Kind> = {
  attribute_definitions: {
    added: { key: "weight", label: "Weight", value_type: "decimal" },
    theirs: ["label", "Net weight"],
    ours: ["sort_order", "7"],
    save: (tx, id) =>
      updateAttributeDefinition(tx, TENANT, ACTOR, id, { sortOrder: 7 })
  },
  categories: {
    added: { name: "Snacks", slug: "snacks" },
    theirs: ["name", "Drinks"],
    ours: ["icon", "cup"],
    save: (tx, id) => updateCategory(tx, TENANT, ACTOR, id, { icon: "cup" })
  },
  customers: {
    added: { name: "Pelanggan Contoh", phone: "081234567890" },
    theirs: ["status", "blocked"],
    ours: ["level", "2"],
    save: (tx, id) => updateCustomer(tx, TENANT, ACTOR, id, { level: 2 })
  },
  flash_sales: {
    added: {
      name: "Night sale",
      slug: "night-sale",
      starts_at: "2030-01-01T00:00:00Z",
      ends_at: "2030-01-02T00:00:00Z"
    },
    theirs: ["status", "scheduled"],
    ours: ["name", "Morning sale"],
    save: (tx, id) =>
      updateFlashSale(tx, TENANT, ACTOR, id, { name: "Morning sale" })
  },
  flash_sale_products: {
    added: { flash_sale_id: SALE, product_id: PRODUCT, sale_price: "9000.00" },
    theirs: ["sale_price", "8000.00"],
    ours: ["quota", "5"],
    save: (tx, id) =>
      updateFlashSaleProduct(tx, TENANT, ACTOR, SALE, id, { quota: 5 })
  },
  loyalty_programs: {
    added: {
      version: 1,
      name: "Points",
      earn_unit_amount: "10000.00",
      earn_points_per_unit: 1
    },
    theirs: ["name", "Stars"],
    ours: ["earn_points_per_unit", "3"],
    save: (tx, id) =>
      updateLoyaltyProgram(tx, TENANT, ACTOR, id, { earnPointsPerUnit: 3 })
  },
  popups: {
    added: { title: "Welcome", is_active: false },
    theirs: ["title", "Hello"],
    ours: ["button_text", "Open"],
    save: (tx, id) => updatePopup(tx, TENANT, ACTOR, id, { buttonText: "Open" })
  },
  products: {
    added: { sku: "P-1", name: "Cookies", slug: "cookies", price: "10000.00" },
    theirs: ["price", "12000.00"],
    ours: ["stock", "8"],
    save: (tx, id) => updateProduct(tx, TENANT, ACTOR, id, { stock: 8 })
  },
  product_images: {
    added: { product_id: PRODUCT, media_object_id: IMAGE },
    theirs: ["alt_text", "A jar of cookies"],
    ours: ["sort_order", "4"],
    save: (tx, id) =>
      updateProductImage(tx, TENANT, ACTOR, PRODUCT, id, { sortOrder: 4 })
  },
  product_variants: {
    added: { product_id: PRODUCT, name: "Size", value: "Small" },
    theirs: ["value", "Large"],
    ours: ["stock", "6"],
    save: (tx, id) =>
      updateProductVariant(tx, TENANT, ACTOR, PRODUCT, id, { stock: 6 })
  },
  sliders: {
    added: { title: "Promo", media_object_id: IMAGE },
    theirs: ["title", "New promo"],
    ours: ["sort_order", "3"],
    save: (tx, id) =>
      updateSlider(
        tx,
        TENANT,
        ACTOR,
        id,
        { sortOrder: 3 },
        mediaLibraryPortAdapter
      )
  },
  testimonials: {
    added: { author_name: "Pelanggan Contoh", body: "Good." },
    theirs: ["body", "Very good."],
    ours: ["sort_order", "2"],
    save: (tx, id) => updateTestimonial(tx, TENANT, ACTOR, id, { sortOrder: 2 })
  },
  vouchers: {
    added: {
      code: "HEMAT",
      name: "Hemat",
      type: "nominal",
      value: "5000.00",
      starts_at: "2030-01-01T00:00:00Z",
      ends_at: "2030-01-02T00:00:00Z"
    },
    theirs: ["value", "7000.00"],
    ours: ["quota", "9"],
    save: (tx, id) => updateVoucher(tx, TENANT, ACTOR, id, { quota: 9 })
  }
};

async function add(kind: string, values: Record<string, unknown>) {
  const row = { id: crypto.randomUUID(), tenant_id: TENANT, ...values };
  const columns = Object.keys(row);
  await getAdminSql().unsafe(
    `INSERT INTO awcms_commerce_${kind} (${columns.join(", ")})
     VALUES (${columns.map((_, index) => `$${index + 1}`).join(", ")})`,
    Object.values(row)
  );
  return row.id;
}

const save = (kind: string, id: string) =>
  withTenantOrThrow(getRuntimeSql(), TENANT, (tx) => KINDS[kind]!.save(tx, id));

/** Resolves once a session waits for a lock that another one holds. */
async function somebodyWaits(): Promise<void> {
  for (let attempt = 0; attempt < 600; attempt += 1) {
    const [row] = (await getAdminSql()`
      SELECT count(*)::int AS n FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'
    `) as { n: number }[];
    if (row!.n > 0) return;
    await Bun.sleep(50);
  }
  throw new Error("nobody waited for a lock");
}

/** Runs `first` in a transaction, saves while it is open, runs `then` in it and commits. */
async function saveDuring<T>(
  save: () => Promise<T>,
  first: (tx: Bun.TransactionSQL) => Promise<unknown>,
  then: (tx: Bun.TransactionSQL) => Promise<unknown> = async () => undefined
): Promise<T> {
  let saving: Promise<T> | undefined;
  await getAdminSql().begin(async (tx) => {
    await first(tx);
    saving = save();
    saving.catch(() => undefined);
    await somebodyWaits();
    await then(tx);
  });
  return saving!;
}

async function read(kind: string, id: string, columns: string[]) {
  const [row] = (await getAdminSql().unsafe(
    `SELECT ${columns.map((column) => `${column}::text`).join(", ")}
     FROM awcms_commerce_${kind} WHERE id = $1`,
    [id]
  )) as Record<string, string>[];
  return { ...row };
}

suite("two changes of one record at the same moment", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
    await resetDatabase();
    const admin = getAdminSql();
    await admin`
      INSERT INTO awcms_tenants
        (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
      VALUES (${TENANT}, 'toko', 'Toko', 'Toko', 'active', 'en', 'light')`;
    const objectKey = `news-media/${TENANT}/2026/01/${IMAGE}.jpg`;
    await admin`
      INSERT INTO awcms_news_media_objects
        (id, tenant_id, bucket_name, object_key, public_url, visibility,
         mime_type, size_bytes, checksum_sha256, status, created_by_tenant_user_id)
      VALUES
        (${IMAGE}, ${TENANT}, 'test-bucket', ${objectKey},
         ${`https://media.example.com/${objectKey}`}, 'public', 'image/jpeg', 10,
         ${"a".repeat(64)}, 'verified', ${ACTOR})`;
    await add("products", {
      id: PRODUCT,
      sku: "SHARED",
      name: "Shared",
      slug: "shared",
      price: "10000.00"
    });
    await add("flash_sales", {
      ...KINDS.flash_sales!.added,
      id: SALE,
      slug: "shared"
    });
  }, 300_000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, 60_000);

  test.each(Object.keys(KINDS))(
    "%s: neither of them is lost",
    async (kind) => {
      const { added, theirs, ours } = KINDS[kind]!;
      const id = await add(kind, added);

      await saveDuring(
        () => save(kind, id),
        (tx) =>
          tx.unsafe(
            `UPDATE awcms_commerce_${kind} SET ${theirs[0]} = $1 WHERE id = $2`,
            [theirs[1], id]
          )
      );

      expect(await read(kind, id, [theirs[0], ours[0]])).toEqual(
        Object.fromEntries([theirs, ours])
      );
    },
    60_000
  );

  // The inventory jobs lock the stock mode of a shop first and its products after that.
  test.each(["products", "product_variants"])(
    "%s: a stock count waits for an inventory job without holding the record",
    async (kind) => {
      const added = { ...KINDS[kind]!.added };
      if (kind === "products") Object.assign(added, { sku: "J", slug: "j" });
      const id = await add(kind, added);

      await saveDuring(
        () => save(kind, id),
        (tx) => lockInventoryModeExclusive(tx, TENANT),
        (tx) =>
          tx.unsafe(
            `UPDATE awcms_commerce_${kind} SET stock = 1 WHERE id = $1`,
            [id]
          )
      );

      expect(await read(kind, id, ["stock"])).toEqual({
        stock: KINDS[kind]!.ours[1]
      });
    },
    60_000
  );

  test("a catalog import that sets a stock waits for an inventory job without holding the products", async () => {
    const id = await add("products", {
      ...KINDS.products!.added,
      sku: "I",
      slug: "i"
    });

    const outcome = await saveDuring(
      () =>
        withTenantOrThrow(getRuntimeSql(), TENANT, (tx) =>
          applyCatalogImport(
            tx,
            TENANT,
            ACTOR,
            "sku,stock\nI,8",
            "during-a-job"
          )
        ),
      (tx) => lockInventoryModeExclusive(tx, TENANT),
      (tx) => tx`UPDATE awcms_commerce_products SET stock = 1 WHERE id = ${id}`
    );

    expect(outcome.kind).toBe("applied");
    expect(await read("products", id, ["stock"])).toEqual({ stock: "8" });
  }, 60_000);
});
