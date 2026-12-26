🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-downstream-security-adoption.id.md)

# Downstream security adoption and session-abuse regression contract

- Version: 0.1.0
- Date: 2026-12-02
- Status: **proposed** research document, not a normative change or an implementation. It decides nothing, changes no ADR, and adds no runtime, migration or deployment change. Every disposition and every test below is a proposal.
- Related issue: [#595](https://github.com/ahliweb/awcms-one/issues/595)
- Dependencies named by the issue: [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405), [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482), local [#420](https://github.com/ahliweb/awcms-one/issues/420)

## 1. Baseline

Everything in this document was read against the revisions below. A claim is only as current as this table.

**Since then:** the v11.0.0 sync replaced the private-object lineage of rows O13 to O19 by upstream's own (upstream `awcms` ADR-0186). Its two migrations are `sql/890` and `sql/891` now, and two of the test files named in row E8 are gone; the download endpoint of `media_library` is tested by upstream's `apps/cms/tests/integration/media-private-download.integration.test.ts`.

| Item | Value |
| --- | --- |
| This repository, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` |
| Upstream subtree embedded in `apps/cms` | `ahliweb/awcms` at `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` |
| AWCMS version of that revision | v10.12.0 |
| Merge commit that brought it in | `1b46d2a57` (PR #610) |
| Upstream `main` on the reading date | `c0311993ff796ee6e29dfca82d1bc137fedcf333`, 73 commits ahead of the embed (GitHub compare API) |
| Reading date | 2026-12-02 |

The embed is therefore **73 upstream commits behind** on the day this was written. Upstream work that landed in those commits is not in this repository and is marked as such wherever it matters below.

### How to read the evidence marks

- **observed**: the file named in the row was opened and read at the baseline above, or the issue was read through the GitHub CLI on the reading date.
- **assumed**: inferred from a comment, a name or a neighbouring file, not read end to end.
- **unknown**: not established. The row says why.

Nothing in this document was executed. No test, build, migration or CI leg was run to produce it, so no row is a test result.

### Identifiers

The issue asks to confirm real REQ, THR and PERM identifiers and to fabricate none. A search of `docs/`, `AGENTS.md` and the embedded upstream documentation found **no identifier of the form REQ-n, THR-n or PERM-n** in this repository. This document therefore cites none. The only permission identifier it uses is a real permission key read from the code (`media_library.media.download`).

### Provenance

An evaluation was posted as a comment on issue #595 on 2026-12-02. This document re-derives that evaluation from the code at the baseline, keeps what held, and records what the re-reading changed:

- **ahliweb/awcms#1482 is narrower than "a disabled module or a revoked permission".** It is the cross-process invalidation of the ABAC **policy** cache (a new deny policy, a disabled allow policy). Whether module enablement or a role change is cached per process is a separate question, marked `unknown` in section 4.
- **The customer session has no "sign out everywhere" path and a block does not end sessions.** Both are read from the code in section 3 and were not in the comment.
- **Upstream already has a staff-session containment matrix** (ahliweb/awcms#1531, merged upstream on 2026-12-01). It is not in this embed. Following the control review recorded on the issue (2026-11-27, "keep this deliverable thin"), this document references it for the staff session and does not write a second one.

That comment also concluded that no documentation PR was needed. This file exists because the work was requested as a document afterwards; whether to keep it is the owner's decision at review.

## 2. Upstream contract state on the reading date

| Upstream item | State (read 2026-12-02) | In this embed? | Mark |
| --- | --- | --- | --- |
| [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405): passkey (WebAuthn) in `identity-access` | **OPEN** | Partly. See the next three rows | observed |
| Upstream `awcms` ADR-0168 (passkeys as a principal-owned factor that yields `aal2`) | "Accepted with amendments (22 November 2026)", as its own status line reads | Yes, as a document under `apps/cms/docs/adr/` | observed |
| Slice S1, the pure verifier (`apps/cms/src/modules/identity-access/domain/webauthn-verifier.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cbor.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cose.ts`) | Merged upstream (PR ahliweb/awcms#1456) | Yes, and it **ships dark**: the module README states no endpoint, no migration, no UI and no configuration, and a search of `apps/cms/src` and `apps/cms/.env.example` finds no reader of `AUTH_PASSKEY_ENABLED` | observed |
| Slices S3 and later (registration, management, authentication ceremony, revocation endpoints) | Blocked. The owner note of 2026-12-02 on #1405 says gate G3 (a differential test outside the repository) is not recorded yet, so S3 stays blocked | No | observed (issue comment) |
| Passkey schema migrations upstream | The upstream containment matrix cites migrations numbered 442 and 443. The embed's highest upstream migration is `sql/432` | No | assumed (cited by an upstream document, not read) |
| [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482): ABAC policy cache invalidation is per process | **CLOSED** 2026-11-30 by PR ahliweb/awcms#1487 | Yes: `apps/cms/sql/432_awcms_abac_policy_version_counter.sql` and `apps/cms/tests/integration/abac-policy-cache-cross-process.integration.test.ts` | observed |
| ahliweb/awcms#1531: post-authentication session abuse containment evidence matrix | CLOSED 2026-12-01 by PR ahliweb/awcms#1588 (merge commit `fd9313715038a530f1d1b5bf572fb73ca01ece61`) | **No.** It landed after `c8beaf22` | observed |
| ahliweb/awcms#1641 to #1644: lockout ends live sessions, inactivity timeout, audit of self-service revoke-all, end sessions across every tenant | All four OPEN | No | observed (titles and state only) |
| ahliweb/awcms#1508: two-process coherence measurement for upstream `awcms` ADR-0172 | OPEN | No | observed (title and state only) |
| Local [#420](https://github.com/ahliweb/awcms-one/issues/420): tracker of upstream changes this repository needs | OPEN. Its body lists no session or passkey item | n/a | observed |

**Consequence.** There is no released passkey or session-revocation contract to adopt today. What this document can produce is a readiness contract: the list of places where an upstream identity change will meet a template override, and the regression cases that must hold before and after it.

## 3. Identity and session boundaries in this repository

### 3.1 The surfaces

| Surface | Credential | Owner of the session code | Mark |
| --- | --- | --- | --- |
| Admin screens and staff API | Staff session in `awcms_sessions`, or a machine credential | Upstream (`identity-access`) | observed for revocation (`apps/cms/src/modules/identity-access/application/session-revocation.ts`); the rest assumed |
| Storefront public API (`security: []` operations: cart quote, guest checkout, OTP request and verify, booking, gateway session, webhooks) | None | This repository (`commerce`) | observed (registry rows) |
| Storefront account API (`customerBearer` operations) | Customer bearer session, a `cs_` token | This repository (`commerce`) | observed |
| Private media objects in R2 | A short-lived presigned GET issued after one of the two credentials above was authorized | Upstream module `media_library`, with a local lineage (issue #268) | observed for the routes' existence and the staff route's header; bodies assumed |

The template therefore runs **two session kinds with two separate lifecycles**. [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md) D1 makes a customer a `commerce` row and never a principal; D3 makes the session an opaque bearer token (`cs_` plus 32 random bytes, only the `sha256:` digest stored in `awcms_commerce_customer_sessions`), sent as `Authorization: Bearer`, kept in `localStorage`, with a 30-day sliding TTL, and with no `Access-Control-Allow-Credentials`.

### 3.2 Template overrides and template-owned code on the authentication path

"Override" means a file upstream also owns and this repository changed. "Own" means a file only this repository has.

| # | Path | Kind | What it does and why | Mark |
| --- | --- | --- | --- | --- |
| O1 | `apps/cms/src/middleware.ts` | override | In the "no body is parsed before authentication" branch, an endpoint listed as customer-bearer goes to `refuseUnauthenticatedCustomerBody`; every other one goes to upstream's `refuseUnauthenticatedApiBody`. Without the branch the staff check refuses every shopper | observed |
| O2 | `apps/cms/src/lib/security/api-body-auth-boundary.ts` | override | Adds `CUSTOMER_BEARER_BODY_ENDPOINTS` (18 rows) and `isCustomerBearerBodyEndpoint`, beside upstream's `SESSION_FREE_BODY_ENDPOINTS`, which carries 13 `commerce` rows among its 51 (12 storefront operations and one provider webhook). The two lists are disjoint by test | observed (rows counted from the file) |
| O3 | `apps/cms/src/lib/auth/customer-bearer-body-authentication.ts` | own, in an upstream directory | The pre-body check. Resolves the tenant as the storefront handlers do, requires a live customer session, and otherwise answers `401 UNAUTHENTICATED` with the storefront CORS headers. Read-only: it does not extend the session | observed |
| O4 | `apps/cms/src/modules/commerce/application/customer-session-auth.ts` | own | `findLiveCustomerSession` (read) and `requireCustomerSession` (read, then sliding-TTL touch). Deliberately returns a blocked account as authenticated; each route decides what a blocked account may do | observed |
| O5 | `apps/cms/src/modules/commerce/domain/customer-session-token.ts` | own | Token generation, `sha256:` hashing, and the prefix-and-length shape check. A separate implementation from the staff token module on purpose | observed |
| O6 | `apps/cms/src/modules/commerce/application/customer-account-store.ts` | own | Session issue, lookup (`revoked_at IS NULL`, `expires_at` in the future, tenant predicate on top of RLS), touch, `revokeSession`, `revokeAllSessions`, and the purge of expired and long-revoked rows | observed (session functions only) |
| O7 | `apps/cms/src/pages/api/v1/commerce/storefront/account/logout.ts` | own | The only caller of `revokeSession` | observed (by search) |
| O8 | `apps/cms/src/modules/commerce/application/customer-directory.ts` | own | Blocking a customer revokes the customer's push devices in the same transaction. It does **not** revoke the customer's sessions | observed |
| O9 | `apps/cms/src/modules/commerce/application/customer-subject-erasure.ts` | own | Erasure deletes every session row of the account ([ADR-0055](adr/0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.md)) | observed (the delete statement) |
| O10 | `apps/cms/src/modules/commerce/application/public-commerce-tenant.ts` | own | Tenant resolution for a cross-origin storefront request (Origin first, host otherwise) | assumed (described by its caller, not read) |
| O11 | `apps/cms/src/modules/commerce/domain/commerce-cors.ts` | own | Storefront CORS: never `*`, never credentials | assumed (header comment read, code not) |
| O12 | `apps/storefront/src/lib/akun-sesi.ts`, `apps/storefront/src/lib/akun-klien.ts` | own (storefront) | Client side of the session: the token in `localStorage`, cleared on `401 UNAUTHENTICATED` | observed (header comment of the second file) |
| O13 | `apps/cms/src/modules/media-library/domain/media-r2-public-config.ts` | override | `NEWS_MEDIA_R2_MAX_PRESIGNED_DOWNLOAD_TTL_SECONDS` is 900 | observed |
| O14 | `apps/cms/src/modules/media-library/domain/media-r2-config.ts` | override | `boundPresignedDownloadTtlSeconds` clamps a requested TTL to between 1 second and that maximum | observed |
| O15 | `apps/cms/src/modules/media-library/application/media-reference-safety.ts`, `apps/cms/src/modules/media-library/application/media-library-port-adapter.ts` | override | A PRIVATE object is never a permanent public reference | assumed (from `AGENTS.md` and the unit test's name, files not read) |
| O16 | `apps/cms/src/pages/api/v1/media/objects/[id]/download-url.ts` | own, in an upstream directory | Staff issuance of a presigned GET: tenant session, then the permission `media_library.media.download`, then the URL; every issuance decision on a real object is audited, an unknown id is a plain 404 | observed (header and guard) |
| O17 | `apps/cms/src/pages/api/v1/commerce/storefront/products/[productId]/download.ts` | own | Customer issuance, gated by an entitlement instead of RBAC | assumed (described by O16's header, not read) |
| O18 | `apps/cms/src/pages/api/v1/commerce/expenses/[id]/receipt-url.ts` | own | A third caller of the TTL clamp | unknown (found by search, not read) |
| O19 | `apps/cms/sql/880_awcms_news_media_objects_visibility.sql`, `apps/cms/sql/881_awcms_media_library_media_download_permission.sql` | own, in this repository's `880` band | The visibility column and the download permission | assumed (existence checked, contents not read) |

Not in this table, on purpose: overrides that touch **authorization** but not authentication or sessions (the `import` action in the access-control union, the feature-toggle guard of issue #118, the worker's column grants, the database roles of the scheduled jobs). `AGENTS.md` lists them under "Known local divergences". They are outside this document's scope and none was read for it.

### 3.3 What the customer session does today when a principal is "revoked"

Read from O4, O6, O7, O8 and O9. This is current behaviour, not a requirement.

| Event | Effect on the customer's sessions | Mark |
| --- | --- | --- |
| The shopper logs out | That one session gets `revoked_at`; the next lookup misses it | observed |
| The session passes `expires_at` | The lookup misses it | observed |
| The account is erased on a data-subject request | Every session row of the account is deleted | observed |
| Staff block the customer | **No session is revoked.** The session still authenticates; the guard returns the account with status `blocked` and each route answers for itself (the push helper answers `403 ACCOUNT_BLOCKED`, and the guard's own comment says the profile route does; logout is allowed on purpose) | observed for the guard, the directory and the push helper; **unknown** for the full set of routes |
| "Sign out everywhere" | **Does not exist for customers.** `revokeAllSessions` is defined and has no caller in `apps/cms/src` | observed (by search) |
| A session is revoked while another application instance serves the next request | The lookup is one database read per request with no cache in the two functions read, so an instance that shares the database sees the revocation at the next request | observed in code; **not** verified with two processes |
| A request is already in flight when the session is revoked | Not interrupted | assumed |

Overlap checked, as the control review asked. Issue #430 (open) is the push-device work that gave a block its device revocation. Issue #570 (closed 2026-11-30) made three more storefront calls clear the stored session on a stale-bearer 401. Neither covers ending a blocked customer's sessions or a customer sign-out-everywhere. This document opens no fix issue: a code change needs its own issue and Gate 9.

## 4. Mapping the upstream contract to this template and to derived products

Each row is a place where an upstream identity change meets something in section 3. "Derived product" is a repository created from this template, which owns its own backend ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).

| # | Upstream change | Where it meets the template | Compatibility risk | Mark |
| --- | --- | --- | --- | --- |
| K1 | Passkey revocation and "sign out everywhere" act on staff sessions and on the principal (`awcms` ADR-0168) | O4 to O9: the customer session is a different table and a customer is not a principal | An upstream revocation never reaches a customer session, and should not: an administrator losing a device must not log a shopper out. The risk is a reader assuming one revocation covers both | observed for the two tables; the shape of the unreleased revocation API is **unknown** |
| K2 | `awcms` ADR-0168 amendment A5: authentication surfaces are served only on the `APP_URL` host, other hosts get a 301, passkey endpoints reject any other `Origin` | O3, O10, O11: the storefront is another origin and calls the customer OTP and account API on the CMS host | If the host rule were implemented as a blanket redirect, a cross-origin storefront call could be redirected or refused. A5 names `/login`, `/admin/*` and the passkey endpoints only | **unknown** (the implementing slice is not written in this embed) |
| K3 | New session-less passkey endpoints ("session-less options require an explicit tenant and a per-source bucket") | O1, O2 | New rows in the same registry file and possibly a new branch at the same middleware call site: a textual merge conflict with O1 and O2 | assumed |
| K4 | `awcms_sessions` gains columns and a sixth `origin_auth` value | `commerce` | Low. `commerce` keeps its own table; two `commerce` source files name `awcms_sessions`, at least one of them only in a comment | assumed (search only) |
| K5 | `awcms` ADR-0168 expects new entries in `security:readiness`, the env coverage check, the data-lifecycle checks and the subject-data checks | The shared registries where `commerce` rows already sit beside upstream's | Keep-both merges, the rule `AGENTS.md` already states for those files; a missed comma or a dropped row fails the gate, it does not ship | assumed |
| K6 | New screens under `/admin/account` | The client asset budget in `apps/cms/scripts/client-asset-budget.ts` | The budget is re-measured at the sync, never summed | assumed |
| K7 | `AUTH_PASSKEY_ENABLED`, default `false`; the RP ID is the `APP_URL` host | Derived products | Each derived product has its own RP ID, so credentials never transfer between products, which matches ADR-0024. A product that later changes its admin host would strand its enrolled passkeys | assumed (from `awcms` ADR-0168's statement that a credential is bound to one RP ID) |
| K8 | New environment variables for passkeys | `bun run template:init` never touches `apps/cms/**`; a derived product sets them in its own environment | Which variables, and whether any is a secret that the jobs allow-list must classify | **unknown** |
| K9 | ABAC policy version counter (`sql/432`, adopted) | `commerce` authorizes staff routes through upstream's evaluator | None found. `AGENTS.md` records that no `commerce` migration or source writes `awcms_abac_policies` | observed for the migration and the test; the `commerce` claim assumed |
| K10 | Per-process caches other than the policy cache (module enablement, role membership) | Any process count above one | Whether a change made in one process is seen by another | **unknown** (ahliweb/awcms#1508 is open) |
| K11 | Any future move of customer-facing auth to cookies or credentialed CORS | ADR-0016 D3 | Nothing read proposes it. If it were proposed it would be an ADR amendment, not a merge resolution | observed (absence in what was read) |
| K12 | Staff-session containment follow-ups (ahliweb/awcms#1641 to #1644) | None in `commerce` | They arrive by subtree sync. The customer session gets none of them automatically | observed (titles) |

### Negative tests and release evidence a derived product needs

Proposed, for the adoption of a subtree sync that carries an identity change. Not a gate today.

1. The registry test `apps/cms/tests/customer-bearer-body-boundary.test.ts` and `apps/cms/tests/customer-bearer-named-routes.test.ts` green on the merged tree: this is the existing proof that O1 and O2 survived the merge.
2. The cases of section 6 green in the product's own CI, with the passkey flag off and, once it exists, on.
3. The command `AGENTS.md` gives for the divergence list, run for O1, O2, O13, O14 and O15, and its output kept with the sync PR.
4. A statement in the sync PR of the upstream revision adopted and the distance left to upstream `main`, with the date.
5. The product's own UAT record for the enrolment and sign-in journeys (section 7). The template supplies none.

## 5. Evidence matrix

Owner is one of: **upstream** (`ahliweb/awcms`), **template** (this repository), **consumer** (a derived product). Disposition is one of: **reuse** (existing coverage or an upstream artefact is enough), **extend** (existing coverage needs added cases), **defer** (wait for an upstream contract or an owner decision).

| # | Source and version | Risk | Owner | Existing issue | Proposed disposition | Test | Applicable gate | Mark |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | ahliweb/awcms#1405, unreleased beyond slice S1 | The revocation and enrolment contract is not fixed, so nothing can be adopted | upstream | ahliweb/awcms#1405; local #420 as tracker | defer | P2 | none yet | unknown (contract shape) |
| E2 | `awcms` ADR-0168 A5, as embedded at `c8beaf22` | Host rule meets the cross-origin storefront (K2) | upstream to implement, template to verify | none | defer; raise the question upstream before S3 lands rather than after | C1, C11 | `local-ci/check-cms` once it exists | unknown |
| E3 | O1 and O2 at `73da2a40e` | A merge drops or doubles the customer-bearer branch: shoppers locked out, or a body parsed before authentication | template | none open | reuse | `apps/cms/tests/customer-bearer-body-boundary.test.ts`, `apps/cms/tests/customer-bearer-named-routes.test.ts` | `local-ci/check-cms` | observed (tests exist; not run here) |
| E4 | O4 and O6 at `73da2a40e` | A revoked, expired or foreign-tenant customer token is accepted | template | none open | extend | C1 to C6; existing `apps/cms/tests/integration/commerce-customer-auth.integration.test.ts` has a logout case and a tenant case | `local-ci/check-cms` (DB-gated suite) | observed (test names) |
| E5 | O8 at `73da2a40e` | A blocked customer keeps live sessions; what each route then allows was not audited | template | none (#430 covers push devices only) | defer to an owner decision; then extend | C7 | Gate 9 before any code | observed gap; expected behaviour unknown |
| E6 | O6 at `73da2a40e` | No customer sign-out-everywhere, so a shopper cannot end a stolen session they cannot reach | template | none | defer to an owner decision | C8 | Gate 9 before any code | observed gap |
| E7 | O3, O10, O11 | A denial without CORS headers is unreadable by the browser, so the storefront never clears its stored token | template | #570 (closed) | reuse and extend | C1, L1 | `local-ci/check-cms`; `local-ci/e2e-toko` for the client half | assumed |
| E8 | O13 to O19 (issue #268 lineage) | A private object served by a permanent URL, a presigned URL beyond 900 seconds, or an object of another tenant | template (candidate to propose upstream) | #268 (closed) | extend | M1 to M8; existing `apps/cms/tests/media-r2-client.test.ts`, `apps/cms/tests/media-visibility.test.ts`, `apps/cms/tests/integration/media-object-download-url-route.integration.test.ts`, `apps/cms/tests/integration/commerce-protected-media-download.integration.test.ts` | `local-ci/check-cms` | observed (test names); a name search found **no cross-tenant case** in the two download-route suites |
| E9 | ahliweb/awcms#1482 at `c8beaf22` (`sql/432`) | A stale allow in another process | upstream, adopted | ahliweb/awcms#1482 (closed) | reuse | P1 | `local-ci/check-cms` (DB-gated suite) | observed (test exists; not run here) |
| E10 | ahliweb/awcms#1508, open | Other per-process state under more than one process (K10) | upstream | ahliweb/awcms#1508 | defer | none proposed here | none yet | unknown |
| E11 | ahliweb/awcms#1531 at `fd931371`, not embedded | Staff-session containment gaps upstream found (lockout, inactivity, audit of revoke-all, cross-tenant revoke-all) | upstream | ahliweb/awcms#1641 to #1644 | reuse upstream's matrix; no second matrix here | S1 | upstream CI, then `local-ci/check-cms` after a sync | observed (outline and row titles of the upstream document) |
| E12 | ADR-0016 D3 | A change of transport for customer sessions | template | none | reuse (the ADR is the control) | L1 asserts no `Set-Cookie` and no credentialed CORS | `local-ci/check-cms` | observed |
| E13 | Subtree distance, 73 commits on 2026-12-02 | Adoption decisions made against a stale embed | template | #420; #566 also covers subtree adoption | reuse: state the distance in every sync PR. One of #566 and this issue should own the adoption inventory; that is an owner decision | none | review | observed |

## 6. CI-only synthetic regression matrix (specification, not test code)

Nothing below exists as a test because of this document, and none of it was run. Rules for every case:

- **Synthetic only.** Principals, customers, tenants, tokens, objects and environment values are generated by the test and discarded with its database. No real person, phone number, e-mail address or production value. Contact fields use reserved placeholder domains.
- **CI only.** The cases run against the disposable PostgreSQL of the `local-ci/check-cms` leg. No production system, no shared development database, no interception of real traffic.
- **Pass criterion.** Zero prohibited actions succeed. A case passes only when the denial is the one stated **and** the leak check L1 holds for that response.

### L1: the leak check, applied to every denial below

Given the CI environment's secrets are set to unique synthetic sentinel strings (database connection string, R2 access key id and secret, any provider key), and the test holds the raw token it presented,
when a request is denied,
then the response status, headers and body contain none of: the presented token, any string with the `cs_` prefix, any `sha256:` token digest, any sentinel string, a presigned URL or a signature query parameter, a stack trace or a SQL fragment; the response carries no `Set-Cookie` and no `Access-Control-Allow-Credentials`; and no audit or log row written during the request contains the raw token.

### Customer session (`customerBearer`)

| # | Given | When | Then (expected denial) |
| --- | --- | --- | --- |
| C1 | a synthetic customer in tenant A with a live session, then logged out (the row has `revoked_at`) | each of the 18 operations in `CUSTOMER_BEARER_BODY_ENDPOINTS` is called with the old token and a valid body | `401 UNAUTHENTICATED` with the storefront CORS headers for an allowed origin; the handler is not reached and no row is written; L1 holds |
| C2 | the same customer, session past `expires_at` (the test supplies the clock) | as C1 | as C1 |
| C3 | a live session of tenant A | the token is presented on tenant B's origin, to any operation of C1 | `401 UNAUTHENTICATED`; nothing of tenant A is disclosed, including whether the token exists; L1 holds |
| C4 | a bearer value with the wrong prefix, the wrong length, or empty | as C1 | `401 UNAUTHENTICATED`, the same envelope as C1; L1 holds |
| C5 | a synthetic staff session cookie and no bearer token; separately, a live `cs_` token | the cookie is sent to a customer-bearer operation; the `cs_` token is sent to a staff body endpoint | the first is `401 UNAUTHENTICATED`; the second is refused by the staff check (`401`); neither credential kind satisfies the other's gate; L1 holds |
| C6 | a synthetic customer whose account was erased | any `customerBearer` operation with a token issued before the erasure | `401 UNAUTHENTICATED`; L1 holds |
| C7 | a synthetic customer blocked by staff while holding a live session | each mutating `customerBearer` operation except logout | **Expected denial not yet decided.** Today the session still authenticates and each route answers for itself (section 3.3). Proposed for the owner: `403 ACCOUNT_BLOCKED` on every one of them, with logout still succeeding; the alternative is revoking the sessions at the block, which turns C7 into C1. Until decided, the case records current behaviour per route and fails on any `2xx` other than logout |
| C8 | a synthetic customer with two live sessions | "sign out everywhere" | **No such operation exists.** Deferred. When it exists: both tokens answer as C1 from the next request, on every instance |
| C9 | two application processes on one database; a session revoked through process 1 | the next request with that token reaches process 2 | `401 UNAUTHENTICATED` at that request. Proposed bound: the next request, no time window, because the lookup is uncached. Unverified |
| C10 | a revoked or expired token | each `customerBearer` operation that is a `GET` (not covered by the body boundary) | `401 UNAUTHENTICATED` from the handler's own guard; L1 holds |
| C11 | the passkey flag off, then on (once the flag has a reader) | C1 to C6 and C10 are repeated | identical results. A staff-side authentication feature changes nothing for a shopper |

### Private media in R2

| # | Given | When | Then (expected denial) |
| --- | --- | --- | --- |
| M1 | a PRIVATE object of tenant A; a synthetic staff user of tenant B who holds `media_library.media.download` in B | B requests the staff download URL for A's object id | `404`, the same answer as an unknown id; no URL, no hint that the id exists elsewhere; L1 holds |
| M2 | a staff user of tenant A without the download permission | the staff download URL of an object in A | `403`; never a URL; the decision is audited; L1 holds |
| M3 | a synthetic customer of tenant A with no entitlement for the product | the customer download operation | denied; never a URL; L1 holds |
| M4 | a synthetic customer of tenant B who is entitled to a product in B | the customer download operation for a product id of tenant A, on B's origin and on A's origin | denied on both; never a URL; L1 holds |
| M5 | a PRIVATE object | any code path that produces a permanent public reference | none is produced; the reference-safety check refuses it |
| M6 | a configured or requested presigned-GET TTL above the maximum | a URL is issued to an authorized caller | the expiry is at most 900 seconds |
| M7 | an entitled customer whose entitlement is then revoked | the next download request | denied at that request, with no cache window; L1 holds |
| M8 | an entitled customer whose session is then revoked (C1) or expired (C2) | the customer download operation | `401 UNAUTHENTICATED` before any entitlement lookup result is disclosed; L1 holds |
| M9 | a URL issued legitimately before a revocation | it is used inside its TTL | **It still works.** A presigned URL cannot be recalled. This is a stated residual risk bounded by M6, not a denial case |

### Staff session and policy (upstream-owned)

| # | Given | When | Then |
| --- | --- | --- | --- |
| S1 | a synthetic staff principal whose session is revoked, or who is deactivated | any admin API call | Reuse upstream's matrix (ahliweb/awcms#1531) and its existing test `apps/cms/tests/integration/deactivation-revokes-sessions.integration.test.ts`. No template case is added. L1 is the only template addition, and only if upstream's cases do not already assert it (**unknown**) |
| P1 | an ABAC deny created, or an allow disabled, through process A | process B's next authorization | Reuse `apps/cms/tests/integration/abac-policy-cache-cross-process.integration.test.ts` |
| P2 | passkey negative cases (replay, wrong origin, wrong RP ID, user verification absent, revoked credential, another principal's credential, cross-tenant) | n/a | Deferred to upstream slice S3. Listed in ahliweb/awcms#1405; not specified again here |

### Traceability to the issue's acceptance criteria

| Acceptance criterion of #595 | Where it is met |
| --- | --- |
| Given an upstream security contract revision, when evaluating adoption, then every relevant template override and compatibility risk is documented with evidence | Section 3.2 (O1 to O19), section 4 (K1 to K12), section 5 |
| Given a revoked synthetic principal or cross-tenant media request, when specifying regression, then expected denial and no secret leakage are explicit | C1 to C6, C9, C10, S1 for the principal; M1, M4 for cross-tenant media; L1 for leakage. C7 and C8 state openly that the expected denial is not decided |
| Given downstream release, when defining validation ownership, then upstream CI and downstream UAT remain separate | Section 7 |

## 7. Who validates what

This section adds no rule. `AGENTS.md` already fixes the split, in the "Issue follows code ownership" item:

> **UAT is not run in this repository** (owner decision, 2026-11-19): `awcms`, `awcms-astro` and `awcms-one` are upstream (this one a template), so UAT (step 14 of the development flow) is run in each implementing or derived project repository

| Activity | Upstream CI (`ahliweb/awcms`) | Template CI (this repository, `local-ci/*`) | Derived product |
| --- | --- | --- | --- |
| Staff session, passkey verifier, ceremony and revocation: positive and negative cases | Owns | Re-runs them as part of `local-ci/check-cms` after a subtree sync | Re-runs them in its own CI after adopting a template release |
| Customer bearer session: C1 to C11 | n/a | Would own them, if accepted | Re-runs them; adds cases for its own account routes |
| Private media: M1 to M8 | Owns the module; the private-object lineage is local until upstreamed | Would own them, if accepted | Re-runs them against its own bucket configuration, with synthetic objects |
| Leak check L1 | Unknown whether asserted | Would own it for template-owned routes | Re-runs it |
| UAT: enrolment, sign-in, lost-device recovery, a blocked shopper's experience, with real devices and real users | **Not run** | **Not run** | **Owns it**, on its own schedule, with its own evidence |
| Go/No-Go (gate 15) for a release that turns passkeys on | n/a | n/a | Owns it |
| Production configuration: `APP_URL`, RP ID, the passkey flag, R2 credentials and bucket policy | n/a | n/a | Owns it (ADR-0024) |

A green template CI run is evidence of denial and of no leakage for synthetic cases. It is not evidence that a real person can enrol, sign in or recover, and it must not be cited as UAT.

## 8. Security, privacy and accessibility assessment

- **Security.** This document changes no code path. It names two observed gaps on the customer session (E5, E6) and one coverage gap (E8); each needs its own issue and Gate 9 before any change. No Gate 9 or Gate 15 is bypassed.
- **Privacy.** No personal data and no secret appears here. The proposed cases use synthetic principals and sentinel values only. The statute the issue references (UU 27/2022) was not read for this document and no clause of it is cited.
- **Accessibility.** No screen changes. If C7 is decided as a refusal, the storefront must tell a blocked shopper so in text that a screen reader announces, and upstream's passkey enrolment screens carry their own permission and approval states; both belong to those implementations.
- **Performance.** Nothing was measured. C9's "next request" bound costs one indexed read per request, which is what the code already does; a threshold would have to be measured and approved if implementation follows.

## 9. Residual risk and uncertainty

1. **Nothing here was executed.** Every "existing test" is cited by file and test name. Whether it is green at the baseline was not checked for this document.
2. **The upstream contract is unreleased.** Sections 4 and 6 are written against `awcms` ADR-0168 as embedded and against issue text. Slice S3 may differ, and upstream `main` is already 73 commits past the embed.
3. **Bearer token theft remains.** ADR-0016 D3 accepts that a script running in the storefront origin can read the token from `localStorage`. With no customer sign-out-everywhere (E6), a shopper who cannot reach the stolen session can only wait for its expiry, which slides for 30 days while the thief keeps using it. Staff can block the account, but a block does not end the session (E5).
4. **A presigned URL outlives a revocation** by up to 900 seconds (M9).
5. **In-flight requests** are not interrupted by a revocation, for either session kind.
6. **The route-by-route answer to a blocked customer was not audited.** Six route files under the storefront account API (one of them the anonymous OTP request) do not contain the word "blocked"; at least some delegate to a helper that checks it. The full answer is unknown.
7. **Cross-process behaviour was read, not tested.** C9 is an inference from an uncached lookup.

### Everything marked unknown, in one place

| Unknown | Why it is unknown |
| --- | --- |
| The shape of upstream's revocation and "sign out everywhere" API for passkeys | Slice S3 is blocked upstream and not in the embed |
| Whether `awcms` ADR-0168 A5's host rule affects cross-origin storefront API calls (K2) | A5 names admin and passkey surfaces only; no implementation to read |
| Which environment variables passkeys add, and whether any is a secret (K8) | Not in the embed |
| Whether module enablement or role membership is cached per process (K10) | Not read; ahliweb/awcms#1508 is open |
| Whether upstream's staff-session tests assert no secret leakage (S1) | The upstream tests were not read for this |
| What every storefront account route does for a blocked customer (C7) | Not audited route by route |
| What `apps/cms/src/pages/api/v1/commerce/expenses/[id]/receipt-url.ts` authorizes before it issues a URL (O18) | Found by search, not read |
| Whether the cross-tenant download cases M1 and M4 are already covered under another name | A name search found none in the two download-route suites; the suites were not read in full |
| REQ, THR and PERM identifiers | None exists in this repository (section 1) |
| The content of the references the issue lists (NIST SP 800-63B-4, UU 27/2022) | Not read for this document; nothing is quoted from them |

## Changelog

- 0.1.0 (2026-12-02): first version, for issue #595.
