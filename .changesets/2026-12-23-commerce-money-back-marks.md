---
bump: minor
type: fix
impact: public
---

# Staff see when a payment was refunded at the payment provider

A refund made in the payment provider's own dashboard was lost here. Midtrans reports it with the same order and the same status code as the payment itself, so the webhook took the report for a repeat of the payment notice and dropped it. The order stayed paid, and nobody was told ([issue #712](https://github.com/ahliweb/awcms-one/issues/712)).

- The report now puts a mark on the order. The mark shows the amount the provider returned so far next to the amount recorded here. The dashboard counts the orders that wait for a review, and the order list can show only those.
- The mark moves nothing. The order, its payments, stock, points, commissions and downloads stay as they are until a person decides. Closing the mark takes a reason and can be done once.
- A refund that was ordered here opens no mark, and the same refund reported again opens no second one.
- A mark that came with a notice is a claim until the provider confirms it. `docs/cms.md` lists the steps, also for a refund that the provider does not know.
- New for API clients: `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`, the filter `moneyBack=open` and the count `openMoneyBackNotices` on the order list, and `moneyBackNotices` on the order detail.
- **Do this once after the upgrade.** Reports that were dropped earlier do not come back by themselves. Compare the refund report in the provider's dashboard with the orders, and press "Check status" on each order it names (in the order list, under "View gateway status").
- One migration, `sql/1078`. [ADR-0071](../docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md) records the decision and its limits.
