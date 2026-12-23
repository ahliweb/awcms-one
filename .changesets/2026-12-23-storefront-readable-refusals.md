---
bump: patch
type: fix
impact: public
---

# The storefront says why an order request was refused

When the store refused a cancellation, a payment report or an order after the request had started, the answer left out the `Access-Control-Allow-Origin` header. The browser withheld it, and the shopper read that the store could not be reached, or nothing at all.

- **Readable now:** `ORDER_NOT_CANCELLABLE`, `BOOKING_ORDER_USE_ADAPTER`, `ORDER_NOT_PAYABLE`, `INVENTORY_UNAVAILABLE`, and `IDEMPOTENCY_CONFLICT` on `POST /api/v1/commerce/storefront/orders`. Status codes and bodies are unchanged.
- **The order page** shows a message when a cancellation fails. It used to show none.
- **Checkout** says that a cart has already been ordered when the shopper changes the details after a lost answer and sends it again.

Refusals sent before the shop is known (`429`, a malformed request) are still unreadable, see [#695](https://github.com/ahliweb/awcms-one/issues/695).
