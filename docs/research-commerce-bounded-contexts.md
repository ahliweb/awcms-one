🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-commerce-bounded-contexts.id.md)

# Commerce bounded contexts and upstream architecture fitness — research

**Version:** v0.3.0 | **Updated:** 2026-12-02 | **Status:** research complete; its one proposal is PROPOSED. Nothing below is a rule, a decision, a gate result or permission to implement.
**Document changeset:** The code, SQL and file-name audit is done and folded in: evidence matrix measured at the new pin, one consistent context list, one gap proposal, acceptance-criteria mapping.
**Tracking:** issue [#601](https://github.com/ahliweb/awcms-one/issues/601). No accepted ADR is amended by this document.

## Evidence and scope

Re-pinned for v0.3.0 (2026-12-02). Every count in this document was measured on the default branch at commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` (`73da2a40e`). The embedded `apps/cms` subtree is at upstream `ahliweb/awcms` commit `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0), which reached this repository through merge commit `1b46d2a57` (PR #610). The takeover pin of v0.2.0 (`b95d76d54cbb482587ffb2b7ef6e409c48771838`) is superseded. These pins describe that state and go stale when the files change.

| Source | Pin at v0.3.0 |
| --- | --- |
| default branch | commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` |
| `apps/cms` subtree | upstream commit `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0) |
| [`AGENTS.md`](../AGENTS.md) | blob `e74915e2d65554eb9d3f3ba3e57f2af12f207f26` |
| [`status.md`](status.md) | blob `925b72ac935ff139ea3aee2d330339d015d49d41` |

What the sources say, and what was checked:

