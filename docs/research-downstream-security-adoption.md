🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-downstream-security-adoption.id.md)

# Downstream security adoption and session-abuse regression contract

- Version: 0.1.0
- Date: 2026-12-02
- Status: **proposed** research document, not a normative change or an implementation. It decides nothing, changes no ADR, and adds no runtime, migration or deployment change. Every disposition and every test below is a proposal.
- Related issue: [#595](https://github.com/ahliweb/awcms-one/issues/595)
- Dependencies named by the issue: [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405), [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482), local [#420](https://github.com/ahliweb/awcms-one/issues/420)

## 1. Baseline

Everything in this document was read against the revisions below. A claim is only as current as this table.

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
| Upstream ADR-0168 (passkeys as a principal-owned factor that yields `aal2`) | "Accepted with amendments (22 November 2026)", as its own status line reads | Yes, as a document under `apps/cms/docs/adr/` | observed |
| Slice S1, the pure verifier (`apps/cms/src/modules/identity-access/domain/webauthn-verifier.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cbor.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cose.ts`) | Merged upstream (PR ahliweb/awcms#1456) | Yes, and it **ships dark**: the module README states no endpoint, no migration, no UI and no configuration, and a search of `apps/cms/src` and `apps/cms/.env.example` finds no reader of `AUTH_PASSKEY_ENABLED` | observed |
| Slices S3 and later (registration, management, authentication ceremony, revocation endpoints) | Blocked. The owner note of 2026-12-02 on #1405 says gate G3 (a differential test outside the repository) is not recorded yet, so S3 stays blocked | No | observed (issue comment) |
| Passkey schema migrations upstream | The upstream containment matrix cites migrations numbered 442 and 443. The embed's highest upstream migration is `sql/432` | No | assumed (cited by an upstream document, not read) |
| [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482): ABAC policy cache invalidation is per process | **CLOSED** 2026-11-30 by PR ahliweb/awcms#1487 | Yes: `apps/cms/sql/432_awcms_abac_policy_version_counter.sql` and `apps/cms/tests/integration/abac-policy-cache-cross-process.integration.test.ts` | observed |
| ahliweb/awcms#1531: post-authentication session abuse containment evidence matrix | CLOSED 2026-12-01 by PR ahliweb/awcms#1588 (merge commit `fd9313715038a530f1d1b5bf572fb73ca01ece61`) | **No.** It landed after `c8beaf22` | observed |
| ahliweb/awcms#1641 to #1644: lockout ends live sessions, inactivity timeout, audit of self-service revoke-all, end sessions across every tenant | All four OPEN | No | observed (titles and state only) |
| ahliweb/awcms#1508: two-process coherence measurement for upstream ADR-0172 | OPEN | No | observed (title and state only) |
| Local [#420](https://github.com/ahliweb/awcms-one/issues/420): tracker of upstream changes this repository needs | OPEN. Its body lists no identity or session item | n/a | observed |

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
| Staff block the customer | **No session is revoked.** The session still authenticates; the guard returns the account with status `blocked` and each route answers for itself (the profile and push helpers answer `403 ACCOUNT_BLOCKED`; logout is allowed on purpose) | observed for the guard, the directory and two helpers; **unknown** for the full set of routes |
| "Sign out everywhere" | **Does not exist for customers.** `revokeAllSessions` is defined and has no caller in `apps/cms/src` | observed (by search) |
| A session is revoked while another application instance serves the next request | The lookup is one database read per request with no cache in the two functions read, so an instance that shares the database sees the revocation at the next request | observed in code; **not** verified with two processes |
| A request is already in flight when the session is revoked | Not interrupted | assumed |

Overlap checked, as the control review asked. Issue #430 (open) is the push-device work that gave a block its device revocation. Issue #570 (closed 2026-11-30) made three more storefront calls clear the stored session on a stale-bearer 401. Neither covers ending a blocked customer's sessions or a customer sign-out-everywhere. This document opens no fix issue: a code change needs its own issue and Gate 9.

## 4. Mapping the upstream contract to this template and to derived products

Each row is a place where an upstream identity change meets something in section 3. "Derived product" is a repository created from this template, which owns its own backend ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).

| # | Upstream change | Where it meets the template | Compatibility risk | Mark |
| --- | --- | --- | --- | --- |
| K1 | Passkey revocation and "sign out everywhere" act on staff sessions and on the principal (ADR-0168) | O4 to O9: the customer session is a different table and a customer is not a principal | An upstream revocation never reaches a customer session, and should not: an administrator losing a device must not log a shopper out. The risk is a reader assuming one revocation covers both | observed for the two tables; the shape of the unreleased revocation API is **unknown** |
| K2 | ADR-0168 amendment A5: authentication surfaces are served only on the `APP_URL` host, other hosts get a 301, passkey endpoints reject any other `Origin` | O3, O10, O11: the storefront is another origin and calls the customer OTP and account API on the CMS host | If the host rule were implemented as a blanket redirect, a cross-origin storefront call could be redirected or refused. A5 names `/login`, `/admin/*` and the passkey endpoints only | **unknown** (the implementing slice is not written in this embed) |
| K3 | New session-less passkey endpoints ("session-less options require an explicit tenant and a per-source bucket") | O1, O2 | New rows in the same registry file and possibly a new branch at the same middleware call site: a textual merge conflict with O1 and O2 | assumed |
| K4 | `awcms_sessions` gains columns and a sixth `origin_auth` value | `commerce` | Low. `commerce` keeps its own table; two `commerce` source files name `awcms_sessions`, at least one of them only in a comment | assumed (search only) |
| K5 | ADR-0168 expects new entries in `security:readiness`, the env coverage check, the data-lifecycle checks and the subject-data checks | The shared registries where `commerce` rows already sit beside upstream's | Keep-both merges, the rule `AGENTS.md` already states for those files; a missed comma or a dropped row fails the gate, it does not ship | assumed |
| K6 | New screens under `/admin/account` | The client asset budget in `apps/cms/scripts/client-asset-budget.ts` | The budget is re-measured at the sync, never summed | assumed |
| K7 | `AUTH_PASSKEY_ENABLED`, default `false`; the RP ID is the `APP_URL` host | Derived products | Each derived product has its own RP ID, so credentials never transfer between products, which matches ADR-0024. A product that later changes its admin host would strand its enrolled passkeys | assumed (from ADR-0168's statement that a credential is bound to one RP ID) |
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
