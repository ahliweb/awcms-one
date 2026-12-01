---
bump: patch
type: fix
impact: public
---

# A gateway session is asked about once more before it is expired

Closes issue #567. Depends on #568 (the forward-only session status) and is merged after it.

`commerce:payments:reconcile` expired every gateway session past its own `expires_at`, and the order with it, **without calling the provider at all**. Issue #113 said so in as many words — "expire sessions whose expires_at has passed regardless of fetchStatus result" — and that rule loses money in precisely the case the job exists for: the shopper paid in the last minute and the webhook that would have settled it was the one that got lost. Expiry destroys state, and the row is never looked at again, because the candidate query only ever matches `created`/`pending`. The captured payment then had no ledger fact anywhere and nothing told an operator.

The same defect sat on the admin **"Cek status"** button, which an operator presses precisely when a payment is in doubt: past `expires_at` it answered `expired` without a single provider call.

- **One last `fetchStatus` before expiry, on both paths**, with no transaction open like every other provider call in that file. A terminal provider fact (`paid`, `failed`, `refunded`) goes through the same `applyFetchedStatus` the webhook route and the step-2 poll use, so there is still exactly one status-mapped outcome however it was learned.
- **Unknown is not `expired`** (ADR-0059 D2: "An unknown outcome is settled by reconciliation (`fetchStatus`, a verified webhook) or by a human"). When the probe cannot be completed — timeout, open breaker, non-2xx — the **session** is still expired, because a hosted-checkout page past its own expiry is dead and leaving it `pending` would hold the order's one live-session slot for ever, but the **order is left `pending_payment`**: its money claim is not destroyed on the strength of a question nobody answered. The order can obtain a new session, its own expiry job still reaches it on its own `expires_at`, and if the provider did capture the money, #568's forward-only rule admits `expired -> paid`, so a late webhook or a later poll still lands on the ledger. No new column and no second migration.
- **`ReconcileTickResult.expiryProbeFailures`** is a field of its own, deliberately not folded into `fetchFailures`: that one means "a poll will be retried", this one means "a session was expired without the provider confirming it and its order was left for a human". The job prints them as separate lines, and a non-zero figure on an otherwise healthy provider is worth looking at.
- **The decision is a pure function** (`domain/payment-expiry-decision.ts`) that quotes ADR-0059 D2 verbatim, so the rule has one home and a unit test can hold its table without a database. Both call sites reach expiry through one shared helper, so the batch tick and the admin action cannot drift.
- **Three places that stated the old rule are corrected in the same change** — the reconcile file's own header, the candidate query's docblock, and the scheduled job's operator-facing description, plus both module READMEs. Each now says why the unconditional form is not a simplification to restore.
- **Tests:** `K1` stops being a `RUN_KNOWN_DEFECTS` skip and becomes an ordinary regression test; `R3` pins the unknown-probe decision end to end (session expired, order still payable, a late webhook still credited once); `R4` and `R5` pin the admin path. `K1` was the last user of the `knownDefect` helper, so the helper and its `RUN_KNOWN_DEFECTS` note are gone.
- **Operators:** a tick now makes one extra provider call per expiring session. The adapter's own timeout and circuit breaker already bound that, and an open breaker simply produces the unknown outcome above rather than a hang.
