🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](README.id.md)

# `commerce`

Tenant-scoped product **categories** (hierarchical, self-referencing) and
**products** (with images and variants), ported from the legacy MySQL
`commerce_bj_mart.{categories,products}` schema — plus, since Issue #26, the
**marketing surface** BjekMart's home page and promotions run on: flash
sales, vouchers, sliders, testimonials, a promo popup, and a per-tenant
store-settings document — and, since Issue #29, **customers, orders and
reviews**: a guest checkout that never requires an account, a cart quote that
re-prices server-side, order tracking and cancellation by `orderCode` +
phone, manual payment confirmations, and a review left from a completed
order — and, since epic #32 (issues #86–#93), **customer accounts, OTP
login/bearer sessions, a self-service account surface** (saved addresses, a
synced wishlist, order history, reviews) **and an affiliate program**
designed fresh per [ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md).
Issue #4 (part of epic #1) shipped the catalog core; Issue #23 (part
of epic #21) brought it to full product-model parity with the legacy schema;
Issue #26 (same epic) added the marketing tables; Issue #29 (same epic) added
customers, orders and the anonymous storefront checkout surface; epic #32
added customer accounts and affiliates on top of that same customer row.

| Aspect      | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Key / type  | `commerce` · `domain`, `isCore: false`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Tables      | `awcms_commerce_categories`, `awcms_commerce_products` (`sql/901`, extended `sql/904`), `awcms_commerce_product_images`, `awcms_commerce_product_variants` (`sql/905`); `awcms_commerce_flash_sales`, `awcms_commerce_flash_sale_products`, `awcms_commerce_vouchers`, `awcms_commerce_sliders`, `awcms_commerce_testimonials`, `awcms_commerce_popups` (`sql/909`), `awcms_commerce_store_settings` (`sql/910`); `awcms_commerce_customers`, `awcms_commerce_customer_addresses`, `awcms_commerce_orders`, `awcms_commerce_order_items`, `awcms_commerce_order_events`, `awcms_commerce_payment_confirmations`, `awcms_commerce_reviews`, `awcms_commerce_wishlists` (`sql/913`); `awcms_commerce_customer_accounts`, `awcms_commerce_customer_otps`, `awcms_commerce_customer_sessions` (`sql/917`-`918`); the `derived.commerce_customer_otp` `awcms_email_templates` row, seeded per existing tenant (`sql/919`); `awcms_commerce_affiliates`, `awcms_commerce_affiliate_commissions`, plus `orders.affiliate_id`/`store_settings.affiliate_commission_rate` (`sql/921`); `awcms_commerce_whatsapp_messages`, `awcms_commerce_whatsapp_delivery_attempts`, plus `awcms_commerce_customer_otps.phone_normalized` (`sql/925`); `awcms_commerce_conversations`, `awcms_commerce_messages` (`sql/927`); `awcms_commerce_customer_accounts.marketing_consent_at`, `awcms_commerce_campaigns`, `awcms_commerce_campaign_recipients` (`sql/929`); `awcms_commerce_payment_gateway_sessions`, `awcms_commerce_payment_events`, `awcms_commerce_webhook_endpoints`, plus `orders.gateway_provider`/`orders.gateway_ref` (`sql/926`); `payment_events.outcome` widened with `amount_mismatch` (`sql/934`); `awcms_commerce_sales_daily`, `awcms_commerce_sales_by_product`, `awcms_commerce_sales_by_category` (`sql/933`, Issue #117 — derived reporting projections) |
| Permissions | `categories.{read,create,update,delete,restore}`, `products.{read,create,update,delete,restore}` (`sql/902`, `sql/906`); `{flash_sales,vouchers,sliders,testimonials,popups}.{read,create,update,delete}`, `settings.{read,update}` (`sql/911`); `orders.{read,update}`, `customers.{read,update}`, `reviews.{read,update,delete}` (`sql/914`, deliberately no create/delete for orders or customers — see "Customers, orders and reviews" below); `affiliates.{read,update}`, `affiliate_commissions.{read,update}` (`sql/922`, same no-create/delete reasoning); `whatsapp.read` (`sql/925`, diagnostics only); `conversations.{read,update}` (`sql/928`, same no-create/delete reasoning); `campaigns.{read,update,send}` (`sql/930` — `send` split from `update`, the one action that reaches a real inbox/phone); `webhook_endpoints.update` (`sql/926`, gates list/create/revoke alike) — 50 in all                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| API         | `/api/v1/commerce/{categories,products,flash-sales,vouchers,sliders,testimonials,popups,store-settings,orders,customers,reviews,affiliates,affiliates/{id},affiliate-commissions,affiliate-commissions/{id}/{approve,pay,void},whatsapp/messages}` (owner side); `/api/v1/commerce/storefront/{cart/quote,orders,reviews}` (anonymous side, `orders`/`reviews` also accept an OPTIONAL `customerBearer`, Issue #91); `/api/v1/commerce/storefront/account/{otp/request,otp/verify,me,logout}` (anonymous OTP + `customerBearer`, Issue #89; `otp/request`/`otp/verify` gain `via`/`phone`, Issue #108; `me` gains `marketingConsent`, Issue #114); `/api/v1/commerce/storefront/account/{addresses,addresses/{id},addresses/{id}/default,wishlist,wishlist/{productId},orders,orders/{orderCode},reviews,affiliate,affiliate/commissions,conversations,conversations/{id},conversations/{id}/messages}` (`customerBearer`, Issues #91/#92/#111); `/api/v1/commerce/{conversations,conversations/{id},conversations/{id}/messages}` (owner side, Issue #111); `/api/v1/commerce/{campaigns,campaigns/{id},campaigns/{id}/{preview,send,cancel}}` (owner side, Issue #114); `/api/v1/reports/commerce/{sales-daily,sales-by-product,sales-by-category}` (`reporting.dashboard.read`, Issue #117) (`openapi/modules/commerce.openapi.yaml`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Events      | `commerce.product.{created,updated,status_changed}`; `commerce.flash_sale.{started,ended}` (Issue #26, emitted by the tick job); `commerce.order.{created,paid,status_changed,cancelled,expired}`, `commerce.voucher.redeemed`, `commerce.review.published` (Issue #29)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Depends on  | `tenant_admin`, `identity_access`, `domain_event_runtime`, `media_library` (product images, sliders, testimonial avatars, the popup image and the store logo/favicon all resolve through `MediaLibraryPort`), `module_management` (the anonymous storefront tenant resolver checks the module is enabled for the tenant before answering), `profile_identity` (e-mail/phone masking), `email` (Issue #89 — the customer OTP channel's `email` adapter enqueues into `email`'s own outbox; Issue #108's WhatsApp dispatcher also reuses `email/domain/email-retry.ts`'s pure backoff function)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Jobs        | `commerce:flash-sales:tick` (`scripts/commerce-flash-sales-tick.ts`, every 5 minutes — persists each sale's derived status and fires the two flash-sale events); `commerce:orders:expire` (`scripts/commerce-orders-expire.ts`, every 5 minutes — expires unpaid orders past the store's configured window, restocks their lines, and fires `commerce.order.expired`); `commerce:whatsapp:dispatch`/`commerce:whatsapp:purge` (Issue #108 — the WhatsApp outbox's own drain/retention jobs); `commerce:loyalty:expire`/`commerce:loyalty:reconcile` (Issue #289 — hourly points expiry; daily read-only balance reconcile)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**A migration of this module is named `<number>_awcms_commerce_….sql`, and a new one takes the next number above every file in `sql/` ([ADR-0066](../../../../../docs/adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.md) in awcms-one).** The name says who owns a file: since AWCMS v11.0.0 the numbers of upstream and of this module interleave. `tests/migration-lineage.test.ts` holds both rules. The first sixteen migrations were numbered 153 through 168 and met upstream's own (issue #72, [ADR-0015](../../../../../docs/adr/0015-commerce-migrations-live-in-the-reserved-9xx-range.md)); they are `sql/901_awcms_commerce_schema.sql` through `sql/916_awcms_commerce_orders_expire_worker_write_grants.sql` now, and a database migrated before that rename runs `bun run db:commerce:renumber` once, before its next `bun run db:migrate` (`scripts/commerce-migrations-renumber.ts`).

## What Issue #23 adds, and what stays a later increment

Issue #4's slice took the catalog core (`categoryId`, `type`, `sku`, `name`,
`slug`, `description`, `digitalNote`, `price`, `discountPercent`, `stock`,
`status`, `label`, `labelColor`) and deferred the rest of the legacy
`products` table. Issue #23 lands every one of those deferred fields:

- **Tiered pricing & cost**: `priceLevel2/3/4` (nullable `numeric(14,2)`
  strings), `costPrice` (same shape, **admin-only** — see below).
- **Inventory & shipping**: `minPurchase` (`>= 1`), `weightGrams`, `allowDp`,
  `allowFreeShipping`.
- **Merchandising**: `isFeatured`, `isRecommended` — explicit flags that
  replace BjekMart's ad-hoc `featuredProducts`/`recommendedProducts`
  heuristics; `manualRating`/`manualSoldCount`, exposed on the DTO as
  `averageRating`/`soldCount` — Issue #29's real reviews and order line counts
  do not feed back into these two columns; they stay the merchant-entered
  seed values, and reconciling them against real activity is a later
  increment.
- **Insurance**: `withInsurance`, `insuranceRequired`, `insuranceFee`.
- **Promo banner**: `promoBannerShow` plus title/subtitle/badge/icon/color.
- **Size chart**: `sizeChartType` (`none`/`image`/`table`), `sizeChartMediaId`
  (required when `image`), `sizeChartDetails` (`jsonb`, required when
  `table`) — the cross-field rule lives in `domain/size-chart.ts`'s
  `reconcileSizeChart`, called from both the create validator (against
  already-defaulted values) and `updateProduct` (against the row MERGED with
  the patch), and mirrored as a coarse `CHECK` in `sql/904`.
  `sizeChartMediaId` is checked before the write — see "Images and variants"
  below.
- **Service intake form**: `serviceForm` (`jsonb`, `domain/service-form-validation.ts`)
  — an array of `{id, type, label, required, options}` field descriptors for
  a `type: "service"` product's booking form. Shape-validated, stored as-is;
  nothing renders it server-side.
- **Subscription / digital**: `subscriptionPeriod` (`day`/`week`/`month`/`year`,
  descriptively tied to `type: "subscription"` but not cross-validated —
  BjekMart's own column carries a value independent of `type`), `downloadLink`.
- **Variant attributes**: `variantAttributes` (`jsonb`,
  `domain/variant-attributes-validation.ts`) — the DECLARED set of attribute
  groups/options a merchant has defined (e.g. `[{name: "Size", options:
[{name: "M"}, {name: "L"}]}]`). Descriptive metadata, not a constraint
  enforced against actual variant rows.
- **Restore**: `restoredAt` on both tables — see "Restore" below.

**`costPrice` never reaches a public response.**
`application/product-directory.ts` keeps two mappers over the same row:
`toRecord` (the public `ProductRecord`/`CommerceProduct` DTO — no
`costPrice`) and `toAdminRecord` (`ProductAdminRecord`, `costPrice` included)
— used only by `src/pages/admin/commerce.astro`'s own fetch. The type system
makes the promise, not a convention every route has to remember.

## Money is `numeric(14,2)`, and crosses the wire as a string

Unchanged principle from Issue #4, now covering more columns: `price`,
`priceLevel2/3/4`, `costPrice`, `insuranceFee`, and the computed `finalPrice`
are all `numeric(14,2)`, never a float — `Bun.SQL` hands each back as a
STRING, and nothing in this module parses one to a `number`. `finalPrice`
(`price` after `discountPercent` off) is computed server-side in
`domain/price-calculation.ts`, entirely in integer CENTS via `BigInt` —
`"19.10"` at 10% becomes `"17.19"`, never `17.189999999999998`.
`discountPercent`, `stock`, `minPurchase`, `weightGrams`, and
`manualSoldCount` are plain `integer`: none is money, and all are exact in
floating point anyway.

## Two independent axes: `status` and soft delete

Unchanged from Issue #4. A product's lifecycle status (`draft` →
`active`/`archived`, `active` ⇄ `inactive`, either → `archived`, `archived` →
`draft` only — `domain/product-status.ts`'s `LEGAL_TRANSITIONS`) and whether
the row is soft-deleted (`deleted_at`) are deliberately separate. Pulling a
product from sale without losing it is `status = 'inactive'`; removing it
from the tenant's own catalog view is `deleted_at`. There is still no
dedicated status-transition endpoint — `status` travels through the same
`PATCH /api/v1/commerce/products/{id}` as every other field, checked by
`updateProduct` before any write.

## Hierarchy, and what re-parenting would cost

Unchanged: `parentId` is self-referencing and set only at creation
(`CreateCategoryInput`); `UpdateCategoryInput` does not carry it at all.
Moving a category to a new parent is therefore "delete and recreate", the
same limitation `office-directory.ts` accepts for `parentOfficeId`. A
category whose `parentId` names another tenant's row, an absent id, or a
soft-deleted one is rejected identically (400, `ParentCategoryNotFoundError`)
— the three causes stay indistinguishable on purpose (GHSA-r7cx-c4jh-cvvw's
shape). `products.categoryId` gets the same treatment and, unlike a
category's parent, IS re-assignable via update.

## Restore (Issue #23)

Both tables now carry a `restored_at timestamptz` column (categories' was not
in the issue's own column table, which only lists it for products — added
here for symmetry: the categories restore endpoint needs the same "when" fact,
and `awcms_offices` is this module's own precedent for both). Unlike offices,
neither table gained `deleted_by`/`delete_reason`/`restored_by` — this
module's tables carry no actor-stamp columns at all (Issue #4's original
choice, unchanged); WHO restored a row is the audit log's own
`actorTenantUserId`.

`POST /api/v1/commerce/{categories,products}/{id}/restore` follow
`office-directory.ts`'s shape: 404 when the id is not currently soft-deleted
(idempotent-safe — a repeat restore is a 404, never a duplicate), 409 when a
live row has since taken the same slug (categories, products) or sku
(products). `restore` is its OWN permission on both activity codes — unlike
`offices/[id]/restore.ts`'s reuse of `.update`, so a future policy can grant
one without the other; see `domain/commerce-permissions.ts`'s header.

## Domain events: products only, three of them — unchanged

Categories still publish none. Products still publish exactly the three
Issue #4 defined (`created`/`updated`/`status_changed`) — Issue #23 adds no
new event type, and image/variant CRUD does not publish events either (same
"a soft delete/sub-resource change is an audit-log fact, not a catalog
event" choice categories' own delete already made). A PATCH that touches
both ordinary fields and `status` still fires both events independently.

## A machine credential fills the catalog and nothing else

A write-class machine credential ([ADR-0092](../../../docs/adr/0092-machine-credentials-may-write.md)) may create and change products, variants, attribute values, images and categories. Those ten routes declare `machineWrite: { admit: "<reason>" }`. Every other `commerce` route whose guard is a `create` or an `update` declares `"refuse"` and answers `403`, even when the permission is in the credential's scope: sales, money, settings and permissions, but also the file behind a paid product and deleting an image or a variant. Catalog import stays out of reach, because its guard is the `import` action, which the core never gives a machine credential. Read-only credentials, such as the storefront build token, are not affected.

`tests/commerce-machine-write.test.ts` lists the open routes (owner decision of 23 December 2026, issue #647). Opening another one is a decision of its own.

## Purge jobs walk every tenant

`commerce:customer-auth:purge`, `commerce:shipping-rates:purge`, `commerce:whatsapp:purge` and `commerce:customer-push:maintenance` use `fetchRetentionTenants`: personal data of a suspended or inactive tenant ages past its window like any other. Dispatch, expiry and reconciliation jobs still walk active tenants only.

## A scheduled job goes on after a tenant that fails

Every scheduled job of this module serves all tenants in one run, through `iterateTenantsForJob` (`scripts/lib/commerce-tenant-loop.ts`, on the core's `iterateTenantsInBatches`). When the pass for one tenant throws, the others still get theirs: the log names the tenant with the redacted message, the summary counts it in `failedTenants`, and the process exits with 1. A new job uses the same function. `tests/integration/commerce-scheduled-jobs-failed-tenant.integration.test.ts` starts every job whose descriptor has a cron schedule and fails one of three tenants. The commands an operator starts by hand still stop at the first error.

## Uniqueness

`(tenant_id, slug)` stays unique per table among LIVE rows; products
additionally enforce `(tenant_id, sku)`. **New in Issue #23**: a variant's
`sku`, when set, must be unique against BOTH `awcms_commerce_products` AND
`awcms_commerce_product_variants` in the tenant — a single-table partial
unique index cannot express that cross-table rule, so
`application/product-variant-directory.ts`'s `checkVariantSkuAvailable` checks
both tables BEFORE every INSERT/UPDATE (load-bearing ordering, same rule as
every other pre-write existence check in this module), and the DB partial
unique index on `awcms_commerce_product_variants` itself remains the
same-table race-safety net. A collision surfaces as `409
VARIANT_SKU_ALREADY_EXISTS`.

## Savepoints for caught statement errors

**A statement whose error is caught inside a transaction runs in a savepoint.** A failing statement (a unique violation turned into a `409`, a trigger `23514` turned into a `400`, an order-code collision that retries with another candidate) aborts the PostgreSQL transaction it runs in; if the handler then returns normally the transaction commits, PostgreSQL answers that `COMMIT` with `ROLLBACK`, and every earlier write in the same transaction is gone. Bun 1.4.2 treated that silently as success (the handler reported success for writes that were lost); Bun 1.4.3 throws `ERR_POSTGRES_COMMIT_ROLLED_BACK`. `tx.savepoint(async (sp) => ...)` confines the abort to the statement: do the statement on `sp`, catch the `Bun.SQL.PostgresError` outside it, and the outer transaction stays usable (a function that does this takes `tx: Bun.TransactionSQL`; a helper called from inside a savepoint receives `sp as Bun.TransactionSQL`). A statement whose error always propagates out of the transaction callback needs no savepoint (the whole transaction rolls back by design). Upstream's `bun run db:transaction-swallow:check` refuses any other shape; a route catch that only maps an application error carries a `// tx-swallow-ok: <reason>` marker. `tests/integration/commerce-caught-error-savepoints.integration.test.ts` pins the behaviour.

## An `Idempotency-Key` is claimed before the work

**A flow behind an `Idempotency-Key` calls `claimIdempotencyKey` (`application/idempotency-claim.ts`) before its first write, never a plain `findIdempotencyRecord`.** The claim queues on the key and then reads the stored answer, so two identical requests that overlap run one after the other, and the second one replays the first. A plain lookup lets both do the work. **A staff route never answers `IdempotencyRaceLostError`**: an answer commits the transaction, and the loser's work with it. `withTenant` rolls back and replays instead. The storefront checkout runs on `withTenantOrThrow`, which rethrows the error, so its route runs the request once more. Two routes look the key up only, because they ask the payment provider while their transaction is open. `tests/commerce-idempotency-claim.test.ts` names them with the reasons and fails on a third; `tests/integration/commerce-idempotency-race.integration.test.ts` sends the requests at the same time.

## A screen keeps the key until the request has succeeded (Issue #699)

**A commerce screen sends a request that carries an `Idempotency-Key` through `commerceSend` (`lib/ui/commerce-send-client.ts`), never with a key it draws in a click handler.** As long as a request has not succeeded, every press sends the same body under the same key, so a press after a lost answer gets the first result back. A success ends that: two equal sales in a row are two sales. A refusal does not, because it can follow a lost answer. A changed request is another request with its own key.

The counter is stricter: it has one key per cart, so a cart that is changed after a lost answer is refused (`409 IDEMPOTENCY_CONFLICT`) instead of being sold twice. When a body holds a value taken from the clock, pass what the operator typed as `sameAs`; the quotation form does. The memory lasts as long as the page.

**More than two minutes after an unanswered request, the sender asks first.** On a page that stays open, the same words can mean a new action: a second cash-in of the same amount. Under the kept key the server would answer with the first result, and the screen would report something as saved that is not. The sender therefore opens `CommerceConfirmDialog` with "Send it again as a new request?". Yes sends it under a new key; no sends nothing and answers `NOT_SENT`. A page that sends without rendering that dialog fails the test below.

`tests/commerce-admin-request-keys.test.ts` lists the sources that set the header themselves, each with its reason, and fails on another one. `tests/e2e/admin-commerce-lost-answer.e2e.ts` loses the answer in a real browser and counts what was saved.

**When no answer came, the screen does not say that saving failed (Issue #706).** It says that the change may already be saved and that pressing again is safe. `commerceFailureText` picks that sentence, or "Nothing was sent" after Cancel on the question above, or else the screen's own; `commerceMutateAndReload` is `mutateAndReload` with that choice. Both sentences are data attributes of `CommerceConfirmDialog`. A request without a key keeps its own sentence, because a second press is not promised safe for it. `tests/commerce-admin-request-keys.test.ts` checks every handler that sends through the sender. The checkout of the counter and the front desk keep their own sentences; parking and resuming a sale at the counter show the two shared ones.

## Images and variants (Issue #23)

`awcms_commerce_product_images` (`media_object_id NOT NULL` — the row IS the
reference) and `awcms_commerce_product_variants` are owned by a product and
edited through it: `POST/PATCH/DELETE /api/v1/commerce/products/{id}/images`
(`+ /{imageId}`) and `.../variants` (`+ /{variantId}`), all gated on
`products.update` — sub-resources of editing a product, not a resource with
its own audience.

A product image's `mediaObjectId` IS checked for live/verified/same-tenant
existence before insert — `MediaLibraryPort.isMediaReferenceSafe`, the same
capability `blog_content` consumes, injected at the route (composition-root
pattern: the route imports `mediaLibraryPortAdapter` and hands it to
`application/`). `GET` responses (list/detail/by-slug)
resolve every image's `mediaObjectId` (and a variant's own optional
`imageMediaObjectId`) to a `publicUrl`/`imageUrl` in ONE batched
`resolveMediaReferences` call per response — never N+1 — via
`product-directory.ts`'s `attachProductRelations`.

A row that MAY name an image is checked by the same rule before the write
(Issue #722): a variant (`imageMediaObjectId`), a size chart
(`sizeChartMediaId`), a testimonial, a popup and the store settings (logo,
favicon, QRIS image). `assertStoreImageReference`
(`application/store-image-reference.ts`) throws, and the route answers
`400 VALIDATION_ERROR` with the field. It calls `isMediaReferenceSafeForTenant`,
the query behind the port, because it needs the registry row and nothing else.
An image that is already saved is not checked again, so a text can still be
edited after its image was deleted. Behind it stands the foreign key: since
`sql/1080` it names `tenant_id`, so the database refuses an image of another
tenant by itself. The store settings are one JSON document and have no key.

### What is still NOT checked

- **Keyset pagination stays scoped to `sort=newest`.** `?sort=price_asc`/
  `price_desc`/`name` return a single bounded page
  (`PRODUCT_LIST_LIMIT` = 100, `nextCursor: null`) rather than a keyset walk
  ordered by a second column — see `domain/product-sort.ts`'s header.
- **`price_level_n <= price` is not enforced** — BjekMart lets a distributor
  price exceed the retail price, so this module does not second-guess it.

## The marketing surface (Issue #26)

Six resource families, one per admin screen, all following the catalog's
conventions (RLS `FORCE`, soft delete via `deleted_at`, money as
`numeric(14,2)` strings, keyset-paginated owner lists, audit events on every
mutation) and each with a **public read model** — the endpoint
`apps/storefront` (in `ahliweb/awcms-one`) bakes its home page from, gated on
the family's `read` permission and returning only what a shopper may see:

| Family         | Owner routes                                                        | Public read model                    | What the read model hides                                                                  |
| -------------- | ------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| Flash sales    | `/flash-sales`, `/{id}`, `/{id}/products`, `/{id}/products/{rowId}` | `GET /flash-sales/active`            | draft and ended sales; `status` is DERIVED from the window (`domain/flash-sale-status.ts`) |
| Vouchers       | `/vouchers`, `/{id}`, `POST /vouchers/validate`                     | `GET /vouchers/public`               | non-public codes, inactive ones, exhausted quota — a private code still WORKS when typed   |
| Sliders        | `/sliders`, `/{id}`                                                 | `GET /sliders/active`                | inactive rows, rows outside their window; the media id becomes a resolved URL              |
| Testimonials   | `/testimonials`, `/{id}`                                            | `GET /testimonials/active`           | inactive rows                                                                              |
| Popup          | `/popups`, `/{id}`                                                  | `GET /popups/active` (one or `null`) | at most ONE active per tenant — a partial unique index (`sql/909`), not a convention       |
| Store settings | `GET`/`PUT`/`DELETE /store-settings`                                | `GET /store-settings/public`         | bank account numbers and holders, the QRIS media id, customer-level discount rules         |

**Voucher arithmetic is exact** (`domain/voucher-arithmetic.ts`): integer
cents, half-up, a percentage capped by `maxDiscount`, `free_shipping` a flag
rather than an amount; `POST /vouchers/validate` stays a READ. **A voucher pays
for the goods only** (owner's decision of 25 December 2026): the discount is
never more than the subtotal, so what is left of the voucher's value does not
pay for the shipping, the insurance or the tax. Redemption now
belongs to the order that uses the code (Issue #29): `application/cart-quote-service.ts`
and `application/order-directory.ts` both call the SAME `evaluateVoucher`
this section describes, and only order creation increments `used_count` -
after it has locked the voucher and looked at its quota once more (ADR-0072).
An order made since then stores the code only when the voucher applied, so its
code means that one use was counted, and a cancel gives that use back.
**Flash-sale status is derived**,
never trusted from the column: the editor sets `draft`/`scheduled` and
`commerce:flash-sales:tick` persists what `now()` implies, firing
`commerce.flash_sale.{started,ended}` on the transition and never twice.

**A change is checked together with the stored fields** (Issue #750,
`domain/record-change.ts`). A `PATCH` may send one end of a window alone, or
one of a voucher's type, value and cap; the result has to keep the rules of
creation, otherwise the answer is `400 VALIDATION_ERROR` and nothing is
stored. A voucher that already breaks them can still be switched off, because
a change that touches none of the three leaves them as they are. An ended
flash sale whose window is open again, or still to come, goes back to
`scheduled`, the state from which the tick job starts it.

**An edit form sends only what the person changed** (Issue #749,
`src/lib/ui/commerce-row-edit.ts`). Somebody else, or an order, may have
changed the other fields since the page was loaded, and a field cannot always
hold the whole stored value: a date-and-time field has no seconds, and a list
of choices may end before the stored one. The stored times of a flash sale
are shown on the clock of the browser, which is also how the browser reads
the field back.

**A change locks its record before it reads it**
(`application/record-lock.ts`). The update functions read the stored record,
fill in what the request leaves out and write all of it, so without the lock
the later of two changes at the same moment would bring back what the other
one had replaced. A new `update…` function that works this way calls
`lockRecordForChange` first; one that also writes a stock takes the lock of
the stock mode before it (`lockInventoryModeShared`), in the order of the
inventory jobs.

**Store settings are one versioned `jsonb` document per tenant**
(`domain/store-settings-validation.ts`, unknown keys rejected, `PUT` is a
full replace). `DELETE` is "reset to defaults": it stamps `deleted_at` rather
than removing the singleton (`sql/910`'s header), every reader then answers
with the defaults, and the next `PUT` clears the stamp — which is also what
lets the row answer the retention question with a real column instead of an
exemption. The public projection (`application/store-settings-directory.ts`'s
`toPublicRecord`) is the security boundary for the bank accounts: they exist
only on the owner `GET`, and the audit event for a change names the SECTIONS
that changed, never a value.

**Money on the wire is always two decimals.** `Bun.SQL` decodes a stored
`0.00` as `"0"` through a parameterised query and as `"0.00"` through a
simple one; every `toRecord` in this module now passes money through
`domain/price-calculation.ts`'s `normalizeMoney` so the contract does not
depend on which protocol served the row.

**What left the public product DTO in this issue:** `downloadLink` — a digital
product's paid asset, now on `ProductAdminRecord` beside `costPrice`. **What
joined it:** `sizeChartImageUrl`, resolved through the same media batch as
`images[]`. Issue #29 does not, in fact, deliver `downloadLink` through the
order path either — see "What Issue #29 does not do" below; it stays a gap
recorded for #31, not a silently-closed forward reference.

## Customers, orders and reviews (Issue #29)

A guest checkout: the shopper never creates an account, and a customer row
(`awcms_commerce_customers`, unique on `(tenant_id, phone)` among live rows)
is found-or-created the moment an order is placed. `domain/phone-normalisation.ts`
turns whatever the checkout form sent into E.164 or refuses it outright — the
phone number, not a session, is the credential the storefront uses for every
subsequent lookup, so a wrong number is treated as "not authenticated", not
"validation error" (`maskPhone` is what the admin UI and logs show instead of
the raw number).

**The public surface is entirely anonymous**, under
`/api/v1/commerce/storefront/{cart/quote,orders,reviews}`, tenant-resolved
from the request Origin/Host the same way `newsletter` and the marketing
public reads are (`application/public-commerce-tenant.ts` mirrors
`newsletter`'s `public-newsletter-tenant.ts` file for file) — never a caller
header, a neutral 404 for an unresolvable tenant or a disabled module, `Vary:
Origin`, the origin echoed back verbatim and never `*`, no credentials. Every
POST is rate-limited per IP and reads its body through `readJsonBody`, never
raw `request.json()`. An answer that a route builds in the `catch` around
`withPublicCommerceTenant` goes through `withPublicCommerceCors`: the handler
threw, so `corsHeaders` was never returned, and without them the browser
withholds the refusal from the page. An answer given before the shop is looked
up (`429`, `400`, `413`, the `404` for a phone number or link token that cannot
exist) takes `earlyRefusalHeaders` or comes from `refuseLargeBody`: it holds no
shop data, so the page that called may read it. The exception is a `POST` that
needs no preflight, which any site can send ([ADR-0007](../../../../../docs/adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md),
amendment for #695). After the lookup only `corsHeaders` are right.

- **`POST /storefront/cart/quote`** re-prices a cart from tenant-side product/
  variant/flash-sale/voucher state — never trusts a client-supplied price —
  via `domain/cart-quote.ts`'s `quoteCart`, called from
  `application/cart-quote-service.ts`. The arithmetic order is fixed:
  subtotal → voucher discount → shipping (zeroed by the voucher's
  `freeShipping` flag or by the store's free-shipping threshold, only when
  every line allows free shipping) → insurance (`max(minFee, subtotal ×
ratePercent)`, forced on when any line requires it) → tax (a percentage of
  `subtotal − discount`, never less than zero, in `flat` mode; the `tax` module's figure in `engine` mode, ADR-0039) → total. `previousUnitPrice` is always `null` and a
  `"price_changed"` line-diff is never emitted — there is no client-supplied
  expected price to diff against in this contract, a documented gap rather
  than an oversight (`domain/cart-quote.ts`'s header).
- **`POST /storefront/orders`** creates the order from the same quote inputs,
  inside one transaction: the cart quoted, every count it takes from locked
  and compared once more (`application/order-counts.ts`,
  [ADR-0072](../../../../../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md);
  one that no longer covers the order answers `409 CART_CHANGED`), customer
  found-or-created, address saved, stock and flash-sale quota decremented,
  the voucher's `used_count` incremented, `order_code` minted
  (`domain/order-code.ts`, `BJM-YYYYMMDD-XXXX`, excluding `0/O/1/I`), and `commerce.order.created` published. Idempotency is the
  SHARED store (`_shared/idempotency.ts`), not a bespoke column — keyed
  `(tenantId, "commerce.orders.create", idempotencyKey)` — so a retried
  submit replays the first response rather than creating a second order. Two
  identical submits that overlap queue on the key, and the second one replays
  the first.
- **`GET /storefront/orders/:orderCode`**, **`POST .../cancel`**, **`POST
.../payment-confirmations`**, **`POST /storefront/reviews`** all take
  `orderCode` + phone as the credential pair, checked against the order's own
  `customer_id` before anything is read or written.
- **Payment proof upload is a stub in this increment.** Both
  `.../payment-proof/upload-sessions` endpoints always answer `503
MEDIA_UNAVAILABLE` (`application/order-directory.ts`'s header explains why:
  no media-upload contract for an anonymous, unauthenticated caller exists
  yet in `media_library`) — a manual payment confirmation still works without
  a photo, and one that names a `proofMediaObjectId` is refused with `400`
  (Issue #722); only the buyer-uploaded-proof path is deferred, recorded for
  #31.
- **Order status is a small state machine** (`domain/order-status.ts`):
  `LEGAL_ORDER_STATUS_TRANSITIONS` plus `actorMayApplyOrderStatus` decide, per
  actor kind (customer vs. admin vs. system), which transition is legal —
  a customer may only cancel from a payable state, an admin drives the
  fulfilment states, and the system (the expiry job) may only expire an
  unpaid order past the store's configured window
  (`store-settings.orders.expiryHours`, default 24). Every transition appends
  an `awcms_commerce_order_events` row (append-only, no `deleted_at`) rather
  than only mutating the order's own `status` column, so the full history
  survives even once the order itself ages out under retention.
- **`commerce:orders:expire`** (`scripts/commerce-orders-expire.ts`, every 5
  minutes) lists orders past their expiry window and gives each a transaction
  of its own: status `expired`, lines restocked (including flash-sale quota),
  `commerce.order.expired` fired — the same restock path `cancelOrderByCustomer`
  uses, so "cancelled" and "expired" cannot diverge in what they give back.
  An order that ends with an error (`commerce.orders.expiry_failed` in the log),
  or whose restock the inventory ledger refuses, is left for the next run; the
  others still expire, and the run ends as failed. A run lets at
  most 500 orders of a tenant expire, the oldest first; an order that cannot
  expire does not count, so it does not hold up the later ones (ADR-0072 D6).
- **Reviews** are gated on having a COMPLETED order for that product: a guest
  cannot review a product they never bought. `POST /storefront/reviews`
  requires the credential pair above; the admin `reviews` screen moderates
  (publish/reject) and can hard-delete a review, the only hard-delete surface
  this module has (`reviews.delete`, revoke-only entitlement).
- **A guest customer cannot be honestly represented in `ADR-0094`'s
  subject-data vocabulary** — `SubjectDataColumn.references` names only
  staff-side identity concepts (`tenant_user`/`identity`/`profile`/
  `principal`), and a phone-only customer with no account is none of those.
  All eight new tables are declared `unreachableBySubject: true` in
  `module.ts`, the same shape `commerce.testimonials` already used for an
  anonymous submitter — a documented limitation of the vocabulary, not a
  privacy decision made in this module.

### What Issue #29 does not do

- **No digital-product delivery.** `downloadLink` (Issue #23) is still never
  returned by any order or storefront endpoint. Issues #267 and #268 added a
  private file per product instead: see "Access to purchased content" below.
- **No customer account, login, or order history across orders.** Every
  lookup is single-order, by `orderCode` + phone; there is no "my orders"
  list for a returning shopper in this increment.
- **`awcms_commerce_wishlists` ships its schema but no API route.** The
  issue's own words: "Wishlist stays client-side in this increment (no
  account) — no endpoint" — there is no customer identity yet to persist one
  against. The table exists so a later, account-bearing increment does not
  need its own migration.
- **No `orders.create`/`orders.delete`/`customers.create`/`customers.delete`
  admin permissions.** No admin route creates or hard-deletes an order or a
  customer by design — an order only ever comes from the storefront's own
  `POST /storefront/orders`, and a customer row only from the
  find-or-create that order creation does.
- **No formal `DATABASE_URL`-gated integration test suite** for order
  creation, the double-submit idempotency replay, the wrong-phone credential
  check, the expire-then-restock cycle, or cross-tenant RLS isolation on the
  new tables. All five were proven by hand against a real Postgres instance
  during this issue's own verification (see the PR's Verification section)
  rather than committed as `tests/integration/*.test.ts` files — a real gap
  in the test suite's durability, flagged here rather than left implicit.

## Admin screens: eight, full CRUD (Issues #23 and #26); three more (Issue #29)

`/admin/commerce` (`src/pages/admin/commerce.astro`) — filters
(`categoryId`/`status`/`q`/`featured`/`recommended`), a create form covering
every core field plus the common merchandising flags, per-row inline edit for
the core fields, an "Advanced fields (JSON)" editor for the long tail of
parity columns (tiered pricing, insurance, promo banner, size chart, service
form, subscription/digital, variant attributes — a deliberate compression:
thirty individual controls would dwarf the screen, and this keeps every field
genuinely editable without it), an images picker sourced from
`media_library`'s registry, a variants editor, status transition, soft
delete, and restore.

`/admin/commerce-categories` (new) — category CRUD: create with parent, inline
edit (name/slug — `parentId` is create-only, see "Hierarchy" above), soft
delete, restore.

Issue #26 adds `/admin/commerce-flash-sales`, `-vouchers`, `-sliders`,
`-testimonials`, `-popup` and `-settings`, each a list + create form + per-row
edit/delete against its owner routes (the settings screen is one form with a
"reset to defaults" action). Issue #29 adds `/admin/commerce-orders` (list +
filter by status, detail view, status transition, payment-confirmation
review), `-customers` (list, detail, edit), and `-reviews` (list, moderate,
delete) — no create form on any of the three, since none of their
permissions include `create`. All eleven screens are off
`scripts/admin-screen-coverage-ledger.ts`'s `NOT_YET_SCREENED` — every one of
the 39 declared permissions is claimed by one of them, and
`tests/admin-commerce-marketing-page-contract.test.ts` /
`tests/admin-commerce-page-contract.test.ts` hold the new screens to the same
properties the earlier ones satisfy.

### Admin UI: shared primitives (issue #171; commerce admin v2, epic #249)

Every screen above composes on `apps/cms/src/styles/admin.css`'s shared
primitives (`.admin-stat-card`, `.admin-status-pill`, `.admin-segmented`,
`.admin-bulk-bar`, `.admin-two-pane`, `.admin-toggle`, `.admin-timeline`)
rather than page-specific markup — see
`.claude/skills/awcms-one-commerce/SKILL.md`'s own primitive table for the
full list and when to use each. A second wave (epic #249) added four MORE
shared, commerce-owned components under `src/components/`/`src/lib/ui/`,
each with its own header docblock:

- `CommerceConfirmDialog.astro` + `commerce-confirm-dialog-client.ts` — the
  one accessible confirm dialog every commerce screen's destructive/
  pausable action uses instead of `window.confirm`, including an optional
  note field (consumed by the order-status change, issue #246).
- `commerce-admin-labels.ts` — `createCommerceLabels(t)`/`commerceLabel()`,
  the one translated label map for every commerce enum an admin screen
  renders, plus its tone-map constants.
- `CommerceSettingsSaveBar.astro` + `commerce-settings-save-bar-client.ts` —
  an always-rendered, no-JS-required save/reset bar for a settings form.
- `commerce-products-bulk-client.ts` — the products list's bulk-selection
  bar (issue #247), looping over the existing per-item endpoints rather than
  a new bulk API.

See awcms-one's own ["Commerce admin v2" section of its CMS authoring
guide](../../../../../docs/cms.md) for what each adopting screen now does,
and its [UI/UX design document](../../../../../docs/ui-ux.md) for the
design rationale and the deliberately-not-ported list (ReasonPanel, row
action menus, a separate trash route, bulk order-status transitions,
toasts) — both are awcms-one's own root documentation, outside this
module's tree.

## Customer accounts & affiliates (epic #32 — ADR-0016)

`openapi/modules/commerce.openapi.yaml` documents the full
`/api/v1/commerce/storefront/account/*` surface (OTP login/registration,
profile, saved addresses, wishlist, order history, reviews, affiliate
enrolment) plus the staff-side `/api/v1/commerce/affiliates*` routes — every
one of them implemented, landed across three waves (C2 auth issue #89, C3
resources issue #91, C4 affiliates issue #92), and `ROUTE_PARITY_EXEMPTIONS`
(`scripts/api-spec-check.ts`) is now EMPTY — every path #86 documented ahead
of its handler has one. The four architectural decisions behind the shape —
identity stays a `commerce` row never linked to `awcms_principals`, e-mail
OTP now with WhatsApp landed as a second login channel (Issue #108, contract
#106/ADR-0017 D5 — see below), an opaque `customerBearer` session
token kept in `localStorage`, and the guest-row binding rule at registration
— plus the affiliate program's own design (D5) are recorded in
[ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)
in awcms-one.

### Auth (Issue #89, wave 2 — C2)

**Application layer** (`application/customer-auth.ts`): `requestCustomerOtp`
validates `{email, purpose, name?, phone?}` — `purpose: "register"` runs the
FULL registration validator (`domain/customer-account-validation.ts`) before
issuing anything, so a malformed name/phone answers `400` before an e-mail is
ever sent — then always issues a code and always asks the
`CustomerOtpChannel` port to deliver it, so a request answers the same
`200 {sent:true, expiresInSeconds}` whatever happened (D2's
anti-enumeration rule; an unresolved tenant pays the same latency via
`padUnresolvedCommerceTenantLatency`). `verifyCustomerOtp` collapses EVERY
`consumeOtp` failure reason (wrong/expired/consumed/exhausted) into one
`401 OTP_INVALID`; a `purpose: "login"` with no matching account answers
`404 ACCOUNT_NOT_FOUND` (an accepted, documented exception — the mailbox
owner already received the code); `purpose: "register"` checks the phone
against every EXISTING account (`findAccountByPhone`) before calling the
already-shipped (#87) `createAccountForCustomer`, answering
`409 PHONE_ALREADY_REGISTERED` on a conflict. A blocked account can never
verify into a session (`403 ACCOUNT_BLOCKED`) but CAN still log out — see
`application/customer-session-auth.ts`'s own header for why those two are
deliberately different.

**Delivery** (`domain/customer-otp-channel.ts` + `application/
customer-otp-channel-adapters.ts`): a `CustomerOtpChannel` port with an
`email` adapter (enqueues into `email`'s outbox, inside the SAME transaction
as the OTP row, under a new derived category `derived.commerce_customer_otp`
— see the awcms-one root's cms.md deployment doc) and a `log` adapter
(writes a structured log line INCLUDING the code — the one place in this
codebase that does — selected whenever `EMAIL_PROVIDER=log` or
`EMAIL_ENABLED` is not `"true"`, so dev/CI work without mail credentials).
`commerce` gained a dependency on `email` for this (see `module.ts`), the
same way `newsletter` already depends on it for its own confirmation mail.

**Registration in the `email:dispatch` process (Issue #311, ADR-0164).** The three `derived.commerce_*` e-mail categories (`customer_otp`, `conversation_reply`, `campaign`) are declared in the module descriptor (`emailTemplateCategories`, built from the dependency-free list in `domain/email-template-categories.ts`), and `email` resolves their allow-lists from the installed descriptors in every process that installs the extension-point source: the web entry and each dispatcher script, including `scripts/email-dispatch.ts` and `scripts/commerce-campaigns-dispatch.ts`. No upstream-owned file imports a commerce file for its side effect any more (that divergence of `email-dispatch.ts` retired). Only the campaign category is `workerInsert`: the campaign dispatcher enqueues it as `awcms_worker`, so `sql/1064` seeds its row of `awcms_email_worker_categories` (and restores the table-driven guard that `sql/1033` had overwritten with a hard-coded body; see the root `AGENTS.md`). Add every new `derived.commerce_*` category to the list in that file only; `tests/commerce-email-categories-dispatch.test.ts` checks it from a fresh process.

**Sessions** (`application/customer-session-auth.ts`): `requireCustomerSession`
parses `Authorization: Bearer cs_…`, looks up a live row in
`awcms_commerce_customer_sessions` (`findSessionByTokenHash`), and slides its
TTL (`touchSession`, at most once per 5 minutes) — a fifth, independent
session namespace from `awcms_sessions` (see `domain/
customer-session-token.ts`), so `identity:session-readers:check` has nothing
to say about it.

**Audit** (masked e-mail/phone only, never a code/token): `commerce.customer.
otp_requested`, `otp_verified`, `login_failed` (every verify failure,
whatever the reason — the reason lives only in `attributes.reason`),
`account_registered`, `logout`.

### Resources (Issue #91, wave 3 — C3)

Six more `/api/v1/commerce/storefront/account/*` paths land: `addresses`
(`GET`/`POST`), `addresses/{id}` (`PATCH`/`DELETE`),
`addresses/{id}/default` (`POST`), `wishlist` (`GET`/`PUT`),
`wishlist/{productId}` (`DELETE`), `orders` (`GET`, keyset), `orders/
{orderCode}` (`GET`), and `reviews` (`GET`) — every one removed from
`ROUTE_PARITY_EXEMPTIONS` accordingly.

**Addresses** (`application/customer-account-resources.ts`,
`domain/address-validation.ts`'s `validateAccountAddressInput`): the same
shipping-address shape order creation validates, PLUS a required `label`
and a required (not optional) `postalCode` — a SAVED address always carries
both, unlike a one-off order snapshot. Max 10 live addresses per account
(`409 ADDRESS_LIMIT_REACHED`); the FIRST address ever saved becomes the
default automatically; deleting the default promotes the
most-recently-created remaining one. Exactly one default per customer is
enforced by the DATABASE, not merely trusted to this application code —
`sql/920`'s partial unique index on `(tenant_id, customer_id) WHERE
is_default AND deleted_at IS NULL` (any duplicate the guest-checkout era
may have left is demoted to a single survivor by that same migration,
before the index is created).

**Wishlist** (same file): `PUT` union-merges `{productIds}` into whatever
the account already has, max 200 live rows, and returns the merged,
authoritative list; an id that is not a live product IN THIS TENANT is
silently skipped (never a `400`) — the `awcms-one-commerce` skill's own
"a bare FK cannot isolate by tenant" guard, checked here in the application
layer inside the same RLS-scoped transaction. `GET` shows published
(`status = 'active'`), non-deleted products only — a product moderated back
out of that status, or soft-deleted, simply stops appearing; the wishlist
row itself is untouched. `DELETE /wishlist/{productId}` soft-deletes and is
idempotent (always `204`, even for a product never wishlisted or a
malformed id).

**Orders** (`application/order-directory.ts`'s `listOrdersForAccount`/
`fetchOrderForAccount`): keyset-paginated (`cursor`, `limit` ≤ 50, default
20), newest first, `created_at >= account.historyFrom` (ADR-0016 D4)
enforced INSIDE the query — never merely in the route. `GET /orders/
{orderCode}` needs no phone (the bearer already proves ownership); ownership
and `historyFrom` are BOTH checked inside that same query, so an unknown
code, another account's order, and one that predates `historyFrom` all
answer the identical neutral `404`. Both reuse `toPublicOrderRecord` per
row — the SAME shape `GET .../orders/{code}?phone=` returns, per the
contract's own "same list item shape as the tracking endpoint minus nothing
sensitive".

**Reviews** (`application/review-directory.ts`'s `listReviewsForAccount`):
every review this account itself submitted, any moderation status, with the
product name and order code inlined.

**The two existing anonymous routes now accept an OPTIONAL bearer** —
`POST /storefront/orders` and `POST /storefront/reviews`. Present and valid:
the order/review's customer is the account's OWN customer row
(`createOrderFromCart`'s/`createReview`'s `accountCustomerId`), never a
`findOrCreateCustomerByPhone`/phone-matched lookup — the typed phone is
still validated for shape and is still the per-phone rate limit's key.
Present but invalid/expired: `401 UNAUTHENTICATED`, explicit — the
storefront re-reads its own session right before submit and needs to be
told plainly. Absent entirely: unchanged guest path. `POST .../orders` also
accepts `affiliateCode` in the body — shape-validated (a string, at most 50
characters) and, since Issue #92, resolved against
`awcms_commerce_affiliates.code` (see the next section).

**Data lifecycle / subject data**: `commerce.customer_addresses` and
`commerce.wishlists` (`module.ts`'s `subjectData` array) stay
`unreachableBySubject: true` — this registry's subject vocabulary is
`tenant_user_id`/`identity_id`/`profile_id`/`principal_id`, and a customer
account (ADR-0016 D1) deliberately carries none of those — but their
rationale now records that Issue #91 gives the account holder a genuine
SELF-SERVICE path to their own rows (the bearer-secured routes above),
where before this issue there was none.

### Affiliates (Issue #92, wave 4 — C4)

The last two contract-only paths land: `account/affiliate` (`GET`/`POST`)
and `account/affiliate/commissions` (`GET`, keyset) — both removed from
`ROUTE_PARITY_EXEMPTIONS`, which is now EMPTY (every path #86 documented
ahead of its handler now has one). Plus the owner side:
`/api/v1/commerce/affiliates(/{id})` and
`/api/v1/commerce/affiliate-commissions(/{id}/{approve,pay,void})`, gated on
the new `affiliates.{read,update}`/`affiliate_commissions.{read,update}`
permissions (`sql/922`).

**Schema** (`sql/921`): `awcms_commerce_affiliates` — one row per enrolled
customer, `code` (`domain/affiliate-code.ts`: 8 chars, CSPRNG, the
unambiguous alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` — no `I`/`O`/`0`/`1`),
`commission_rate` (a SNAPSHOT copied from
`store_settings.affiliate_commission_rate` at enrolment time, never
re-derived afterwards), `status` (`active`/`suspended`).
`awcms_commerce_affiliate_commissions` — one row per order that ever earned
a commission (`order_id` unique, forever), `base_amount`/`rate`/`amount`
snapshots, `status` (`pending → approved/void → paid`). Plus
`awcms_commerce_orders.affiliate_id` (nullable FK, set once at
order-creation time) and `awcms_commerce_store_settings.
affiliate_commission_rate` (nullable `numeric(5,2)`, a real column outside
the settings jsonb blob — `null` means the program is OFF).

**Domain** (`domain/affiliate-commission.ts`, pure): `computeCommissionBase`
(`subtotal − discount − voucher_discount`, floored at zero, integer-cent
`BigInt` arithmetic via `price-calculation.ts`'s `toCents`/`fromCents` —
ADR-0003, never a float) and `computeCommissionAmount` (`base × rate / 100`,
rounded to the cent). `shouldEarnCommission({affiliateCustomerId,
orderCustomerId, affiliateStatus})` is `false` on self-referral OR a
suspended affiliate — evaluated TWICE: `application/affiliate-directory.ts`'s
`resolveAffiliateForOrder` only links an `active` code to a NEW order (an
unknown/suspended code resolves to `null`, never a validation error — a bad
referral must never fail a checkout); `shouldEarnCommission` re-checks both
conditions again, using the affiliate's CURRENT status, the moment the order
reaches `completed` — a code valid at checkout may belong to an affiliate
suspended before the order completes.

**Application** (`application/affiliate-directory.ts`): `enrolAffiliate` is
idempotent (an already-enrolled customer gets their existing row back, never
a second one) and throws `AffiliateProgramDisabledError` (`409
AFFILIATE_PROGRAM_DISABLED`) when `store_settings.affiliate_commission_rate`
is `null`. `fetchAccountAffiliate` returns `stats: {referredOrders,
pendingAmount, approvedAmount, paidAmount}`, computed live from
`awcms_commerce_orders`/`_affiliate_commissions`, never cached. The ONE place
a commission is created is `order-directory.ts`'s `transitionOrderStatus`,
on the transition to `completed` — calling
`recordAffiliateCommissionOnOrderCompleted` in the SAME transaction as the
status change; a `cancelled` transition calls `voidAffiliateCommissionForOrder`
(a defensive hook: `completed` has no outgoing edge in the current
`domain/order-status.ts` graph, so this cannot fire today, but reuses the
same enforcement the moment a future refund/cancel-after-completion path is
added, rather than growing a second one). Owner-side commission moderation
is a small state machine (`pending → approved → paid`, `pending|approved →
void`, anything else `409 INVALID_TRANSITION`-shaped), each transition
requiring an `Idempotency-Key` (skill `awcms-idempotency`) and its own audit
event.

**Public exposure**: `GET .../store-settings/public` exposes
`affiliateProgramEnabled: boolean` ONLY — the rate itself never crosses into
that shape, the same masking discipline `payment.manualBank`/`manualQris`
already apply to bank details. The owner-only `GET /api/v1/commerce/
store-settings` and its `PUT` DO carry `affiliateCommissionRate` (validated
0–100, two decimals, nullable) — stored in its own column, not the jsonb
`settings` blob (see `sql/921`'s header for why).

**Admin screen**: `/admin/commerce-affiliates` — an affiliates table
(code, customer, rate with an inline edit control, status,
suspend/activate) and a commissions table (affiliate, order, amount,
status, filterable by status, approve/pay/void buttons), i18n `en`+`id`.
`/admin/commerce-settings` gains the commission-rate field.

## External providers — every D1–D10 decision now implemented (epic #33 wave 0 contract — ADR-0017, issue #106)

`openapi/modules/commerce.openapi.yaml` documented the whole increment-5
external-providers surface AHEAD OF ANY HANDLER (issue #106); every path
it named now has one. **D4 (courier rates), D5 (WhatsApp), D6 (POS, issue
#116), D7 (sales reports), D8 (the inbox), D9 (consent-gated campaigns),
D10 (BjekMart Features flags + tiered pricing at quote, issue #118), and
the FULL payment gateway (D2/D3 — session creation, webhook-endpoint
tokens, webhook intake, reconcile) are IMPLEMENTED, not contract-only; see
their own sections below.** Every one of
D1–D10's ten decisions — why a port lives inside `commerce` rather than
`integration_hub`, why a webhook's tenant is resolved from an opaque
token rather than its payload, why the gateway flow is a redirect rather
than an embed, and so on — is recorded in
[ADR-0017](../../../../../docs/adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md)
in awcms-one.

`ROUTE_PARITY_EXEMPTIONS` (`scripts/api-spec-check.ts`) is EMPTY again —
the discipline #86/ADR-0016 already proved for accounts, and what
awcms-one's `AGENTS.md` requires before the epic closes. Courier rates',
WhatsApp's, the inbox's, campaigns', the sales reports', the full payment
gateway's (session half AND webhook intake/reconcile) and finally POS's own
exemption entries were each removed by the child that landed the handler
(#107, #108, #111, #114, #117, #110, #113, #116) — D10 (#118) never added
one at all: every path it touches (`store-settings/public`, `cart/quote`,
`orders`) already existed, and its one new write surface (the "Features"
section) reuses `module_management`'s own generic, already-documented
`PATCH /api/v1/tenant/modules/{moduleKey}/settings`. The RajaOngkir env vars
(`COMMERCE_SHIPPING_RATE_PROVIDER`, `COMMERCE_RAJAONGKIR_API_KEY`, …), the
WhatsApp env vars (`COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_FONNTE_TOKEN`,
`COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, …), and the
payment-gateway env vars (`COMMERCE_PAYMENT_GATEWAY`,
`COMMERCE_MIDTRANS_SERVER_KEY`, `COMMERCE_MIDTRANS_IS_PRODUCTION`, …) ARE
already read/declared/checked, and documented in the
[awcms-one deployment guide](../../../../../docs/deployment.md) — see
the "Courier rates"/"WhatsApp outbox"/"Payment gateway" sections below.

## Courier rates: RajaOngkir, cached (Issue #107, contract #106 D4)

`ShippingRateProvider` (`domain/shipping-rate-provider.ts`) is a port —
`searchDestination(query)`, `getRates({originId, destinationId,
weightGrams, couriers})` — modelled on `email`'s provider contract:
`infrastructure/rajaongkir-provider.ts` (Komerce API v2, `withTimeout` +
`getProviderCircuitBreaker("commerce-rajaongkir")`) and
`infrastructure/log-shipping-rate-provider.ts` (deterministic fixtures)
both implement it, resolved by `infrastructure/shipping-rate-provider-
resolver.ts` from `COMMERCE_SHIPPING_RATE_PROVIDER`.

**Caching** (`sql/924`, `application/shipping-rate-directory.ts`):
`awcms_commerce_courier_destinations` maps a tenant's own
`idn_admin_regions` district code to the provider's own destination id
(resolved once by a name search, no TTL); `awcms_commerce_shipping_rates`
caches a rate per `(tenant, provider, origin, destination, weight bucket,
courier, service)`, TTL 6 hours, purged hourly by
`commerce:shipping-rates:purge`. `domain/weight-bucket.ts`'s
`computeWeightBucketGrams` rounds a cart's total weight up to the next
100 g, floored at 1000 g (RajaOngkir's own minimum billable weight).

**The provider is never called inside a DB transaction** (ADR-0006/0010):
`getCourierRates`/`resolveDestination` read the cache in one short
transaction, call the provider with none open at all, then write back in a
second short transaction (`ON CONFLICT ... DO UPDATE` — a concurrent miss
just means the last writer wins).

**Quote**: `POST .../cart/quote` accepts an optional `destination:
{districtCode}`; with `shipping.courier.enabled`, a configured provider,
and a destination, `shippingOptions[]`'s courier entries are live per-
service rates (`{method:"courier", serviceId:"jne:REG", name, cost, etd,
available:true}`); otherwise a single `available:false` placeholder with a
`note`. **Order creation** validates a `{method:"courier", serviceId}`
selection against a non-expired cached rate keyed off the delivery
address's own `districtCode` — never a second live provider call inside
`createOrderFromCart`'s write transaction; a stale/unknown selection
answers the same `409 CART_CHANGED` every other mismatch does.

**Settings**: `shipping.courier = {enabled, originDestinationId,
couriers[]}` (owner, `PUT /store-settings`) is the on/off switch, this
tenant's own RajaOngkir origin, and which courier codes to quote.
`GET /api/v1/commerce/shipping/destinations?search=` (owner-only,
`settings.update`) backs the admin origin picker. The public
`shipping.courierEnabled` is derived — `true` only when `courier.enabled`
AND a provider is configured, never a raw copy of the stored flag.

## WhatsApp outbox & OTP — IMPLEMENTED (Issue #108, epic #33 — contract #106/ADR-0017 D5)

A second provider outbox, modelled on `email` exactly (ADR-0017 D1 — every
external provider is a port + adapters inside `commerce`): own table(s), a
dispatcher job, `log` adapter for dev/CI, provider calls never inside a DB
transaction.

**Schema** (`sql/925`): `awcms_commerce_whatsapp_messages` (`queued ->
sending -> sent|failed`, `attempts`/`next_attempt_at` claim lease —
identical shape to `awcms_email_messages`) and
`awcms_commerce_whatsapp_delivery_attempts` (per-attempt ledger, `UNIQUE
(message_id, attempt_no)`). `to_phone` is kept in the clear — same
reasoning `sql/913`'s header gives for `customers.phone`: a provider adapter
cannot deliver a message knowing only a hash — alongside `to_phone_hash`/
`to_phone_masked`. `sql/925` also adds a nullable `phone_normalized` column
to `awcms_commerce_customer_otps`, relaxing `email_normalized`'s own `NOT
NULL` to a `CHECK` that at least one identifier is present.

**Domain**: `domain/whatsapp-provider.ts` (the `WhatsappProvider` port —
`send`/`healthCheck`, mirrors `email-provider-contract.ts`), `domain/
whatsapp-templates.ts` (a MODULE-LOCAL, in-code template registry —
`commerce.customer_otp`/`commerce.order_paid`/`commerce.campaign`, `{{var}}`
rendering with a per-template variable allowlist; only `commerce.
customer_otp` is wired to a caller in this issue — deliberately NOT the
`email` module's DB-backed, per-tenant-editable templates, since a WhatsApp
template is also subject to the provider's own approval process, e.g. Meta's
`COMMERCE_META_WA_OTP_TEMPLATE`).

**Infrastructure** (`infrastructure/`): `fonnte-provider.ts` (`POST
{baseUrl}/send`, `Authorization: <token>` header, form `target`/`message`,
JSON `{status, reason?, id?}`), `meta-whatsapp-provider.ts` (Graph API `POST
/{phoneNumberId}/messages`, `Bearer` token, a TEMPLATE message for OTP —
`{{1}}` filled with the code, template name from
`COMMERCE_META_WA_OTP_TEMPLATE` — or a free TEXT message otherwise),
`log-whatsapp-provider.ts` (structured log line, the ONE place that logs an
OTP code in the clear), and `whatsapp-provider-resolver.ts` (`COMMERCE_
WHATSAPP_PROVIDER=fonnte|meta|log`, degrading to a clean failed-result
provider on misconfiguration rather than throwing).

**Application**: `whatsapp-enqueue.ts` (`enqueueWhatsappMessage(tx, …)` —
inside the CALLER's own transaction, same as `email`'s direct-address
enqueue), `whatsapp-dispatch.ts` (`dispatchWhatsappQueue`, claim/send/
finalize, lease, circuit breaker, backoff — `bun run
commerce:whatsapp:dispatch`, `1-59/2 * * * *`), `whatsapp-queue-purge.ts`
(terminal-row retention — `bun run commerce:whatsapp:purge`, `7-59/15 * * * *`),
`whatsapp-message-directory.ts` (keyset-paginated diagnostics read).
`COMMERCE_WHATSAPP_ENABLED=true` gates claiming, exactly like
`EMAIL_ENABLED` gates the email dispatcher.

**OTP as a third `CustomerOtpChannel`** (`application/
whatsapp-otp-channel-adapter.ts`): `createWhatsappCustomerOtpChannel`
enqueues into the outbox inside the SAME transaction as the OTP row;
`createLogWhatsappCustomerOtpChannel` logs the code instead (dev/CI).
`resolveWhatsappCustomerOtpChannel`/`isWhatsappOtpChannelAvailable` share
ONE gate, `COMMERCE_WHATSAPP_ENABLED === "true"` — the same condition
`dispatchWhatsappQueue` uses to decide whether to claim anything at all.

**A per-tenant mode: `legacy` or `upstream` (Issue #392, ADR-0133 section 6
phase 2, [ADR-0047](../../../../../docs/adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md)).**
`whatsapp-enqueue.ts` is now a router with the same signature: it reads
`awcms_commerce_store_settings.whatsapp_mode` (`sql/1027`, default `legacy`;
`application/whatsapp-mode.ts`, read under a shared advisory lock) and calls
`whatsapp-enqueue-legacy.ts` (the function exactly as it was) or
`whatsapp-upstream-enqueue.ts` (`WhatsappDeliveryPort.enqueue` in the
caller's transaction, into the `whatsapp_delivery` queue). No dual write, no
row copying. `domain/whatsapp-upstream-templates.ts` holds the four
`commerce.*` templates, which the module descriptor declares
(`whatsappTemplates`, ADR-0164) so `whatsapp_delivery` resolves them in every
process that installs the extension-point source, the upstream dispatcher
included (OTP `security` with an expiry; order paid and documents
`transactional`; campaigns `marketing`). In `upstream` mode a refusal comes back as `enqueued: false` with a
reason, channel availability asks `WHATSAPP_ENABLED` instead of
`COMMERCE_WHATSAPP_ENABLED`, and the document-delivery history reads the
queue back by correlation id. The dispatcher, purge and admin screens above
stay for legacy rows.
`tests/commerce-whatsapp-upstream-boundary.test.ts` fails if a file on the
upstream path names a legacy table, provider or dispatcher.

**The guarded flip (Issue #393, ADR-0047 "Cutover").**
`application/whatsapp-mode-flip.ts` is the ONE writer of `whatsapp_mode`:
`flipWhatsappMode(tx, tenantId, actor, target, { reason, expected?,
acknowledgeWarnings?, dryRun? })`, called by both `bun run
commerce:whatsapp:cutover` (`scripts/commerce-whatsapp-cutover.ts`; `--status`,
`--to`, `--reason`, `--dry-run`, `--ack-warnings`) and `GET` / `POST
/api/v1/commerce/whatsapp/mode` (`commerce.whatsapp_mode.read` / `.manage`,
`sql/1028`; a real flip needs a step-up and an `Idempotency-Key`). Under the
exclusive mode lock it refuses (`409`) while the queue being LEFT holds a
non-terminal row (legacy: `queued`, `sending`; upstream, for the reverse flip:
also `retry_wait`, counted through `whatsapp_delivery`'s own
`summarizeWhatsappQueue`), while the queue being ENTERED cannot send (its flag
is off, the `whatsapp_delivery` module is off for the tenant, no recipient-hash
key ring, no provider) and, for a flip into `upstream`, until the ADR-0047
known gaps are acknowledged. A refusal writes only the audit event of the
refused attempt; a flip writes the mode and one audit event; a dry run writes
nothing. Every attempt returns an evidence record (queue counts per status,
oldest age, blockers, warnings, audit event id). The rule itself is the pure
`domain/whatsapp-cutover.ts`.

Issue #449 (ADR-0047 D16/D17): a rollback counts only COMMERCE's own non-terminal
rows in the shared upstream queue (read through `whatsapp_delivery`'s paged
operator read; other modules' rows are reported in `queues.upstreamScope` and
never block; a status over one page counts its remainder as commerce's), and has
an audited override, `force` / `--force` (rollback only; the CLI also needs
`--operator`): it bypasses the drain check and nothing else, writes
`whatsapp_mode.flip_forced` with the number bypassed, and leaves those rows to
the upstream dispatcher. Both the status and the evidence carry
`channelEnvironmentNotice`: the channel facts are read from the process that
answered (the web server for the API), not from the dispatchers that send.

`POST .../account/otp/request` accepts `via?: "email"|"whatsapp"` (default
`email`). `via: "whatsapp"` requires `phone` (E.164 via `domain/
phone-normalisation.ts`), only ever supports `purpose: "login"` (a `register`
combination is a `400 VALIDATION_ERROR` — registration stays e-mail OTP
only, ADR-0016 D2's WhatsApp follow-up landed narrower than that ADR's own
"a customer never needs an e-mail" framing), and answers `409
CHANNEL_UNAVAILABLE` — checked and answered BEFORE an OTP row is ever
issued — when the channel is disabled/unconfigured (a configuration fact,
not a new enumeration oracle: independent of whether the phone supplied has
an account). `POST .../account/otp/verify` accepts `phone` as an
alternative to `email` (mutually exclusive; `identifierColumn` picks
`phone_normalized` over `email_normalized` in `customer-account-store.ts`'s
`issueOtp`/`consumeOtp`), and resolves the account via `findAccountByPhone`
rather than `findAccountByEmail` — "login by phone" means the account whose
CUSTOMER row carries that phone.

**Registration and login are safe against double submit (Issue #513, ADR-0016).**
Server correctness never depends on the storefront's own single-flight guard.

- `consumeOtp` is one `UPDATE ... WHERE ... AND consumed_at IS NULL RETURNING`:
  the `target` CTE is read from the statement's snapshot and is not re-run
  after a row-lock wait, so without that predicate a verify that started
  before the first one committed also "matched" the already-consumed row (two
  sessions from one code - reproduced by
  `apps/cms/tests/integration/commerce-customer-register-idempotency.integration.test.ts`).
  Now the second of two concurrent verifies is `401 OTP_INVALID`.
- Registrations are serialised per e-mail and per phone with
  `pg_advisory_xact_lock` (`acquireCustomerAuthLock`, always e-mail then phone,
  so no cycle). The loser finds the winner's committed account: the same
  e-mail is a login (never `PHONE_ALREADY_REGISTERED`), a phone that belongs
  to another e-mail's account is the real `409`. `createAccountForCustomer`
  also runs its INSERT in a savepoint and throws the typed
  `CustomerAccountUniqueViolationError` on a lost unique race, which
  `verifyCustomerOtp` resolves the same way (never a `500`).
- `POST .../account/otp/verify` takes an OPTIONAL `Idempotency-Key`
  (`[A-Za-z0-9_-]{16,128}`, else `400 IDEMPOTENCY_KEY_INVALID`). Records live
  in the shared `awcms_idempotency_keys` (scope `commerce.customer_otp_verify`,
  anonymous actor): `(tenant, HMAC of the key, HMAC digest of
purpose+identifier+code, {outcome:"session_issued", accountId})` - never the
  raw key, the code, a session token, an e-mail or a phone. Same key + same
  request within 10 minutes (`OTP_VERIFY_IDEMPOTENCY_TTL_SECONDS`, never longer
  than the code's own life) answers `200` with `data.replayed: true` and a
  FRESH session for the same account (a blocked account stays `403`); another
  request under the key is `409 IDEMPOTENCY_CONFLICT`; a record past the
  window is ignored. Only successes are recorded. Requests carrying one key
  are serialised by an advisory lock, so two concurrent ones yield one
  account, one `commerce.customer.account_registered` event and a second,
  distinct session; a replay writes one `commerce.customer.otp_verify_replayed`
  event. Needs `IDEMPOTENCY_HMAC_SECRET` in production like every other keyed
  route (without it a keyed request fails closed); with the per-process
  fallback key a replay on another instance is simply an ordinary verify.
- `POST .../account/otp/request`: a second request for the SAME registration
  (identifier, purpose, and for `register` name+phone) less than
  `OTP_RESEND_WINDOW_SECONDS` (60, the storefront's own resend countdown) after
  the previous one is a no-op success - same response shape, the live code
  stays valid, no second e-mail or WhatsApp message, no audit row. The check
  runs under an advisory lock, so two simultaneous requests send one message.
  Rate limits are unchanged and count every request. No key is read.

**The other mutating storefront endpoints (Issue #513, work unit C)** share one
optional `Idempotency-Key` contract (the shape unit B fixed). Code:
`domain/storefront-idempotency.ts` (scopes, key shape, window),
`application/storefront-idempotency.ts` (the keyed run: advisory lock per key
hash, find, digest compare, save), `application/storefront-idempotent-mutations.ts`
(one function per route, the same code the routes and the integration tests
call) and `application/storefront-idempotency-http.ts` (the `400`/`409`
answers). No migration: rows live in the shared `awcms_idempotency_keys`, one
`request_scope` per route (`commerce.storefront.*`), the key stored only as an
HMAC of `(scope, signed-in account id or "-", key)`, the request as an HMAC
digest of `(scope, account id, order code / conversation id / normalised phone
/ the content)`.

| Route                                      | Class                                                                                                                   | Record                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `POST account/addresses`                   | repeat creates a second address -> keyed                                                                                | the route's `201` body |
| `POST account/conversations`               | repeat opens a second thread -> keyed                                                                                   | the `201` body         |
| `POST account/conversations/{id}/messages` | repeat posts twice -> keyed                                                                                             | the `201` body         |
| `POST orders/{code}/payment-confirmations` | repeat records a second row -> keyed                                                                                    | marker only            |
| `POST orders/{code}/cancel`                | naturally idempotent (an already-`cancelled` order is `200`, the order row is locked) + optional key                    | marker only            |
| `POST reviews`                             | unique index stops the duplicate, the retry was a misleading `409 REVIEW_NOT_ALLOWED` -> optional key replays the `201` | `{id}`                 |

Same key + same request within `STOREFRONT_IDEMPOTENCY_TTL_SECONDS` (1 hour)
replays with `data.replayed: true`; another request under the key is `409
IDEMPOTENCY_CONFLICT` (never the stored answer, so a key cannot be replayed
against another order, conversation or phone); a malformed header is `400
IDEMPOTENCY_KEY_INVALID`. Only successes are recorded. A replay of a
conversation or message does not spend the per-account post limit, and writes
one `commerce.storefront.idempotency_replayed` audit event (the scope only,
never the key). `createAccountAddress` also takes an advisory lock per customer
(limit and the first-address default hold under concurrency); cancelling an
order locks its row (`FOR UPDATE`). All six routes list `idempotency-key` in
their preflight through `commerceIdempotentPreflightHeaders`. Needs
`IDEMPOTENCY_HMAC_SECRET` in production like every other keyed route.

**Owner diagnostics**: `GET /api/v1/commerce/whatsapp/messages`
(`commerce.whatsapp.read`, keyset-paginated, masked phone only) plus a
minimal `/admin/commerce-whatsapp` screen (status filter, no create/update/
delete action over the outbox in this issue).

## Commerce inbox — IMPLEMENTED (Issue #111, epic #33 — contract #106/ADR-0017 D8)

A verified customer account's own thread with the store — never a guest
checkout customer, who has no account row to hang a thread off of.

**Schema** (`sql/927`): `awcms_commerce_conversations` (`account_id NOT
NULL` FK to `awcms_commerce_customer_accounts`, `subject` 1-150 chars,
`status` `open|closed`, `last_message_at`, `unread_for_store`/
`unread_for_customer` booleans) and `awcms_commerce_messages` (append-only,
like `awcms_commerce_order_events` — no `deleted_at`/`updated_at`; `sender`
`customer|store`, `sender_tenant_user_id` set for a store message only,
`body` 1-4000 chars). `last_message_at`/both `unread_for_*` flags are
DENORMALIZED, kept in step with every message insert inside the SAME
transaction — never a join-derived value at read time.

**Application** (`application/conversation-directory.ts`): customer-side
(`listConversationsForAccount`, `openConversation`,
`fetchConversationForAccount` — marks the thread read for the customer,
`postCustomerMessage` — `409`-shaped `{kind:"closed"}` once the thread is
closed) and store-side (`listConversationsForAdmin` — filterable by
`status`/`unreadForStore`, `fetchConversationForAdmin` — marks it read for
the store, `postStoreReply` — implicitly reopens a closed thread AND
enqueues the reply e-mail in the same transaction, `setConversationStatus`
— the explicit close/reopen with no message attached).
`ensureConversationReplyTemplate` auto-seeds the
`derived.commerce_conversation_reply` e-mail template on first miss, the
identical pattern `application/customer-otp-channel-adapters.ts`'s
`ensureCustomerOtpTemplate` already established.

**Routes**: `GET`/`POST /api/v1/commerce/storefront/account/conversations`,
`GET .../{id}` (bearer), `POST .../{id}/messages` (bearer, rate-limited
10/h per account via `COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX`); owner
`GET`/`PATCH /api/v1/commerce/conversations(/{id})`,
`POST .../{id}/messages` (`commerce.conversations.read|update`,
`Idempotency-Key` required on the reply — the one high-risk mutation in
this surface, since it enqueues an e-mail).

**Admin screen**: `/admin/commerce-inbox` — a conversation list with
status/unread filters and an unread badge, a thread view (`?id=`), a reply
form (client script sends `Idempotency-Key`), and close/reopen buttons.

## Customer campaigns — IMPLEMENTED (Issue #114, epic #33 — contract #106/ADR-0017 D9)

A consent-gated mass e-mail/WhatsApp send, reusing the SAME outboxes D5/D8
already dispatch from — no third delivery mechanism.

**Schema** (`sql/929`): `awcms_commerce_customer_accounts` gains
`marketing_consent_at timestamptz` (nullable — non-null means opted in at
that instant); `awcms_commerce_campaigns` (`channel` `email|whatsapp`,
`subject`/`body`, `audience jsonb`, `status`
`draft|scheduled|sending|sent|cancelled`, `scheduled_at`/`sent_at`,
`recipient_count`) and `awcms_commerce_campaign_recipients` (one row per
resolved recipient, `UNIQUE (campaign_id, customer_id)`, `address_masked`
never a raw address, `status` `queued|enqueued|skipped`) — the
resumability/audit ledger a partial send relies on. Permission seed
`sql/930` (`commerce.campaigns.{read,update,send}`).

**Domain** (`domain/campaign-validation.ts`, `domain/campaign-content.ts`):
audience shape validation (`{levels[], hasAccount, lastOrderSince}`),
channel-conditional `subject` requirement (required for `email`, ignored
for `whatsapp`), and allowlisted `{{name}}`/`{{storeName}}` rendering — an
unknown placeholder is left as a literal, fail-closed.

**Application** (`application/campaign-directory.ts`): CRUD (`create`
always `draft`, `update` only while `draft`), `resolveCampaignAudiencePage`/
`countCampaignAudience` — where consent (`marketing_consent_at IS
NOT NULL`) and the channel-address requirement are enforced, both baked
into the WHERE clause itself, never filtered afterwards; `sendCampaign`
(moves to `scheduled`, `scheduled_at = now()` for an immediate send —
actual fan-out happens later, on the dispatcher's own tick) and
`cancelCampaign` (stops further dispatch; already-enqueued recipients are
not un-sent). The legacy WhatsApp sender reads consent again before each
campaign message and refuses a customer who withdrew it, is blocked or was
deleted (`application/whatsapp-dispatch.ts`).

**Dispatcher** (`application/campaign-dispatch.ts`, script
`commerce:campaigns:dispatch`, every 1-2 minutes as `awcms_worker`):
CLAIM (one short transaction, `FOR UPDATE SKIP LOCKED` over
due/resumed campaigns) → PAGE (loop pages of 200 not-yet-recorded
customers — the resolver's own `NOT EXISTS` against
`awcms_commerce_campaign_recipients` is what makes this resumable without
a separate cursor column; re-checks the campaign's live `status` before
every page, so a `cancel` stops further dispatch immediately) → FINALIZE
(an empty page marks the campaign `sent`, `recipient_count` = the total
recipient rows). E-mail fan-out calls the `email` module's own
`enqueueDirectAddressEmail` against a pass-through `derived.commerce_campaign`
template (auto-seeded on first miss, same pattern
`ensureConversationReplyTemplate` established) — `commerce` never writes
`awcms_email_messages` directly (`modules:table-writes:check`). WhatsApp
fan-out uses the pre-reserved `commerce.campaign` template key
(`domain/whatsapp-templates.ts`).

**Routes**: owner `GET`/`POST /api/v1/commerce/campaigns`,
`GET`/`PATCH .../{id}`, `POST .../{id}/preview` (count only, never a
resolved list), `POST .../{id}/{send,cancel}` (`Idempotency-Key` required,
gated on the separate `commerce.campaigns.send` permission — a role
trusted to draft/edit is not automatically trusted to fire/cancel).
`GET`/`PATCH /api/v1/commerce/storefront/account/me` gains
`marketingConsent: boolean` — toggled only by the account itself, audited
on both grant and revoke.

**Admin screen**: `/admin/commerce-campaigns` — a campaign list, a
create-draft form (channel, subject, message, customer-level checkboxes),
and a detail/editor panel (`?id=`) with an audience-preview button
(count only) and send/cancel actions (both `window.confirm`-gated).

**Subject data**: both tables are `unreachableBySubject: true` in
`module.ts` — the owning customer account carries no `tenant_user`/
`identity`/`profile`/`principal` id (ADR-0016 D1), the identical gap
`commerce.customer_addresses`/`commerce.wishlists` already document; an
account holder reaches their own threads through the bearer routes above,
outside this repo's automated per-subject engine by construction.

## Payment gateway — session creation (Issue #110, epic #33 — contract #106/ADR-0017 D2/D3)

`PaymentGatewayProvider` (`domain/payment-gateway-provider.ts`) is a
port — `createSession`, `fetchStatus`, `verifyWebhook` — modelled on
`ShippingRateProvider`: `infrastructure/midtrans-provider.ts` (Snap `POST
/snap/v1/transactions`, `GET /v2/{orderId}/status`, `withTimeout` +
`getProviderCircuitBreaker("commerce-midtrans")`, sandbox/production base
URLs by `COMMERCE_MIDTRANS_IS_PRODUCTION`) and
`infrastructure/log-payment-gateway-provider.ts` (no network call;
`redirectUrl` is `${COMMERCE_STOREFRONT_PUBLIC_URL}/pesanan?kode=...
&gateway=log`; `fetchStatus` answers `paid` once 60 real seconds have
elapsed, via an injectable clock and a timestamp folded into
`providerRef` — deterministic, no sleeping in tests) both implement it,
resolved by `infrastructure/payment-gateway-provider-resolver.ts` from
`COMMERCE_PAYMENT_GATEWAY` (`log` refused outside non-production).

Every request of this client, and of the RajaOngkir and WhatsApp ones, goes
through `callProvider` in `infrastructure/provider-http.ts` (Issue #719): the
core's `ssrfSafeFetch` with no redirect followed, an answer of at most 1 MiB
and one time limit for the whole call. A new provider client does the same;
`tests/outbound-fetch-gate.test.ts` refuses a plain `fetch`.

**Schema** (`sql/926`): `awcms_commerce_payment_gateway_sessions` (one row
per hosted-checkout attempt, `UNIQUE (provider, provider_ref)`),
`awcms_commerce_payment_events` (the D2 replay-protection ledger, `UNIQUE
(tenant_id, provider, event_key)` — written by the webhook intake route,
see "Payment gateway — webhook intake + reconcile" below), `awcms_commerce_webhook_endpoints` (a hashed
opaque token per (tenant, provider)); `orders` gains `gateway_provider`/
`gateway_ref`. A `SECURITY DEFINER` `awcms_resolve_commerce_webhook_endpoint
(token_hash)` mirrors `awcms_resolve_tenant_domain_lookup`'s bootstrap
pattern exactly.

**Application** (`application/payment-gateway-directory.ts`):
`createGatewaySession(sql, tenantId, orderCode, auth, provider,
providerKey)` — validate the order (`payment.method: "gateway"`,
`pending_payment`) and check for a still-live session in one short
transaction, call the provider with NONE open, persist in a second short
transaction (ADR-0006/0010, the same discipline
`shipping-rate-directory.ts`'s `getCourierRates` established); a
genuinely concurrent double-create is caught by the `UNIQUE (provider,
provider_ref)` constraint and re-fetches the winner rather than 500ing.
Auth is `{phone}` or a customer bearer, matching `POST .../orders`'s own
optional-bearer pattern; a wrong phone, unknown order, or a live bearer
for a different order's owner all answer the SAME neutral 404 the
order-tracking route uses.

**Quote**: `POST .../cart/quote`'s `paymentMethods[]` gains `{method:
"gateway", available}` — `true` only when `payment.gateway.enabled` AND a
provider is configured.

**Routes**: `POST .../storefront/orders/{orderCode}/payment-gateway/sessions`
(anonymous, rate-limited, `409 PAYMENT_NOT_APPLICABLE`, `503
GATEWAY_UNAVAILABLE`); owner `GET|POST /api/v1/commerce/webhook-endpoints`
(masked list; the raw token is shown exactly once at creation, hashed at
rest — deliberately NOT idempotency-keyed, the same reasoning
`identity-access`'s `machine-credential-directory.ts` gives for its own
issuance route) and `DELETE .../webhook-endpoints/{id}` (revoke,
idempotent); both gated on `commerce.webhook_endpoints.update`.

**Settings**: `payment.gateway = {enabled}` (owner, `PUT /store-settings`)
is the on/off switch; the public `payment.gatewayEnabled` is derived —
`true` only when `gateway.enabled` AND a provider is configured, never a
raw copy of the stored flag. `/admin/commerce-settings` gains the enable
toggle plus a webhook-endpoints panel.

## Payment gateway — webhook intake + reconcile IMPLEMENTED (Issue #113, epic #33 — contract #106/ADR-0017 D2)

**Webhook route** (`src/pages/api/v1/commerce/webhooks/[provider]/[endpointToken].ts`,
thin per `awcms-new-endpoint`; logic in `application/payment-webhook-
intake.ts`): public, `POST`-only, registered in `lib/security/api-body-
auth-boundary.ts`'s exemption list (same family as `/api/v1/sync/push`'s
HMAC entries — a credential OTHER than a session). Gate order: body read
(size-capped) → `resolveWebhookEndpoint` (hashes the token, calls
`awcms_resolve_commerce_webhook_endpoint` on the plain pool client, no
tenant context yet) → unknown/revoked token OR a `{provider}` path segment
mismatch OR no provider configured all answer the SAME neutral `404`,
padded to a floor latency (`NEUTRAL_404_MIN_LATENCY_MS`) → `provider.
verifyWebhook(...)` (bad signature → `401`) → `applyVerifiedWebhookEvent`,
ONE `withTenantOrThrow` transaction: `INSERT … ON CONFLICT (tenant_id,
provider, event_key) DO NOTHING` (0 rows → `{kind: "replay"}`, `200`,
nothing applied; the cancellation of a further transaction is still kept,
under a key with its number, ADR-0071 D8) → status-mapped apply. This route
NEVER calls the provider's `fetchStatus` — that stays the reconcile job's own
exclusive concern.

**Amount guard** (`domain/payment-amount-guard.ts`, `sql/934`): the
provider-reported `gross_amount` must equal the order's `total` in integer
cents before ANY order transition. A mismatch/unparseable amount records
the event as `outcome = 'amount_mismatch'`, writes an audit entry, moves
the session to `failed` only on a terminal provider failure (otherwise
leaves it `pending`), never marks the order paid, and still answers `200`.
The reconcile job applies the same guard to `fetchStatus`'s `gross_amount`.

**`markOrderPaidBySystem`** (`application/order-directory.ts`) — actor
`system`, sets `paid_at`/`payment_status`/`gateway_provider`/`gateway_ref`,
an `order_events` row, and an audit-log entry; idempotent (already-`paid`
or any non-`pending_payment` status is a no-op, never an error).
`domain/order-status.ts` gains the `system` edge `pending_payment -> paid`
alongside the existing `-> expired`. **`paid -> refunded` is deliberately
NEVER auto-applied** — there is no `refunded` order status at all; a
gateway-reported refund opens a mark on the order, and a person decides
(Issue #712, the next section). See `order-status.ts`'s own header for the
full reasoning.

**Reconcile job** `commerce:payments:reconcile` (`scripts/commerce-
payments-reconcile.ts`, registered in `module.ts`'s `jobs`, `*/2 * * * *`,
`background_sync` work class): for every active tenant, every gateway
session still `pending` more than 2 minutes old gets one `provider.
fetchStatus` call with NO transaction open (timeout + circuit breaker live
INSIDE the adapter itself); a fetch failure just skips that session for
this tick. A session past `expires_at` gets one LAST `fetchStatus` before
it is expired (Issue #567, ADR-0059 D2, `domain/payment-expiry-
decision.ts`): a terminal provider fact (`paid`/`failed`/`refunded`) takes
the same path a webhook would, a provider that confirms no payment expires
the session and the order as before, and a probe without an answer
expires the session — the payment page is dead — but leaves the ORDER
`pending_payment`, because unknown is not `expired` and the money claim is
not destroyed on an unanswered question. Those are counted separately as
`expiryProbeFailures`, and a log line names each order. A probe that the
open circuit breaker held back was never sent: it changes nothing, is
counted as `expiryDeferred`, and the next run asks (Issue #683, awcms-one
ADR-0067). `application/payment-reconcile.ts` also exposes
`reconcileOneOrderPaymentSession` — the admin "Cek status" action's own
SCOPED single-order variant (`POST /api/v1/commerce/orders/{id}/payment-
gateway/reconcile`, gated `commerce.orders.update`, `Idempotency-Key`
required), never the full batch. It answers what the check came to
(`status`) and, apart from it, the provider's own answer
(`providerStatus`, `null` when none came), which the order list puts into
one sentence (Issue #720). The job connects as `awcms_app`, as the
webhook route does, and not as `awcms_worker` (Issue #683, awcms-one
ADR-0067).

**Admin**: the order list screen (`/admin/commerce-orders` — this module
has no separate order DETAIL page) gains a per-row expandable read-only
panel (gateway session status/provider/expiry plus the payment-events
list, via `GET /api/v1/commerce/orders/{id}`'s new `gateway` field) and
the "Cek status" button described above.

**Tests**: unit tests cover route gate ordering (public/POST-only, unknown
token → padded 404), `verifyWebhook` failure → 401, and replay → 200
no-op, all with a mocked provider; an integration test against a real,
migrated Postgres covers the full webhook-paid path, replay-is-a-no-op,
the reconcile job with the `log` provider, and cross-tenant RLS isolation
of a webhook-endpoint token.

## Money returned at the payment provider — marks for review (Issue #712, awcms-one [ADR-0071](../../../../../docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md))

A refund made in the provider's own dashboard, a chargeback, and a payment
that was canceled after it was recorded here reach the webhook route or the
"Check status" action as a report. The report moves nothing; it opens a row in
`awcms_commerce_money_back_notices` (`sql/1078`), and staff decide.

- `domain/midtrans-money-back.ts` reads the report out of a Midtrans body,
  `domain/money-back-notice.ts` decides whether it is news (pure: compared
  with the marks on record and with what this system returned itself), and
  `application/money-back-notices.ts` is the only writer of the table.
- `domain/payment-cancellation.ts` decides whether a canceled or denied
  transaction is the payment on record: the session is recorded as paid, and
  the provider's transaction number is the one in the last answer that the
  session keeps (`raw_status`, read through `domain/provider-answer.ts`).
  Every other cancellation is the end of an attempt.
- A caller that changes the session row does so before it writes the mark. The
  webhook leaves the row alone while the payment is not on record here. The mark
  takes the order lock, which is the second lock of the payment path.
- `buildEventKey` in `infrastructure/midtrans-provider.ts` gives these notices
  a key of their own. Every other notice keeps the old key, so a notice that is
  repeated across the upgrade is still recognized. A cancellation carries both
  keys, and the webhook takes its own one only for the payment on record. A
  notice about an unpaid attempt that carries the payment's code 200 counts
  under 201 or 202, so that it cannot use up the key of the payment.
- A mark is closed once, with a reason, by
  `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`
  (`commerce.orders.update`).

## Feature toggles & tiered pricing — IMPLEMENTED (Issue #118, epic #33 C9 — contract #106/ADR-0017 D10, ADR-0016 D6)

BjekMart's "Features" screen is `module.ts`'s own `settings.defaults.features`
— `{pos, inbox, campaigns, gateway, courier}`, every flag `true` by default
(`domain/commerce-features.ts`'s `DEFAULT_COMMERCE_FEATURES`) — read/written
through `module_management`'s GENERIC tenant-settings service
(`fetchModuleSettingsView`/`updateModuleSettings`, `awcms_module_settings`),
the first time `commerce` declares a `settings` contract at all.
`resolveCommerceFeatures` resolves each flag INDEPENDENTLY against the
defaults (never assumes the whole `features` object exists), which is what
makes a future sixth flag migration-free for a tenant who already saved a
settings row — the same reasoning `module-settings.ts`'s own shallow
top-level merge already gives for the module as a whole, one level deeper.

**The 409-vs-404 rule** (`domain/commerce-features.ts`'s own header,
`application/commerce-feature-gate.ts`'s `requireCommerceFeatureForOwnerRoute`/
`requireCommerceFeatureForPublicRoute`): a disabled feature answers
`409 FEATURE_DISABLED` on every AUTHENTICATED owner route (the caller already
proved who they are — the tenant's own configuration is what blocks them, and
they need to see why) and a neutral `404` — or, on the ONE route that already
had a dedicated "not usable right now" code, the pre-existing
`503 GATEWAY_UNAVAILABLE` — on every ANONYMOUS/public route (never `409`,
which would tell a prober a route exists at all, the same anti-oracle rule
`public-commerce-tenant.ts` already enforces for an unresolved tenant).

**Gated**: inbox (owner `/conversations*`, storefront
`/storefront/account/conversations*`), campaigns (owner `/campaigns*`),
gateway (owner `/webhook-endpoints*`; storefront `.../payment-gateway/sessions`
folded into its existing 503; the PUBLIC `/webhooks/{provider}/{endpointToken}`
intake answers the SAME neutral 404 an unknown token does), courier (owner
`GET /shipping/destinations`). `pos` has no enforcing route yet — issue #116
lands that gate on its own branch, in parallel; the flag exists now so the
settings document's shape does not change again when it does.

**The store menu is grouped by kind** (issue #647).
`domain/commerce-navigation.ts` lists every sidebar link of the module in the
order the menu shows them, each in a section: Overview, Catalog, Sales,
Customers and programs, Booking sales, Promotion, Messages and reviews, Import
and export, Storefront, Administration. Inventory, procurement, tax, booking and
CRM stand between them by their own `order`. A new screen adds its link to that
file, with a section and an icon. Its label goes to `SIDEBAR_LABELS` in
`module-management/domain/sidebar-menu.ts`: a `label` on the entry would win
over the name that a shop gave the link in the menu editor. A section without a
visible link is not drawn. `tests/commerce-sidebar-sections.test.ts` pins the
order and proves that grouping shows and hides exactly the same links as before.

A shop that saved its own arrangement keeps it. Its positions sort the links
inside a section, and a section stands where its first link stands. Saving
stores position 0 for every link whose field was left alone, so the sections of
such a menu come in the alphabetical order of their keys, not in the order above.

**Admin navigation** hides the Inbox/Campaigns sidebar entries the instant
their feature is off (`ModuleNavigationEntry.requiredFeature`, a new,
additive field on the shared nav-entry contract; resolved per-request in
`AdminLayout.astro` from the same `fetchCommerceFeatures` call the routes
use — `module_management`'s own `sidebar-menu.ts`/`sidebar-menu-config.ts`
never import `commerce`, keeping the existing one-way module dependency
direction).

**Public store settings** (`GET .../store-settings/public`) — `toPublicRecord`
now takes two more parameters, both defaulted so every pre-#118 call site
(including test literals) keeps compiling and computing the SAME answer it
always did: `shipping.courierEnabled`/`payment.gatewayEnabled` gain an
ADDITIONAL `features.courier`/`features.gateway` AND-term (unchanged names,
same masking discipline), and two new top-level booleans join them —
`inboxEnabled`/`campaignsEnabled` (the raw flag; neither has its own
store-setting toggle to AND against) and `whatsappOtpEnabled`
(`infrastructure/whatsapp-provider-resolver.ts`'s new
`isWhatsappProviderConfigured` — NOT a `features.*` flag, since Issue #108
never gained one; `apps/storefront`'s `masuk.astro`/`daftar.astro` already
read this exact key).

**Settings form**: `/admin/commerce-settings` gains a "Features" section that
writes through the GENERIC `PATCH /api/v1/tenant/modules/commerce/settings`
route — i.e. `updateModuleSettings`, audited under
`module_management.settings_updated` with a safe key-names-only diff — gated
on `module_management.settings.update`, a DIFFERENT permission from this
screen's own `commerce.settings.update` (the same distinction the
webhook-endpoints section already draws against
`commerce.webhook_endpoints.update`). The client always submits the WHOLE
`features` object: `updateModuleSettings`'s merge is shallow and top-level,
so a partial patch would silently disable every flag the tenant did not just
touch.

**Tiered pricing** (closing [ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)
D6's own deferred note): `domain/cart-quote.ts`'s `quoteCart` accepts an
optional `customerLevel` (1–4); `resolveTierPrice` picks `price_level_{n}`
for a line with no active flash sale and no variant price override, falling
back to `price` when the merchant never set that tier or the level is
1/absent — applied BEFORE `computeFinalPrice`'s own `discountPercent`, so
the same discount rule still governs whichever base price won.
`POST .../storefront/cart/quote` resolves the level from an OPTIONAL
`Authorization: Bearer` (`requireCustomerSession`; missing/invalid never
fails the quote — it just means level 1). `application/order-directory.ts`'s
`createOrderFromCart` now fetches the account's own customer row (when
`accountCustomerId` is present) BEFORE its internal re-quote, not after, so
the SAME level prices both the quote the shopper already saw and the order
it becomes — quote and order can never disagree. **The level is snapshotted
on the order only IMPLICITLY**, through the unit price baked into
`order_items.unit_price` at creation time; there is no separate
`orders.customer_level` column (this issue needs no migration), and a later
change to the customer's own level never retroactively re-prices a past
order. The customers admin screen's `level` edit (`/admin/commerce-customers`,
`commerce.customers.update`, audited) already existed since Issue #29 —
#118 adds no new customer-editing surface, only this quote/order-side
consumer of that same column.

## Sales reports — IMPLEMENTED (Issue #117, epic #33 — contract #106/ADR-0017 D7)

Three `cursor_table` projections this module contributes to the `reporting`
engine (Issue #753) from its own `module.ts` (`reportingProjections`) —
`commerce.sales_daily`, `commerce.sales_by_product`,
`commerce.sales_by_category` — over `awcms_commerce_order_events`, the
append-only status-transition log. The engine keeps its cursor, freshness,
rebuild-run, reconciliation and export machinery; this module supplies the
descriptor, the pure delta rules and the sinks that write its own three
tables (`sql/933`).

| Piece | Where | What it does |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delta rules | `domain/sales-report-deltas.ts` (pure) | `resolveSalesDeltaDirection`: `-> paid` from a not-yet-paid state is `+1`; `-> cancelled                                                                                                                                                                                                                                                                                                                                                                                                                                                      | refunded` from a paid state (`paid | processing | shipped | completed`) is `-1`; everything else is `0`(creation, fulfilment steps, a never-paid cancellation/expiry, a refund after a cancellation).`computeSales{Daily,ByProduct,ByCategory}Delta(s)` turn one order snapshot + a sign + a day into additive deltas in integer cents (`bigint`, `toCents`); `formatCentsDelta`renders a SIGNED`numeric(14,2)`string. Day = the order's`paid_at`in`SALES_REPORT_TIME_ZONE` (`Asia/Jakarta`), so a reversal lands on the same day row as its payment |
| Keys | `domain/sales-report-keys.ts` | Projection keys, the shared stream key, the scalar metric key (`paid_events`) and the reconciliation control keys |
| Sinks + hooks | `application/sales-report-projection.ts` | `applySales{Daily,ByProduct,ByCategory}Batch` (the `ProjectionDimensionalSink`s): drop the `0` rows, load one snapshot per order (header + live items + each item's product category, LEFT JOINs), run the delta functions, upsert `ON CONFLICT DO UPDATE SET x = x + EXCLUDED.x`. The `ProjectionDimensionalContract`s: `resetForTenant` (rebuild reset), `readProjectionTotals` (`SUM()` over the table), `computeSourceTotals` (walks the whole event stream through the same delta functions), `exportRows` (the tabular CSV/JSON export) |
| Query validation | `domain/sales-report-query.ts` (pure) | `from`/`to` inclusive `YYYY-MM-DD` report-zone days, default the last 30 days, at most 366; `limit` 1–200, default 20 |
| Reads | `application/sales-report-directory.ts` | `listSalesDaily`, `listSalesByProduct` (grouped, best-selling by gross first), `listSalesByCategory` (sentinel → `categoryId: null`) — used by the routes and the screen alike |
| Routes | `src/pages/api/v1/reports/commerce/{sales-daily,sales-by-product,sales-by-category}.ts` | `defineTenantRoute`, `reporting.dashboard.read`, `reporting` work class; owned by this module via `api.routes: ["/api/v1/reports/commerce"]` |
| Screen | `src/pages/admin/commerce-reports.astro` | Date range (GET form), three tables, freshness panel (`reporting.projections.read`), **Export CSV** per projection through `POST /api/v1/reports/exports/trigger` (`reporting.exports.export`), recent export runs with download links (`reporting.exports.read`). Nav entry order 16, gated on `reporting.dashboard.read` |
| Tests | `tests/commerce-sales-report-domain.test.ts`, `tests/integration/commerce-sales-reports.integration.test.ts` | Pure rules + registry pairing; against a real Postgres: paid → rows, cancel-after-paid → subtracted on the same day, rebuild byte-equal to live, reconcile with no mismatch (and a tampered table IS flagged), tabular export, RLS |

**The one engine change** (`MODULE_CONTRACT_VERSION` 4.1.0 → 4.2.0,
additive): `ProjectionCursorStream.dimensional` (`selectColumns` +
`applyBatch`) and `ProjectionDescriptor.dimensional` (the four hooks). The
incremental worker and the rebuild pass call the sink on every fetched batch
inside the same transaction, after the (tenant, projection) advisory lock
and before the cursor advance; the rebuild reset calls `resetForTenant` in
the same transaction as the cursor/metric reset; reconciliation merges the
dimensional control totals into its detail rows; export generation writes
the dimensional rows instead of the scalar metric snapshot.
`reporting:projections:registry:check` enforces the pairing both ways. No
existing descriptor changes.

**Why `from_status` decides "after a paid event".** The status graph
(`domain/order-status.ts`) only lets an order reach a paid state through
`paid`, so an event LEAVING a paid state is, by construction, an event after
a paid event — decidable from the one row in hand, no per-order state to
carry between passes. `refunded` is not a status the current graph emits
(refunds arrive through `payment_status`), but the contract names it and a
gateway's refund notification may log it, so it is handled exactly like
`cancelled`; `cancelled -> refunded` contributes nothing, so an order is
never subtracted twice.

**Known limitation — category is a live join.** `awcms_commerce_order_items`
snapshots the product name but not its category, so by-category attribution
reads `products.category_id` at processing time; recategorising a product
does not move past sales, and a rebuild re-attributes them under the new
category. The reconciliation control totals are category-agnostic, so this
is a difference between two rebuilds, never a reconcile mismatch.

**Worker grants, retention.** `awcms_worker` gets `SELECT, INSERT, UPDATE,
DELETE` on the three tables (`sql/933`, mirrored in `WORKER_ROLE_GRANTS`) —
the upsert needs UPDATE, the generic data-lifecycle purge needs DELETE; the
rebuild reset's own delete runs as `awcms_app` in the API route's
transaction. Retention is answered by three `dataLifecycle` descriptors in
`module.ts` (cursor `day`, 365–3650 days, the same window as
`commerce.order_events`: a row older than its source's retention can never
be rebuilt and is safe to purge); subject data by `NO_SUBJECT_DATA` in the
script ledger — derived, rebuildable aggregates about nobody.

## Point of sale — IMPLEMENTED (Issue #116, epic #33 C7 — contract #106/ADR-0017 D6)

BjekMart's kasir as one more order-creation path over the SAME order
tables, quote engine and status graph — never a second sales ledger. A
staff member holding `commerce.pos.create` rings up a counter sale; the
order is created ALREADY `paid`, attributed to a walk-in or a
phone-identified customer, and stamped `channel = 'pos'`.

| Piece                | Where                                                                                                                                   | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema               | `sql/931`, `sql/932`                                                                                                                    | `orders.channel text NOT NULL DEFAULT 'storefront' CHECK IN ('storefront','pos')`; `orders.pos_cashier_tenant_user_id uuid` (a plain stamp — NOT a FK: a fiscal record outlives a staff account); `payment_method`'s CHECK dropped and re-created with `cash` added (why it is `text + CHECK`, not an `ENUM`); `(tenant_id, channel, created_at DESC)` for the history scan; partial `(tenant_id, pos_cashier_tenant_user_id, created_at DESC) WHERE … IS NOT NULL` for the cashier filter; the one permission seed `commerce.pos.create`. No new table, no new worker grant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Domain               | `domain/pos-order-validation.ts`, `domain/commerce-order-types.ts`, `domain/phone-normalisation.ts`                                     | `PaymentMethod` += `"cash"` (re-exported by `packages/kontrak`); the storefront's `order-request-validation.ts` allow-list deliberately does NOT widen. `validateCreatePosOrderInput(body, idempotencyKeyHeader)`: `lines[] {productId, variantId?, quantity 1..10000}`, optional `customer {name?, phone?}`, `payment {method: cash\|manual_qris, amountTendered}` — `amountTendered` REQUIRED for cash as a `numeric(14,2)` STRING (a JSON number is refused), forced `null` for QRIS. `computeChange(amountTendered, total)` subtracts in `bigint` cents, returns a string (ADR-0003), throws `InsufficientTenderError` (carrying `shortfall`) on a short tender. `POS_WALK_IN_CUSTOMER_SENTINEL_PHONE = "+620000000000"`, `POS_WALK_IN_CUSTOMER_NAME = "Pelanggan Walk-in"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Application          | `application/pos-directory.ts`                                                                                                          | `createPosOrder`, in one savepoint: claims the idempotency key (scope `commerce.pos.create`, hash bound to the acting tenant user; mismatch → `IdempotencyPayloadMismatchError`) → customer FIRST (no phone → the walk-in sentinel; a phone → whoever has the number, `invalid_phone` if it does not normalise; a known `level` prices the quote, #118) → `buildCartQuote` (`self_pickup`, no voucher/insurance/address; only `canCheckout` decides — a tenant without self-pickup can still sell at the counter; the store's tax setting applies) → counts locked and compared (ADR-0072) → a new customer created → insert order (`pending_payment`/`unpaid`/`channel pos`/cashier stamp) + items, decrement stock/flash-sale quota, initial `order_events` row actor `admin`, audit `commerce.pos.sale` (no PII), `commerce.order.created` (`payload.channel: "pos"`) → `applyPosOrderPaidTransition` (`order-directory.ts`, the shared `transitionOrderStatus` with actor `admin`: `paid_at`, `payment_status paid`, second `order_events` row, `update` audit, `commerce.order.paid` — which is what #117's projections consume) → `saveIdempotencyRecord` of the 201 body. `listPosOrders`: keyset, `channel = 'pos'`, inclusive `dateFrom`/`dateTo`, `cashierTenantUserId`, 50/page. |
| Storefront exclusion | `application/order-directory.ts`                                                                                                        | `fetchOrderForTracking`, `listOrdersForAccount`, `fetchOrderForAccount` serve `channel = 'storefront'` only (the sentinel phone is documented — honouring it on the tracking lookup would make every walk-in receipt readable by order code); `createOrderFromCart` refuses the sentinel phone as a customer identity (`invalid_phone`). The admin order list stays channel-agnostic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Routes               | `pages/api/v1/commerce/pos/orders/index.ts`                                                                                             | `defineTenantRoute`, both handlers gated by `requireCommerceFeatureForOwnerRoute(tx, tenantId, "pos")` (→ `409 FEATURE_DISABLED`). `GET` (`commerce.orders.read`): `?cursor&dateFrom&dateTo&cashier` (a bare `YYYY-MM-DD` covers the whole UTC day; `cashier` must be a UUID). `POST` (`commerce.pos.create`): `Idempotency-Key` header REQUIRED (`400 IDEMPOTENCY_REQUIRED`), `readJsonBody`, → `201` admin order record + `change`/`amountTendered`/`cashierTenantUserId`; `400 VALIDATION_ERROR` (incl. an un-normalisable phone), `409 IDEMPOTENCY_CONFLICT` / `CART_CHANGED` (`details.quote`) / `INSUFFICIENT_TENDER` (`details.shortfall`); a refused sale leaves nothing behind.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Admin screen         | `pages/admin/commerce-pos.astro`                                                                                                        | `loadAdminScreen`, entry any-of `commerce.pos.create` (sale panel) / `commerce.orders.read` (history tab, `?tab=history`); one "turned off" notice when `features.pos` is false. New sale: debounced product search over the existing owner `GET /api/v1/commerce/products?q=&status=active` (variants listed individually, out-of-stock disabled), cart with editable quantities and a `bigint`-cents subtotal preview, optional customer name/phone, cash/QRIS with tendered amount + live change, notes, submit with one `Idempotency-Key` per cart (issue #699), printable receipt (`commerce-print.css` prints `#pos-receipt` alone, at most 58 mm wide; the SERVER's `change` prints). History: SSR table, date/cashier filters, keyset next-page links. Every client string comes from `t()` via `data-*` attributes; catalog data reaches the DOM through `textContent` only.                                                                                                                                                                                                                                                                                                                                                                                                       |
| Navigation           | `module.ts`                                                                                                                             | `admin.layout.nav_commerce_pos` → `/admin/commerce-pos`, `requiredPermission: commerce.pos.create`, `requiredFeature: {moduleKey: "commerce", feature: "pos"}` (order 17).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Subject data         | `module.ts` (`commerce.orders` descriptor)                                                                                              | Gains `subjectColumns: [{column: "pos_cashier_tenant_user_id", references: "tenant_user"}]` (a staff subject's plan reaches the sales they rang up); erasure stays `retain_under_obligation` (fiscal record; the stamp resolves to nobody once identities anonymise). The CUSTOMER side stays unreachable as before.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tests                | `tests/commerce-pos-domain.test.ts`, `tests/integration/commerce-pos.integration.test.ts`, `tests/admin-commerce-page-contract.test.ts` | Unit: every validation shape, the string change arithmetic (incl. the IEEE-754 failure cases and twelve-digit amounts), the storefront's refusal of `cash`, the sentinel round-trip. Integration (real Postgres): paid immediately + stock decremented + events/audit; history vs. storefront-path exclusion; walk-in reuse + level pricing; storefront `cash`/sentinel refused; idempotent replay, payload/cashier conflict, short tender writes nothing; `409 FEATURE_DISABLED`. Contract: the page gates on exactly the two keys the route enforces, posts with `Idempotency-Key`, never assigns `innerHTML`, honours the flag; the nav entry requires the feature.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**What POS deliberately does NOT do (this increment):** no offline
queue/`SyncIndicator` (doc 14/15's LAN-first POS shape — this POS is
online-only, like every other route here), no cash-drawer/shift
reconciliation, no refunds from the POS screen (an admin cancels/refunds
through `/admin/commerce-orders` like any order), no per-line discount or
voucher at the counter, no receipt e-mail/WhatsApp, no separate
`commerce.pos.read` (history reuses `commerce.orders.read` — a second read
key with nothing distinct to enforce would be the "permission with no
enforcing code" defect this file's permissions header warns against).

## Payment-allocation ledger — IMPLEMENTED (Issue #285, epic #281 — [ADR-0025](../../../../../docs/adr/0025-payments-are-an-allocation-ledger-separate-from-order-status.md))

| Layer       | Files                                                                                                                                                                                                                     | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema      | `sql/940` (table, composite FKs, append-only trigger, `REVOKE DELETE`, `partially_paid`), `sql/941` (permissions), `sql/942` (worker purge grant), `sql/943` (backfill)                                                   | `awcms_commerce_payment_allocations`: append-only, FORCE RLS, `UNIQUE (tenant_id, source_key)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Domain      | `domain/payment-allocation.ts`                                                                                                                                                                                            | Pure, exact-cent: `computeSettlement`, `derivePaymentStatus`, `releaseThresholdCents`, `planTenders` (non-cash first, change from the cash leg only), the request validators                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Application | `application/payment-allocation-directory.ts`, `application/payment-recording.ts`                                                                                                                                         | `recordPaymentAllocation` (order-row lock `FOR NO KEY UPDATE`, overpayment check, insert, recompute, release callback, audit, event), `recordPaymentReversal`, `openPendingGatewayAllocation` / `resolveGatewayAllocation` / `failPendingGatewayAllocation`, `fetchOrderPaymentSummary`, `listTenderMix`, `listOutstandingBalances`; `payment-recording.ts` composes them with the shared idempotency store for the two owner mutations. `order-directory.ts` exports `makeOrderRelease` (a closure over its one `transitionOrderStatus`) and routes the confirmation-accept / `markOrderPaidBySystem` paths through the ledger; `pos-directory.ts` plans tenders and writes one leg each |
| Routes      | `pages/api/v1/commerce/orders/[id]/payments/index.ts`, `.../payments/[paymentId]/reversals.ts`, `pages/api/v1/reports/commerce/{tender-mix,outstanding-balances}.ts`, the POS route's `tenders[]`/`allowDue` handling     | Permissions `commerce.payments.{read,create,revoke}`, `commerce.pos_due.create`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Events      | `awcms.commerce.payment.recorded`, `awcms.commerce.payment.reversed`                                                                                                                                                      | On the order aggregate; registered in `module.ts`, the event-type registry and AsyncAPI                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Screens     | `/admin/commerce-pos` (split tender lines, live summary, per-tender receipt), `/admin/commerce-orders/{id}` (settlement, ledger, record payment / reversal), `/admin/commerce-reports` (tender mix, outstanding balances) |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Tests       | `tests/commerce-payment-allocation-domain.test.ts`, `tests/integration/commerce-payment-allocations.integration.test.ts`                                                                                                  | See [the root cms.md](../../../../../docs/cms.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

## Gateway deposit sessions — IMPLEMENTED (Issue #379 — [ADR-0041](../../../../../docs/adr/0041-gateway-deposit-sessions-and-mixed-tenders-on-one-order.md))

A down-payment order (`payment_method = 'dp'`, `dp_amount` below the total) can take its deposit, and later its balance, through the gateway as well as at the counter. A hosted-checkout session carries a `purpose` (`full`, `deposit`, `balance`) and a server-computed `expected_amount` (`sql/1025`).

- **Where the code is.** `domain/gateway-deposit.ts` (which purposes an order's state admits and the expected amount, in integer cents — pure), `domain/payment-amount-guard.ts` (`checkSessionPaymentAmount`), `application/payment-gateway-directory.ts` (`createGatewaySession(..., purpose)`), `application/payment-webhook-intake.ts` (`guardPaymentAmount`, shared by the webhook route and the reconcile job), `application/payment-allocation-directory.ts` (`lockOrderAndReadSettledCents`, `resolveGatewayAllocation`, the `awcms.commerce.order.settled` emission in `finalizeSettlement`, the deposit-aware `settlement` fields), `application/loyalty-ledger.ts` (`earnPointsForPaidOrder`'s deposit gate), the route `pages/api/v1/commerce/storefront/orders/[orderCode]/payment-gateway/sessions.ts`.
- **The rules a change must keep.** The expected amount is computed under the order-row lock (`FOR NO KEY UPDATE`) from the ledger, in a first short transaction; the provider is called with no transaction open and gets exactly that figure; a second transaction re-checks under the lock and inserts the session and its pending ledger leg. The client names a purpose and never an amount (a body naming one is `400`). `purpose` and `expected_amount` are frozen by trigger. The `full` path is the old path: it is decided by the code that existed before this issue, and a whole-total order can never obtain a `deposit` or `balance` session. The guard is an integer-cent equality in both directions; a `full` session is checked against the order total too, and a "paid" outcome that reports no amount never credits a `deposit`/`balance` session (the `log` dev adapter, which reports none, is exempt). The recorded leg of a `deposit`/`balance` session is the session's `expected_amount` under the existing `gateway:{provider}:{ref}` source key. One live session per order: a live session is reused only if it is exactly the one the request would create (`SESSION_IN_PROGRESS` otherwise).
- **Earning.** `order.paid` fires for a deposit order at the deposit. `earnPointsForPaidOrder` therefore earns for a deposit order only when the ledger shows the total settled (a deposit alone returns `skipped: deposit_not_settled`), with the program version in force at the settlement instant read from the ledger (`readOrderSettledAt`). `finalizeSettlement` emits `awcms.commerce.order.settled` (a deposit order only; payload `orderId`, `orderCode`, `total`, `deposit`, `settledAt`) when the cached payment status becomes `paid`, and the earner consumer subscribes to it. A whole-total order emits no settled event and earns at `order.paid` as before.
- **Permissions and audit.** No new permission: the session route is anonymous like the rest of the storefront gateway surface. A mismatched report is audited as before (`sessionPurpose` is added to the attributes for a non-`full` session).
- **Tests.** `tests/commerce-gateway-deposit-domain.test.ts`, `tests/integration/commerce-gateway-deposit.integration.test.ts`.

## POS registers and cash-up — IMPLEMENTED (Issue #284, epic #281 — [ADR-0028](../../../../../docs/adr/0028-pos-register-sessions-and-cash-up.md))

Six tables (`sql/970`: `awcms_commerce_registers`, `…_register_sessions`, `…_register_movements`, `…_register_close_requests`, `…_register_close_lines`, `…_register_corrections`), two stamp columns (`sql/971`: `register_session_id` on `awcms_commerce_orders` and `awcms_commerce_payment_allocations`), ten permissions (`sql/972`), worker purge grants (`sql/973`).

- **Where the code is.** `domain/register.ts` (vocabulary, validators, exact-cent expected / variance / threshold / corrections — pure), `domain/register-cash-up-csv.ts` (the formula-neutralising CSV), `domain/register-lifecycle.ts` (the six `dataLifecycle` and `subjectData` descriptors), `application/register-directory.ts` (definitions), `application/register-session-directory.ts` (open, movements, handover, the POS gate, the lock helpers), `application/register-cash-up.ts` (expected, report, close, decision, corrections), `application/register-session-stamp.ts` (the one "does this leg belong to a session?" decision, used by the payment-ledger writers), `application/register-http.ts` (the `Idempotency-Key` / feature-gate / error plumbing shared by ten routes).
- **The rules a change must keep.** Expected is DERIVED from stamped ledger legs + movements, never stored as a running total and never a time window; every session-scoped mutation locks the session first (`FOR SHARE` for a sale / movement / stamped leg, `FOR NO KEY UPDATE` for handover / close / approve / correct) and reads the idempotency store after the lock; a closed session is immutable (trigger) and corrected only by compensating rows; the cash-up writes only register tables, never a sale or a payment; one active session per register is a partial unique index backed by a register-row lock; the approval threshold compares GROSS variance and a corrupt setting falls back to the strict `0.00`.
- **Feature flag.** `features.register` (`domain/commerce-features.ts`) defaults OFF — the only flag that does. Off: the owner routes answer `409 FEATURE_DISABLED`, a POS sale needs no register and is not stamped, and naming a `registerId` is refused. On: a POS sale requires a `registerId` whose register has an `open` session of the acting cashier (`PosRegisterSessionError`, mapped by `pages/api/v1/commerce/pos/orders/index.ts`). The threshold is `cashUp.approvalThreshold` in the module settings.
- **Permissions.** `commerce.registers.{read,create,update}`, `commerce.register_sessions.{read,create,update,export}`, `commerce.register_cash_ups.{create,approve}`, `commerce.register_corrections.approve` — existing `AccessAction` verbs only; none implied by `commerce.pos.create`.
- **Events.** `awcms.commerce.register_session.{opened,movement_recorded,closed,corrected}` on the `commerce.register_session` aggregate; audit `register.*` / `register_session.*` (money, types, ids — never free text).
- **Screens.** `/admin/commerce-registers`, `/admin/commerce-registers/[id]`, the register banner on `/admin/commerce-pos` (see the awcms-one root's cms guide, [commerce module guide](../../../../../docs/cms.md)).
- **Deferred.** A "recorded after close" figure for late ledger activity, a per-register threshold, a cashier picker for handover — see [ADR-0028](../../../../../docs/adr/0028-pos-register-sessions-and-cash-up.md).

## Document lifecycle: held sales, quotations, work orders, receipts and invoices — IMPLEMENTED (Issue #286, epic #281 — [ADR-0029](../../../../../docs/adr/0029-commerce-documents-are-separate-records-and-numbered-documents-are-immutable-order-snapshots.md))

Seven tables (`sql/980`: `awcms_commerce_document_sequences`, `…_held_sales`, `…_quotations`, `…_quotation_versions`, `…_work_orders`, `…_work_order_events`, `…_documents`), thirteen permissions (`sql/981`), worker purge grants (`sql/982`). No column was added to an existing table.

- **Where the code is.** `domain/documents.ts` (vocabulary, status machines, validators, numbering format, canonical JSON + SHA-256, exact-cent comparisons, the json/text/html render contract — pure), `domain/documents-lifecycle.ts` (the `dataLifecycle` and `subjectData` descriptors), `application/document-numbering.ts` (the one-statement gapless allocator), `application/held-sale-directory.ts`, `application/quotation-directory.ts` (create / revise / actions / conversion), `application/work-order-directory.ts`, `application/document-directory.ts` (issue / list / render), `application/documents-http.ts` (the feature gate and the lazy supervisor check shared by thirteen routes).
- **The rules a change must keep.** One money authority: a document's money is a copy a trigger verifies, a quotation converts by calling `createPosOrder`, never by writing an order. Allocate a number **last**, and never return a failure _response_ after allocating (a returned `409` commits; only a throw rolls back) — undo-and-answer uses a savepoint (`convertQuotation`). A quotation version, a work-order event and a document are append-only: a revision or a correction is a new row. A held sale reserves no stock and stores no price. Foreign ids are the neutral `404`. Never edit `awcms_commerce_document_sequences` by hand.
- **Feature flag.** `features.documents` defaults OFF (the second flag that does, after `register`): the owner routes answer `409 FEATURE_DISABLED` and the sidebar entry is hidden.
- **Permissions.** `commerce.held_sales.{read,create,update,approve}`, `commerce.quotations.{read,create,update}`, `commerce.quotation_conversions.create`, `commerce.work_orders.{read,create,update}`, `commerce.documents.{read,create}` — existing `AccessAction` verbs only; a conversion additionally needs `commerce.pos_due.create`.
- **Events.** `awcms.commerce.quotation.{accepted,converted}`, `awcms.commerce.work_order.status_changed`, `awcms.commerce.document.issued`; audit `held_sale.*`, `quotation.*`, `work_order.*`, `document.*` (ids, numbers, statuses, amounts — never free text).
- **Screens.** `/admin/commerce-documents` (four tabs) and the hold / resume controls on `/admin/commerce-pos` (see the awcms-one root's cms guide, [commerce module guide](../../../../../docs/cms.md)).
- **Deferred.** An accounts-receivable invoice and credit notes, voiding or replacing a document, a receipt per payment, digital delivery and PDF, a tenant-timezone numbering year, a variant picker in the quotation editor, a booking reference on a work order — see [ADR-0029](../../../../../docs/adr/0029-commerce-documents-are-separate-records-and-numbered-documents-are-immutable-order-snapshots.md).

## Loyalty points ledger — IMPLEMENTED (Issue #289, epic #281 — ADR-0026)

A points programme as an append-only **ledger**, not a mutable points column
on a customer. Every balance change is one row of
`awcms_commerce_loyalty_ledger`; `awcms_commerce_loyalty_accounts.balance` is a
projection of it (`balance = SUM(points)`), kept in the same transaction as
each insert under a `FOR UPDATE` lock on the account row. Points are integers
(`bigint`, bounded to ±10¹²) — never a float, never money, and not
store-credit or stored-value (that is a separate ledger, #288). The whole
feature sits behind `features.loyalty`, default **OFF**.

## Loyalty point redemption — IMPLEMENTED (Issue #363 — [ADR-0043](../../../../../docs/adr/0043-loyalty-points-are-redeemed-as-a-server-priced-discount-line-written-with-the-ledger-debit.md))

Spending points on an order, behind **`features.loyaltyRedemption`** (default
**OFF**, independent of `features.loyalty`) and a tenant-set point value with
**no default** (`awcms_commerce_loyalty_redemption_settings`). Closes
ADR-0026's deferred redemption item.

| Piece        | Where                                                                                                                                                                   | What it does                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schema       | `sql/1010`–`1012`                                                                                                                                                       | Settings table, write-once `awcms_commerce_loyalty_redemptions`, `orders.loyalty_discount`, the `restore` ledger kind, the points-plus-deposit CHECK, worker grant |
| Pure pricing | `domain/loyalty-redemption.ts`                                                                                                                                          | `computeRedemptionDiscount` (integer cents, goods bound, cap), `pointsToHaveRestored`, request/settings validators, stable error codes                             |
| Application  | `application/loyalty-redemption.ts`, `loyalty-redemption-http.ts`                                                                                                       | `prepareRedemption` (before the order row), `commitRedemption` (after it), `restoreRedemptionForOrder` / `…ForRefund`, settings CRUD, `fetchRedemptionTerms`       |
| Wiring       | `order-directory.ts` (storefront order, cancel/expire), `pos-directory.ts`, `refund-settlement.ts`, `return-directory.ts`, `loyalty-ledger.ts` (earn base, expiry scan) | Each reads or writes `loyalty_discount`                                                                                                                            |
| Routes       | `loyalty/redemption-settings.ts`; `loyaltyRedemption` on `storefront/orders` and `pos/orders`                                                                           | Settings under `loyalty.read`/`.manage`; POS needs `loyalty_redemptions.create` too                                                                                |
| Screens      | `admin/commerce-loyalty.astro` ("Point value"), `admin/commerce-pos.astro` ("Spend loyalty points")                                                                     |                                                                                                                                                                    |
| Tests        | `tests/commerce-loyalty-redemption.test.ts`, `tests/integration/commerce-loyalty-redemption.integration.test.ts`                                                        | Pure, and real Postgres (replay, conflict, overdraw, parallel, tamper, cap, shipping/tax, deposit, ownership, RLS, restore)                                        |

**Rules worth knowing before you change anything**

- The client sends **only whole points**. Any other key in `loyaltyRedemption` is a `400`; the account comes from the bearer session (storefront) or the customer attached to the sale (POS), never the request.
- Refusals are found **before** the order row exists (`prepareRedemption` locks the account `FOR UPDATE` and keeps it to the end of the transaction); `commitRedemption` runs after the insert and cannot fail for a balance reason. Never add a refusal between the insert and the commit.
- Points pay for goods, not tax: tax stays computed on `subtotal − voucher discount`. Shipping and insurance are outside the goods basis.
- Cancelling or expiring an order restores in the same transaction (`restore:order:<id>`); a refund restores `floor(points × refunded / total)` less what was restored (`restore:refund:<id>`), from cash paid. A `restore` is a lot with the soonest expiry the redemption had consumed.
- Points and a refundable deposit never share an order (a `409` and a database CHECK). The earn base excludes the points discount.

## Loyalty earn for booking orders — PROVEN (Issue #384 — ADR-0045, ADR-0041 D7)

No new code: a booking-originated order is an ordinary order with a deposit, and the existing earner already does the right thing. `earnPointsForPaidOrder` earns a deposit order only once the payment ledger says the total is settled (the `awcms.commerce.order.settled` trigger), under the unchanged key `earn:order:<orderId>`; a refund leg reverses by `reversal:refund:<refundId>` (ADR-0033 D9). `apps/cms/tests/integration/commerce-booking-loyalty.integration.test.ts` pins this for an order created by hold-to-order: deposit alone earns nothing, full settlement earns once, replays earn once, a refund reverses by a compensating row, and points never combine with a deposit (the booking request carries no points; the `sql/1010` CHECK refuses the combination). The booking `cancellation` return kind (#381) will add its own loyalty coverage.

## Barcodes, labels, scanner input and cashier shortcuts - IMPLEMENTED (Issue #292, epic #281 - [ADR-0032](../../../../../docs/adr/0032-barcodes-are-a-derived-identifier-and-the-cashier-keyboard-layer-is-chord-only.md))

Two nullable `barcode` columns (`sql/975`: products and variants), two permissions (`commerce.barcodes.{read,update}`, `sql/976`), no new table.

- **Where the code is.** `domain/barcode.ts` (GTIN check digit, validation policy, Code 128 / EAN-13 / EAN-8 encoders, the SVG renderer, label options - pure), `domain/pos-scan.ts` (scan-field parsing and the `ScanBurstDetector`, fed explicit timestamps - pure), `domain/pos-shortcuts.ts` (combo policy, conflicts, defaults -> tenant -> user layering - pure), `application/barcode-directory.ts` (lookup, catalogue, assign, label rows), `application/barcode-http.ts` (guards, feature gate, the tenant shortcut setting), routes under `pages/api/v1/commerce/barcodes/`, the screen `pages/admin/commerce-labels.astro`, and the client half `src/lib/ui/pos-keyboard-client.ts` (the only place the POS screen's script reaches into: one `addScanned` hook, everything else is element ids).
- **The rules a change must keep.** A barcode is an identifier, never authority: authorise the caller first. Symbology stays derived. Uniqueness is the database's job (partial indexes + the cross-table trigger); never replace the striped advisory lock with one lock per code (it exhausts the lock table in a bulk load). Lookup misses are one neutral `404`. Label SVG contains numbers only and tenant text is escaped, never `set:html`. A shortcut is a chord - never a bare character, never a browser-reserved key - and the detector never fires in a text field.
- **Feature flag.** `features.barcode` defaults OFF (the third flag that does, after `register` and `documents`).
- **Deferred.** Multiple barcodes per item, bundle barcodes are now the bundle product's own barcode (#290), embedded price/weight barcodes, PDF label export, further symbologies, a tenant-level shortcut editor screen, a server-side per-user shortcut store.

## Document delivery — IMPLEMENTED (Issue #295, epic #281 — [ADR-0034](../../../../../docs/adr/0034-commercial-documents-are-delivered-through-the-existing-outboxes-as-transactional-messages-built-from-immutable-sources.md))

One table (`sql/965`: `awcms_commerce_document_deliveries`), three permissions (`sql/966`), a worker purge grant (`sql/967`). No column was added to an existing table; one partial index was added to `awcms_commerce_whatsapp_messages` for the correlation-id join.

- **Where the code is.** `domain/document-delivery.ts` (vocabulary, the request validator, the pure message builders, the versioned template contract, the private-link token — pure), `application/document-delivery-directory.ts` (request / history / link resolution), `application/documents-http.ts` (`requireDocumentDeliveryFeature`), the routes `src/pages/api/v1/commerce/document-deliveries/index.ts` and `src/pages/api/v1/commerce/storefront/document-links/[token].ts`, and the admin dialog `src/components/CommerceDeliveryDialog.astro` + `src/lib/ui/commerce-delivery-dialog-client.ts`.
- **The rules a change must keep.** No third queue: enqueue into the channel's existing outbox, never call a provider. Build the message from a stored source only (no live order read — a test pins it). The recipient is stored masked; the raw link token is never stored, returned or logged. The e-mail uses the base category `derived.transactional` (a derived category is invisible to the separate `email:dispatch` process). Changing the variable list or wording of either template bumps `DOCUMENT_DELIVERY_TEMPLATE_VERSION`. The request row is append-only; a re-send is a new row.
- **Feature flag.** `features.documentDelivery` defaults OFF and also requires `documents`.
- **Permissions.** `commerce.document_deliveries.{read,create}`, `commerce.document_delivery_overrides.create` — existing `AccessAction` verbs only.
- **Events.** `awcms.commerce.document.delivery_requested`; audit `document_delivery.{request,denied,link_opened,link_expired}` (ids, numbers, channel, status, masked recipient — never an address, name or body).
- **Env.** `COMMERCE_DOCUMENT_LINK_BASE_URL` (optional; falls back to `APP_URL`).
- **Deferred.** Customer-requested resend, PDF, push, automatic delivery on payment/status change, a WhatsApp opt-out list, link revocation — see [ADR-0034](../../../../../docs/adr/0034-commercial-documents-are-delivered-through-the-existing-outboxes-as-transactional-messages-built-from-immutable-sources.md).
  | Piece                   | Where                                                                                                                    | What it does                                                                                                                                                                                                                                                                                                                                                                                       |
  | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Schema                  | `sql/950`, `sql/951`, `sql/952`                                                                                          | `awcms_commerce_loyalty_programs` (versioned, effective-dated earn rules), `_accounts` (one per customer, projected `balance`/`version`), `_ledger` (append-only; kinds `earn`/`redeem`/`expire`/`adjustment`/`reversal`; unique per-tenant `idempotency_key`; composite `(tenant_id, id)` FKs). FORCE RLS; `awcms_app` is REVOKEd UPDATE/DELETE on the ledger and a trigger rejects every UPDATE. |
  | Domain                  | `domain/loyalty.ts`, `loyalty-earn.ts`, `loyalty-lots.ts`, `loyalty-validation.ts`                                       | Integer types and sign rules; the earn rule in integer cents with explicit FLOOR rounding; the pure lot replay (earliest-expiry-first allocation) behind expiry and reversal; request validation.                                                                                                                                                                                                  |
  | Ledger (the one writer) | `application/loyalty-ledger.ts`                                                                                          | `appendLedgerEntry` (idempotency key, next `account_seq`, running `balance_after`, projection update, `loyalty.entry_recorded` event — one transaction); `earnPointsForPaidOrder`, `reverseEarnForCancelledOrder`, `redeemPoints`, `adjustPoints`, `expireDueLoyaltyPointsForTenant`, `reconcileLoyaltyForTenant`, `fetchLoyaltySummary`.                                                          |
  | Programs                | `application/loyalty-program-directory.ts`                                                                               | Draft -> active -> retired. Activation is immediate and closes the open version in the same transaction under a per-tenant advisory lock; an active/retired version is immutable (a ledger row names the version it earned under).                                                                                                                                                                 |
  | Earn / reverse          | `commerce/module.ts` `domainEventConsumers` (ADR-0134)                                                                   | `commerce.order_paid_loyalty_earner` (`order.paid`) and `commerce.order_cancelled_loyalty_reverser` (`order.cancelled`) — loyalty never touches `order-directory.ts`, `pos-directory.ts`, pricing or the payment webhook paths; they already publish those events.                                                                                                                                 |
  | Jobs                    | `scripts/commerce-loyalty-expire.ts`, `scripts/commerce-loyalty-reconcile.ts`                                            | `commerce:loyalty:expire` (hourly, append-only, idempotent, 200 accounts/tenant/run) and `commerce:loyalty:reconcile` (daily, read-only, non-zero exit on drift).                                                                                                                                                                                                                                  |
  | Routes                  | `pages/api/v1/commerce/loyalty/**`, `pages/api/v1/commerce/storefront/account/loyalty/index.ts`                          | Owner: programs (list/create/get/patch/activate/retire), accounts (list + `?phone=` lookup, get, ledger, **redeem**, **adjust**), summary, reconcile. Customer: bearer-secured own balance + history (ADR-0016 D3), customer id from the session only.                                                                                                                                             |
  | Admin screen            | `pages/admin/commerce-loyalty.astro`                                                                                     | Key figures from the ledger, program versions (create draft / activate / retire with confirm dialogs), customer lookup with ledger + redeem + adjust forms (each behind its own permission), a read-only balance check with an explicit confirmed repair.                                                                                                                                          |
  | Permissions             | `domain/commerce-permissions.ts`, `sql/952`                                                                              | `commerce.loyalty.read`, `commerce.loyalty.manage` (high-risk), `commerce.loyalty_adjustments.create`, `commerce.loyalty_redemptions.create` — three activity codes, because `AccessAction` (upstream-owned) has no `adjust`/`redeem` member.                                                                                                                                                      |
  | Tests                   | `tests/commerce-loyalty-{earn,lots,validation,routes}.test.ts`, `tests/integration/commerce-loyalty.integration.test.ts` | Unit: integer/floor arithmetic, the lot replay and its accounting identity (200 generated ledgers), validation, structural owner-scoping/one-writer guards. Integration (real Postgres): replay-once earn, concurrent redemption, expiry idempotency, reversal, append-only, RLS, BOLA, reconcile, summary, worker-role grants.                                                                    |

**Rules worth knowing before you change anything**

- Earn is **exactly once per order** (`earn:order:<id>` key + the consumer
  marker), from the order row's `subtotal - discount` only, for the program
  version effective at `paid_at`. Walk-in/blocked customers and cancelled
  orders never earn; enabling the feature later is not retroactive.
- **Expiry** is per earn lot, earliest-expiry-first. `expire` rows are
  appended, never an update; a fully-spent lot gets a zero-point marker so the
  scan terminates. A redemption/adjustment/reversal expires the account's due
  lots itself under the lock, so lapsed points can never be spent.
- **Reversal** is a compensating `reversal` row for the cancelled order's earn,
  never a delete. It takes back what has not already lapsed, including points
  already spent, so a balance can go **negative** (and blocks redemption). A
  manual negative adjustment may not.
- Redemption **records the points debit only**. Turning points into a discount
  at checkout needs #285's tender model and is deferred (ADR-0026).

## Typed catalog attributes & CSV import/export — IMPLEMENTED (Issue #291, epic #281 — ADR-0027)

Tenant-defined, **typed** custom attributes on products and variants, filtered through an allowlisted grammar, plus a validate-then-apply CSV import and a formula-safe export. Everything below lives inside this one module (ADR-0008); the root [ADR-0027](../../../../../docs/adr/0027-catalog-custom-attributes-are-typed-and-allowlisted.md) has the reasoning, the threat model, the rollback strategy and the measured query plans.

| Piece          | File                                                                                                                                                                     | What it owns                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Value grammar  | `domain/attribute-value.ts`                                                                                                                                              | The locale-independent parse/normalise of every type (`1234.5` yes, `1,5` no), the exact `value × 10^6` scaled-integer representation, canonical strings, wire values                                                                              |
| Definitions    | `domain/attribute-definition.ts`, `application/attribute-definition-directory.ts`                                                                                        | The closed constraint schema, immutable `key`/`valueType`, the 100-per-tenant cap, enum options unique case-insensitively, the in-use refusals on update                                                                                           |
| Assignments    | `domain/attribute-assignment.ts`, `application/attribute-value-directory.ts`                                                                                             | ONE validator for a `{key: value \| null}` map (the attribute endpoints, the product forms and the CSV import all call it), the upsert/soft-clear writes, `loadAttributeSets` (audience-aware), `attachPublicAttributes` (additive `attributes[]`) |
| Filter grammar | `domain/attribute-filter.ts`, `application/attribute-filter-sql.ts`                                                                                                      | `attr=<key>:<op>:<value>`: shape check, key → definition id, operator/type legality, typed operand; then ONE literal SQL template per (type, operator) with bound parameters                                                                       |
| CSV            | `domain/catalog-csv.ts`                                                                                                                                                  | RFC 4180 reader/writer with limits; formula neutralisation (and its reversal on import)                                                                                                                                                            |
| Import         | `domain/catalog-import.ts`, `application/catalog-import.ts`                                                                                                              | The file contract (core columns + `attr:<key>`, no media column), `planCatalogImport` (SELECT-only), `applyCatalogImport` (same plan, one savepoint, batch row + audit)                                                                            |
| Export         | `application/catalog-export.ts`                                                                                                                                          | Bounded keyset pages → one CSV, audited                                                                                                                                                                                                            |
| Routes         | `pages/api/v1/commerce/attributes/**`, `products/[id]/attributes.ts`, `products/[id]/variants/[variantId]/attributes.ts`, `products/import.ts`, `products/export.csv.ts` | Thin; `defineTenantRoute`; `import` also needs `create` + `update` to apply                                                                                                                                                                        |
| Screens        | `pages/admin/commerce-attributes.astro`, `commerce-catalog-import.astro`, and the attribute forms/filters/export link in `commerce.astro`                                | Components `CommerceAttributeInputs.astro`, `CommerceAttributeConstraintFields.astro`; client helpers `lib/ui/commerce-attributes-client.ts`, `commerce-catalog-import-client.ts`                                                                  |

### Rules a change here must keep

- **No SQL text from a request.** `attribute-filter-sql.ts` has no `tx.unsafe`, no `${column}`, no `${operator}`; adding an operator or a type is a compile error until it gets its own literal template (the `switch`es are exhaustive). A source-level test and an injection-payload integration test enforce it.
- **Numbers are exact and locale-free.** Never `Number(...)`, `parseFloat` or `Intl` on an attribute value; go through `parseAttributeValue`. The storage column is a scaled `bigint` _because_ `numeric` comparisons cannot use an index under FORCE RLS (leakproof operators only) — do not "simplify" it back.
- **Two audiences.** The catalog API (`GET /products…`) is the PUBLIC audience: only `filterable && visible_public` keys filter, only `visible_public` values are returned, only `searchable && visible_public` attributes join `q`. The full set is `attributes.read`-gated, never `products.read` (a storefront credential holds that).
- **Every read, filter and uniqueness check repeats `deleted_at IS NULL`** on the values table; clearing a value is a soft delete.
- **The import never forks validation.** It calls `validateCreateProductInput`/`validateUpdateProductInput`/`validateAttributeAssignments` and `createProduct`/`updateProduct`; a faster private write path would bypass audit, events, the status machine and uniqueness. Dry-run and apply share `planCatalogImport`.
- **An import accepts no media reference and does no I/O but the database.** An unknown column rejects the file.
- **An import writes in passes** (`writePlannedRows`): add the new products, `awcms_commerce_analyze_catalog()` (`sql/1083`, from 100 rows on), finish the new ones, lock the stock mode when the file sets a stock, then the existing products in ascending id, read their stored values again, change them. Do not merge the passes back into one loop per row: without fresh statistics each later lookup can read the whole catalog (issue #727), and without the lock step two imports can deadlock. Compare with stored values only after the lock: a value read before it can be out of date, and audit and events would then name a change that nobody made.

### Permissions

`commerce.attributes.read`/`.manage` (definitions are schema: one high-risk action), `commerce.products.export` and `commerce.products.import` (new `import` access action, high-risk beside `export`). A product's attribute _values_ are written with `commerce.products.update` and read in full with `commerce.attributes.read`.

## Gift cards and store credit — IMPLEMENTED (Issue #288, epic #281 — [ADR-0030](../../../../../docs/adr/0030-stored-value-is-a-closed-loop-liability-ledger.md))

Three tables (`sql/985`: `awcms_commerce_stored_value_programs`, `…_accounts`, `…_ledger`), the payment-ledger integration (`sql/986`: `stored_value_account_id`, the two tender types, the deferred pairing trigger, the widened `payment_method` hint), seven permissions (`sql/987`), worker purge grants (`sql/988`).

- **Where the code is.** `domain/stored-value.ts` (vocabulary, the code — generation, normalisation, check character, tenant-scoped hash, mask —, signed cents, `evaluateEntry` and `replayLedger`, validators; pure), `domain/stored-value-lifecycle.ts` (the three `dataLifecycle` and `subjectData` descriptors), `application/stored-value-ledger.ts` (**the one writer**: `appendStoredValueEntry`, the account lock, `settleLapse`, and the redeem/refund hooks the payment ledger calls), `application/stored-value-directory.ts` (programs, issue, load/adjust/status, the expiry sweep, reads, the liability report, reconcile), `application/stored-value-tender.ts` (code → account resolution with the lookup throttle, the POS preflight, the typed refusals, `redactTendersForHash`), `application/stored-value-http.ts` (the feature gate and the one mapping of refusals to responses).
- **The rules a change must keep.** The ledger is append-only and the database trigger is the only thing that moves an account's `balance`/`version`/`status` — never write an `UPDATE` of them (the one exception is reconcile's repair, which the database accepts only for the exact ledger sums); the lock order is order row → account row (`FOR NO KEY UPDATE`, never `FOR UPDATE`); a stored-value refusal is decided BEFORE any row is written (a returned response commits — only a thrown error rolls back), and an invariant violation after the preflight throws `StoredValueInvariantError`, which no route maps; the plaintext code never reaches a table, a log, an audit attribute, an event payload or the idempotency store (hash it with `hashStoredValueCode` / `redactTendersForHash`); every failed code lookup is the one neutral `STORED_VALUE_NOT_FOUND`; there is no cash-out and no transfer, and a refund goes back to the account the payment drew on or not at all.
- **Feature flag.** `features.storedValue` (`domain/commerce-features.ts`) defaults OFF — with `register`, the only flags that do. Off: the owner routes answer `409 FEATURE_DISABLED`, the sidebar entry is hidden and a card tender is refused before anything is written (a reversal of an existing card payment is not gated: it compensates data that exists).
- **Permissions.** `commerce.stored_value_programs.{read,update}`, `commerce.stored_value.{read,create,update}`, `commerce.stored_value_adjustments.create`, `commerce.stored_value_reconcile.approve` — existing `AccessAction` verbs only; redeeming is a tender on `commerce.pos.create` / `commerce.payments.create`, not one of them.
- **Events.** `awcms.commerce.stored_value.entry_recorded` on the `commerce.stored_value_account` aggregate (one per ledger entry); audit `stored_value.*` / `stored_value_program.update` (ids, kinds, money — never the code, the customer or the free text).
- **Screens.** `/admin/commerce-stored-value`; gift-card / store-credit tender lines on `/admin/commerce-pos` and `/admin/commerce-orders/[id]` (only with the feature on); the "Gift cards and store credit" toggle in the settings screen.
- **Deferred.** A scheduled expiry job, any public lookup/redeem or customer balance view, refund to a lapsed card, cash-out/transfer (rejected), selling a card as a catalogue product, store credit from a return — see [ADR-0030](../../../../../docs/adr/0030-stored-value-is-a-closed-loop-liability-ledger.md).

## Returns, refunds and exchanges — IMPLEMENTED (Issue #287, epic #281 — [ADR-0033](../../../../../docs/adr/0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md))

Four tables (`sql/994`: `awcms_commerce_returns`, `…_return_lines`, `…_refunds`, `…_refund_compensations`), the integrations on existing tables (`sql/995`: `order_events.return_id`, the payment-ledger reversal cap trigger, the loyalty `refund` source, `affiliate_commissions.adjusted_amount`), the five permissions (`sql/996`) and the retention worker's grants (`sql/997`).

- **Where the code is.** `domain/returns.ts` (vocabulary, the per-unit cent decomposition, largest-remainder discount allocation, refund planning, proportional arithmetic, validators; pure), `domain/returns-lifecycle.ts` (retention / subject-data descriptors), `application/return-directory.ts` (create, later refund, exchange link, reconcile), `application/refund-settlement.ts` (settling one leg — the only place a refund becomes a fact), `application/refund-execution.ts` (the provider call outside every transaction; offline settlement), `application/return-inventory-port.ts` (the stock boundary), `application/return-records.ts` (reads), `application/return-http.ts` (the one outcome → response mapping).
- **The rules a change must keep.** Nothing finalised is edited: no `UPDATE` of an order, an order item or a payment allocation (a test scans for it). Every refusal is decided BEFORE the first write (`checkRefundSettlement`) — a route that returns a response commits its transaction. Lock order: order row → order-item rows (by id) → payment / gift-card / drawer rows. The provider is called from exactly one place and never with a transaction open; it is handed the refund leg's id as its idempotency key on every attempt. Stock is touched only by the inventory port; loyalty only by `loyalty-ledger.ts`.
- **Inventory boundary.** `restock` lines go back through `ReturnInventoryPort`, `damaged`/`quarantine` are recorded and change no sellable stock. #282 landed as `ledgerInventoryPort` beside `singleCountInventoryPort`; `modeAwareInventoryPort` (the default) picks one per tenant — see "Stock authority" below.
- **Feature flag.** `features.returns` (`domain/commerce-features.ts`) defaults OFF. Off: the owner routes answer `409 FEATURE_DISABLED` and the order detail shows no panel.
- **Permissions.** `commerce.returns.{read,create}`, `commerce.refunds.{read,create}`, `commerce.refunds_offline.approve` — existing `AccessAction` verbs only; a refund leg also needs `commerce.payments.revoke`.
- **Events.** `awcms.commerce.return.recorded`, `awcms.commerce.refund.settled` on the `commerce.return` aggregate; audit `return.create`, `return.refund`, `return.link_exchange`, `refund.settle`.
- **Screens.** The order detail's "Returns and refunds" panel and wizard (`src/components/CommerceReturnsPanel.astro`, `src/lib/ui/commerce-returns-client.ts`); the "Returns, refunds and exchanges" toggle in the settings screen.
- **Sales reports.** `sales-report-deltas.ts` / `sales-report-projection.ts` net a `returned` order event (and, for a later cancellation, the earlier returns) so the three projections stay equal to a rebuild.
- **Deferred.** Multi-location stock movements, automatic tax/insurance refund, customer-initiated requests, a scheduled refund job, voiding an open return, a returns report — see [ADR-0033](../../../../../docs/adr/0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md).

## Access to purchased content - IMPLEMENTED (Issues #267 and #268; when it opens and closes: [ADR-0069](../../../../../docs/adr/0069-access-to-a-purchased-download-follows-the-orders-money.md))

A product can carry one private file (`PUT /api/v1/commerce/products/{id}/protected-media`; `404` for a product that the tenant does not have). A signed-in customer gets a short-lived link to it from `GET /api/v1/commerce/storefront/products/{productId}/download` while one of their orders gives access.

- **Who decides.** Only `application/commerce-entitlement-directory.ts`. The row in `awcms_commerce_entitlements` says who bought which product in which order, and the order says whether that gives access now. Ask `verifyEntitlement`. Never read the `status` column for a decision: it only says whether an administrator revoked the row. `apps/cms/tests/commerce-entitlement-domain.test.ts` fails when another file queries the table.
- **The rule.** Access is open while the order is paid in full. It is closed when the order is canceled, deleted or refunded in full, or when an administrator revoked the row. A deposit opens nothing. A partial refund closes nothing, and neither does a return that gives no money back: there an administrator decides. What counts is the payment ledger, so a refund made at the payment provider closes nothing until staff cancel the order or book the reversal.
- **Where the rows come from.** The consumer `commerce.order_paid_entitlement_grantor` adds them at `order.paid`, and for a deposit order at `order.settled`. `commerce:entitlements:backfill` adds what is missing.

## POS operational reports — IMPLEMENTED (Issue #296, epic #281 — [ADR-0035](../../../../../docs/adr/0035-pos-operational-reports-are-commerce-projections-over-the-existing-ledgers-on-the-reporting-engine.md))

Five more `reportingProjections` (plus the returns one, below) on the sales-report mechanism above (no new engine): `commerce.pos_tender_daily`, `commerce.pos_cash_up_variance`, `commerce.pos_expense_daily`, `commerce.pos_loyalty_daily`, `commerce.pos_stored_value_daily` (`sql/998`–`999`).

| Piece                    | Where                                                                                                                                            | What it does                                                                                                                                                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delta rules              | `domain/operational-report-deltas.ts` (pure)                                                                                                     | Tender leg → payment/reversal columns on the settlement day and register; close line + correction → expected/counted/adjustment on the close day; expense posting / reversal → posted / reversed columns on the occurred-on date; ledger entry → signed bucket on its local day |
| Keys, families           | `domain/operational-report-keys.ts`                                                                                                              | Projection, stream, metric and control keys; `OPERATIONAL_REPORT_FAMILIES` (feature gate, projection) — the registry a new family (returns, inventory, tax) adds one entry to                                                                                                   |
| Sinks + hooks            | `application/operational-report-projection.ts`                                                                                                   | One `load*Deltas` per source (shared by the sink and by reconciliation), additive upserts, `walkSource` (text-cursor paging), the `ProjectionDimensionalContract` of each projection                                                                                            |
| Source views             | `sql/998` `awcms_commerce_report_src_*`                                                                                                          | `security_invoker` views of the rows whose cursor is set — the engine's rebuild scan cannot take a NULL cursor                                                                                                                                                                  |
| Reads, CSV               | `application/operational-report-directory.ts`, `domain/operational-report-csv.ts`                                                                | Range reports with exact-cent `summary` arrays and `enabled` gating; formula-neutralised CSV (reuses `csvCell`/`csvNumber`)                                                                                                                                                     |
| Routes                   | `src/pages/api/v1/reports/commerce/operational-*.ts` and `.csv.ts`                                                                               | Ten routes, each with its own literal guard (`commerce.report_<family>.read` / `.export`); the CSV routes audit the export                                                                                                                                                      |
| Screen                   | `src/components/CommerceOperationalReports.astro` on `/admin/commerce-reports`                                                                   | Five panels, each shown only to a holder of the family's `read` key and hidden while its feature is off                                                                                                                                                                         |
| Retention / subject data | `domain/operational-report-lifecycle.ts`                                                                                                         | Cursor `day`, 3650-day ceiling; the cash-up table names the cashier uuid (staff)                                                                                                                                                                                                |
| Tests                    | `tests/commerce-operational-report-{domain,permissions}.test.ts`, `tests/integration/commerce-operational-reports{,-routes}.integration.test.ts` | Rules and timezone boundaries; permission separation; live = rebuild byte for byte, reconcile drift and tamper detection, late events, feature off, RLS, BOLA, CSV and audit                                                                                                    |

**Returns & refunds slice — IMPLEMENTED (Issue #316).** A sixth projection, `commerce.pos_returns_daily` (`sql/945` table + worker grant, `sql/946` the `commerce.report_returns.read|export` pair), following ADR-0035 D1's contract and its addendum. Three streams into the one long table `awcms_commerce_report_returns_daily` (`(day, register_id, section, bucket, detail)`): `awcms_commerce_returns` (`section = return`: returns and exchanges recorded, with the refund total), `awcms_commerce_return_lines` (`section = disposition`: lines, units and value by `restock` / `damaged` = written off / `quarantine`) and the payment ledger's reversal legs that a refund points at (`section = refund`: legs and money by tender and by `original_tender` / `store_credit`). Loaders `loadReturnDeltas`, `loadReturnLineDeltas`, `loadRefundLegDeltas` live in `application/operational-report-projection.ts` and feed both the sinks and the control totals; the rules are `computeReturnDelta`, `computeReturnLineDelta`, `computeRefundLegDelta` in `domain/operational-report-deltas.ts`. No `security_invoker` view is added: the sources' cursors are NOT NULL from insert, and the refund stream reads the sql/998 allocation view. Gated on the `returns` feature (`enabled: false` while off); routes `operational-returns` and `.csv`; a panel on `/admin/commerce-reports`. Test: `tests/integration/commerce-returns-report.integration.test.ts`.

**Deferred by name:** receiving (#283), margin, discounts and a bundle report (#290 shipped bundles; the report is deferred, ADR-0036 D8) — see ADR-0035 D1 (stock balance/movement/low-stock are the upstream `inventory` screens and projection, ADR-0038 D8; tax is the `tax` module's own report, ADR-0039 D5).

## Stock authority: counter or inventory ledger — IMPLEMENTED (Issue #282, epic #281 — [ADR-0038](../../../../../docs/adr/0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md))

- **Mode.** `awcms_commerce_store_settings.inventory_mode` (`counter` default | `ledger`) and `inventory_location_id` (composite FK to `awcms_inventory_locations`), `sql/947`. Columns, not part of the settings jsonb; in `ledger` mode a settings reset replaces the blob and never stamps `deleted_at` (the retention purge would otherwise delete the row that carries the mode).
- **One seam.** `application/commerce-inventory.ts` is the only file that names `inventoryLedgerPortAdapter` (lazily — the adapter's import chain reaches the consumer registry). `resolveInventoryConfig` reads the mode under a shared advisory lock; the cut-over and the rollback hold the exclusive one. `withInventorySavepoint` runs a stock-moving unit in a savepoint in `ledger` mode so a refusal (`InventoryLedgerRefusedError`) leaves nothing behind.
- **Counts.** Before an order writes, `application/order-counts.ts` locks what it takes from, in one order for everyone ([ADR-0072](../../../../../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md)): in `counter` mode the products and variants, in both modes the flash-sale rows and the voucher. A cancel, an expiry and a return lock the same rows in the same order. A cancel gives back only the units that no return has dealt with. In `ledger` mode the ledger guards the stock when the sale is posted. A booking locks only the flash sale its price comes from, after its hold is placed: it has the flash price for every night or for none (D8).
- **Writes.** `createOrderFromCart` / `createPosOrder` → `sale` per line (`commerce_order`, order id, order-item id); `transitionOrderStatus` cancel/expiry → `sale_return` (`commerce_order_restock`); `createReturn` → `ledgerInventoryPort` (`commerce_return`, return id, return-line id). Posted sorted by `(itemType, itemRef, line)`; `stock` is written through as `max(0, floor(balanceAfter))`. Out of stock is `cart_changed` / `PosCartChangedError`; any other refusal is `409 INVENTORY_UNAVAILABLE`.
- **Cache upkeep.** `application/commerce-inventory-cache-projector.ts`, declared in `commerce/module.ts` `domainEventConsumers` (ADR-0134) as `commerce.inventory_stock_cache_projector` on `awcms.inventory.movement.posted`: re-reads `getOnHand`, never the payload, only for the sales location and `commerce.*` items.
- **Cut-over.** `application/commerce-inventory-cutover.ts` + `scripts/commerce-inventory-cutover.ts` (`bun run commerce:inventory:cutover`, dry-run by default). Openings are not on the port, so the script (a composition root) passes the inventory module's own posting core in as a callback.
- **Operator API.** `GET /api/v1/commerce/inventory`, `GET …/reconciliation`, `POST …/resync`, `POST …/rollback` (`application/commerce-inventory-reconciliation.ts`; `commerce.inventory.read` / `.configure`).
- **Procurement (#283).** Upstream's `procurement` is the consumer; commerce adds only a convention, a lookup and a check. A procurement line that stocks commerce goods uses `itemType` `commerce.variant` (variant uuid) or `commerce.product` (uuid of a product with no live variant), unit `unit`, at the sales location (or elsewhere, then a `transfer`); `GET /api/v1/commerce/inventory/items?q=` (`application/commerce-inventory-items.ts`, `commerce.inventory.read`, keyset, at most 50) resolves a SKU to that reference. A `counter` tenant's receipt does not change commerce stock - cut over first. The reconciliation's first page also reports `orphans` (`listLedgerOrphans`: non-zero `commerce.*` balances at the sales location naming no live unit; listed through `InventoryLedgerPort.listBalances`, classified per page against commerce's tables; the scan is capped at `ORPHAN_SCAN_MAX_PAGES`, which also sets `truncated`). Receiving reports are upstream's `procurement.*` projections. Test: `tests/integration/commerce-procurement-stock-flow.integration.test.ts`, `…/commerce-inventory-items-routes.integration.test.ts`.
- **Edits.** `assertStockWritable` in the product/variant directories and a plan-time row error in the CSV import refuse a stock change in `ledger` mode (`409 STOCK_MANAGED_BY_INVENTORY`). An edit that leaves `stock` out keeps the count the database has at that moment; the product form sends the field only when somebody changed it (`lib/ui/commerce-row-edit.ts`).
- **Tests.** `tests/commerce-inventory-domain.test.ts`, `tests/commerce-inventory-permissions.test.ts`, `tests/integration/commerce-inventory-adapter.integration.test.ts`.

## Tax: the flat percentage, or the `tax` module — IMPLEMENTED (Issue #293, epic #281 — [ADR-0039](../../../../../docs/adr/0039-commerce-tax-is-computed-by-the-tax-module-behind-a-per-tenant-mode.md))

`commerce` depends on the `tax` module (ADR-0127) and calls its application functions in process; there is no network call and no `_shared/ports/` tax port.

| Piece     | Where                                                                                                                                                              | What it does                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mode      | `awcms_commerce_store_settings.tax_mode` / `tax_profile_code` (`sql/948`), `application/tax-adapter-directory.ts` (`fetchTaxAdapterConfig`, `setTaxAdapterConfig`) | `flat` (default) = `quoteCart`'s original `percent` of `subtotal − voucher`; `engine` = the tax module. Real columns, read-only on `GET /store-settings`, a `PUT` carrying them is refused. A settings reset never erases an engine row                                                                                                                                                                                       |
| Mapping   | `domain/tax-adapter.ts` (pure)                                                                                                                                     | A quote becomes tax lines (`quantity`, `unitPrice`, the voucher allocated across lines by largest remainder in cents, the product's category); engine tax equals the flat figure exactly for the same percentage/mode/rounding (seeded property test); inclusive pricing is not added to the total; a refusal (`TAX_RULE_VERSION_NOT_FOUND`, `TAX_RULE_NOT_FOUND`, a scale other than 2) sets `tax.error` and blocks checkout |
| Quote     | `domain/cart-quote.ts` + `application/cart-quote-service.ts`                                                                                                       | Resolves the version for the store's `Asia/Jakarta` business date and the products' `tax_category_code`; the pure `quoteCart` calls the calculator. `tax` gains `mode`, `inclusive`, `error`, `engine` (additive)                                                                                                                                                                                                             |
| Placement | `order-directory.ts`, `pos-directory.ts` -> `finaliseOrderTax`                                                                                                     | One snapshot per order (`documentType = "order"`, line refs = order item ids) in the same transaction, `awcms_commerce_orders.tax_snapshot_id` stored, audit `tax.snapshot.finalise` + the module's outbox event; fails closed (`OrderTaxMismatchError`) if the snapshot's tax differs from the priced tax                                                                                                                    |
| Reversal  | `return-directory.ts`, `order-directory.ts` -> `reverseOrderTaxForReturn` / `reverseOrderTaxForCancellation`                                                       | From the ORIGINAL snapshot: a return reverses the returned units (reversal line `{ lineRef: order item id, quantity }`, document id `return:<id>`); a cancel/expiry reverses what remains. Flat-mode and pre-cut-over orders have no snapshot: no-op                                                                                                                                                                          |
| Cut-over  | `scripts/commerce-tax-cutover.ts` -> `application/tax-cutover.ts`                                                                                                  | Ops-only, dry-run by default: derive and publish `store-default`, shadow-parity over recent orders (refuse unless exact), flip `tax_mode`; `--rollback`                                                                                                                                                                                                                                                                       |
| Admin     | `src/pages/admin/commerce.astro`, `commerce-settings.astro`                                                                                                        | Product Tax category field; read-only mode badge linking to `/admin/tax`                                                                                                                                                                                                                                                                                                                                                      |
| Tests     | `tests/commerce-tax-adapter.test.ts`, `tests/integration/commerce-tax-adapter.integration.test.ts`                                                                 | Parity (2,000 + 500 seeded carts), allocation, categories, inclusive pricing, refusals; flat unchanged, cut-over/refusal/rollback, one snapshot per storefront and POS order, replay, history immutability, return/cancel/expiry reversals (worker role), RLS and the composite FK, client tax ignored                                                                                                                        |

- **Tax reports are the tax module's** (`tax.snapshot_activity`, `GET /api/v1/tax/reports/reconciliation`), not a commerce slice (ADR-0039 D5). The sales projections keep reading the order's `tax` column, which in engine mode is the snapshot's figure.
- **Tax refund (issue #323).** A return refunds the tax charged on the returned units: `refund_total = goods_gross − discount_share + shipping_refund + tax_refund` (`sql/1000`). Flat mode (and an order with no tax snapshot) prorates the order's tax per unit with the same decomposition as goods and discount; engine mode with exclusive pricing refunds exactly the reversal snapshot's tax total, so the money and the tax ledger agree; inclusive pricing adds nothing (the tax is inside the goods value). See ADR-0033's tax addendum. The insurance fee is still not refunded.
- **Regulatory neutrality.** No rate is asserted here; a rate or regulation change is a new effective-dated version authored in `/admin/tax` (ADR-0039 D6). Coretax / e-Faktur export is out of scope.

## Bundles: item kits stocked through their components — IMPLEMENTED (Issue #290, epic #281 — [ADR-0036](../../../../../docs/adr/0036-bundles-are-component-stocked-products-sold-as-one-line.md))

- **Model.** A bundle is a product with `kind = 'bundle'` (`sql/953`); it has no variants, no stock of its own (the column is held at `0`; the read model reports the computed availability as `stock`), is not a service product and is not flash-sale eligible. Its 1–20 components are `awcms_commerce_bundle_components` rows (composite tenant FKs, FORCE RLS). **No nesting**: a trigger refuses a component that is a bundle and a product used as a component becoming one, so cycles cannot exist. (Not to be confused with `type = 'bundle'` from issue #266, a descriptive type with no stock semantics.)
- **Pricing.** `bundle_pricing` `fixed` (the product's own price) or `derived` (Σ component list price × quantity less `bundle_discount_percent`, half-up to the cent) — `domain/bundle.ts`, integer cents. A derived bundle's public `finalPrice` carries the derived price; `price` is left alone.
- **One line, one snapshot.** `application/cart-quote-service.ts` folds a bundle into its product snapshot (`stock` = `min floor(component stock / quantity)`); a bundle sells as ONE order item, plus append-only `awcms_commerce_order_item_components` rows (`sql/954`: units, text as sold, `allocated_value` split by largest remainder, Σ = line total) written by `application/bundle-directory.ts`'s `sellBundleLine`.
- **Stock.** The bundle line moves nothing; its components do. `counter`: components are locked and compared like every other count of the order (ADR-0072), then decremented. `ledger`: one `sale` per component through the ADR-0038 seam, source line `<orderItemId>:c<position>`, sorted with every other line in the same savepoint. Cancel/expiry (`commerce_order_restock`) and a whole-bundle return (`commerce_return`, `<returnLineId>:c<position>`) read the snapshot, never the current definition.
- **Tax.** One line, taxed by the bundle product's own tax category (per-component classes deferred).
- **Admin.** The product form has a Bundle toggle, a pricing strategy, a discount percent and a `SKU x quantity` contents textarea (`lib/ui/commerce-bundle-form.ts`); `POST/PATCH /products` take `kind`, `bundlePricing`, `bundleDiscountPercent` and `bundleComponents` (ids or SKUs). No new permission. POS search and barcode scan find a bundle like any product; the storefront product page lists "Isi paket".
- **Tests.** `tests/commerce-bundles-domain.test.ts`, `tests/commerce-bundle-form.test.ts`, `tests/integration/commerce-bundles.integration.test.ts`; storefront (workspace `apps/storefront`, the `paket-build-smoke` build-smoke test).

## Customer retention — IMPLEMENTED (Issue #364, epic #280 — [ADR-0044](../../../../../docs/adr/0044-customer-retention-is-a-per-customer-recompute-projection-on-the-reporting-engine.md))

The commerce-only half of the metrics spec's section 6 ([metric contracts](../../../../../docs/aw-business-platform-metrics.md)): the 90-day repeat rate of customer cohorts, as the `reporting` projection `commerce.customer_retention` (`sql/1020`–`1021`). No second analytics store, no engine change, no domain event or consumer.

- **Where the code is.** `domain/retention.ts` (qualifying order, per-customer derivation, cohort months and windows, tallies, restatement rule, control totals, range — pure), `application/retention-projection.ts` (the two cursor-stream sinks and the dimensional hooks — the DB half), `application/retention-report-directory.ts` (the read), `domain/retention-csv.ts`, `domain/retention-lifecycle.ts`, `src/pages/api/v1/reports/commerce/retention{,.csv}.ts`, `src/components/CommerceRetentionReport.astro`.
- **The rules a change must keep.** The sink RECOMPUTES a customer from their current orders; it never applies a delta (a late event moves a customer between cohorts). The blocked, purged and walk-in exclusions are applied at READ (a join), not stored. "Within 90 days" is `<= 90 × 24 h` evaluated at read. The restatement log is written only while no rebuild run is `running` and is left alone by a rebuild's reset.
- **Feature flag.** `features.retention` defaults OFF: the routes answer `200 enabled: false`, the panel is hidden, the CSV is a header row.
- **Permissions.** `commerce.report_retention.{read,export}`, not implied by `reporting.dashboard.read` or `commerce.customers.read`. Every CSV is audited (`retention_report.export`).
- **Deferred.** The booking input (after Wave C), a CRM win-back list, a configurable N, `profile_identity` harmonisation of customer ids.

## CRM segments — IMPLEMENTED (Issue #360, epic #280 — [ADR-0042](../../../../../docs/adr/0042-crm-segments-are-immutable-versioned-closed-vocabulary-rules-evaluated-on-demand.md))

Behind the `features.segments` flag (default OFF). A segment is a saved, named, versioned rule over customers; membership is derived on demand and never stored.

| Layer       | Where                                                                                                                                                                | Notes                                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema      | `sql/1001`–`1005`, `1060`                                                                                                                                            | `awcms_commerce_segments` (head), `awcms_commerce_segment_versions` (immutable: no UPDATE/DELETE for `awcms_app`, a trigger refuses UPDATE for everyone), one partial covering index on paid orders, seven permissions, worker grants                                                                                                                                         |
| Domain      | `domain/segment-rules.ts`, `domain/segment.ts`, `domain/segment-lifecycle.ts`                                                                                        | The CLOSED vocabulary (`FIELD_SPECS`) and its validator with `SEGMENT_RULE_LIMITS` (depth 4, 25 nodes, 10 children, 3 windows, 8 KiB); request validators (a body key outside the allow-list, such as `tenantId`, is refused by name); `SEGMENT_EVALUATION_LIMITS`; small-group suppression (<5); masking; the formula-neutral CSV; `dataLifecycle`/`subjectData` descriptors |
| SQL         | `application/segment-sql.ts`                                                                                                                                         | One literal template per (field, operator); operands bound; eligibility (live, active, not the walk-in placeholder) before the rule; one grouped scan of paid orders for every order fact; an unread relation is not joined                                                                                                                                                   |
| Evaluation  | `application/segment-evaluator.ts`                                                                                                                                   | `runBoundedEvaluation`: advisory try-locks (2/tenant, 1/actor), `statement_timeout` in a savepoint, server as-of; `previewSegment`, `listSegmentMembersPage`, `exportSegmentMembers`                                                                                                                                                                                          |
| Persistence | `application/segment-directory.ts`                                                                                                                                   | Create (head + version 1), edit with `baseVersion` under `FOR UPDATE` (a new version, never a change), retire (keeps versions), `resolveSegmentRules` (re-validates a stored version; the seam #361/#362 consume), audit                                                                                                                                                      |
| HTTP        | `application/segment-http.ts`, `src/pages/api/v1/commerce/segments/**`                                                                                               | Feature gate, second permission (`commerce.customers.read`) on members/export, preview throttle, refusal mapping                                                                                                                                                                                                                                                              |
| Screen      | `src/pages/admin/commerce-segments.astro`                                                                                                                            | Define (flat all/any builder or JSON), list, one segment: rules, versions, preview, customers, edit, retire                                                                                                                                                                                                                                                                   |
| Tests       | `tests/commerce-segment-domain.test.ts`, `tests/integration/commerce-segments.integration.test.ts`, `tests/integration/commerce-segments-routes.integration.test.ts` | Vocabulary and bounds; every field against live data, exclusions, immutability, RLS, timeout/concurrency, M7 timing; the toggle and the permission split over HTTP                                                                                                                                                                                                            |

Rules a change here must keep: add a rule field only with an ADR, a literal template and a test; never build SQL text from a rule; never store members; never accept an as-of from a client; keep eligibility ahead of the rule.

**Booking-derived rules (issue #390, ADR-0052).** Rule schema 2 adds `booking_count`, `stay_count`, `last_stay_date`, `no_show_count` and `cancellation_count` to `FIELD_SPECS` (each field carries `since`, the first schema that has it). `sql/1060` stores `awcms_commerce_segment_versions.rule_schema_version` (default 1); `resolveSegmentRules` re-validates a stored version under ITS schema (`validateSegmentRules(raw, schemaVersion)`), so an old version never gains a field and a forged one fails closed; new versions are written under `SEGMENT_RULE_SCHEMA_VERSION`. `application/segment-booking-sql.ts` holds the two grouped scans (link -> order -> the reservation's status and `starts_at`, from the function of `sql/1077`; refund decisions -> order) that `segment-sql.ts` joins, each only when the rule reads one of its facts; it names no Booking table, because a campaign and the loyalty earner evaluate segments as `awcms_worker` (issue #684, pinned by `commerce-booking-adapter-contract.test.ts`). `requireBookingRuleAccess` (`application/segment-http.ts`) adds the `booking` feature (to define) and `commerce.booking_reservation_links.read` (to define, count, list, export, or aim a campaign / loyalty program at) on top of the segment permissions. Keep: a booking fact is read live and never stored; a staff cancellation is never a customer fact; statuses are read as they are now, instants are cut at the as-of; a new field is a new schema version with an ADR.

**Loyalty eligibility by segment (issue #361, ADR-0042 amendment).** `awcms_commerce_loyalty_programs.eligibility_segment_id` / `_version` (`sql/1005`) record the segment version a program is restricted to; `application/loyalty-eligibility.ts` decides membership for ONE customer at earn time through `isCustomerSegmentMember` (`application/segment-sql.ts`, the same templates narrowed to the customer's primary key), `application/loyalty-eligibility-http.ts` is the shared route plumbing (features `loyaltySegments` + `segments`, `commerce.segments.read`, `SEGMENT_NOT_FOUND`), and `earnPointsForPaidOrder` applies it only while `features.loyaltySegments` is on, after the replay guard. Keep: the as-of is the order's `paid_at`, as text with its microseconds (`utcMicrosecondTextSql`), so that the order being paid counts (issue #708); the check never reads consent; never call `applyConsumerEffectOnce` from commerce code; the segment pair is immutable once the program is not a draft.

## Deliberately not here

- **No restore for the marketing tables, nor for orders/customers/reviews.**
  Soft delete only; a deleted voucher, slider, order or customer is
  recreated, not brought back — the audit trail keeps the record. `order_code`
  is the one exception to "unique among live rows": its uniqueness index is
  NEVER scoped to `deleted_at IS NULL` (`sql/913`'s header), because an order
  code must stay unique for the tenant forever, not just while the order is
  live.
- **No full-text relevance ranking on `q`.** The trigram/`ILIKE` match
  (`sql/907`) is substring search, not a ranked search index — `site_search`
  is this base's cross-content search module, and `commerce` does not
  integrate with it in this increment.

## Expenses: commerce-local petty cash — IMPLEMENTED (Issue #294, epic #281 — [ADR-0031](../../../../../docs/adr/0031-expenses-are-commerce-local-register-linked-petty-cash.md))

Two tables (`sql/990`: `awcms_commerce_expense_categories`, `awcms_commerce_expenses`), the typed expense reference on register movements (`sql/991`: `reference_kind = 'expense'` + `expense_id`, a partial unique index of at most one out and one in movement per expense), twelve permissions (`sql/992`), worker purge grants (`sql/993`).

- **Where the code is.** `domain/expense.ts` (vocabulary, validators, the approval decision and SoD, the threshold setting, exact-cent report folding — pure), `domain/expense-csv.ts` (formula-neutralised CSV, reusing the cash-up CSV's helpers), `domain/expense-lifecycle.ts` (`dataLifecycle` / `subjectData` descriptors), `application/expense-category-directory.ts`, `application/expense-directory.ts` (reads, drafts, discard, receipts, summary, export), `application/expense-posting.ts` (post, decide, reverse — the only code that writes a register movement for an expense, through `appendRegisterMovement` in `register-session-directory.ts`), `application/expense-http.ts` (the feature gate and the one refusal-to-HTTP mapping).
- **The rules a change must keep.** An expense never edits a cash-up total — it appends a movement (out on posting, a compensating `correction` in on reversal) and nothing else; lock order is expense row, then session, always; every mutation locks first and reads the idempotency store after; content is frozen once a row leaves `draft` (trigger); a creator never approves their own expense (CHECK and code); a receipt is a private, verified, uploader-owned, single-use media object resolved from the expense, never from a caller-supplied id; audit and event payloads carry money and ids, never the description, payee, note or reason.
- **Feature flag.** `features.expenses` defaults OFF (a drawer expense also needs `register`); the threshold is `expenses.approvalThreshold` in the module settings (strict `0.00` default; a corrupt value falls back to it). While ON, the manual movement route refuses `movementType: "expense"`.
- **Permissions.** `commerce.expense_categories.{read,create,update}`, `commerce.expenses.{read,create,update,export}`, `commerce.expense_postings.{create,approve}`, `commerce.expense_reversals.approve`, `commerce.expense_receipts.{read,create}` — existing `AccessAction` verbs only.
- **Events.** `awcms.commerce.expense.{posted,reversed}` on the `commerce.expense` aggregate; audit `expense.*` / `expense_category.*`.
- **Screen.** `/admin/commerce-expenses` (see the awcms-one root's cms guide, [commerce module guide](../../../../../docs/cms.md)).
- **Deferred.** A typed payee/party reference, several receipts per expense and an upload control on the screen, recurring expenses, per-category thresholds — see [ADR-0031](../../../../../docs/adr/0031-expenses-are-commerce-local-register-linked-petty-cash.md).

## CRM segment as a campaign audience - IMPLEMENTED (Issue #362, epic #280 - [ADR-0042 Amendment](../../../../../docs/adr/0042-crm-segments-are-immutable-versioned-closed-vocabulary-rules-evaluated-on-demand.md))

Behind `features.campaignSegmentAudience` (default OFF; also needs `campaigns` and `segments`). A campaign may name a segment as its whole audience; the dispatcher still pages through the existing recipient ledger.

| Layer       | Where                                                                                                                                                                                                             | Notes                                                                                                                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema      | `sql/1007`                                                                                                                                                                                                        | `segment_id`, `segment_version`, `segment_as_of` on `awcms_commerce_campaigns`; composite FK to the immutable version                                                                                |
| Application | `application/campaign-segment-audience.ts`                                                                                                                                                                        | The three-flag gate, version pinning, the bounded count, and the dispatcher's page resolver (deferred, never finalised, on any refusal)                                                              |
| SQL         | `application/segment-sql.ts` (`CampaignReach`)                                                                                                                                                                    | Consent, active account, channel address and the resume cursor appended AFTER the rule, so reach can only remove people                                                                              |
| HTTP        | `application/campaign-segment-http.ts`, `src/pages/api/v1/commerce/campaigns/**`                                                                                                                                  | `commerce.segments.read` to choose a segment, `commerce.segment_previews.read` for its count, refusal mapping                                                                                        |
| Dispatch    | `application/campaign-dispatch.ts`                                                                                                                                                                                | The claim stamps `segment_as_of` once; a deferred page keeps the campaign `sending`                                                                                                                  |
| Tests       | `tests/commerce-campaign-segment-audience.test.ts`, `tests/integration/commerce-campaign-segment-audience.integration.test.ts`, `tests/integration/commerce-campaign-segment-audience-routes.integration.test.ts` | Validation and static contract; resolution, consent at enqueue and dispatch, exclusions, version and as-of, legacy unchanged, flag off, cross-tenant, resumable dispatch; routes, permissions, audit |

Rules a change here must keep: consent and exclusions stay part of the page query; never materialise a second list of customers; a refused page defers, it never finalises; a legacy campaign (no segment) takes the legacy resolver untouched.

## Employee-commission sale attribution and its reversal — IMPLEMENTED, LIVE through the intake queue (Issue #391, epic #280 — [ADR-0046](../../../../../docs/adr/0046-commission-attribution-adapter-reports-paid-counter-sales-to-the-hr-commission-ledger.md) D13)

The consumer `commerce.order_paid_commission_attributor` **submits** each line of a **paid counter (POS) sale** to upstream's `hr_commission` intake queue through the neutral `CommissionIntakePort` (`_shared/ports/commission-intake-port.ts`, `commission_intake` 1.0.0, upstream ADR-0147). A job, `hr-commission:intents:post` (as `awcms_app`, every minute), posts the queued request as an accrual. The adapter is **off by default** and reusable: the tenant authors the rule in `hr_commission` and names its key in `PUT /api/v1/commerce/commission/settings`; no consumer's scheme lives here. It was dormant from #451 (`sql/1053`) until the intake existed; the worker still holds no privilege on any payroll table.

**Operator order** (a tenant does these in this order; the checklist is also in [`api.md`](../../../../../docs/api.md)): (1) switch the `hr_commission` module on; (2) switch commission intake on and name its system actor, `PUT /api/v1/hr-commission/intake/settings` (`hr_commission.intake.configure`); (3) publish an `hr_commission` rule; (4) link each cashier login to an employment (`commerce.commission_staff_links.manage`); (5) only then `PUT /api/v1/commerce/commission/settings` with `enabled: true`. Enabling earlier is safe but loud: each paid sale's delivery fails (see "Unavailable intake") and waits in the dead-letter list.

- **Who earns is derived, never supplied.** Only a `pos` order past payment (`payment_status = 'paid'`) whose server-stamped `pos_cashier_tenant_user_id` has a **live staff link** (`/api/v1/commerce/commission/staff-links`: a login mapped to an opaque `hr_workforce` employment id, retired never deleted, one live link per login and per employment) is attributed. A storefront order, an unstamped sale and an unlinked login report nothing. Facts are read from the order, never from the event payload.
- **Per line, exactly once.** One `submitAccrual` per line: source `(settings.sourceType, order id, order-line id)` (default type `commerce_order_line`), base = line total less its pro-rata share of `discount` + `loyalty_discount` (the returns module's `allocateOrderDiscount`), currency `IDR`, date = `paid_at` in the tenant's `awcms_tenant_settings.timezone`. The intake's unique key (identity + employment + request digest) makes replays and racing deliveries `duplicate` and the poster posts one accrual; default `runtime_effect_once` idempotency (the handler never calls the guard). The same identity with a different request (an order's discount changed afterwards) is a second intake row that the poster refuses as `source_conflict`.
- **`queued` is not `accrued`; refusals are asynchronous (ADR-0046 D13.1).** Commerce records what it submitted, in its own insert-only table `awcms_commerce_commission_submissions` (`sql/1063`; ids and two codes, no amount, no person), in the SAME transaction as the intake insert, and writes one audit row `commerce.commission.submitted` (counts only). Every business refusal (`no_effective_rule`, `employment_not_eligible`, `source_conflict`, `period_closed`, `not_found`, `no_intake_origin`) is shown **only** in the tenant's intake exceptions list (`GET /api/v1/hr-commission/intake/exceptions`, `hr_commission.intake.read`); commerce never sees it and never reads a commission table to find out. A deterministic refusal of the request itself (`input_invalid`: an employment that does not exist, an occurrence older than 730 days) is audited `commerce.commission.attribution_rejected` and not retried.
- **Unavailable intake (ADR-0046 D13.2).** `disabled` (commission intake off for the tenant) and `full` (10,000 live rows) write nothing, and the consumer **throws** `CommissionIntakeUnavailableError` (`COMMISSION_INTAKE_DISABLED` / `COMMISSION_INTAKE_FULL`): the delivery rolls back, the runtime retries it with back-off (8 attempts) and dead-letters it, where an operator replays it once the intake is on or drained; the replay produces one accrual. An attributed sale is never dropped silently and never retried forever.
- **Boundary.** Commerce reads no `awcms_hr_*` table and imports nothing under `hr-commission/` or `hr-workforce/` except `application/commission-attribution-port.ts`, the one composition seam that names the concrete `createCommissionIntakePort`. It no longer uses the synchronous `CommissionAccrualPort` adapter, so the payroll sensitive-read registry names no commerce importer. `hr_commission` is an optional `capabilities.consumes` (`commission_intake`), not a lifecycle dependency; the consumer checks the tenant's module state. `tests/commerce-commission-boundary.test.ts` enforces this over the sources and the migrations.
- **Worker role.** `awcms_worker` holds `INSERT` on `awcms_hr_commission_intents` and a column-level `SELECT (tenant_id, commission_intake_enabled)` on the switch (upstream `sql/316`), `SELECT, INSERT` on `awcms_commerce_commission_submissions` and `..._attributed_sources`, `SELECT` on settings and staff links, and **nothing** on any payroll-family table (`sql/1053`'s revoke stays; no grant is re-issued).
- **Reversal (second half, ADR-0046 D9, D13).** Two more descriptor-declared consumers, both default `runtime_effect_once`, submit a void through `CommissionIntakePort.submitVoid` by the same source identity: `commerce.order_cancelled_commission_reverser` (`awcms.commerce.order.cancelled`, every submitted line of the order) and `commerce.refund_settled_commission_reverser` (`awcms.commerce.refund.settled`, the submitted lines of the return that are now **fully returned**; a return counts only once `completed`). They void **exactly what commerce submitted** (its own submission record: line, employment, source type), never a guess; a sale with no submission is skipped (`no_submissions`) and queues nothing. A replay is `duplicate`. The poster later voids the accrual: a `pending` or `approved` one is voided, a `payable` or `paid` one is refused `period_closed` (a person decides, shown in the exceptions list), a void that arrives before its accrual is posted waits up to 24 hours, and one past the origin's 90-day retention is refused `no_intake_origin`.
  - **Partial refunds do nothing for the line** until the summed returned quantity reaches the quantity ordered: the ledger voids a whole accrual and a voided accrual is never resurrected, so the conservative option is chosen and the case is counted and flagged (`commerce.commission.reversal_needs_attention`), not silent (D9).
  - **Actor (D13.3).** A void needs a person: the reverser reads the delivered event's own `actor_tenant_user_id` (the person who cancelled or settled the refund). Upstream stores it as a claim and stamps the tenant's configured intake system actor on the posted void. A cancel or refund with no person (a system action) cannot be submitted: nothing is queued and one `commerce.commission.reversal_needs_attention` warning (`actorRequired`, counts only) is the work item for a person, who voids the accrual in `hr_commission`; it is never retried. A reversal needs `hr_commission` on (otherwise the same warning, `hrCommissionDisabled`) and a submission, not the `enabled` switch: switching the adapter off does not strand accruals already made. An unavailable intake fails the reversal delivery exactly as it does for the accrual.
  - A new void writes `commerce.commission.reversal_submitted` (info, counts only). No audit row carries an amount, base, rate, source reference, accrual or employment id.
- **Settings and readiness (D13.4).** `GET`/`PUT /api/v1/commerce/commission/settings` no longer answers `409 COMMISSION_ADAPTER_DORMANT`. Both return `readiness`: `state` (`off`, `hr_commission_module_disabled`, `awaiting_first_submission`, `submitting`), `hrCommissionModuleEnabled` and `lastSubmittedAt`, built from the module registry and commerce's own record. Commerce cannot read the intake switch, so `awaiting_first_submission` can mean "no sale yet" or "intake is off": check `GET /api/v1/hr-commission/intake/settings` and the dead-letter list. `COMMISSION_SOURCE_LOCKED` is unchanged.
- **Files.** `domain/commission-attribution.ts` (pure decisions, the intake-outcome classes, the tallies, `CommissionIntakeUnavailableError`, `commissionReadinessState`), `domain/commission-lifecycle.ts`, `application/commission-attribution-directory.ts` (settings, links, submissions, the event actor, readiness), `application/commission-attribution.ts` (the accrue consumer), `application/commission-reversal.ts` (the two reversing consumers), `application/commission-attribution-port.ts` (the seam), routes under `src/pages/api/v1/commerce/commission/`, `sql/1063_awcms_commerce_commission_submissions.sql`.
- **A delayed delivery (issue #449, ADR-0046 D11).** The beneficiary is the employment linked **when the sale was paid** (`findEmploymentLinkedAt(login, paid_at)`, the interval `[created_at, retired_at)`), not when the consumer runs; the attributor does not submit a line already **fully returned** by `completed` returns (a partly returned one is submitted and counted as `linesPartiallyReturned`); and the attributor and both reversers take a per-order advisory lock (`lockCommissionOrder`) so either order of arrival ends the same.
- **Not here yet.** No clawback of a `payable` or `paid` accrual (a person, from the intake exceptions list), no pro-rata reversal of a partly returned line, no admin screen (four permissions on the shrink-only `NOT_YET_SCREENED` ledger), no recomputation of "paid" from the payment ledger, no retention purge of the submission record (a recorded follow-up; the void window is 90 days upstream).
- **Tests.** `tests/commerce-commission-attribution.test.ts` (pure, descriptor, migrations 1030/1031/1052/1063), `tests/commerce-commission-boundary.test.ts`, and against a real database `tests/integration/commerce-commission-attribution.integration.test.ts` (queued-then-posted, replay, racing deliveries, off by default, storefront/unstamped/unlinked/retired, discounts, time zone, asynchronous refusals in the exceptions list, an unavailable intake fails and replays once, the real cap, tenant isolation, RLS FORCE, the worker role's privileges), `tests/integration/commerce-commission-reversal.integration.test.ts` (cancel and refund voids, replay, no-submission skip, `period_closed` in the exceptions list, no person, an unavailable intake, partial returns, a retired link, adapter and `hr_commission` switched off, tenant isolation, the real dispatcher as the worker) and `tests/integration/commerce-commission-settings-route.integration.test.ts` (the route, readiness, permissions).

## Booking-commerce adapter, data and configuration layer - IMPLEMENTED (Issue #378, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

The adapter sells a Booking reservation as an ordinary commerce order. Issue #378 lands its **tables, configuration and the two admin routes that write them**; nothing here holds a slot or moves money. Everything sits behind the tenant's `booking` feature (**default OFF**), declared in `domain/commerce-features.ts`.

- **Tables** (`sql/1035`-`1038`, all FORCE RLS, composite tenant FKs, `id` primary keys, no `DELETE` for `awcms_app`): `awcms_commerce_booking_offering_links`, `..._booking_reservation_links`, `..._product_deposit_policies`, `..._cancellation_policies` (+ `_windows`) and `..._booking_refund_decisions`. The customer of a reservation is **derived through the linked order and stored on no adapter table**; `application/booking-reservation-links.ts` is the join (`customer_id` is an argument, never an input). Schema reference: [`skema-basis-data.md`](../../../../../docs/skema-basis-data.md); deviations from the proposal: [`booking-commerce-adapter-data-model.md`](../../../../../docs/booking-commerce-adapter-data-model.md).
- **Routes** (see [`api.md`](../../../../../docs/api.md)): `commerce/booking/offering-links` (`GET`, `POST`), `.../{id}` (`GET`, `PATCH` = unlink) and `commerce/products/{id}/deposit-policy` (`GET`, `PUT`), through `application/booking-offering-links.ts` and `application/booking-deposit-policies.ts`. Linking refuses an offering that confirms without payment (G9), a non-service product, a mismatched `quantityBasis` and a second active link on either side, and needs the service-account user below.
- **Service-account user** (G3): `awcms_commerce_store_settings.booking_service_tenant_user_id`, written through `PUT commerce/store-settings` (`bookingServiceTenantUserId`), read by `application/booking-adapter-settings.ts`. The `BookingPort` requires an `actorTenantUserId` on every write; a guest checkout, a customer cancel and a consumer have none, so the tenant names one. NULL or inactive means the adapter refuses (`BOOKING_SERVICE_ACTOR_NOT_CONFIGURED`).
- **`allow_dp`** follows the deposit policy while `booking` is on (D5): the policy write sets it, and a product write that would change it by hand is `409 ALLOW_DP_MANAGED_BY_POLICY` (`assertAllowDpWritable` in `product-directory.ts`).
- **Module wiring**: `module.ts` spreads four part files and a later adapter issue edits **only those**: `domain/booking-adapter-permissions.ts`, `domain/booking-adapter-lifecycle.ts`, `domain/booking-adapter-navigation.ts` (empty) and `booking-adapter-consumers.ts` (the five consumers of Issue #380). Booking is a consumed **capability** (`capabilities.consumes`, optional), not a `dependencies` entry; commerce imports Booking's `BookingPort` type from `_shared/ports/` only and reads one Booking table, once (`booking-offering-links.ts`, three columns of an offering - needs upstream port U1).
- **Permissions**: only the five keys with an enforcing route today (`commerce.booking_offering_links.{read,create,update}`, `commerce.booking_deposit_policies.{read,update}`); `commerce.booking_reservation_links.{read,create}` joined them in Issue #380; `tests/commerce-booking-adapter-contract.test.ts` pins the eight that are not registered yet.
- **Not here**: hold-to-order, the cart/quote deposit rule, consumers, cancellation quote and refunds, reschedule, no-show, check-in with a balance, and every screen.

## Booking-commerce adapter, hold-to-order and consumers - IMPLEMENTED (Issue #380, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Issue #380 lets a shopper or staff member hold a Booking slot or stay and get the commerce order in one idempotent call, and keeps the two in step.

- **Routes** (see [`api.md`](../../../../../docs/api.md)): `POST commerce/storefront/booking/reservations` and `POST commerce/booking/reservations` (hold + order + link in ONE transaction), `GET commerce/booking/reservations/{id}`, `GET commerce/storefront/booking/reservations/{orderCode}` (the shopper's own: bearer or phone, one neutral `404`) and `GET commerce/booking/reconciliation` (C-09). Permissions `commerce.booking_reservation_links.{read,create}` (`sql/1041`); the part file `domain/booking-adapter-permissions.ts` declares them.
- **Storefront reads (issue #386, no migration, no permission: anonymous or bearer, behind the `booking` feature, `no-store`, rate limited):** `GET commerce/storefront/booking/offerings`, `.../availability` (the anonymous `BookingPort.availability`; `application/booking-storefront-reads.ts` + `domain/booking-storefront-reads.ts` bound the input, allow-list the body and fold every unsold offering into one `404`), `.../quote` (nights, total and deposit from `buildCartQuote` with `bookingSale`) and `GET .../reservations` (the bearer's own list, keyset). `application/booking-storefront-reads.ts` is the third file that reads a Booking table (resource ids only), pinned by `tests/commerce-booking-adapter-contract.test.ts`. Every reservation body carries `serverNow`. See [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md).
- **Code**: `application/booking-hold-to-order.ts` (the call; derived ids, namespaced client key, refusals as values), the two seams in `application/order-directory.ts` (`createBookingOrderFromCart`, `BookingOrderExtras`), the deposit derivation in `domain/booking-deposit-calc.ts` (called by `domain/cart-quote.ts`), `application/booking-reservation-reads.ts` (the only reads of a Booking reservation, plus the reconciliation), `application/booking-attention.ts`, `application/booking-order-guards.ts`, and the port seam `src/lib/composition/booking-port.ts` (commerce imports nothing from `booking`; a route or a consumer loads the composed port lazily).
- **Consumers** (`booking-adapter-consumers.ts`, handlers in `application/booking-order-consumers.ts`, default `runtime_effect_once`): `commerce.booking_order_paid_confirmer`, `commerce.booking_expired_order_canceller`, `commerce.booking_cancelled_order_canceller`, `commerce.booking_order_cancelled_hold_releaser` and `commerce.booking_late_payment_flagger`. None cancels an order that holds settled money: it raises the attention flag (`awcms.commerce.booking_reservation_link.attention_raised`) instead.
- **Guards**: a product with an active offering link quotes as `unavailable` on the ordinary paths; a booking order that holds money is refused by the generic admin cancel, customer cancel and returns with `409 BOOKING_ORDER_USE_ADAPTER`.
- **Operational**: the consumers run as `awcms_worker`. They confirm and cancel through `BookingPort` (upstream `sql/388`) and read a reservation through `awcms_commerce_booking_reservation_facts` (`sql/1077`, issue #684), because the worker may not read Booking's reservations. Code that a consumer reaches must not call `BookingPort.get` or name `awcms_booking_reservations`; `tests/commerce-worker-privileges.test.ts` fails on the table, not on the port.
- **Not here**: availability and offering reads (upstream U1), the POS variant, cancellation and refunds, reschedule, no-show, check-in, and every screen.

## Booking-commerce adapter, admin screens - IMPLEMENTED (Issue #385, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Spec: [the booking UX flows](../../../../../docs/booking-ux-flows.md) section 11.

- **Screens**: `src/pages/admin/commerce-booking-links.astro` (offering links: list, create, unlink; routes `commerce/booking/offering-links`), `src/pages/admin/commerce-booking-deposits.astro` (a service product's deposit policy; `PUT commerce/products/{id}/deposit-policy`), and the booking service-account field on `commerce-settings.astro` (`bookingServiceTenantUserId` through `PUT commerce/store-settings`, shown only while `booking` is on).
- **Navigation**: both entries live in `domain/booking-adapter-navigation.ts`, gated by the read permission and `requiredFeature: { moduleKey: "commerce", feature: "booking" }`.
- **Code**: `lib/ui/commerce-booking-client.ts` (the deposit body, the refusal-copy lookup), `listServiceProductDepositPoliciesPage` in `application/booking-deposit-policies.ts`. The screens send the policy, never an amount; unlink uses the shared confirm dialog and an `Idempotency-Key`.
- **Not here** (built by #381, below): the cancellation-policy versions screen and the refund-override dialog. The cashier / front-desk screen was built later by #388 (the Front desk tab of `/admin/commerce-pos`, below).

**Closing pass (this issue, no migration, route, permission or event).** All five surfaces of [section 11](../../../../../docs/booking-ux-flows.md) are built (11.1 and 11.2 here, 11.3 on the settings screen, 11.4 and 11.5 by #381 below, 11.6 by #382); #385 closed what a real-browser pass with real data found, plus the two #448 follow-ups:

- **Deposits list**: `listServiceProductDepositPoliciesPage` (keyset by `(name, id)`, 50 per page; cursor codec and constants in `domain/booking-deposit-list.ts`), "Next page" / "First page" links and a visible "More service products follow" line. The unpaged `listServiceProductDepositPolicies` stays, capped at `SERVICE_PRODUCT_SELECTOR_LIMIT` (200), for the cancellation-policy scope selector, which says so when it is cut. Each row links to that product's cancellation policy versions.
- **Focus after a reload**: `showStatusAndFocus` and `markFieldInvalid` (`lib/ui/commerce-booking-client.ts`): the no-cancellation-policy notice and the override success line take focus after the reload; a refused field is `aria-invalid`, described by its error and focused.
- **Layout**: the link filter is the shared `admin-segmented` control, the deposit kind radios are `admin-checkbox` rows, form fields are `admin-field` groups, and `.booking-admin-table` (`styles/admin-screens.css`) keeps a stacked table's caption and full-width cells readable at 360px. A window added to or removed from the draft editor keeps focus in the form.
- **"Reservation detail"**: the override dialog is on the booking panel of the order detail by design (`/admin/booking/reservations` is Booking's and cannot know the amount paid); the server enforces the cap (`REFUND_EXCEEDS_PAID`).
- **Tests**: `tests/commerce-booking-deposit-list.test.ts`, `tests/commerce-booking-client.test.ts`, `tests/commerce-booking-admin-screens.test.ts` (adds "every class a booking screen uses has a rule"), `tests/integration/commerce-booking-deposit-list.integration.test.ts` (120 products, three pages, ties, tenant isolation) and the real-browser `tests/e2e/admin-commerce-booking.e2e.ts` (keyboard path, axe in both themes, 360px, the override dialog's cap, sidebar behind the feature flag).

## Booking-commerce adapter, post-restore reconciliation - IMPLEMENTED (Issue #396, epic #280 item 35 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

The adapter half of the restore drill: a read-only operator CLI, no migration, route, permission or event.

- **Run**: `bun run commerce:booking:reconcile [--tenant <uuid>] [--json] [--require-links] [--evidence-log <path>]` (`scripts/commerce-booking-reconcile.ts`), against a restored database, as the owner role or `awcms_app` (not `awcms_worker`). Exit 0 only on zero drift. The commands to restore with `--keep`, run it and drop the scratch database are in [`deployment.md`](../../../../../docs/deployment.md) ("Booking adapter restore drill").
- **Code**: `domain/booking-restore-drill.ts` (report shape, verdict, evidence line, arguments, text; pure), `application/booking-restore-reconciliation.ts` (the catalog structure check, the counts, the refund-decision-versus-refund-leg statement, the per-tenant READ ONLY pass, the empty `BOOKING_RESTORE_EXTENSION_CHECKS` extension point) and `reconcileBookingReferences` (the C-38 zero-or-two-references statements) in `application/booking-reservation-reads.ts`, which stays the only file that names a Booking table. The C-09 comparison is the existing `reconcileBookingOrders`, with findings that already carry an open attention flag reported as `acknowledged` and not failed.
- **Extension point**: the cancellation issue (#381) writes the first refund decisions and registers any further check in `BOOKING_RESTORE_EXTENSION_CHECKS`; nothing here names a table it adds.
- **Tests**: `tests/commerce-booking-restore-drill.test.ts` (verdict, evidence line, arguments, read-only shape, structure check; no database) and `tests/integration/commerce-booking-restore-drill.integration.test.ts` (each kind of drift against a real migrated database, under RLS).

## Booking-commerce adapter, cancellation policy, refund quote and override - IMPLEMENTED (Issue #381, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Behind the `booking` feature. Migrations `sql/1043` (schema) and `sql/1044` (seven permission keys). Spec: [the booking UX flows](../../../../../docs/booking-ux-flows.md) sections 11.4 and 11.5; routes in [`api.md`](../../../../../docs/api.md).

- **Policies**: `application/booking-cancellation-policies.ts` (list, `createPolicyDraft`, `approvePolicy`, `retirePolicy`, `resolvePolicyForLink`), routes `commerce/booking/cancellation-policies` (`GET`, `POST`) and `.../{id}/approve|retire`. A draft is immutable (the windows table is insert-only); approve and retire need step-up; author and approver are stored and "author is not approver" is a tenant SoD rule.
- **Quote** (`domain/booking-cancellation.ts`, `application/booking-cancellation.ts` `computeCancellationQuote`): whole hours before the ORIGINAL start (`BookingPort.get` on the root reservation of a reschedule chain), the window with the greatest `min_hours_before_start` the notice satisfies, half-up share of what was paid and not yet refunded; the policy version is resolved as of the root link's creation (none means refund 0). `per_night` judges each night by its own notice. Booking's `lateCancellation` is ignored (G6).
- **Cancel** (`cancelBookingReservation`): idempotent (`bc1:<hash party>:<hash key>` plus `request_hash`), ONE transaction: advisory lock, order lock, Booking cancel through the port, the append-only decision, `recordCancellationReturn` (`application/booking-cancellation-refund.ts`: a return of kind `cancellation`, legs planned `pending` by `planRefundLegs` under the service-account user), the unpaid order cancelled (a paid one is NOT edited), the link `released`. Settling the legs stays with the returns `execute` and `offline` routes. Event `awcms.commerce.booking_refund.decided`.
- **Override**: `authorizeRefundOverride` (`application/booking-refund-override.ts`) runs `commerce.booking_refund_overrides.approve` and `requireStepUp` and returns the `AuthorizedOverride` the service demands; the cap is the amount paid (`REFUND_EXCEEDS_PAID`), an unchanged figure is `OVERRIDE_NOT_A_CHANGE`, one critical audit event records it. A guest never sends an amount: the storefront body is strict.
- **Screens**: `pages/admin/commerce-booking-policies.astro`, `components/CommerceBookingPanel.astro` on the order detail (loaded by `application/booking-order-panel.ts`), `components/CommerceStepUpDialog.astro`, client helpers `lib/ui/commerce-booking-refund-client.ts` and `lib/ui/commerce-stepup-client.ts`.
- **Permissions**: `commerce.booking_reservation_links.cancel`, `commerce.booking_refund_decisions.{read,create}`, `commerce.booking_refund_overrides.approve`, `commerce.booking_cancellation_policies.{read,create,approve}`; only `commerce.booking_reservation_links.update` (reschedule, #382) is still pending.
- **Not here**: the check-in with an unpaid balance variant (#383), automatic settlement of the legs (no-show and reschedule: Issue #382, below).

## Customer Web Push - devices, consent, outbox seam - IMPLEMENTED (Issue #430, [ADR-0048](../../../../../docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md))

Behind the per-tenant `customerPush` feature (default OFF = the neutral `404`; production activation additionally gated by ADR-0048 D8). Migrations `sql/1056` to `sql/1059`, plus `sql/1071` (the language of a consent, [ADR-0064](../../../../../docs/adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md)). Option C of the ADR: this module owns the customer devices, the consent and a thin outbox, and imports upstream `push_delivery`'s pure/domain functions (endpoint hashing and masking, the subscription validator, the auth-secret key ring) without writing any `awcms_push_*` table. There is deliberately no `push_delivery` entry in `dependencies` (a lifecycle edge would block enabling commerce or disabling push); see the ADR's implementation record.

- **Tables**: `awcms_commerce_push_devices`, `awcms_commerce_push_preferences`, `awcms_commerce_push_messages`, `awcms_commerce_push_delivery_attempts`; the data lifecycle and subject-data descriptors are in `domain/customer-push-lifecycle.ts`, the permission in `domain/customer-push-permissions.ts`.
- **Pure rules**: `domain/customer-push.ts` (purposes, limits, the cap and rate-window arithmetic, strict body parsers, the languages and the current consent text version of each), `domain/customer-push-endpoint.ts` (the push-service host allowlist and the operator override), `domain/customer-push-secrets.ts` (encryption with row-bound, purpose-bound AAD), `domain/customer-push-user-agent.ts` (a coarse description from closed vocabularies).
- **Application**: `application/customer-push-http.ts` (all route behaviour; the route files under `src/pages/api/v1/commerce/storefront/account/push/` are thin adapters), `customer-push-devices.ts` (the only file besides the re-key that names a credential column), `customer-push-preferences.ts`, `customer-push-outbox.ts` (the seam for #432: `enqueueCustomerPushMessage`, `cancelPendingMessagesForDevices`), `customer-push-capability.ts`, `customer-push-audit.ts`, `customer-push-erasure.ts` (`eraseCustomerPushData`, `exportCustomerPushData`), `customer-push-maintenance.ts`, `customer-push-rekey.ts`, `customer-push-diagnostics.ts`.
- **Routes**: `GET|POST|DELETE .../storefront/account/push/subscriptions`, `DELETE .../subscriptions/{id}`, `GET|PUT .../push/preferences` (bearer only), and `GET /api/v1/commerce/customer-push/diagnostics` (`commerce.customer_push.read`, aggregate counts). Logout (`.../account/logout`) and the admin customer block (`PATCH /api/v1/commerce/customers/{id}`) revoke the devices in their own transaction.
- **Jobs**: `commerce:customer-push:maintenance` (every 15 minutes), `commerce:customer-push:dispatch` (every minute) and `commerce:customer-push:rekey` (manual); setting `COMMERCE_CUSTOMER_PUSH_EXTRA_ENDPOINT_HOSTS`.
- **Fan-out (Issue #432)**: `domain/customer-push-policy.ts` (pure: the closed event-to-purpose map, the six catalogue strings, the payload builder, `evaluateSendEligibility`, the send-side cap, provider-outcome classification and snippet redaction), `application/customer-push-enqueue.ts` (the consumer `commerce.customer_push_enqueuer`, database only), `application/customer-push-dispatch.ts` (claim, pre-send transaction, send outside any transaction, finalize), `application/customer-push-facts.ts`, `infrastructure/customer-push-provider.ts` (the upstream Web Push provider with a per-message TTL, `Urgency` and storefront origin; the only file here that imports it) and the job `commerce:customer-push:dispatch` (every minute). New event `awcms.commerce.conversation.store_replied`, appended by `postStoreReply`. `sql/1061`: column-only worker `INSERT` and `UPDATE` on the outbox. The consumer writes each notification in the language of the grant (`consent_text_locale` of the purpose's preference row), not in the tenant's default locale (ADR-0064 D9, issue #634).
- **Not here**: the storefront UI and service worker (#431); marketing push; the acceptance test against the real push services. Pages: [`cms.md`](../../../../../docs/cms.md), [`api.md`](../../../../../docs/api.md), [`kamus-data.md`](../../../../../docs/kamus-data.md), [`deployment.md`](../../../../../docs/deployment.md).

## Booking offering link resources - IMPLEMENTED (Issue #437, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

An offering link can name the Booking resource(s) it sells, so a tenant that sells several room types from separate resources of one booking mode shows each type only under its own offering.

- **Table** (`sql/1050`): `awcms_commerce_booking_offering_link_resources` (`offering_link_id`, `resource_id`, `sort_order`; composite tenant FKs to the link and to `awcms_booking_resources`; FORCE RLS; no `UPDATE` or `DELETE` for `awcms_app`; worker `SELECT, DELETE`). A child table and not a column because the link's guard trigger keeps the link frozen and one offering can sell several rooms (at most ten).
- **No row = the #386 fallback (M9).** Every link made before #437, and any link created without `resourceIds`, keeps offering the tenant's active resources of the matching booking mode. A bound link sells only its own live resources, in the admin's order; a bound link whose resources are all inactive is not listed and never falls back to the whole pool.
- **Link route**: `POST commerce/booking/offering-links` takes an optional `resourceIds`; each must be a live resource of the tenant (`404 RESOURCE_NOT_FOUND`), active (`409 RESOURCE_NOT_ACTIVE`) and in the booking mode the offering's granularity needs (`409 RESOURCE_MODE_MISMATCH`). The body returned by create, get, list and unlink carries `resourceIds`. `BookingPort` has no resource read, so the check is a read-only `SELECT` of `awcms_booking_resources` in `application/booking-offering-links.ts` (an already pinned reader).
- **Reads and the hold** (`application/booking-storefront-reads.ts`, `application/booking-hold-to-order.ts`): the offerings read lists the bound resources; availability for any other resource is the neutral `404`, and the hold refuses it (`404 RESOURCE_NOT_FOUND`) before any write, on the storefront and the staff route. A client resource id is never trusted.
- **Changing a binding**: unlink and link again (the rows are written once; past reservations keep pointing at the old link).
- **Permissions, events, access matrix**: unchanged (the existing `commerce.booking_offering_links.*` keys guard the same routes; the audit event gains `resourceIds`).

## Booking-commerce adapter, reschedule and no-show - IMPLEMENTED (Issue #382, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Behind the `booking` feature. Migration `sql/1045` only. Spec: [the booking UX flows](../../../../../docs/booking-ux-flows.md) section 11.6; routes in [`api.md`](../../../../../docs/api.md).

- **Reschedule** (`application/booking-reschedule.ts` `rescheduleBookingReservation`, `computeRescheduleQuote`; pure rules in `domain/booking-reschedule.ts`): idempotent (`br1:<hash party>:<hash key>` plus `request_hash`), ONE transaction and one savepoint: advisory lock, order lock (a cancel and a reschedule of one booking queue), then `BookingPort.reschedule`, a check that the replacement names the order, the old link `superseded`, a new link on the SAME order and line, the difference, the append-only record (`awcms_commerce_booking_reschedules`), the audit row and `awcms.commerce.booking_reservation.rescheduled`. A Booking refusal or an unsellable supplement rolls the savepoint back and is returned as a value. The paid order, its lines and its allocations are never edited. The difference: same length = nothing; more nights = a supplementary ORDER (`createBookingOrderFromCart`, the ordinary cart quote and payment paths, full payment due, no link; it takes nothing from the product's stock, so its cancel, expiry or return puts nothing back, `orderTookNoStock`); fewer nights = pending refund legs (`recordCancellationReturn` with a `quantity`, `planRefundLegs`) for the cumulative value of the removed nights (`nightsValueCents`) judged by the ORIGINAL policy version from the ORIGINAL arrival (`readOriginalBooking`, shared with the cancel; `firstNightOffset` for `per_night`), only on a fully paid order, never below one night.
- **No-show** (`application/booking-no-show.ts` `recordBookingNoShow`, `computeNoShowPreview`; `domain/booking-no-show.ts`): staff, with the two keys a cancel needs; `BookingPort.markNoShow` (a `NO_SHOW_TOO_EARLY` refusal keeps its code and writes nothing), the link `released`, a decision (`trigger_kind` `no_show`) with `retained_amount` by the `no_show_retention` rule of the policy version in force when the booking was made; no refund leg - the table's CHECK and trigger refuse one.
- **Consumers** (`application/booking-reschedule-consumers.ts`, declared in `booking-adapter-consumers.ts`): `commerce.booking_rescheduled_link_reconciler` (a reschedule made in Booking's own screen is repaired to two references and flagged `rescheduled_externally`) and `commerce.booking_no_show_decision_recorder` (records a no-show marked in Booking's screen as the system). Both are no-ops after the same act made through the adapter.
- **Reconciliation** (`application/booking-reservation-reads.ts`): `booking_reference_missing`, `commerce_link_missing`, `reschedule_difference_unpaid`.
- **Routes**: `commerce/booking/reservations/{id}/reschedule` (`POST`), `.../reschedule-quote` (`GET`), `.../no-show` (`POST`). **Screen**: the booking panel (`components/CommerceBookingPanel.astro`) gains the reschedule dialog and the no-show control; client helpers `lib/ui/commerce-booking-reschedule-client.ts`.
- **Permissions**: `commerce.booking_reservation_links.update` (the last key of the access matrix; `BOOKING_ADAPTER_PENDING_PERMISSIONS` is now empty). The no-show takes the two keys of a cancel.
- **Not here**: a customer reschedule request (D18), the POS check-in (#383), automatic refund of a PAID supplementary order when the booking is cancelled (an unpaid one is cancelled with it).

## Booking-commerce adapter, the POS till - IMPLEMENTED (Issue #383, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Behind the `booking` and `pos` features (and `register` for the three writes). Migration `sql/1046` only (no table). Spec: [the booking UX flows](../../../../../docs/booking-ux-flows.md) section 5; routes in [`api.md`](../../../../../docs/api.md). Server and POS API here; the front-desk screen is Issue #388, below.

- **Lookup** (`application/booking-pos.ts` `lookupBookingForPos`; the one statement is `findReservationLinkForPosLookup` in `application/booking-reservation-reads.ts`): the exact reservation code AND the customer's phone or e-mail, `POST commerce/pos/booking/lookup`, validated by `domain/booking-pos.ts` (`validatePosLookupRequest`: no other key). An unknown code, a wrong customer and another tenant's code are one `null` and one neutral `404` (`posLookupMissResponse`). A per-actor rate (30/min) and miss budget (10 per 15 min, a hit refunds its unit) use `checkSharedRateLimit`; every lookup is audited (`commerce.booking_pos.lookup`: outcome, the code as typed, the identifier KIND and a keyed digest, never the identifier). The card masks the contact and carries the ledger's balance, the order line the product priced, the policy and `actions` hints (`posCardActions`). Every till response goes through `noStore`.
- **Check-in and check-out** (`changeStay`, `checkInAtPos`, `checkOutAtPos`): the register gate (`gateSaleToRegisterSession`: an OPEN session whose current cashier is the actor, locked `FOR SHARE`), the actor-scoped `Idempotency-Key` (`commerce.booking_pos.check_in|check_out`, advisory-locked), the ORDER row lock (so a balance and a check-in are ordered), then `BookingPort.checkIn|checkOut` with a key derived from the link. D19: with `checkin_requires_settlement` (default `true`) a balance owed is the refusal `BALANCE_NOT_SETTLED`, nothing written; `false` allows it and the audit row says `balanceWaived`. `CHECK_IN_TOO_EARLY` is a `409`.
- **Balance** (`collectBalanceAtPos`): the balance is read from the ledger under the order lock; `planTenders` plans the explicit tenders (`allowDue`: a part payment works), stored-value accounts are resolved and locked, and `recordPaymentAllocation` writes the legs inside ONE savepoint with source `pos`, `registerSessionId` set to the till's session (a new optional parameter) so the cash-up counts them. No new money mechanism. A held reservation can be paid in full, a lapsed hold cannot (`hold_expired`).
- **The setting**: `application/booking-adapter-settings.ts` `fetchCheckInRequiresSettlement` / `saveCheckInRequiresSettlement`; `GET`/`PUT commerce/store-settings` carry `checkinRequiresSettlement`; the commerce settings screen has the checkbox; `resetStoreSettings` sets it back to `true`. Turning it from `true` to `false` needs a fresh step-up (`requireStepUp` in the `PUT` handler, before any write; the screen retries through `CommerceStepUpDialog`) and every change is audited by `auditCheckInPolicyChange` as `commerce.booking_pos.check_in_policy_changed` (`from`, `to`; `warning` when turned off), the old value read under the settings row's lock (`lockCheckInRequiresSettlement`).
- **Permissions** (`domain/booking-adapter-permissions.ts`, seeded by `sql/1046`): `commerce.booking_check_ins.create`, `commerce.booking_check_outs.create`, `commerce.booking_balance_payments.create`; the lookup is `commerce.booking_reservation_links.read`. Separate on purpose (C-35); none is `commerce.pos.create` or `commerce.payments.create`.
- **Hardening from the PR #443 security audit**: the `sql/1046` ledger guard accepts the booking-balance stamp only from the named `open` session's own cashier (a tenant user); the balance leg's `source_key` digest covers the Idempotency-Key, the actor and the register session (two cashiers never share a leg); a throttled lookup is audited once per window; a till write refused as `NOT_SESSION_CASHIER` is audited at `warning` (`commerce.booking_pos.not_session_cashier`) and the row commits; the lookup miss budget is per process or a Redis fixed window and fails open if Redis is unreachable (a database-backed counter is a follow-up).
- **Tests**: `tests/commerce-booking-pos-domain.test.ts`, `tests/commerce-booking-pos-hardening.test.ts`, `tests/integration/commerce-booking-pos.integration.test.ts` (C-34, C-35, C-36, both D19 variants, the audit fixes).
- **Not here**: a list of the day's arrivals (C-34 forbids enumerating guests at the till), a walk-in service sale with no reservation, points redemption and a refundable deposit at the till, the unmasked contact.

### Front desk screen (Issue #388)

The **Front desk** tab of `/admin/commerce-pos` (`?tab=front-desk`) drives the four routes above: `CommerceFrontDesk.astro` (markup and every sentence, as `data-*` attributes), `lib/ui/front-desk-client.ts` (pure rules: the lookup body, the card's action states and the visible reason for each unavailable control, the tender plan preview in integer cents, the request body) and `lib/ui/front-desk-island.ts` (the DOM layer, a dynamic `import()` loaded only on that tab). The POS page adds `commerce.booking_reservation_links.read` to its any-of entry and asks the three till keys with `can(...)` on that tab only (UX only; each route decides for itself), and the three keys left `NOT_YET_SCREENED`. No server code, route or migration changed.

- **The check-in policy is read, never overridden (residual R3).** The card's `policy.checkInRequiresSettlement` and `actions.checkInBlockedReason` decide; a blocked check-in is `aria-disabled` with its reason as visible text. The setting is switched on the commerce settings screen (a step-up when it is switched off). The owner confirmed the default (block) on 11 November 2026 (residual R3 of #443 closed); a tenant may change the setting.
- **Memory only.** No browser storage is written; the contact field is emptied once the card shows.
- **Tests**: `tests/front-desk-client.test.ts`, `tests/commerce-front-desk-contract.test.ts`, and `tests/e2e/admin-commerce-front-desk.e2e.ts` (WRITE wave, runs on the trusted host).

## Booking revenue, hold pipeline and the retention booking anchor - IMPLEMENTED (Issue #389, epic #280 items 10 and 18, commerce half - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Behind the `booking` feature (the retention anchor also needs `retention`). Migration `sql/1047` only (1048 unused). Spec: [the metrics page](../../../../../docs/aw-business-platform-metrics.md) sections 3, 3.8, 6.6 and 8.2; routes in [`api.md`](../../../../../docs/api.md). Booking's own occupancy, lead time and utilisation are upstream's (`awcms#944`) and are not rebuilt here.

- **`commerce.booking_revenue`** (a `reporting` descriptor registered from `application/booking-report-projections.ts`, spread into `module.ts`; sinks and hooks in `application/booking-revenue-projection.ts`; pure rules in `domain/booking-revenue.ts`; fact loaders in `application/booking-report-facts.ts`). One row per booking-sourced paid order (an order with a reservation link, or the supplementary order of a stay that grew) in `awcms_commerce_report_booking_orders`, RECOMPUTED from the order, the payment ledger and the adapter's refund decisions whenever one of them changes - four streams: `order_events`, the `awcms_commerce_report_src_booking_legs` view (settled legs of both kinds with their order), the refund decisions, the reschedule record. Gross is recognised once on the Asia/Jakarta day of the first paid transition; Refunds are counted when DECIDED (issue #478: the order's return records, see below): "paid back" (the ledger's succeeded reversal legs), "payable" (decided, not yet paid out) and, for a closed order (a cancellation or no-show decision exists, or the order was cancelled), the unpaid balance ("uncollected, no money moved"), all on the ORIGINAL day; an open order's unpaid balance is `outstanding`, shown beside the waterfall. The restatement log is `awcms_commerce_report_booking_restated`. Day = the sum of its rows; a rebuild equals the live table byte for byte; reconciliation compares control totals (orders, stays, no-shows, gross, discounts, paid back, uncollected, outstanding, settled, refund payable, net, companions, surplus, in cents) recomputed through the same loaders.
- **The hold pipeline** (`application/booking-pipeline.ts`) is NOT projected: a live, read-only, tenant-scoped query (an active link on an order still `pending_payment` whose `expires_at` has not passed) returning the held units (nights or slots), their value, the oldest hold's age and the next expiry.
- **The booking anchor of `commerce.customer_retention`** (`domain/retention.ts` `retentionEventOf`; facts attached in `application/retention-projection.ts`): a paid order carrying a reservation link is ONE booking event (instant = the first paid transition); a supplementary order and a reschedule replacement are the same stay; a cancelled stay is no event; a no-show still is one. Two more streams (the refund decisions and the reschedule record) trigger the same recompute, the row gains `first_event_kind` and `qualifying_booking_count`, the cohorts report `bookingAnchored`, and the descriptor is version 2 (a tenant that already sold bookings runs one rebuild).
- **Routes**: `GET /api/v1/reports/commerce/booking-revenue` (`?from&to`) and `GET .../booking-pipeline`, both on `reporting.dashboard.read` (no new permission; D13 stands), `enabled: false` while `booking` is off. **Screen**: a panel on `/admin/commerce-reports` (`components/CommerceBookingRevenueReport.astro`) and a "Began with a booking" column on the retention table; no client script. The generic projection export writes the per-day aggregates.
- **Tests**: `tests/commerce-booking-revenue-domain.test.ts` (the metrics 3.7 and 8.3 examples, the control identity, restatement, the retention events and the 6.3 cohorts with bookings), `tests/integration/commerce-booking-revenue.integration.test.ts` (real adapter flows, rebuild equals live, reconciliation, late events, toggle, export, RLS) and `…/commerce-booking-revenue-routes.integration.test.ts`.
- **Not here**: ADR and RevPAN as stored figures (they need Booking's nights; derive at read), channel and segment slices (8.5), a configurable restatement window. The waterfall CSV and the by-refund-day cash view that this list used to name were built by issue #478, below.

## Booking revenue per the #450 decisions - IMPLEMENTED (Issue #478 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md) "Owner decisions on the booking revenue slice")

Migration `sql/1055` only (additive, no down migration); no new table, role, grant, permission or event. Spec: [the metrics page](../../../../../docs/aw-business-platform-metrics.md) sections 3.9 and 3.10. This replaces the "cash reading" of #389: a refund counts when it is DECIDED, not when its money moves, and the cash reading moved to its own labelled view.

- **Refunds on a decision basis (D1).** The facts loader (`application/booking-report-facts.ts`) adds the order's return records (`awcms_commerce_returns`: a goods return, an exchange, a booking cancellation, a reschedule's shortening). Paid back = the ledger's succeeded reversal legs; **refund payable** = decided less paid back, capped at what was paid in (a reversal with no record still counts as paid back); uncollected is unchanged. Settling a leg moves cents from payable to paid back and never moves net, and is not a restatement. `refund_payable` is the new companion column.
- **Tax-aware allocation (D3)**, `domain/booking-refund-allocation.ts` (pure, integer cents, `allocateOrderDiscount`'s largest remainder): the order's components are goods (subtotal less discount), shipping, insurance, tax. An exact split on a goods or exchange return wins; a cancellation lump and the uncollected balance are spread over what is still unrefunded; the paid-back part is taken pro rata out of the decided split. Only the goods share is in the Refunds step (`goods_paid_back`, `goods_payable`, `goods_uncollected`); the other shares lower `shipping_refunded`, `insurance_refunded`, `tax_refunded`. A full refund of a taxed order gives net 0 and tax 0.
- **The identity**: `net + shipping + insurance + tax (each after its refunded share) = settled - refund payable + outstanding - surplus` (`bookingRevenueIdentityHolds`, and `bookingControlTotalsIdentityHolds` on the reconciliation's control totals, which gained refund payable, net, companions and surplus).
- **Cash view** (`application/booking-cash-view.ts`, `GET .../booking-revenue-cash`): a live grouped read of the succeeded reversal legs of booking-sourced orders by their settlement day, `basis: "cash"`, its own table on the screen. **CSV** (`domain/booking-revenue-csv.ts`, `GET .../booking-revenue.csv`): the waterfall per paid day with the screen's columns, formula-neutralised, audited as `booking_revenue_report.export`. The cash view is on `reporting.dashboard.read`; the CSV is on its own `commerce.report_booking_revenue.export` (migration `sql/1062`, not implied by `reporting.dashboard.read`; the screen hides the link without it). Both are `enabled: false` / header-only while `booking` is off.
- **Descriptor version 2** (it was 1; the issue text said "v2 to v3"). One rebuild per tenant that sold bookings: `POST /api/v1/reports/projections/commerce.booking_revenue/rebuild`. The migration seeds the goods shares of existing rows from their money columns so a tenant that has not rebuilt reads as before. Run that rebuild right after the migration: before it, a late live event on an older taxed-and-refunded order can set a spurious `restated` flag (seeded goods shares vs the tax-aware live derivation); the rebuild clears it.
- **Tests**: `tests/commerce-booking-refund-allocation.test.ts` (full, partial, taxed, shipping and insurance, rounding remainder, another currency scale, exact split, cap, surplus, idempotent), the D1/D3 sections of `tests/commerce-booking-revenue-domain.test.ts`, `tests/commerce-booking-revenue-csv.test.ts`, and the `#478` tests of the two integration files (real adapter flows to the cent, rebuild equals live, reconciliation, cash view, CSV and cash routes: permission, `enabled: false`, audit).

## Shopper data-subject rights - IMPLEMENTED (Issue #529 - [ADR-0055](../../../../../docs/adr/0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.md))

The upstream subject-data engine cannot bind a commerce customer (ADR-0016 D1), so `commerce` owns an export and erasure flow keyed by the customer id. Migrations `sql/1066` (the request evidence table), `sql/1067` (`erased_at` on customers and accounts, and the `subject_export` and `subject_erasure` OTP purposes), `sql/1068` (the four `commerce.customer_subject_requests.*` permissions).

- **Registry**: `domain/customer-subject-data.ts` classifies every `awcms_commerce_*` table (delete, anonymise, retain with a recorded legal basis, contact-matched, or not about a customer, each with a reason); `tests/commerce-customer-subject-data.test.ts` parses `sql/` so a new table cannot be missing. `domain/customer-subject-lifecycle.ts` adds the request table's descriptors and `withCommerceSubjectFlow`, which appends the flow sentence to the rationale of every customer-keyed descriptor. `domain/customer-subject-policy.ts` holds the refusal codes, the sentinels and the request shapes.
- **Application**: `customer-subject-export.ts` (a versioned bundle read as `to_jsonb(row) - redactedColumns`, capped per section, never stored), `customer-subject-erasure.ts` (the refusal rules, the customer-row lock, the deletes and anonymisations, the retained summary; calls `eraseCustomerPushData`), `customer-subject-otp.ts` (the fresh code, reusing the sign-in OTP machinery under its own purposes), `customer-subject-requests.ts` (the evidence row and the claiming decision), `customer-subject-flow.ts` (the five entry points), `customer-subject-http.ts`.
- **Routes**: storefront `account/privacy/{otp,export,erasure}` (bearer, declared in `CUSTOMER_BEARER_BODY_ENDPOINTS`); admin `customers/{id}/subject-export`, `customers/{id}/subject-erasure`, `customer-subject-requests` and `customer-subject-requests/{id}/decide` (permission, step-up and maker/checker for the erasure). The screens are the customers screen's privacy column and requests panel, and the storefront's `/akun/privasi`.
- **Not settled here**: counsel's confirmation of the retention legal bases and the owner's confirmation of the refusal rules; the upstream descriptor-declared subject kind (text in the ADR's appendix A); WhatsApp message rows matched only by a phone value.

## CRM lead link - IMPLEMENTED (Issue #463 - [ADR-0056](../../../../../docs/adr/0056-crm-lead-link-confirms-a-prospect-as-a-commerce-customer-only-from-verified-commerce-facts.md))

`commerce` is the customer authority for upstream `crm_leads` and reaches it through `CrmLeadPort` only. A person holding `commerce.crm_lead_links.create` **and** `crm_leads.conversions.approve` confirms a lead as a customer; the server verifies the evidence (an OTP-verified registration, or a paid order of that customer) and nothing is matched on phone, e-mail or handle.

- **Domain**: `domain/crm-lead-link.ts` (the opaque references, the evidence rules, the state machine, the request validator) and `domain/crm-lead-link-lifecycle.ts` (retention and subject-data descriptors).
- **Application**: `application/crm-lead-link-directory.ts` (link, list, reverse, and the two flag functions) and `application/crm-lead-link-http.ts` (the second authorization and the response mapping). The port is injected by the composition root `src/lib/composition/crm-lead-port.ts`, which only the two routes import (`tests/commerce-crm-lead-boundary.test.ts`).
- **Routes**: `crm-lead-links` (`GET`, `POST`) and `crm-lead-links/{id}/reverse`. Migrations `sql/1069` (the table: opaque lead id, RLS FORCE, guard trigger, no delete, narrow worker grant) and `sql/1070` (permissions).
- **Consumers**: `commerce.order_cancelled_crm_lead_link_flagger`, `commerce.refund_settled_crm_lead_link_flagger` and `commerce.payment_reversed_crm_lead_link_flagger` flag a link `reversal_pending`; they run as the worker, which holds nothing on the `crm_leads` tables, so a person applies the reversal.
- **Events**: `awcms.commerce.customer.registered` (from `tryCreateAccountForCustomer`) and `awcms.commerce.customer.converted`.
- **Not here yet**: a scheduled reconciler for pending reversals, an admin screen (the three keys are in `NOT_YET_SCREENED`), a segment or campaign condition over links. The DB-backed suite `commerce-crm-lead-link.integration.test.ts` was not executed where this was written.
