---
bump: patch
type: fix
impact: public
---

# A purchased download opens when the order is paid in full, and closes with a cancellation or a full refund

The private file of a product opened as soon as an order's deposit was paid, and it stayed open after the order was canceled or all of its money was returned. Only an administrator could close it, one entitlement at a time ([ADR-0069](../docs/adr/0069-access-to-a-purchased-download-follows-the-orders-money.md)).

- Access opens when the whole order is paid.
- It closes at once when the order is canceled or refunded in full. After a full refund, only the full price opens it again.
- After a partial refund, or a return that gives no money back, the administrator decides as before, with `POST /api/v1/commerce/entitlements/{id}/revoke`.
- The lists of entitlements say the same: `status` is `revoked` for a canceled or fully refunded order, and `revokedAt` is when access ended.
- This also holds for existing orders from the upgrade on, without a command. Customers who have paid only the deposit lose access until the rest is paid. `docs/deployment.md` says how to find these orders.
