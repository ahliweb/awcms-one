---
bump: patch
type: fix
impact: public
---

# A commerce admin screen says that no answer came, not that saving failed

When the answer to a request got lost, most commerce admin screens said that saving had failed, although the change could already be saved. Since issue #699 a second press is safe, so the advice to try again was right and the first sentence could be wrong (issue #706).

- A screen that sends a request with an `Idempotency-Key` now says that the server did not answer, that the change may already be saved, and that pressing again without changes carries it out only once. English and Indonesian.
- After Cancel on "Send it again as a new request?" it says that nothing was sent.
- This includes parking and resuming a sale at the counter.
- Refusals from the server keep their sentences. So do requests without a key, the checkout of the counter and the front desk, which already said that no answer came.
- `commerceFailureText` and `commerceMutateAndReload` in `commerce-send-client.ts` are the two entry points for a new screen; a source test fails on a sending handler that uses neither.
