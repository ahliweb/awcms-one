---
bump: patch
type: fix
impact: public
---

# Calls to Midtrans, RajaOngkir, Fonnte and Meta refuse a redirect and end at their time limit

The store now sends these calls through the core's guard for outgoing requests (issue #719).

- The time limit covers the whole answer, and the connection is closed when it is reached. Until now the limit ended with the first part of the answer, so an answer that stopped halfway could hold a payment, a courier quote or a scheduled job open.
- A redirect is refused. Until now it was followed, and some kinds of redirect sent the customer's data on to the new address.
- A call that is refused or cut off counts like any other failed call. The outcome of a payment or a refund is then unknown, as before.
- An answer from Midtrans or RajaOngkir that is not JSON, for example an error page, counts as a failed call too. After five failed calls in a row the store pauses its calls to that service for 30 seconds.
- **For an operator:** before the upgrade, check that the addresses of these services are public and use `https`. A `COMMERCE_…_BASE_URL` setting that points at a service on your own network stops working in production. If your server sends its requests through a proxy, the proxy now sees an IP address instead of the name of the service, so a proxy that only lets named hosts through refuses the calls. See [`docs/deployment.md`](../docs/deployment.md).
