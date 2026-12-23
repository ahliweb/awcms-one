---
bump: patch
type: fix
impact: public
---

# "Check status" says what the payment provider answered

The button "Check status" in the order list asked the payment provider and then only loaded the page again. Nobody could tell what the provider had said, or whether it had answered at all (issue #720).

- The screen now says it in one sentence, in English and Indonesian: the status the provider reports, that the provider does not know this payment, or that no answer came. The panel of that order opens again and holds the sentence. When the order has left a filtered list, the sentence stands above the list.
- `POST /api/v1/commerce/orders/{id}/payment-gateway/reconcile` answers one field more, `providerStatus`: the provider's own answer, or `null` when there was none. `status` no longer says `expired` for a payment that is still paid.
- A reply of Midtrans that names no transaction status counts as no answer. Until now it counted as "not paid yet", and once the time of the payment page was over, the order expired with it.
- **For an operator:** no setting and no migration. When you check the orders of a refund report, press the button again later on each order for which no answer came.
