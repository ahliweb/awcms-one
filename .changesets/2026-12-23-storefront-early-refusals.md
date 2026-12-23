---
bump: patch
type: fix
impact: public
---

# A shopper who tried too often reads how long to wait

The storefront API counts most requests and checks their form before it looks up the shop. The answers it gave at that point (`429`, a malformed request, a body that is too large, a phone number that cannot exist) left out the `Access-Control-Allow-Origin` header. The browser withheld them, and a shopper who only had to wait read that the store could not be reached.

- **The page that called can read these answers now.** They hold no shop data, credentials are never allowed, and no query is added. A `POST` that a browser sends without a preflight stays unreadable, so that another site cannot use it to count a visitor's attempts; the storefront sends none. After the lookup nothing changes: only an origin that belongs to a shop of the deployment can read the answer. The decision and its limits are in [ADR-0007](../docs/adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md), amendment for #695.
- **The storefront says how long to wait** wherever it shows the answer, in Indonesian. From a minute and a half on the wait is in minutes, because the limits on orders and reservations last an hour. Status codes and bodies are unchanged.
- **"Not found" now means not found.** The order a guest looks up, an order of the account and a conversation said so after every failure, and the reservation form called the dates impossible. A busy store, a store out of reach and a failing store each get their own sentence.
- **A failed connection is reported in Indonesian.** The cart and the account pages showed "Could not reach the store (Failed to fetch)".
