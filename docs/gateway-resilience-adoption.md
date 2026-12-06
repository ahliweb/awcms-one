🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](gateway-resilience-adoption.id.md)

# Gateway resilience: upstream adoption record and decision matrix

Record for issue [#566](https://github.com/ahliweb/awcms-one/issues/566). It states which upstream resilience changes this repository carries, where they meet `commerce`, what proves each one and whether it is a go. It adds no runtime behaviour: the policy is [ADR-0059](adr/0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md) (no automatic cross-provider failover, policy per operation, `commerce` keeps its own provider state) and ownership follows [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md): this is a template, so user acceptance testing and production activation stay in each consumer repository.

Verified against the tree on 6 December 2026 (`main` at `fc60c2c2e`, `apps/cms` last synced to upstream `c8beaf22a`).

## Verdict

- **#1409 (single half-open probe): go.** In the tree since the `ff876138` sync, followed by `commerce`'s own provider clients and dispatchers, now with a regression suite that did not exist.
- **#1410 (typed outcome taxonomy): go as an available contract, not adopted by `commerce`.** The file is in the tree and upstream tests it; no `commerce` code calls it, which is what ADR-0059 D3 decided. The invariant it protects (an unknown outcome never switches provider) is proven for `commerce` structurally, below.
- **#1411 (provider-failure fault injection): no-go, not adopted yet.** The orchestrator brief assumed it was in the tree. It is not: upstream PR #1494 (commit `c0577f8c5`, with the fix of upstream #1432 and a shared Retry-After parser) was merged on 30 November 2026 and the `c8beaf22` sync was cut before it. `git cat-file -t c0577f8c5` fails in this clone and the local `awcms/main` ref is at `c8beaf22a`. It arrives with the next subtree sync, which is a separate change merged with a merge commit.

## Decision matrix

| Upstream change                                       | Brought by                                 | Local integration area                 | Conflict resolution                           | Proof                                                              | Go / no-go                |
| ----------------------------------------------------- | ------------------------------------------ | -------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| #1409 single half-open probe (PRs #1416, #1431)       | `ff876138` sync (merge commit `04b06225e`) | Four provider clients, two dispatchers | Type break, fixed in `commerce` (`6cbe1ba00`) | New unit suite, upstream suites, DB suites (see below)             | Go                        |
| #1410 outcome taxonomy (PR #1426)                     | `ff876138` sync (same merge)               | None (not called by `commerce`)        | None needed                                   | Upstream `provider-outcome-contract.test.ts`; no-switch tests here | Go, available only        |
| #1411 provider fault injection (PR #1494, with #1432) | Not in the tree                            | None yet                               | Not applicable                                | Not applicable                                                     | No-go until the next sync |

### #1409, the single half-open probe

- **Upstream.** PR #1416 (`09ff35919`, 22 November) removed `canAttempt` from the circuit breaker: a call now reserves the one half-open probe with `tryAcquire`, hands it back with `permit.release()` when the call gave no verdict, and a gate that only decides whether to start a pass peeks with `wouldAllowAttempt`. PR #1431 (`347bb0b96`) moved the reservation into upstream's WhatsApp, Telegram and push adapters.
- **Local integration.** The four clients that reserve per call and release in a `finally`: `apps/cms/src/modules/commerce/infrastructure/midtrans-provider.ts`, `rajaongkir-provider.ts`, `fonnte-provider.ts` and `meta-whatsapp-provider.ts`. The two passes that peek: `apps/cms/src/modules/commerce/application/whatsapp-dispatch.ts` and `customer-push-dispatch.ts`, the latter also handling the provider's `skipped` answer without spending a retry.
- **Conflict resolution.** There was no text conflict. `tsc` failed at seven `commerce` call sites of the removed method; `commerce` was changed in its own commit (`6cbe1ba00`), upstream files were not edited, and the sync paragraph of `AGENTS.md` records it.
- **Proof.**
  - `apps/cms/tests/commerce-provider-outage.test.ts` (new, no database, a local HTTP seam): for each of the four clients, five 5xx answers, five timeouts and five connection errors open the breaker and the next call never reaches the wire; in `half_open` six concurrent callers put exactly one request on the wire and a good probe closes the breaker; a failed probe re-opens it; for Fonnte and Meta a 4xx about the message hands the probe back. Reverting Fonnte to a peek instead of a reservation fails it, which was checked.
  - Upstream's `circuit-breaker-single-probe.test.ts` and `provider-adapters-single-probe.test.ts` prove the rule for the breaker and for upstream's adapters.
  - `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` (new, PostgreSQL): the legacy WhatsApp dispatcher with a retryable failure, a permanent refusal, an exhausted retry budget, a breaker refusal, the pass gate and a batch that crosses the breaker. `commerce-customer-push-fanout.integration.test.ts` already covers the breaker opening in the middle of a push pass.
- **Go / no-go.** Go.

### #1410, the outcome taxonomy

- **Upstream.** PR #1426 (`d2a62332b`, 23 November) added a pure, versioned contract at `apps/cms/src/lib/integration/provider-outcome.ts` and its document `apps/cms/docs/awcms/provider-outcome-contract.md`: outcomes `succeeded`, `accepted`, `not_sent`, `confirmed_failed`, `unknown`, and decisions `hold`, `retry_same`, `switch_provider`, `reconcile`, `manual_review`, with failover off by default and no switch for an `accepted` or `unknown` outcome.
- **Local integration.** None. No `commerce` source imports the contract; its clients keep their own result shapes (`retryable`, `skipped`, a thrown call-failed error). ADR-0059 D3 makes adopting the vocabulary a separate, per-operation, opt-in change.
- **Conflict resolution.** None: the files are new upstream and nothing local overlaps them.
- **Proof.** Upstream's `provider-outcome-contract.test.ts` proves the contract itself. For `commerce` the rule it protects is proven structurally in `commerce-provider-outage.test.ts`: with Fonnte configured and its breaker open, the production resolver sends nothing through Meta even when Meta is fully configured; a down Midtrans or RajaOngkir is never answered by the `log` provider, and the payment resolver refuses `log` in production. `integration/commerce-gateway-outage.integration.test.ts` adds that a whole outage of the legacy WhatsApp dispatcher never reaches a second configured provider. The existing payment and refund suites (`commerce-payment-unknown-outcomes.integration.test.ts`, `commerce-refund-unknown-outcomes.integration.test.ts`) cover the lost-acknowledgement cases with a real database.
- **Go / no-go.** Go as an available contract. Not adopted by `commerce`, by decision.

### #1411, provider-failure fault injection

- **Upstream.** Issue closed 30 November 2026 through PR #1494 (commit `c0577f8c5`): a fault-injection suite for the upstream R2 object queue, e-mail, WhatsApp and push adapters, plus three fixes found by it (breaker refusals no longer spend a retry in the object queue, local file faults no longer open the shared R2 breaker, a shared Retry-After parser). It is not in this tree.
- **Local integration.** None yet. It touches upstream-owned modules (object sync, e-mail contract, a library file for Retry-After) and the divergence list of `AGENTS.md` names none of them, so no conflict is expected, but that is a prediction until the sync is run. A shared Retry-After parser is a candidate for the `commerce` provider clients afterwards; nothing here adopts it.
- **What stands in for it meanwhile.** For `commerce`-owned adapters, the new tests of this change. For upstream-owned adapters, upstream's earlier tests that are already in the tree (`provider-adapters-single-probe.test.ts`, `whatsapp-delivery.integration.test.ts`).
- **Go / no-go.** No-go. Do not claim adoption until the next sync lands, then re-run this matrix.

## Behaviour per operation under an outage

What the tests above pin, and where the rest is already pinned.

| Operation                        | Failure mode                          | Persisted state                                              | Provider call count                   | Proof                                                                                  |
| -------------------------------- | ------------------------------------- | ------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------------------- |
| Payment session (Midtrans)       | 5xx, timeout, malformed, lost ack     | Nothing persisted; retry creates one session                 | Breaker open: none                    | `commerce-payment-unknown-outcomes.integration.test.ts` (DB); new unit suite (breaker) |
| Payment status poll              | 429, 5xx, timeout, malformed          | Session stays pending, nothing credited                      | Breaker open: none                    | Same DB suite (R1 to R5); unit suite (breaker shared by every operation)               |
| Refund (Midtrans)                | 429, 5xx, timeout, 406 duplicate key  | Leg failed with a short code, key reused, no reversal        | Breaker open: none                    | `commerce-refund-unknown-outcomes.integration.test.ts` (DB); unit suite (breaker)      |
| Courier rates (RajaOngkir)       | 5xx, timeout, breaker open            | Cache served; cold cache answers unavailable; no row written | Breaker open: none                    | New DB suite (S1 to S4); unit suite                                                    |
| WhatsApp, legacy mode            | Retryable, permanent, budget, breaker | Retried with attempt counted, failed, or deferred intact     | Breaker open: none; no other provider | New DB suite (W1 to W6); unit suite                                                    |
| WhatsApp, upstream mode, enqueue | Provider breaker open                 | Same enqueue decisions as when healthy                       | None (enqueue calls no provider)      | New DB suite (C1); upstream `whatsapp-delivery.integration.test.ts` for the dispatcher |
| Customer Web Push                | 503, 429, 400, breaker opens mid-pass | Backoff, bounded retries, rest released unattempted          | Bounded                               | `commerce-customer-push-fanout.integration.test.ts` (DB)                               |

Rules the issue names, and how they hold:

- **No automatic provider switch on an unknown outcome.** Each family has exactly one configured provider per deployment (ADR-0059 D1). Proven by the resolver tests above and by the batch test W6, where a second provider is configured and receives no request.
- **Consent and opt-out still enforced under failure.** In upstream mode the decision is made when the message is enqueued, in the database, and calls no provider: C1 records the same refusals (an opted-out number, a marketing message without consent) and the same acceptance with the provider healthy and with its breaker open. Legacy mode has no WhatsApp suppression list by design (its enqueue file says so); the campaign dispatcher builds its audience from accounts with a recorded marketing consent before any send (ADR-0017 D9).
- **Reuse, no duplicate dispatcher.** The new tests drive the existing dispatchers, resolvers and provider clients; nothing was added to `src` and no second dispatcher exists. The WhatsApp work of #458, #461 and #466 is not touched.

## Build profiles

`berita` and `landing` must not carry the commerce half of the storefront. `apps/storefront/tests/profil-commerce-isolation.test.ts` (new) reads source, needs no build and runs in the root `bun test`:

- It follows the imports of every page, layout and component each profile builds and fails when a shop module (cart, account, checkout, courier, gateway, booking, push) is reachable beyond a pinned list.
- It asks the real integration hook, once per profile, with `PUBLIC_CUSTOMER_PUSH` and `PUBLIC_INSTALL_HELP` on: the push settings page and the service worker are injected for `toko` and for no other profile, and no account, cart, checkout or booking route is injected for `berita` or `landing`.

The built-output checks stay where they were and run on the CI server: `profil-build-smoke.test.ts`, `profil-routes.test.ts` and `push-build-smoke.test.ts` (`local-ci/check-berita`, `check-landing` and the toko leg).

**Finding the test records, not a fix.** Seven edges from shared code to a shop module exist today. Five are browser-side: the shared header mounts the cart badge, the wishlist button and the account link updater on every page of every profile, the shared layout mounts the referral capture (a documented decision in `docs/seo.md` and `docs/routing.md`) and the news layout mounts the account updater. Each is a no-op without its element, but it is shop script in a news or landing bundle, and the referral capture stores a `?ref=` code in the visitor's `localStorage` on a site that sells nothing. Two are build-time only and gated by the profile (the sitemap source list and the CSP artifact). All seven are pinned with a reason, the list can only shrink and a new edge fails as a leak. Gating the five scripts on the profile is a storefront change for its own issue.

## What is proven where

- **On the work machine** (run for this change): the new unit suite `apps/cms/tests/commerce-provider-outage.test.ts` (28 tests), the new storefront test `apps/storefront/tests/profil-commerce-isolation.test.ts` (13 tests), the `apps/cms` typecheck, the `apps/storefront` check, and the document gates.
- **Only on the CI server**: `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` needs PostgreSQL (`local-ci/check-cms`; it skips without `DATABASE_URL`); the payment, refund and push suites named above need it too; the built-output profile checks need `astro build` (`local-ci/check-*`, `local-ci/e2e-*`). None of these was run on the work machine for this change, and no result is claimed for them here.
- **Not done in this repository**: user acceptance testing and any production activation or provider credential, which belong to each consumer repository (ADR-0024); no SSR conversion; no subtree pull.

## Related

- [ADR-0059](adr/0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md), the outage policy; [ADR-0017](adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md), the provider ports.
- [`research-shipping-provider-equivalence.md`](research-shipping-provider-equivalence.md) (issue #565): why a second courier-rate provider is not a backup.
- [`template.md`](template.md): the build-profile matrix.
- Upstream, in the subtree: `apps/cms/docs/awcms/provider-outcome-contract.md` and `apps/cms/docs/awcms/provider-outage-runbook.md`.