- [ADR-0008](adr/0008-one-commerce-module-carries-the-whole-store-not-three.md) (Accepted, 16 September 2026) placed the whole store of its increment under one `commerce` module key. It does **not** describe today's module layout: the embedded `apps/cms` now registers further modules, among them `inventory`, `booking`, `procurement`, `tax`, `reporting`, `crm-leads` and `domain-event-runtime` (module directories present on the pinned default branch; their contracts were not audited here). Any context map must start from that layout, not from ADR-0008 alone.
- [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (Accepted): this repository is template-only, and a derived application owns its own backend, database, migrations, secrets, deployment and release.
- [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (Accepted) defines the three build profiles `toko`, `berita` and `landing` selected by `SITE_PROFILE`, and the idempotent `template:init`.
- [ADR-0058](adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md) (Accepted, 20 November 2026) already routes generic gaps upstream; this document follows the same direction.
- [ADR-0001](adr/0001-git-subtree-with-full-history-for-apps-cms.md) (Accepted): `apps/cms` is embedded by `git subtree` with full history; per [`AGENTS.md`](../AGENTS.md) a sync PR is merged with a merge commit.
- Topology: `apps/cms` (upstream subtree), `apps/storefront` (static Astro) and `packages/kontrak` (typed DTOs).
- Issues [#280](https://github.com/ahliweb/awcms-one/issues/280) and [#281](https://github.com/ahliweb/awcms-one/issues/281) are closed epics (AW Business Platform; OSPOS capability-gap adaptation). Their capability work is not repeated here.
- Generic architecture controls belong in the upstream repository `ahliweb/awcms`, which has open research issues [#1543](https://github.com/ahliweb/awcms/issues/1543) (declared versus actual module dependency graphs), [#1544](https://github.com/ahliweb/awcms/issues/1544) (module data ownership and tenant-safe referential integrity) and [#1545](https://github.com/ahliweb/awcms/issues/1545) (transaction and event boundary guarantees). This repository does not duplicate them.
- No consumer-specific backend, data or runtime belongs in the template: each consumer owns its database, deployment, migration, secrets, UAT and release (ADR-0024).

The code, SQL and file-name audit is **done** at the pin above, and its results are the next section. What was audited: the layer directories of the `commerce` module, its HTTP adapters and route files, its migrations and the tables they create, the ports it consumes, the typed contract package and the gates that enforce each seam. What was **not** audited, and stays `unknown`: per-context aggregates and invariants, transaction boundaries, which file writes which table, and runtime behaviour (no test, build, migration or CI leg was run for this document). The template keeps its three `SITE_PROFILE` choices and its `local-ci` gates. This document proposes no runtime module split and no SSR change.

## Evidence matrix (measured at `73da2a40e`)

The matrix was first written as a comment on issue #601 (1 December 2026). Every number was counted again for v0.3.0 with file-system commands on the pinned tree; all nine counts agree with the comment. One statement of the comment did not survive the re-check and is corrected under "The seams that exist" below.

| What | Count | How it was counted |
| --- | --- | --- |
| TypeScript files in the module's `domain` layer | **139** | files ending `.ts` under `apps/cms/src/modules/commerce/domain` |
| TypeScript files in its `application` layer | **168** | same, under `apps/cms/src/modules/commerce/application` |
| TypeScript files in its `infrastructure` layer | **11** | same, under `apps/cms/src/modules/commerce/infrastructure` |
| files in an `api` layer | **0** | the module has no `api` directory at all |
| HTTP adapters (file name ends `-http.ts`) | **18** | all eighteen are in the `application` layer, none elsewhere |
| route files | **224** | files under `apps/cms/src/pages/api/v1/commerce` |
| commerce migrations | **139** | files in `apps/cms/sql` numbered `901` to `1070`; every one carries `awcms_commerce` in its name |
| distinct commerce tables | **104** | distinct `awcms_commerce_*` names after `CREATE TABLE` in those files; no commerce migration drops a table |
| shared ports the module consumes | **8** of 20 | distinct files of `apps/cms/src/modules/_shared/ports` imported from inside the module |

The eight ports are `auth-notification`, `booking`, `commission-accrual`, `commission-intake`, `crm-lead`, `inventory-ledger`, `media-library` and `whatsapp-delivery`.

### Finding 1: the module has no `api` directory, so its HTTP boundary is a naming convention

The module's top level holds `domain`, `application`, `infrastructure`, `module.ts` and its README pair. Its HTTP boundary is 18 `application` files whose names end in `-http.ts`, called from 224 Astro route files. Nothing structural distinguishes an HTTP adapter from any other `application` file, so the boundary holds by discipline, not by construction. Every later idea of verifying contexts depends on this fact.

### Three levels, kept apart

- **Deployment.** One `apps/cms` process and a static storefront (`output: "static"` in the storefront's Astro configuration; no page sets `prerender = false`). On the compose path the scheduled jobs are three services separated by database role: `jobs`, `jobs-app` and `jobs-dedicated` in `compose.production.yaml` (issues #511 and #609). Role separation is real here and enforced by database grants.
- **Module.** Exactly one, `commerce` ([ADR-0008](adr/0008-one-commerce-module-carries-the-whole-store-not-three.md)). It cannot be split without an ADR that supersedes ADR-0008, and this document proposes none.
- **Internal logical contexts.** Visible only as file-name clusters (next section). None of them is enforced by anything.

### The seams that exist, and what enforces each

| Seam | What it is | Enforced by |
| --- | --- | --- |
| `packages/kontrak` (`@awcms-one/kontrak`) | type-only re-exports of closed unions from the module's `domain` layer, imported by the storefront | `tsc` in the storefront, and `tests/kontrak-arah-impor.test.mjs` for the one-way direction storefront -> contract -> CMS |
| the eight shared ports | a call from `commerce` into another module goes through a port, or through an edge that the boundary test lists as a declared exception | `apps/cms/tests/module-boundary.test.ts` and `modules:table-writes:check` |
| the migration band | upstream owns `001` to `899`, this repository's non-commerce divergences `880` to `899`, `commerce` `901` onward | `apps/cms/tests/commerce-migrations-range.test.ts`, both directions |
| the three build profiles | a commerce surface must not reach a `berita` or `landing` build | `apps/storefront/tests/profil-routes.test.ts`, the matrix in [`template.md`](template.md), the per-profile `local-ci/check-*` legs, and the four `local-ci/template-*` legs for `template:init` |
| public response shapes | storefront stub fixtures and the frozen consumer contract | `tests/fixture-skema-openapi.test.mjs` and `bun run contract:storefront:check` |

**Since this was read:** the v11.0.0 sync ended the migration band. The name says who owns a file, and `apps/cms/tests/migration-lineage.test.ts` holds that ([ADR-0066](adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.md)).

**Correction to the issue comment.** The comment said the contract package is imported by both workspaces and named `apps/cms/src/modules/commerce/domain/commerce-order-types.ts` as the CMS-side importer. That is not what the tree shows: no file under `apps/cms/src` imports the package, and `tests/kontrak-arah-impor.test.mjs` forbids it. The package imports types **from** the module's `domain` layer and re-exports them; the storefront imports the package. A widened union therefore breaks the storefront's compile, which is the intended effect, but the dependency runs one way. The named CMS file only mentions the package in a comment, and that comment says the unions are kept in sync by hand and names a contract file that does not exist at this pin (the order unions live in `packages/kontrak/src/pesanan.ts`); the stale comment is recorded here as a finding and not edited, because this change touches documents only.

## Context map (logical only; one list, measured by file name)

v0.2.0 listed ten candidate contexts and the issue comment about fifteen. This is the one list. It is a **file-name clustering** of the 318 TypeScript files of the three layers at `73da2a40e` (each file assigned once, by the leading words of its name), not an audit of ownership: a count says how many files carry the name, never who owns a table or an invariant.

| # | Context | Files | Example authority / interaction to validate | In v0.2.0 as |
| --- | --- | --- | --- | --- |
| 1 | Catalog | 31 | product definitions, variants, attributes, bundles, barcodes, reviews, public read projection | Catalog |
| 2 | Pricing and promotions | 10 | price calculation, voucher and flash-sale decisions, the tax adapter | Pricing/promotion |
| 3 | Cart and order | 14 | purchase intent, input validation, idempotent submit, order lifecycle and authoritative status, quotations and work orders | Cart/checkout and Order (two rows, merged) |
| 4 | Fulfilment and shipping | 7 | courier rate providers only; still no file named after shipment or fulfilment in any module directory (a file-name search, not an audit) | Fulfillment |
| 5 | Returns and refunds | 8 | authorized return/refund state, settlement, reconciliation | Returns/refunds |
| 6 | Inventory (adapter) | 7 | the stock owner is the upstream `inventory` module with its append-only ledger; `commerce` holds an adapter, a cache projector, cutover and reconciliation | Inventory |
| 7 | Payment and stored value | 22 | gateway provider, allocation ledger, webhook intake, reconcile, gift card and store credit | Payment |
| 8 | Loyalty | 12 | points ledger, lots, eligibility, redemption | Loyalty/merchant |
| 9 | POS and registers | 13 | counter sale, held sales, register sessions and cash-up | new |
| 10 | Booking adapter | 46 | holds, deposits, cancellation, reschedule, no-show and revenue on top of the upstream `booking` port | new |
| 11 | CRM lead link | 4 | confirms a prospect as a customer from verified commerce facts | new |
| 12 | Documents | 7 | numbering, document directory, delivery | new |
| 13 | Expense | 7 | categories, posting, export | new |
| 14 | Segments and campaigns | 13 | segment rules and evaluation, campaign audience and dispatch | new |
| 15 | Customer accounts and subject rights | 25 | OTP, bearer sessions, account resources, the data-subject flow | Customer |

That is 226 of the 318 files. The other 92 belong to clusters that neither earlier list named, and they are stated so the list is not read as complete: customer Web Push (21), messaging - WhatsApp, the inbox conversation and e-mail categories (25), reporting projections (18), affiliates and employee commission (9), and module-wide or storefront-content files such as permissions, events, feature gates, CORS, store settings, sliders, popups and testimonials (19). Whether each is a context of its own or part of one above is `requires owner decision`; this document does not decide it.

Changes against v0.2.0: "Cart/checkout" and "Order" are one row because their files are not separable by name; "Loyalty/merchant" is "Loyalty" because no file-name cluster for a merchant capability exists at this pin (four files mention the word in passing); five rows are new.

Proposed principles to evaluate (none is adopted):

- Do not create a new module or physical package for each logical context.
- For each context, identify: aggregate and invariant, owning table(s) and SQL writer, port/DTO/version, caller, permission, tenant scope, transaction boundary, events, read model, dependency exceptions, owner and evidence. Mark each implemented, partial, planned or deferred at a pinned checkout.
- Preserve the existing checkout atomicity, authorization, row-level security with `FORCE` (see [`skema-basis-data.md`](skema-basis-data.md)), stock/payment/ledger invariants and approved foreign keys. No blanket removal of joins or foreign keys.
- One canonical writer per data set; no direct cross-domain mutation; a reviewed path for valid reporting reads.
- A local adapter can share a transaction; a remote adapter introduces timeout, duplicate or reordered events, partial failure and reconciliation.
- Reuse the upstream outbox and consumer runtime (the `domain-event-runtime` module directory); no Kafka and no new dependency just to match a demonstration.
- Independent concepts only; no external code, license or product assumption.

## The gap, and one proposal

**Nothing verifies a boundary between contexts inside the module.** `apps/cms/tests/module-boundary.test.ts` holds the boundary between modules. No test or script was found that would fail when a payment file imports a catalog internal, or when one context's migration writes a table another context is meant to own (searched: the test and script names of `apps/cms` for a commerce boundary, layer or context rule; the four `commerce-*-boundary` tests found each guard a cross-module seam). With 307 files in `domain` and `application` and 104 tables behind them, "one module" is enforced and "coherent contexts inside it" is not.

The proposal is a gate, never a split. It is **proposed only**: it needs its own implementation issue and the owner's approval, and this document creates neither the gate nor the issue.

1. Declare the contexts as data in one reviewed file: path globs and the tables each context owns.
2. A static check fails when a file of one context imports another context's file outside a declared surface, or when a migration writes a table a different context owns.
3. Seed the declaration from today's tree so the check starts green and only tightens, the shrink-only discipline that `tools/ci/security-baseline.json` and the contract-parity exemptions already follow.

It would change no runtime code, add no dependency and leave ADR-0008 as it is. The Spring Modulith page in Sources is a concept source only; no code, dependency or licence is adopted. Three questions are `requires owner decision` before any issue is opened: whether the gate is wanted at all, where it would live (a check that reads `apps/cms` belongs to that workspace's own gate chain under "Workspace boundaries" in [`AGENTS.md`](../AGENTS.md), yet must not become a local patch to an upstream-owned file), and the status of the five unnamed clusters above.

Deliberately not proposed:

- A module split (ADR-0008 stands).
- Moving the eighteen HTTP adapters into an `api` directory: a rename no gate would keep true.
- Any change to a generic upstream gate. Those arrive only through a reviewed upstream release and a merge-commit subtree sync.
- Anything a consumer would have to adopt. A derived application owns its backend, data, migrations, secrets, UAT and production (ADR-0024).

## Acceptance criteria of issue #601, and where each is met

| Criterion | Met by |
| --- | --- |
| Pinned subtree and source evidence, existing issue links, no unapproved module split or local patch to upstream | "Evidence and scope" (both pins, links to #280, #281 and the upstream issues) and "Evidence matrix"; "The gap, and one proposal" lists the split and the local patch as not proposed |
| Atomic stock/order/payment invariants, tenant isolation, contract compatibility, static storefront and the profile/template-init CI plan preserved | nothing in this document changes runtime, SQL, a contract or a gate, and the proposed check is static; "Three levels, kept apart" and the seam table name the existing enforcement; step 5 of the adoption workflow is the CI plan. No CI leg was run for this document and none is claimed |
| Consumer owns backend, data, migrations, secrets, UAT and production | "Evidence and scope" (ADR-0024) and the last item of "Deliberately not proposed" |

The Definition of Done's "reviewed" is not claimed here: review happens on the pull request that carries this version.

## Adoption workflow (proposed)

1. Pin the upstream and subtree commits, and compare existing source, SQL, contracts, tests and the current divergence record; reconcile issue ownership.
2. Audit the internal commerce contexts with five synthetic business scenarios: catalog and price quote, stock reservation concurrency, order/checkout retry, duplicate or out-of-order provider status, and return/refund with an unknown outcome; add a cross-tenant negative access case for each.
3. Propose targeted changes only after the applicable gate 9. Generic gates go upstream; no local patch to shared infrastructure. Versioned public DTOs; compatibility and idempotency fixtures.
4. After a verified upstream release, sync the subtree with a merge commit (never squash or rebase); no implicit upgrade of any consumer deployment.
5. Verify `toko`, `berita` and `landing`, `template:init`, the CMS real-PostgreSQL tests, contract parity, security, end-to-end tests and every required `local-ci` check. Consumer UAT, release and rollback stay in the consumer repository. Track template-upgrade adoption with evidence.
6. Extract a service only under the upstream `ahliweb/awcms` ADR-0013 §7 (a different numbering space from this repository's own [ADR-0013](adr/0013-rule-based-legacy-redirects-beside-the-row-based-map.md)): all six measured conditions, plus backfill, shadow read, cutover, rollback, no dual write and observability evidence. That ADR states it is not a mandate.

No benchmark, code change, migration, deployment or release is part of this document. Any future adoption needs measured value, CI evidence, review and a consumer-controlled rollback.

## Reference verification at takeover (2026-11-28)

Each source URL was opened once, read-only, on 2026-11-28. The reading was a model summary of the page, not a raw copy.

- **Supported (9 of 12):** the three upstream issues (title and open state read through the GitHub API); PostgreSQL 18 [Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) (covers foreign keys and referential integrity) and [Row Security Policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) (covers `FORCE ROW LEVEL SECURITY`); the AWS transactional outbox page (dual-write problem, outbox table, idempotent consumers, ordering); the Spring Modulith verification page (cycles, access to internals, allowed dependencies).
- **Not verified at takeover (3 of 12):** the three DOI links in Sources. Each redirected to a publisher page that returned HTTP 403. Their titles, authors and years are not stated here and nothing in this document relies on them.
- **Corrections made:** none of the cited sources needed correction. Corrections were made to claims about this repository: the status of #280 and #281 (closed), the module layout (ADR-0008 alone is not current), the ambiguity of the ADR-0013 citation, and the unverified fulfillment and inventory wording.
- This section reports only what was opened on the date above; it makes no claim about later changes to those pages.

## Sources

- https://github.com/ahliweb/awcms/issues/1543 ; https://github.com/ahliweb/awcms/issues/1544 ; https://github.com/ahliweb/awcms/issues/1545
- https://doi.org/10.1145/361598.361623 ; https://doi.org/10.3390/fi17110496 ; https://doi.org/10.1002/spe.70062 (not verified at takeover)
- https://www.postgresql.org/docs/18/ddl-constraints.html ; https://www.postgresql.org/docs/18/ddl-rowsecurity.html
- https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html ; https://docs.spring.io/spring-modulith/reference/verification.html

## Changelog

### v0.3.0 (2026-12-02)

Audit folded in. Re-pinned to `73da2a40e` and upstream `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0). The evidence matrix first written as a comment on issue #601 is now part of the document, with every count measured again at the pin (all nine agree). The "not done" statement is replaced by what was audited and what stays unknown. One context list of fifteen replaces the ten of v0.2.0 and the comment's list, with file counts and the unnamed remainder stated. The one gap proposal (a static intra-module boundary check) is recorded as proposed only. One claim of the comment is corrected: the contract package is not imported by `apps/cms`. Acceptance-criteria mapping added.

### v0.2.0 (2026-11-28)

Takeover revision. Claims about this repository checked against the default branch and corrected; module layout updated beyond ADR-0008; closed epics stated; ADR-0013 citation disambiguated; reference verification section added; status kept as proposed research.

### v0.1.0 (2026-11-28)

Initial candidate context map and adoption verification, created by another session as a draft.
