---
bump: patch
type: fix
impact: public
---

# Two orders at the same moment no longer end in an error, and a cancel gives its units back once

When two shoppers ordered the last unit at the same moment, the second one got an internal error instead of the message that the cart changed. Orders with the same products in a different order could stop each other, and so could a cancel or a return. When an order was canceled twice at the same moment, its units came back twice (issue #740).

- An order, online or at the till, now locks the stock and the quotas it takes from before it writes anything, and compares them once more. Whoever comes second is told that the cart changed. The rule is in [ADR-0072](../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md).
- An order is canceled once or expires once, and gives its stock, flash-sale quota and voucher use back once. A cancel after a return gives back only what was not returned; before, the returned units came back to the stock again.
- The same product on two lines of a cart, or alone and inside a bundle, is counted together. For a flash sale, the cart shows the smaller one of the quota that is left and the stock.
- The expiry job gives each order its own transaction, so a shopper no longer waits for the whole run. One order that ends with an error no longer stops the others: the job logs it, goes on, and ends as failed. It now also ends as failed when the inventory ledger refuses to take units back. Orders that cannot expire no longer use up a run: the job goes on behind them.
- The payment reconciliation no longer counts an order as expired that stayed open because it holds money.
- Saving a product no longer writes back the stock that was shown when the page was opened. The form sends the number only when somebody changed it.
- **API:** `voucherCode` of an order is `null` when the voucher did not apply, and the cart and the order show the code in upper case. Changing a product or a variant without `stock` keeps the count that the database has at that moment.
- No migration and no new setting.
