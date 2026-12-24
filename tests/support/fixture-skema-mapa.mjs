/**
 * The reviewed map from every storefront stub fixture to the OpenAPI
 * response it stands for, and the dated exceptions the gate carries
 * (issue #553, ADR-0058, audit `docs/audit-paritas-kontrak-cms-storefront.md`
 * section 8.2 Issue A). Data only; the rules live in `fixture-skema.mjs`.
 *
 * A fixture file with no entry here fails the gate, so adding a fixture is
 * adding a line to this file in the same change. Four kinds:
 *
 * - `response`: the file is (the `data` of) one response body and is judged
 *   whole, strictly.
 * - `subset`: a response the storefront consumes as a declared subset. It
 *   omits required fields on purpose; each omitted field is named with the
 *   reason, and a named field that stops being omitted fails the gate. No
 *   other deviation is forgiven.
 * - `lookup`: not a response but a table the stub turns into one. The
 *   entry's `bodies` builds the response(s) the stub would send from it, and
 *   those are judged strictly.
 * - `not-a-response`: stub configuration or a non-JSON asset with no
 *   OpenAPI counterpart; a reason is required and nothing is validated.
 *
 * Exceptions are the way a known contract violation stays green: dated
 * (`reviewBy`), reasoned, pointing at the issue that fixes it, and matched
 * narrowly by keyword and instance path. The gate fails when a rule matches
 * nothing, so the fix has to delete the exception.
 */

const ok = (data) => ({ success: true, data });
const whole = (json) => [{ body: ok(json) }];
const GET = "get";

