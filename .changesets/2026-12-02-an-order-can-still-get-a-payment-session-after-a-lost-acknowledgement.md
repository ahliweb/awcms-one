---
bump: patch
type: fix
impact: public
---

# An order can still obtain a payment session after a lost acknowledgement

Closes issue #569. Depends on **#568** (the forward-only session status, PR #616) and **#567** (the last look before expiry, PR #617), and is merged after both: #616, then #617, then this.

`createGatewaySession` derives the provider attempt number from **stored** session rows (`countPriorAttempts`). A `createSession` call that succeeded at the provider but whose acknowledgement was lost stores nothing, so the attempt stayed where it was while the provider kept holding `${orderCode}-1`. Midtrans Snap refuses a repeated `order_id` ("order_id has already been taken"), so every retry was refused — **permanently**, not until some timeout. The order could never be paid by gateway again, and nothing told anyone why.

The fix asks the provider which references it is already holding, before asking it for a new one. That needed a prerequisite, which is this change's first commit.

## Phase 1 — `fetchStatus` can say "there is no such transaction"

A probe is only possible if "the provider has never seen this reference" is distinguishable from "the provider is holding it, unpaid". It was not, and which of the two the Midtrans adapter produced depended on a wire shape nobody here can confirm. Measured against a local stub with the real adapter:

- on a real **HTTP 404**, `guardedFetch` recorded a circuit-breaker failure and threw — **five** ordinary first-time probes opened the circuit and took the gateway down for every shopper;
- on an **HTTP 200 carrying `status_code: "404"`**, the absent `transaction_status` fell through `mapMidtransStatus`'s `default` and the adapter answered **`pending`**, identical to a transaction awaiting payment.

Both shapes are now classified as `unknown_reference`, a member of the new `PaymentGatewayFetchedStatus`. It is deliberately **not** a member of `PaymentGatewayStatus`, which is the gateway session's own vocabulary (`sql/926`'s status CHECK) and the webhook's — "the provider never heard of this" is not a state a session row can hold. Widening only the fetch result is also what makes the compiler useful: every site that funnels a fetched status into a session or order decision has to say what it does with the new value, while the many places that merely construct a `{ status, raw }` pair keep compiling unchanged.

A 404 also stops counting as a breaker failure — it is an answer, not an outage. The exemption is one explicit HTTP status on one call; every other non-2xx stays a failure, a 5xx still trips the breaker, and a timeout never reaches that branch. All three are pinned by tests.

## Phase 2 — the probe

Before the create, the provider is asked about the reference this attempt would use, through a new **optional** port method `referenceFor(orderCode, attempt)`. `unknown_reference`, `expired` and `failed` mean the reference is free; `pending` means an orphan, so the next attempt is tried, bounded by `MAX_ORPHAN_PROBES`. An adapter that cannot name its reference in advance returns `null` and behaves exactly as before — which is also why it never had the defect: it mints a reference the provider has never seen on every call, so its create is never refused as a duplicate. The `log` adapter is that case (it folds the creation timestamp in); Midtrans is the deterministic one, and its `referenceFor` and `createSession` read the same single expression so they cannot drift.

A probe the deployment cannot complete, or more orphans than the bound, answers `gateway_unavailable` **without advancing the attempt**: minting a new reference while the provider may still be holding the old one is how a shopper ends up with two live payment pages.

**An orphan the provider reports `paid` or `refunded` refuses to create a session**, because offering a second payment page for an order that may already be paid is a worse defect than the one being fixed. The outcome is named `payment_awaiting_reconciliation` and the route answers `409 PAYMENT_AWAITING_RECONCILIATION` with the provider's reference, saying that a payment _appears_ to exist and awaits manual settlement. It deliberately claims no ledger fact: nothing in this deployment can credit that reference, because with no session row the webhook route answers `ignored` and the reconcile job has no row to scan. One audit entry carries the reference so an operator has a surface to work from. No money is written from a shopper's request path — that was never approved, and ADR-0059 D2 forbids guessing.

- **Tests:** `A2c` stops being a `test.todo` and states the liveness property; `A2d` is new and covers the paid orphan including the audit row; `A2`'s second half is updated (the retry now succeeds by stepping to attempt 2 — its first half, that the lost acknowledgement persists nothing, is unchanged) and so is `A2b` (the retry no longer depends on the provider being idempotent on `order_id`). `T1`'s "no cross-tenant provider call" assertion is rephrased as "adds no call of its own", since a create now probes once. The fake provider gained `referenceFor` and answers `unknown_reference` for a reference it never minted.
- **Operators:** one extra provider round trip per session create, inside the shopper's request. The adapter's existing timeout and breaker bound it, and a 404 no longer counts against the breaker.
- No migration, no new permission, and no change for a deployment whose provider never loses an acknowledgement.
