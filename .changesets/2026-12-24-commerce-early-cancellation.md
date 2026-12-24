---
bump: patch
type: fix
impact: public
---

# A canceled payment is marked also when its cancellation came first after a denied attempt

Midtrans may report that a payment was canceled before it reports the payment itself. The order is then marked for a review as soon as the payment is recorded. This did not work when an earlier attempt on the same payment page had been denied: both notices look alike to the webhook, so the cancellation was dropped as a repeat, and the order stayed paid without a mark ([issue #712](https://github.com/ahliweb/awcms-one/issues/712)).

- The cancellation is now kept with its transaction number, and the payment is compared with it when it arrives. Until then nothing changes on the order.
- No setting, no migration, and nothing to do for an operator. [ADR-0071](../docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md) (D8) describes the rule.