/** @type {ReadonlyArray<object>} */
export const FIXTURE_MAP = [
  // --- clean responses -------------------------------------------------------
  { file: "categories.json", kind: "response", op: { path: "/api/v1/commerce/categories", method: GET, status: 200 }, bodies: whole, reason: "Public category list, matches the schema." },
  { file: "site-profile-composed.json", kind: "response", op: { path: "/api/v1/site-profile/composed", method: GET, status: 200 }, bodies: whole, reason: "Composed site identity (allOf of SiteProfile and the four SEO-owned fields), matches the schema." },
  { file: "blog-pages-public.json", kind: "response", op: { path: "/api/v1/blog/pages/public", method: GET, status: 200 }, bodies: whole, reason: "Public page summaries, matches the schema." },
  { file: "ad-placements-active.json", kind: "response", op: { path: "/api/v1/news-portal/ad-placements/active", method: GET, status: 200 }, bodies: whole, reason: "Active ad slots, matches the schema." },
  { file: "sliders-active.json", kind: "response", op: { path: "/api/v1/commerce/sliders/active", method: GET, status: 200 }, bodies: whole, reason: "Active sliders (a bare array in data), matches the schema." },
  { file: "flash-sales-active.json", kind: "response", op: { path: "/api/v1/commerce/flash-sales/active", method: GET, status: 200 }, bodies: whole, reason: "Active flash sales (a bare array in data), matches the schema." },
  { file: "testimonials-active.json", kind: "response", op: { path: "/api/v1/commerce/testimonials/active", method: GET, status: 200 }, bodies: whole, reason: "Active testimonials (a bare array in data), matches the schema." },
  { file: "popups-active.json", kind: "response", op: { path: "/api/v1/commerce/popups/active", method: GET, status: 200 }, bodies: whole, reason: "The one active popup (an object or null in data), matches the schema." },
  { file: "media-public-origin.json", kind: "response", op: { path: "/api/v1/media/public-origin", method: GET, status: 200 }, bodies: whole, reason: "Public media origin, matches the schema." },
  { file: "analytics-pages.json", kind: "response", op: { path: "/api/v1/analytics/pages", method: GET, status: 200 }, bodies: whole, reason: "Top pages; the stub overrides only `range` with the requested one. Matches the schema." },
  { file: "store-settings-public.json", kind: "response", op: { path: "/api/v1/commerce/store-settings/public", method: GET, status: 200 }, bodies: whole, reason: "Public store settings, matches the schema." },
  { file: "regions-kalteng.json", kind: "response", op: { path: "/api/v1/idn-regions/regions", method: GET, status: 200 }, bodies: whole, reason: "Region list the stub filters by query before sending; judged whole, matches the schema." },

  // --- declared subsets (they omit required fields on purpose) ----------------
  {
    file: "vouchers-public.json",
    kind: "subset",
    op: { path: "/api/v1/commerce/vouchers/public", method: GET, status: 200 },
    bodies: whole,
    omittedRequired: [
      { property: "quota", reason: "The storefront's Voucher type (apps/storefront/src/lib/awcms/pemasaran.ts) does not read it." },
      { property: "usedCount", reason: "The storefront's Voucher type does not read it." },
      { property: "isPublic", reason: "Every voucher of this list is public; the storefront does not read the flag." },
      { property: "status", reason: "Every voucher of this list is active; the storefront does not read the status." }
    ],
    reason: "Public vouchers as the storefront consumes them; a trimmed projection, not a full record."
  },
  {
    file: "blog-posts.json",
    kind: "subset",
    op: { path: "/api/v1/blog/posts", method: GET, status: 200 },
    // The response is a oneOf of BlogPostSummary and BlogPostFeedItem
    // (`view=full`); the fixture is written for the full view, which carries
    // the body. Upstream's ahliweb/awcms#1442 (the `c8beaf22` sync) named that
    // second branch and made its nineteen feed fields required, which is why
    // the list below grew by nine without the fixture or the storefront
    // changing: `RawPost` (apps/storefront/src/lib/awcms/blog.ts) reads
    // eighteen fields and none of those nine.
    pick: { path: ["properties", "data", "properties", "posts", "items"], oneOf: 1 },
    bodies: whole,
    omittedRequired: [
      { property: "tenantId", reason: "The storefront never reads a tenant id; the token already scopes the tenant." },
      { property: "createdAt", reason: "Pages order and show publishedAt/updatedAt; createdAt is read nowhere." },
      { property: "version", reason: "Optimistic-lock counter for editors; a public reader has no use for it." },
      { property: "authorTenantUserId", reason: "An internal account id this app never surfaces: the author archive is byline-based (ADR-0109) and authorByline is the only attribution it renders — see src/profil/berita/pages/penulis/[slug].astro's header." },
      { property: "contentJson", reason: "A derived, lossy projection of the body; the storefront renders bodyPortableText (ADR-0100), as RawPost's own docblock says." },
      { property: "contentText", reason: "The plain-text projection of the body, for the CMS's own indexing; the storefront renders the portable text." },
      { property: "seoImageMediaId", reason: "The storefront's social image comes from featuredMediaId; no page reads a separate SEO image." },
      { property: "translationGroupId", reason: "No storefront surface links a post's translations; the berita group is single-locale per build." },
      { property: "autoInternalTagLinksDisabled", reason: "An editor-side rendering flag of the CMS; the storefront renders the body it is given." },
      { property: "regionCode", reason: "A post's region is derived from its institutions' regionCode, never from this column — see src/lib/awcms/wilayah.ts's file header and src/lib/berita.ts's region field." },
      { property: "scheduledAt", reason: "Editorial scheduling stamp; the build fetches status=published only, so a pending schedule is never in the set." },
      { property: "unpublishAt", reason: "Editorial scheduling stamp, same reason: a post the CMS has unpublished is not in a status=published page." }
    ],
    reason: "Full-view posts as the berita group consumes them (apps/storefront/src/lib/awcms/blog.ts); a trimmed projection, not a full record."
  },
  {
    file: "blog-terms.json",
    kind: "subset",
    op: { path: "/api/v1/blog/terms", method: GET, status: 200 },
    bodies: whole,
    omittedRequired: [{ property: "tenantId", reason: "Never read by the storefront; the token scopes the tenant." }],
    reason: "Taxonomy terms as the berita group consumes them; everything but the tenant id is present."
  },
  {
    file: "blog-institutions.json",
    kind: "subset",
    op: { path: "/api/v1/blog/institutions", method: GET, status: 200 },
    bodies: whole,
    omittedRequired: [{ property: "tenantId", reason: "Never read by the storefront; the token scopes the tenant." }],
    reason: "Institutions as the berita group consumes them; everything but the tenant id is present."
  },
  {
    file: "seo-redirects-legacy.json",
    kind: "subset",
    op: { path: "/api/v1/seo/redirects", method: GET, status: 200 },
    bodies: whole,
    omittedRequired: [
      "id", "normalizedSourcePath", "localeScope", "domainScopeHost", "statusCode", "state",
      "effectiveFrom", "effectiveUntil", "preserveQuery", "reason", "hitCount", "lastHitAt",
      "createdAt", "updatedAt", "deletedAt"
    ].map((property) => ({
      property,
      reason: "The storefront's RawRedirect reads only sourcePath, targetType, target and origin; every other field is admin bookkeeping."
    })),
    reason: "Legacy redirect rules as `RawRedirect` consumes them (a declared four-field subset of SeoRedirect)."
  },

  {
    file: "products.json",
    kind: "subset",
    op: { path: "/api/v1/commerce/products", method: GET, status: 200 },
    bodies: whole,
    omittedRequired: [
      { property: "kind", reason: "Only the bundle item carries it: RawProduct (apps/storefront/src/lib/catalog.ts) treats an absent kind as a standard product." },
      { property: "bundlePricing", reason: "The storefront never reads it; a bundle's price arrives computed in finalPrice." },
      { property: "bundleDiscountPercent", reason: "The storefront never reads it, for the same reason as bundlePricing." }
    ],
    reason: "Public product list as the storefront consumes it; the standard items leave out the bundle fields."
  },

  // --- lookup tables the stub turns into responses ---------------------------
  {
    file: "media-objects.json",
    kind: "lookup",
    op: { path: "/api/v1/media/objects", method: GET, status: 200 },
    bodies: (json) => [
      {
        body: ok({
          items: Object.entries(json).map(([id, entry]) => ({ id, ...entry })),
          unresolved: []
        })
      }
    ],
    reason: "Id-keyed registry; the stub answers `{ id, ...entry }` per requested id, so each entry is judged as a ResolvedMediaReference."
  },
  {
    file: "blog-pages-public-detail.json",
    kind: "lookup",
    op: { path: "/api/v1/blog/pages/public/{slug}", method: GET, status: 200 },
    bodies: (json) => Object.entries(json).map(([slug, detail]) => ({ label: slug, body: ok(detail) })),
    reason: "Slug-keyed table; the stub answers the entry for the requested slug, so each entry is judged as one PublicBlogPageDetail."
  },

  // --- not a response --------------------------------------------------------
  { file: "tokens.css", kind: "not-a-response", reason: "Raw CSS served by GET /theming/{tenantCode}/tokens.css, a route that is not in the OpenAPI bundle (audit F-07, owned upstream)." },
  { file: "booking.json", kind: "not-a-response", reason: "Offsets and fixed identifiers shared by stub-booking.mjs and the booking e2e spec; the stub builds the responses (booking operations are covered by their own client tests)." },
  { file: "customer-accounts.json", kind: "not-a-response", reason: "Seed accounts the stub loads into its in-memory state; the stub shapes the account responses from them, never serves the file." },
  { file: "shipping-rates.json", kind: "not-a-response", reason: "Rate table keyed by region, courier and service from which the stub computes quotes; it is a pricing input, not a response body." }
];

/**
 * Known contract violations by fixtures: none. F-03 to F-05 and N-01 were
 * fixed by issue #554, and the upstream spec gap N-02 (ahliweb/awcms#1498) by
 * the AWCMS v11.0.0 sync. Delete an entry in the change that fixes it; the
 * gate fails if one matches nothing.
 *
 * @type {ReadonlyArray<object>}
 */
export const EXCEPTIONS = [];
