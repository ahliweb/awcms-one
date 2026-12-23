🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](plan-identity-aware-rate-limit-adoption.id.md)

# Plan: adopting upstream's identity-aware rate limiting, and the profile regression that goes with it (issue #600)

A plan, not an adoption. It changes no runtime: nothing under `apps/cms/src/**`, no migration, no patch to the limiter, no new gate and no new ADR. It records what must be true before this template takes upstream's rate-limit work, how it will be taken, what must be tested when it is, and what is still not known. [Issue #600](https://github.com/ahliweb/awcms-one/issues/600) says so itself: "no changes to runtime now".

**Since 23 December 2026** the corrections and a first identity-aware limiter are here, brought by the AWCMS v11.0.0 sync. [Section 11](#11-record-the-awcms-v1100-sync-23-december-2026) records what arrived and what the regression cases showed.

Every statement is marked:

- **observed** - read from a file, a command output or an issue on the date given, by the author of this document;
- **assumed** - reasoned from what was observed, not checked by running anything;
- **unknown** - not readable or not decided yet. Nothing marked unknown is filled in by a guess.

**Nothing in this document was executed against a deployment, a database or a Redis.** No local-CI leg, test suite or UAT result is reported here, because none was run for this document.

## 1. Pinned baseline

Read on **2 December 2026**.

| What | Value | Mark |
| --- | --- | --- |
| This repository, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` | observed |
| Embedded upstream revision of `apps/cms` (`ahliweb/awcms`) | `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8`, committed upstream 30 November 2026 17:37 UTC | observed |
| AWCMS version of that revision | v10.12.0 (`apps/cms/package.json`) | observed |
| Upstream release tag v10.12.0 | `765e52c7aca35e91a57ed24fc04a035176a32c95`; the embedded revision is later than the tag and is not itself a tagged release | observed |
| Upstream `main` at the time of reading | `c0311993ff796ee6e29dfca82d1bc137fedcf333` (1 December 2026 23:17 UTC), 73 commits ahead of the embedded revision, still version 10.12.0 in its `package.json` | observed |
| `apps/cms/src/lib/security/rate-limit.ts` in this repository | byte-identical to upstream's file at the embedded revision (`cmp` against the file fetched at that SHA) | observed |

### 1.1 The four upstream issues, as read on 2 December 2026

| Upstream issue | State | What actually exists | In the embedded revision? |
| --- | --- | --- | --- |
| [ahliweb/awcms#1503](https://github.com/ahliweb/awcms/issues/1503) - effective instance count is replicas x `APP_PROCESS_COUNT`; above 1 fails closed without Redis | **closed, completed**, 1 December 2026 | Implemented by upstream PR #1567, merged as `ed2e66edeab23f0deecea92ea5bfce198ef20245` | **No** (observed: the embedded revision is 39 commits behind that merge) |
| [ahliweb/awcms#1540](https://github.com/ahliweb/awcms/issues/1540) - shared counter lifecycle and refund atomicity | **open** | Upstream PR #1557 ("bounded counter lifetime and non-minting refunds") is merged as `f4199f81666182b68b99f144e3af998661b61a57`. The issue stays open for the real-Redis suite in CI (upstream PR #1702, open) and the two-process test. An owner comment of 30 November 2026 accepts refunds that are not idempotent per charge as a documented deviation. | **No** (observed: 26 commits behind that merge) |
| [ahliweb/awcms#1541](https://github.com/ahliweb/awcms/issues/1541) - identity-aware multi-dimensional admission and policy contracts | **closed, completed**, 1 December 2026, **as a research and specification deliverable only** | Two documents merged by upstream PR #1587 (`99b3d57464b11d3267588a683e51b080263d969b`): [identity-aware-resource-admission-research.md](https://github.com/ahliweb/awcms/blob/99b3d57464b11d3267588a683e51b080263d969b/docs/awcms/identity-aware-resource-admission-research.md) and [resource-admission-specification.md](https://github.com/ahliweb/awcms/blob/99b3d57464b11d3267588a683e51b080263d969b/docs/awcms/resource-admission-specification.md). The specification's own header reads: version 0.1.0, "PROPOSED specification, pre-Gate 9. Not an accepted ADR, not an implemented feature". The closing comment says each implementation follow-up becomes its own small issue after Gate 9. | **No** (observed: 56 commits behind that merge) |
| [ahliweb/awcms#1508](https://github.com/ahliweb/awcms/issues/1508) - two-process coherence, failure and scaling measurement for `awcms` ADR-0172 | **open** | No linked pull request and no comment | not applicable |

Three consequences, all observed:

1. **None of the four is in this repository today.** The embedded revision predates every merge above.
2. **No upstream release contains any of them.** The newest upstream tag is v10.12.0, which is older than the embedded revision.
3. **The identity-aware part has no implementation and no accepted ADR upstream.** The closing of #1541 delivered documents. Upstream's `docs/adr/` at the `main` revision above ends at `awcms` ADR-0176 and holds no ADR on identity-aware admission; the relevant accepted ADRs are upstream's `awcms` ADR-0066 (shared rate limiting) and `awcms` ADR-0172 (more than one process per node).

So the title of this plan names work that is, for its identity-aware half, **still waiting upstream**. Section 3 says exactly what it waits for.

The two owner comments on issue #600 (1 December 2026) recorded #1541 as open and listed six `commerce` callers. Both are superseded by this document: #1541 closed later the same day as a specification, and the caller inventory in section 2 is larger.

## 2. Inventory: `commerce` callers of the limiter and of idempotency

Taken from the tree at the baseline, by `grep` over `apps/cms/src/modules/commerce/**` and `apps/cms/src/pages/api/v1/commerce/**` for imports of `lib/security/rate-limit` and for `checkRateLimit`, `checkSharedRateLimit`, `refundSharedRateLimit`, `resolveClientIp`, `declaredInstanceCount`, `requireIdempotencyKey`, `computeRequestHash`, `RATE_LIMITED` and `Retry-After`. A count below is a count of files that match; the bucket-key column is the template literal as written in the source.

### 2.1 The surface the callers depend on

`apps/cms/src/lib/security/rate-limit.ts` at the embedded revision exports (observed): the types `RateLimitConfig` (`maxAttempts`, `windowMs`) and `RateLimitResult` (`allowed`, or `retryAfterSec`); `checkRateLimit(key, config, now?)`; `checkSharedRateLimit(key, config, now?, deps?)`; `refundSharedRateLimit(key, config, now?, deps?)`; `resolveClientIp(request, clientAddress)`; `selectForwardedEntry`; `DEFAULT_TRUSTED_PROXY_HOP_COUNT`; `declaredInstanceCount(env?)`; and three test seams.

Compared with the same file at upstream `main` `c0311993` (observed, by reading both): the export list is the same twelve names, the parameter lists of the five functions above are unchanged, and the two types are identical. The file grew from 492 to 576 lines, so behaviour inside those functions changed (the work of #1540 and #1503). **Assumed**: the two merged changes need no `commerce` source edit, because no signature moved. This is not verified by a typecheck against that revision.

Behaviour at the embedded revision that the regression plan relies on (observed, from the file):

- One fixed-window limiter keyed by a string the caller builds. There is no identity, tenant or policy parameter.
- `checkSharedRateLimit` counts in Redis when Redis is configured and falls back to the in-process map when it is not.
- When Redis is configured but failing, it **allows** the request (fail open), with a 250 ms command timeout. The file states this is deliberate.
- The Redis key is built with namespace `rate-limit` and scope `global`: the limiter passes no tenant to the key builder, so tenant separation exists only when the caller puts a tenant into its key.
- `resolveClientIp` reads `X-Forwarded-For` only when `TRUSTED_PROXY_ENABLED=true`, counted from the right by `TRUSTED_PROXY_HOP_COUNT`; otherwise it returns the socket address.

### 2.2 Limiter callers in the `commerce` module (six files, observed)

| File under `apps/cms/src/modules/commerce/application/` | Uses | Bucket key |
| --- | --- | --- |
| `segment-http.ts` | `checkRateLimit` (the only in-process call in `commerce`) | built by the caller |
| `stored-value-tender.ts` | `checkSharedRateLimit` | `stored-value-lookup:${tenantId}:${actorTenantUserId}` |
| `booking-pos.ts` | `checkSharedRateLimit` (three calls), `refundSharedRateLimit` (the only refund in `commerce`) | built by the caller |
| `customer-push-http.ts` | `checkSharedRateLimit` (five calls), `resolveClientIp` | `${scope}:${clientIp}` and `commerce:push:{subscribe,revoke,preferences}:account:${…}` |
| `public-commerce-preflight.ts` | `checkSharedRateLimit`, `resolveClientIp` | `${limiterKey}:${clientIp}` (the CORS preflight of every public commerce route) |
| `crm-lead-link-http.ts` | `resolveClientIp` only | none |

### 2.3 Limiter callers among the `commerce` routes (forty files, observed)

The owner's inventory comment on issue #600 lists the six module files only. The route files under `apps/cms/src/pages/api/v1/commerce/` import the limiter directly as well: **40 of that directory's 224 route files**, 37 of them under `storefront/`. Thirty-eight call `checkSharedRateLimit` (47 call sites) and thirty-eight call `resolveClientIp`; none calls `checkRateLimit`, `refundSharedRateLimit` or `declaredInstanceCount`. This is the list to re-check when a signature moves.

| Route file under `apps/cms/src/pages/api/v1/commerce/` | Dimension in the bucket key |
| --- | --- |
| `products/import.ts`, `products/export.csv.ts` | none: `resolveClientIp` only, no bucket |
| `webhooks/[provider]/[endpointToken].ts` | client IP |
| `storefront/cart/quote.ts`, `storefront/reviews/index.ts`, `storefront/document-links/[token].ts`, `storefront/products/[productId]/download.ts` | client IP |
| `storefront/orders/index.ts` | client IP, then phone number |
| `storefront/orders/[orderCode]/index.ts`, `storefront/orders/[orderCode]/cancel.ts`, `storefront/orders/[orderCode]/payment-confirmations.ts`, `storefront/orders/[orderCode]/payment-gateway/sessions.ts` | client IP |
| `storefront/booking/availability.ts`, `storefront/booking/offerings.ts`, `storefront/booking/quote.ts`, `storefront/booking/reservations/[orderCode].ts`, `storefront/booking/reservations/[orderCode]/cancellation-quote.ts` | client IP |
| `storefront/booking/reservations/index.ts` | client IP, then phone number |
| `storefront/booking/reservations/[orderCode]/cancel.ts` | client IP, phone number, phone number with order |
| `storefront/account/otp/request.ts`, `storefront/account/otp/verify.ts` | client IP |
| `storefront/account/addresses/index.ts`, `storefront/account/addresses/[id].ts`, `storefront/account/addresses/[id]/default.ts` | client IP |
| `storefront/account/affiliate/index.ts`, `storefront/account/affiliate/commissions.ts` | client IP |
| `storefront/account/conversations/index.ts`, `storefront/account/conversations/[id]/messages.ts` | client IP, then customer account id |
| `storefront/account/conversations/[id]/index.ts` | client IP |
| `storefront/account/entitlements/index.ts`, `storefront/account/entitlements/check.ts`, `storefront/account/loyalty/index.ts`, `storefront/account/reviews/index.ts` | client IP |
| `storefront/account/orders/index.ts`, `storefront/account/orders/[orderCode].ts` | client IP |
| `storefront/account/wishlist/index.ts`, `storefront/account/wishlist/[productId].ts` | client IP |
| `storefront/account/privacy/otp.ts` | client IP, then customer account id |
| `storefront/account/privacy/export.ts`, `storefront/account/privacy/erasure.ts` | customer account id only |

What the inventory shows (observed unless marked):

- **Most `commerce` buckets are keyed by client IP alone**, including routes that already hold a verified customer session (the `storefront/account/**` reads). That is the shared-NAT exposure upstream's specification describes for its own routes: many shoppers behind one address share one allowance.
- **Only one `commerce` bucket carries a tenant** (`stored-value-lookup`). The IP-keyed and phone-keyed buckets hold no tenant, and the limiter adds none. **Assumed** from the key strings: on a deployment that serves more than one tenant, those buckets are shared across tenants for the same address or phone number. Whether that is intended is **unknown**; it is not decided anywhere this document could read.
- A customer account id is used as a second bucket in six places (conversation posts, the privacy routes, the push routes). That is the pattern an identity dimension would generalise.
- `commerce` never calls `declaredInstanceCount`, the function upstream #1503 rewrites.
- `refundSharedRateLimit` has exactly one `commerce` caller, `booking-pos.ts`. Upstream PR #1557 changes refund semantics, so that file is the one to read first after the sync that brings it.

### 2.4 Limits this module reads from the environment (observed)

All in `apps/cms/.env.example`, all commented defaults, none a secret: `COMMERCE_WEBHOOK_RATE_LIMIT_MAX`, `COMMERCE_WEBHOOK_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_STOREFRONT_RATE_LIMIT_MAX`, `COMMERCE_STOREFRONT_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_MAX_PER_PHONE`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_EMAIL`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_WINDOW_SEC` and `COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX`. The deployment shape is read from `APP_INSTANCE_COUNT`, `REDIS_ENABLED`, `REDIS_URL`, `TRUSTED_PROXY_ENABLED` and `TRUSTED_PROXY_HOP_COUNT`, which are upstream's.

These are template defaults. A derived product that needs a different checkout or provider limit sets them in its own deployment (section 6).

### 2.5 Idempotency callers (observed)

- `computeRequestHash` is upstream's (`apps/cms/src/modules/_shared/idempotency.ts`). It is called in 26 files of the `commerce` module and 11 `commerce` route files.
- `requireIdempotencyKey` is **not** an upstream export: `commerce` declares it four times, in `expense-http.ts`, `register-http.ts`, `documents-http.ts` and `booking-adapter-http.ts` (all under `apps/cms/src/modules/commerce/application/`), and 44 route files use one of them.
- Three module files read the header literally (`customer-subject-http.ts`, `register-http.ts`, `storefront-idempotency-http.ts`), as do 17 route files.
- `apps/cms/tests/support/commerce-contract-parity-exemptions.ts` holds **one** entry, read from the file: `missing429: ["POST /api/v1/commerce/quotations/{id}/convert"]`; the other three lists (`retryAfterUndeclared`, `keyUndeclared`, `keyUnread`) are empty. [Issue #557](https://github.com/ahliweb/awcms-one/issues/557) is closed (30 November 2026). It adopted the declared `429`, `Retry-After` and `Idempotency-Key` of the contract and the fixtures; it did not change how any limit behaves, and this plan does not reopen it.

An identity-aware policy touches idempotency in one place only (**assumed**, from upstream's specification, which lists "idempotency" among the things a policy must define): whether a replayed request with the same key is charged again. Today a replay is charged by every IP bucket above, because the bucket is checked before the key is read. That is behaviour to pin in the regression (section 5, case R5), not to change here.

## 3. What adoption waits for

Adoption has two halves with different readiness.

**Half A: the corrections that are already merged upstream** (#1503 and the merged part of #1540). They are code on upstream `main`, not in a release tag. They arrive with the next ordinary subtree sync, whatever its reason. This plan adds one condition to that sync: the checks of section 5 that apply to today's limiter (R1 to R4 and R6) are run in it, because it is the first sync that changes how the shared counter behaves under a `commerce` caller.

**Half B: identity-aware admission** (#1541's subject). It waits for all of the following, none of which exists today (observed on 2 December 2026):

1. An **accepted upstream ADR** for identity-aware admission. Today there is a proposed specification, version 0.1.0, that calls itself pre-Gate 9.
2. Upstream **implementation issues**, opened after upstream's Gate 9, and their merged code. Their numbers are unknown because they do not exist yet.
3. An upstream **release tag** that contains that code, and the immutable commit it points to. This plan pins a commit, never a branch.
4. Upstream's **two-process measurement** (#1508), because it is upstream's own acceptance for running more than one process, and a shared limiter is only meaningful there.
5. This repository's own **Gate 9** (Definition of Ready) for a scoped sync and implementation issue. The issue's Definition of Done asks for that issue "after Gate 9"; it is not created by this plan, because it would name a contract upstream has not published.

Until 1 to 3 exist, the honest state is: **this template plans the adoption and adopts nothing identity-aware.** A `commerce` change that anticipates the specification (for example, adding an identity argument of its own design) would be a local policy that upstream may then contradict.

## 4. How it is adopted: one rule, no fork

**The shared limiter is not forked, patched or wrapped with a second limiter in this repository.** `apps/cms/src/lib/security/rate-limit.ts` is upstream's file and stays byte-identical to the synced revision, as it is today (section 1). It is not in the list of local divergences in [`AGENTS.md`](../AGENTS.md), and this plan adds no entry to that list. What this repository owns is the `commerce` callers of section 2: which bucket a route asks for, and with which key.

`AGENTS.md` ("What is, and is not, this repo's to edit") states the rule this follows:

> Changes that belong upstream — a fix to `awcms` shared infrastructure, a change to a module `awcms` itself owns — should be made there and pulled in via the sync above, not patched locally in a way that a future `git subtree pull` will conflict with or silently overwrite.

and its template-only rule ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)) adds: "do not use a consumer request as a reason to create another local divergence."

The mechanism is the documented sync command, `git subtree pull --prefix=apps/cms awcms main`, and its pull request is merged with a **merge commit**. `AGENTS.md` ("The one rule that protects every future sync"):

> **A pull request that syncs `apps/cms/` from upstream (a `git subtree pull`) must be merged with a MERGE COMMIT — never squashed, never rebased.**
>
> This is not a style preference; it is a mechanical trap. `git subtree pull` works by finding the merge base between this repo's history and upstream's, and replaying upstream's commits on top of it. Squashing that pull collapses every one of those upstream commits into one synthetic commit that git did not create through a merge — which destroys the merge base the _next_ `git subtree pull` needs to find. Every future sync after that then conflicts against history git can no longer line up, and the damage is not obvious at the time: the squashed PR merges cleanly, CI is green, and the break only surfaces the next time someone tries to pull from upstream, far from the commit that caused it.

The repository's merge settings already refuse squash and rebase, as the same section records.

Sequence of the adoption sync, when section 3 allows it:

1. Record the upstream commit being synced to and the release tag that contains it, in the "Last sync" row of `AGENTS.md`, as every sync does.
2. `git subtree pull --prefix=apps/cms awcms main`, then `bun install` at the root before any formatting.
3. Run `typecheck` in `apps/cms` first. A moved limiter signature shows there in seconds, at every file of section 2.
4. If a signature moved, edit only the `commerce` callers. For each caller decide what identity means at that point: a storefront account route holds a customer session (the `cs_` bearer of [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)), a POS route holds a staff session, and a webhook or an anonymous storefront route holds neither. A route with no verified identity must not pass a claimed one (a phone number from the body, a tenant header) as if it were verified.
5. Regenerate, never hand-merge, the artefacts the sync touches: the OpenAPI bundle, the contract fixtures pack (`api:fixtures:generate`), the generated inventories. Re-freeze the storefront consumer contract (`tests/fixtures/storefront-consumer-contract.json`) only if a consumed operation's shape moved, and say why.
6. Confirm `apps/cms/src/lib/security/rate-limit.ts` is byte-identical to upstream's at the synced commit, and that `apps/cms/tests/support/commerce-contract-parity-exemptions.ts` did not grow.
7. Write the changeset and the consumer upgrade note (section 7.3) in the same pull request.

Under the product development flow in `AGENTS.md`, a caller change of step 4 is step 11.2 (backend) work on a contract that step 8 must already describe. A new response a shopper can receive (for example a `503` for an unavailable dependency, which upstream's specification discusses) is a contract change first.

## 5. Synthetic regression plan (specification only)

These are test specifications. No test code is added by this plan, and none of these cases has been run. Each names the layer it belongs to, so the implementing issue can place it; where upstream already owns the behaviour, the case is upstream's and this repository only consumes its result.

Common setup for every case: synthetic tenants, synthetic addresses from documentation ranges, synthetic phone numbers and e-mail addresses from placeholder domains, low limits set through the variables of section 2.4 so a case needs few requests, and an injected clock where the limiter accepts one (`now`). No real customer data, no production threshold.

### R1. Shared NAT: many clients behind one address

- **Given** a deployment with `TRUSTED_PROXY_ENABLED=true` and a correct `TRUSTED_PROXY_HOP_COUNT`, and twenty synthetic shoppers who all arrive from one client address,
- **When** each sends requests to an IP-keyed anonymous route (cart quote) and to an IP-keyed account route (order list) with their own valid customer session,
- **Then, at the embedded revision (pins today's behaviour)**, the twenty share one allowance per route, the request after the limit is `429 RATE_LIMITED` with `Retry-After`, and a shopper from a second address is unaffected.
- **Then, after identity-aware adoption**, an authenticated shopper is not refused only because other shoppers behind the same address spent the shared allowance, while the anonymous route stays bounded per address and the aggregate for the address stays bounded.
- **And** a request that forges `X-Forwarded-For` with extra left-hand entries is counted under the same address as before (upstream's `rate-limit-trusted-proxy` test owns the arithmetic; this case checks one `commerce` route end to end).

Layer: `apps/cms` integration, one anonymous and one account route.

### R2. Tenant isolation

- **Given** two synthetic tenants on one deployment, each with a storefront origin, and one client address that shops at both,
- **When** the address exhausts a bucket at tenant A,
- **Then** the case records whether tenant B is refused. At the embedded revision the key strings predict that it is, for IP-keyed and phone-keyed buckets (section 2.3). The case exists to turn that prediction into an observation and to hold whatever upstream's policy then decides.
- **And** no response, log line or key reveals tenant A's identifiers to tenant B; row-level security is unaffected by any limiter outcome: an allowed request still reads only its own tenant's rows.
- **And** the one tenant-keyed bucket (`stored-value-lookup`) stays separate per tenant and per actor.

Layer: `apps/cms` integration against a migrated PostgreSQL under RLS.

### R3. `429`, `Retry-After` and retry

- **Given** a route whose limit is set to N,
- **When** a client sends N + 1 requests inside one window,
- **Then** the last is `429` with the error code `RATE_LIMITED` and a `Retry-After` of at least 1 second and no more than the window, and the CORS headers a browser needs to read it are present on a cross-origin storefront call.
- **When** the client waits `Retry-After` seconds and retries,
- **Then** the retry is admitted.
- **And** the OpenAPI document declares that `429` and `Retry-After` for the operation, which `apps/cms/tests/openapi-rate-limit-and-idempotency-declared.test.ts` already checks statically, and the fixture the storefront is tested against has the declared shape (ADR-0058 D3: a stub must not invent an undeclared `429`).
- **And, in the storefront**, a shopper who gets a `429` on a mutating form sees a message, the single-flight guard releases the form, and nothing retries by itself in a loop.

Layer: `apps/cms` contract tests and integration; storefront unit tests for the client handling.

### R4. Redis outage

- **Given** a deployment with `REDIS_ENABLED=true` and a `REDIS_URL` that stops answering (refused connection in one run, a hang past the command timeout in another),
- **When** requests reach a route that calls `checkSharedRateLimit`,
- **Then, at the embedded revision**, each request is **allowed** and adds no more latency than the command timeout, checkout and OTP verification still complete, and the degraded state is reported by `security:readiness`.
- **And** the controls that do not depend on Redis still hold: the idempotency ledger in PostgreSQL and the per-identity lockout upstream names as the compensating control for its own login path. Which `commerce` flow has an equivalent control that is independent of Redis (OTP verification is the one that matters) is to be established when the case is written; it was not read for this plan.
- **When** Redis returns,
- **Then** counting resumes with no restart, and no counter key is left without an expiry (the subject of upstream #1540).
- **After identity-aware adoption**, the case is re-read against upstream's accepted failure classes: which buckets still fail open, which answer `503`, and that no `commerce` route turns an outage into a refusal upstream's policy does not ask for.

Layer: `apps/cms` integration with a fake client for the embedded revision, as upstream's own `shared-rate-limit` test does; a real Redis is upstream's suite (#1540, PR #1702).

### R5. Idempotent replay under a limit

- **Given** a mutating storefront operation that accepts `Idempotency-Key` and a limit of N,
- **When** a client replays one request with one key more than N times,
- **Then** the replays inside the limit return the first result and create nothing twice, and the case records whether the replays beyond the limit are refused (they are expected to be at the embedded revision, since the bucket is checked first).
- **And** a refused replay leaves the stored first result intact, so the retry after `Retry-After` still returns it.

Layer: `apps/cms` integration, beside `commerce-storefront-idempotency`.

### R6. Distributed: more than one process or replica

- **Given** two application processes that share one Redis and one limit of N,
- **When** N + 1 requests for one bucket are split across both,
- **Then** exactly the requests beyond N are refused, whichever process receives them.
- **Given** an effective instance count above 1 and no Redis,
- **Then** `config:validate` refuses the configuration (upstream #1503), so the multiplied limit cannot be deployed silently.
- **And** concurrent requests at the window boundary do not admit more than the bound upstream states for its algorithm.

Layer: **upstream's**. The two-real-process test belongs to ahliweb/awcms#1503 and #1508, and the real-Redis suite to #1540. This repository does not build a second harness; it checks that upstream's tests arrive with the sync and pass inside `local-ci/check-cms`, and adds one `commerce` bucket to an in-repo case only if upstream's tests do not exercise a caller-built key with two dimensions.

### R7. The three build profiles and the static storefront

- **Given** the storefront built with `SITE_PROFILE=toko`, `berita` and `landing`,
- **When** each profile's build and its browser run complete against the synced backend,
- **Then** `toko` still completes checkout and the account flows with no unexpected `429` in a normal run; `berita` and `landing`, which ship no commerce page, send no request to a `commerce` route; and the browser-called operations each profile does use (for example the newsletter subscription) handle a `429` as R3 describes. The exact list of such operations per profile is taken from the frozen storefront consumer contract when the case is written, not from this sentence.
- **And** the storefront stays static: no profile gains a server route, a session cookie or a limiter of its own, and the build still succeeds when the backend answers `429` to a build-time read (a build must fail loudly or use its documented fallback, never publish a page built from an error body).

Layer: the storefront's own profile tests and the `local-ci/check-*` and `local-ci/e2e-*` legs.

### R8. `template:init`

- **Given** a disposable checkout and `bun run template:init` for each profile,
- **When** it finishes,
- **Then** nothing under `apps/cms/**` changed (the rule `AGENTS.md` states for every flag), the limiter file is still byte-identical to upstream's, no limit variable was rewritten to a consumer value, and the derived tree's own root suite passes.

Layer: the `local-ci/template-*` legs.

### 5.1 Two deployment shapes, both required

Every case from R1 to R5 is specified for a **single process with no Redis** (in-process counting) and for **shared Redis**. They take different code paths in the same function. Observed: this repository's `compose.yaml` and `compose.production.yaml` define no Redis service, so the shared-Redis shape is not something this template's own compose path provisions today; how the trusted CI host provides one for these cases is unknown (section 9).

## 6. Who owns what

| Concern | Owner | Basis |
| --- | --- | --- |
| The limiter, its algorithm, key lifetime, failure classes, the policy schema | `ahliweb/awcms` (upstream) | `AGENTS.md`: "Generic AWCMS foundation still follows upstream ownership." |
| Which bucket each `commerce` route asks for, the neutral default limits, the regression cases of section 5 | this template | `AGENTS.md`: "Only reusable template capabilities belong here." |
| A product's checkout quota, a payment or courier provider's own rate contract, per-customer or per-plan quotas | the derived product repository | ADR-0024; "Promotion is explicit": consumer-specific implementation stays in the consumer repo |
| Production tenants, domains, secrets, the production Redis and its ACL | the derived product repository | `AGENTS.md`: "No consumer runtime tenancy here." |
| User acceptance testing | the derived product repository | quoted below |

On UAT this plan creates no rule; `AGENTS.md` already states it:

> **UAT is not run in this repository** (owner decision, 2026-11-19): `awcms`, `awcms-astro` and `awcms-one` are upstream (this one a template), so UAT (step 14 of the development flow) is run in each implementing or derived project repository

So no acceptance criterion of the adoption is "UAT passed here". A derived product that tunes limits for its real traffic runs that acceptance in its own repository, with its own data and thresholds. Nothing in this plan sets a production threshold.

No consumer-specific quota policy is added to this template. If a derived product needs a limit that the neutral variables of section 2.4 cannot express, that is either its own code in its own repository, or a reusable capability proposed upstream; it is not a branch of the shared limiter here.

## 7. Rollout, rollback and consumer upgrade guidance

### 7.1 Rollout

1. **Sync, inert.** The sync of section 4 lands with the default deployment shape unchanged: one process, no Redis required, the same default limits. A deployment that changes no variable sees the corrected counter behaviour only.
2. **Observe before enforcing**, if upstream ships a shadow mode. Upstream's specification asks for a "rollout shadow/rollback" definition; whether the implementation provides one is unknown. If it does, a new identity bucket runs in shadow in the reference deployment first and its would-refuse count is read before it refuses anyone. If it does not, new buckets start with limits no lower than today's effective ones.
3. **Enable per caller**, in separate commits where practical: account routes first (a verified identity exists), anonymous routes next, webhooks last.
4. **Release** as a normal template release with its changeset; the release notes carry the upgrade note of 7.3.

### 7.2 Rollback

- **Deployment level, first choice.** Restore the previous variable values (or leave shadow mode). No code moves.
- **Caller level.** Revert the `commerce` caller commits. They are ordinary commits in this repository's own code.
- **Sync level, last resort.** Revert the content of the sync with `git revert -m 1 <merge-commit>`; never delete, squash or rewrite the merge commit, for the reason quoted in section 4. **Assumed, not rehearsed here:** after such a revert the next `git subtree pull` still finds its merge base, but git treats the reverted upstream commits as already merged, so taking them again needs the revert itself reverted. That must be rehearsed in a disposable clone before it is relied on, and it is why the two levels above come first.
- **Counter keys.** Upstream's #1540 asks for a rollback "compatible with old keys or an explicit TTL drain". Whether a rolled-back deployment must wait one window for keys to expire is upstream's answer to give; here it is unknown.
- **Migrations.** None is expected for a limiter (it stores nothing in PostgreSQL today). If upstream's policy adds one, it is forward-only like every applied migration, and the rollback is behavioural.

### 7.3 Upgrade guidance for a derived product

A derived product owns its backend (ADR-0024) and adopts a template improvement "with its own migration/regression plan", on its own schedule. For this change that plan should cover:

1. **State the deployment shape.** One process and no Redis keeps working. More than one replica or process requires Redis; after upstream #1503 the configuration is refused instead of silently multiplying every limit. A product already running several replicas without Redis must provision one before upgrading.
2. **State the proxy chain.** `TRUSTED_PROXY_ENABLED` and `TRUSTED_PROXY_HOP_COUNT` must match the real chain, or every shopper is counted as the proxy.
3. **Review every limit variable** of section 2.4 against real traffic. The template's defaults are neutral placeholders, not recommendations for a product.
4. **Re-check the product's own callers.** Any module the product added that calls the limiter is in the same position as `commerce` in section 2; the product makes its own inventory.
5. **Keep consumer quotas in the product.** Checkout, provider and per-plan limits stay in the product's configuration and code.
6. **Run the cases of section 5 that apply, plus UAT, in the product's repository**, against its own staging and its own Redis.
7. **Handle `429` in every client** the product ships (storefront, persona apps): honour `Retry-After`, do not retry in a loop, keep the same `Idempotency-Key` on a retried mutation.

A derived product must not depend on this repository's reference deployment for any of it (`AGENTS.md`: "No cross-repo runtime dependency on this repository").

## 8. Gates that apply

The adoption pull request needs the twelve required `local-ci/*` contexts green on its exact head SHA, posted by `bun run ci:pr -- <pr-number>`. From `AGENTS.md`, they are:

| Context | What it covers for this change |
| --- | --- |
| `local-ci/check-toko` | root `bun test` (which includes the fixture-against-schema gate and `tests/storefront-consumer-contract.test.mjs`), the `audit:*` gates, the storefront typecheck and profile tests under `toko` |
| `local-ci/check-berita` | the storefront typecheck and profile tests under `berita` |
| `local-ci/check-landing` | the storefront typecheck and profile tests under `landing` |
| `local-ci/check-cms` | `apps/cms`'s own `bun run check` chain (typecheck, the contract gates, the `429` and `Idempotency-Key` declaration test, the fixtures freshness gate) and its integration suite against an ephemeral PostgreSQL; cases R1 to R6 land here |
| `local-ci/template-toko` | `template:init` for `toko` in a disposable checkout (R8) |
| `local-ci/template-berita` | the same for `berita` |
| `local-ci/template-landing` | the same for `landing` |
| `local-ci/template-root` | the fourth template leg |
| `local-ci/e2e-toko` | the browser run of `toko`, including checkout (R7) |
| `local-ci/e2e-berita` | the browser run of `berita` |
| `local-ci/e2e-landing` | the browser run of `landing` |
| `local-ci/security` | SAST, secret scan and `bun audit` over the synced tree |

There is no other required check and no GitHub Actions run to wait for. The pull request that adds **this document** changes documentation only; the gates run for it are `bun run audit:dokumen`, `bun run audit:translation` and `bun run audit:data-pribadi`, and their results are stated in that pull request, not here.

The heavy legs do not fit the contributor work machine; they belong on the trusted runner, which is not dispatching yet ([issue #613](https://github.com/ahliweb/awcms-one/issues/613), open). The adoption cannot be called verified before those twelve contexts are posted for its head SHA.

## 9. What is still unknown

1. **The identity-aware contract itself.** No accepted upstream ADR, no implementation, no release. Whether `checkSharedRateLimit` gains a parameter, a sibling function appears, or policy moves to a declaration per route is unknown; so is the number of `commerce` files an adoption edits (between none and the 46 of section 2).
2. **Upstream's implementation issues and release number.** Not created or cut yet. This document invents neither.
3. **The outcome of upstream #1508** (two-process measurement) and of the open part of #1540 (real Redis in upstream's CI, PR #1702).
4. **Whether sharing an IP or phone bucket across tenants is intended** for `commerce` (section 2.3, R2). It is predicted from key strings and has not been run.
5. **Whether upstream ships a shadow mode**, and what a rolled-back deployment does with counter keys of the new shape.
6. **Whether a replayed idempotent request should be charged** under the new policy (R5).
7. **How a shared Redis is provided to `local-ci/check-cms`** on the trusted host for the shared-Redis shape of section 5.1; this repository's compose files define none. Upstream chose to add an ACL-restricted Redis service to its own CI; that decision is upstream's and does not transfer by itself.
8. **Whether the merged upstream changes (#1557, #1567) need any `commerce` edit.** Assumed not, from identical signatures; unverified until a sync is typechecked and tested. `booking-pos.ts`, the one refund caller, is the file most likely to be affected.
9. **Whether the sync-level rollback of 7.2 behaves as assumed.** Not rehearsed.
10. **When the trusted runner will post the twelve contexts** (issue #613).
11. **The state of [issue #420](https://github.com/ahliweb/awcms-one/issues/420) with respect to this work.** It is the open tracker of upstream changes this repository needs; whether an entry for the identity-aware limiter belongs there is the owner's call and is not added by this plan.
12. **Which `commerce` flows keep a control that is independent of Redis** when the shared limiter fails open (R4).

## 10. References

- [Issue #600](https://github.com/ahliweb/awcms-one/issues/600) (this plan), [#557](https://github.com/ahliweb/awcms-one/issues/557) (declared `429` and idempotency in the contract, closed), [#420](https://github.com/ahliweb/awcms-one/issues/420) (upstream tracker), [#613](https://github.com/ahliweb/awcms-one/issues/613) (trusted runner).
- Upstream: [ahliweb/awcms#1540](https://github.com/ahliweb/awcms/issues/1540), [#1541](https://github.com/ahliweb/awcms/issues/1541), [#1503](https://github.com/ahliweb/awcms/issues/1503), [#1508](https://github.com/ahliweb/awcms/issues/1508); upstream `awcms` ADR-0066 and `awcms` ADR-0172.
- [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (template-only ownership), [ADR-0058](adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md) (generic contract gaps go upstream), [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md) (customer bearer sessions), [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (profiles and `template:init`).
- [`AGENTS.md`](../AGENTS.md), [`status.md`](status.md), [`template.md`](template.md), [`pengujian.md`](pengujian.md).
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) (status code 429); [OWASP API Security 2023, API4 Unrestricted Resource Consumption](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/).

## 11. Record: the AWCMS v11.0.0 sync (23 December 2026)

Sections 1 to 9 stay as they were written on 2 December 2026. This section says what the sync to upstream `dbe53752` brought and what the cases of section 5 showed.

### 11.1 What arrived

- **The corrections (half A).** #1503 and #1540 are in the synced revision, and upstream has closed both. `rate-limit.ts` is still upstream's file, byte for byte. One `commerce` file changed: `booking-pos.ts` names the moment of the charge when it gives a unit back, because the counting window is now part of the key.
- **A first identity-aware limiter (half B).** Upstream accepted `awcms` ADR-0193 on 17 December 2026, and its limiter is in the revision: the route factories count the writes of each staff member, and of each machine credential, separately. Items 3 to 5 of section 3 are not met. It came along anyway, because it is part of upstream's route factories, and it changes no answer: it starts in `report` mode, which logs what it would refuse (`ROUTE_RATE_LIMIT_MODE`). Storefront routes are not covered and are counted as section 2.3 describes.
- **No exemption list.** Every staff write in the `commerce` contract now declares the `429` of that limiter. The exemption file named in sections 2.5 and 4 is deleted.
- **Not there yet:** an upstream release tag (the newest is v10.12.0) and the acceptance of #1508, which is open although its two-process test is in the revision.

### 11.2 What the cases showed

`apps/cms/tests/integration/commerce-rate-limits.integration.test.ts` drives the real route handlers against a migrated PostgreSQL. R1 to R3 run twice, counted in the process and counted in Redis. The Redis is a small stand-in inside the test, so that it can stall and return.

- **R1, one address: as predicted.** Twenty shoppers behind one address share one allowance per route. The next request is refused, also on the order list of a signed-in shopper. An entry that the client adds to `X-Forwarded-For` changes nothing, and a second address is not affected. An IPv6 client is counted by its `/64` network, as in the core: the keys go through `rateLimitKeyForIp`.
- **R2, two shops: the allowance is shared.** An address that spent it at one shop is refused at the next. The refusal names nothing of the first shop, and an admitted request reads its own shop only. Whether shops should share it is still undecided. The lookup of gift cards and store credit stays separate per staff member (`apps/cms/tests/integration/commerce-stored-value.integration.test.ts`).
- **R3, waiting time: right.** `Retry-After` lies inside the window and the retry after it is admitted. On the first run the refusal of a storefront route carried no CORS header, so the browser could not read it. That was older than the sync; [issue #695](https://github.com/ahliweb/awcms-one/issues/695) repaired it, and `apps/cms/tests/commerce-storefront-early-answers.test.ts` holds it for every storefront route.
- **R4, Redis outage: the shop stays open.** With Redis refusing connections, cart, order and sign-in complete. With a stalled Redis the request passes after the command timeout, and counting goes on when Redis answers again. The one-time code has an attempt counter of its own in PostgreSQL, so guessing still ends. One sentence of R4 is wrong: `security:readiness` does not look at Redis; `bun run redis:health` in `apps/cms` reports the outage.
- **R6, two processes: upstream's tests.** `shared-rate-limit-redis`, `rate-limit-effective-instances` and `two-process-coherence` passed against a real Redis 8.12.2 with the access rules of upstream's pipeline. `local-ci/check-cms` has no Redis and skips their Redis cases.
- **R5, R7 and R8 are not part of this record.** R7 and R8 run in the storefront and template legs of every pull request. R5 has no test yet.

### 11.3 What stays open

- An allowance of their own for signed-in shoppers needs a scoped issue after Gate 9 (section 3, item 5).
- No `commerce` route names a rate class yet. A campaign send therefore counts as an ordinary write (120 a minute), not as one that costs money (10 a minute). Choose the classes before you set `ROUTE_RATE_LIMIT_MODE=enforce`.
- Of section 9, items 4 (observed, R2), 5 (`report` mode), 8 (one edit) and 12 (sign-in, R4) are answered. Items 1 and 2 are answered for staff routes only.
