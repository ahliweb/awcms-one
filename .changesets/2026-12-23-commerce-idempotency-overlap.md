---
bump: patch
type: fix
impact: public
---

# A repeated staff request no longer saves twice

Staff routes that take an `Idempotency-Key` recognized a repeat only when the first request had finished. When the two overlapped, both were saved.

- **Saved twice before:** a counter sale (with its stock), a held sale, an expense draft, a quotation, a work order, a draft cancellation policy, and the e-mail that sends a document to the customer. The second request now waits for the first and gets its answer.
- **A cash movement in the drawer** was saved once, but the second request ended with a `500`. It gets the first answer now.
- **A counter sale refused with `409 IDEMPOTENCY_CONFLICT`** could leave an unpaid order and reduced stock behind. A refused sale leaves nothing behind now.
- **A checkout sent twice at once** (the key belongs to the cart, so two open tabs share it) could get an answer that the storefront cannot read, although the order existed. It gets the order now.
- **A quotation without `validUntil`** can be repeated under its key. The repeat was refused as a different request, because the default date moved with the clock.

On the staff routes this could happen to an API client that sends a request again when no answer comes in time, and behind a proxy that repeats requests. The admin screens draw a new key for every click, so two clicks were never such a pair. The defect is also in v0.23.1. Two records saved this way look like ordinary ones: same person, same content, seconds apart. Check such pairs by hand.
