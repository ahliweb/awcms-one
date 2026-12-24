🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.id.md)

# ADR-0071 — Money returned at the payment provider marks the order for review and moves nothing

- **Status:** Accepted
- **Date:** 23 December 2026, extended on 24 December 2026 (D7 and D8)
- **Decision maker:** ahliweb, the owner. Chosen on 23 December 2026 in the standard choice dialog: "Tandai untuk ditinjau (Disarankan)" (mark for review, recommended). As the option was described, the order appears on the admin screens as needing attention, staff then decide whether to cancel it or to record the refund, and the money records do not change by themselves. The other two options were to book the refund automatically and to leave things as they were. On 24 December 2026 the owner added "Chargeback dan pembatalan (Disarankan)" (chargebacks and cancellations, recommended): the order is also marked when the bank takes the money back because the shopper disputes the payment (D7), and when a payment is canceled at Midtrans after it was recorded as paid here (D8). The money records still do not change by themselves. The other options of that day were chargebacks only, and refunds only.
- **Related:** issue [#712](https://github.com/ahliweb/awcms-one/issues/712); issue [#113](https://github.com/ahliweb/awcms-one/issues/113) and [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md) (the webhook, and the rule that a reported refund never changes an order); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.md) (the payment ledger); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md) (returns and refunds); [ADR-0055](0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.md) (the shopper's own data); [ADR-0069](0069-access-to-a-purchased-download-follows-the-orders-money.md) (access to a purchased download)

## Context

A payment can be returned without this system, for example in the provider's own dashboard. The provider then tells the webhook.

Issue #113 decided that such a report never changes the order: the reason for the refund is not known here, and stock, points and commissions should not move on a message that nobody has read. That decision counted on the report being on record, so that an owner could read it and act.

It was not on record. The webhook recognizes a repeated notice by the order and the status code, and Midtrans sends the code `200` both for the payment and for a refund of it. A refund notice therefore looked like the payment notice arriving again, and it was dropped: no payment event, no change to the payment session, no message. The order stayed `paid`, and staff could learn of the refund only from the provider, or by pressing "Check status" on that one order.

## Decision

### D1 — A report opens a mark and moves nothing

The mark is a row of its own (`awcms_commerce_money_back_notices`): which payment, what the provider reports (all or a part returned, a chargeback, a cancellation), the amount, when it was reported, and whether the webhook or a status check told. The order's status, its payments, stock, points, commissions and downloads stay as they are.

### D2 — Only news opens a mark

One refund is reported several times. The provider repeats a notice that got no answer, sends a second one when the bank confirms, and says the same whenever somebody asks. A report is therefore compared with:

- **the marks on record for the same payment.** The provider names the total returned so far. A total that is not larger than a known one is the same refund again, or an older notice arriving late. A larger total is another refund and opens another mark.
- **what this system returned along that payment.** That is every booked reversal, and a refund the provider is still working on. A refund that was ordered here opens no mark. Store credit does not count: it takes the payment out of the books here, but no money moved at the provider.

A report without an amount opens a mark once. When a later report names the amount, the open mark is completed.

A part that is larger than the payment contradicts itself, so its amount counts as unknown. The status code of a notice is no condition for a mark: the sample refund notices of Midtrans carry `200`, but its documentation states no rule, and a missing mark costs more than one too many.

Notices alone keep at most 20 marks open on one payment, with chargebacks counted apart from refunds and cancellations. The provider signs neither the kind nor the returned amount, so whoever knows the notification address and holds one genuine notice could otherwise open a mark for every amount, and a person has to close each of them. The answer to a status check is not held back.

### D3 — A notice about returned money has an event key of its own

Its key also holds the kind, the total and whether the bank has confirmed. Every other notice keeps the key it always had, so a notice that is repeated across the upgrade is still recognized. A cancellation has such a key when it is about the payment on record, and when an attempt that ended before has used up the ordinary one (D8).

Midtrans's samples give an ended attempt the code 202 and an open one 201. One sample, of an open DANA or ShopeePay payment, carries 200, which is the code of a payment. A notice about an unpaid attempt that carries 200 therefore counts under 201 or 202. It would otherwise use up the key of the payment, and the payment would be dropped as a repeat.

A notice about a refund or a chargeback changes no payment session that is not recorded as paid here. It opens the mark, and the scheduled job goes on asking the provider about a payment that is still open.

### D4 — A person closes the mark and says why

Closing takes a reason of 1 to 500 characters and the permission `commerce.orders.update`, which also covers canceling an order. It happens once: a closed mark cannot be changed, reopened or closed again, and the database refuses it as well.

Closing says that somebody has looked. It does not cancel, refund or book anything, and it does not ask whether a refund was recorded, because there are good reasons not to record one. The screen shows the amount the provider reported next to the amount recorded here. For a chargeback it shows only the first, because no refund covers it (D7).

### D5 — Staff see it where they already work

- The dashboard counts the orders with an open mark under "Needs attention" and links to them.
- The order list has a filter for these orders, with their number, and marks each of them in every view.
- The order itself lists its marks, the open ones first, with the button that closes one.

There is no e-mail and no push message.

### D6 — An open mark never expires

The retention job deletes a closed mark after ten years by default, like the payment notice it came from, and never an open one. A shopper's own data export contains the marks of their orders with the reason. The provider's own free-text reason is not stored, because it may name the shopper.

### D7 — A chargeback opens a mark of its own

A provider also reports chargebacks, where the bank takes the money back because the shopper disputes the payment. They open a mark too. The bank takes that money on top of any refund the shop made, so neither a refund recorded here nor the mark of a refund covers a chargeback. The option of 23 December names refunds only; the owner added chargebacks on 24 December.

### D8 — A payment that is canceled after it was recorded opens a mark as well

Midtrans can end a payment that it has already reported as paid. It sends `cancel` when a card payment is taken back before its settlement, and in rare cases `deny` for a few bank transfers and Indomaret, minutes after the settlement. The same two words end an attempt that nobody paid. One payment page takes several attempts under one reference, and a card that is denied before another one pays is an ordinary sale.

A cancellation therefore opens a mark only when it is about the payment on record:

- **The payment is recorded here.** Its session says `paid`, or `refunded` after an earlier report.
- **The canceled transaction is the one that paid.** Midtrans gives each transaction a number, `transaction_id`. The number of the recorded payment is read from the last answer that the session keeps. A number that is missing on either side counts as the same one, because a missing mark costs more than one too many.

Every other cancellation ends an attempt, as before.

The mark names the amount of the payment. It is compared with earlier marks and with refunds recorded here like a refund of the whole payment (D2). The payment session becomes `refunded`, and nothing else changes.

The two notices may arrive in either order. If the cancellation comes first, the payment is still recorded when its own notice arrives, and then it is marked. Here only two known and equal numbers count, because a denied attempt before a successful one would otherwise look the same. An order that the early cancellation has expired stays expired. Two notices that arrive at the same moment are handled one after the other, because the webhook locks the payment session when it reads it.

Every attempt that ended on one payment page has the same ordinary key. After a denied attempt, a cancellation that comes first therefore looks like a repeat. It then changes nothing, but it is kept under a key with its transaction number. When the payment arrives, its number is compared with the notices on record as well as with the last answer that the session keeps.

## What was weighed

1. **Mark the order, and let a person decide (D1).** Recommended.
2. **Book the refund automatically.**
3. **Leave it as it was.**

- **Pros and cons:** option 1 costs one decision by a person per refund. Option 2 costs none, but a partial refund does not say which goods came back, and a wrong report changes the money records before anybody reads it. Option 3 leaves the refund unseen.
- **Security:** Midtrans signs the order, the status code and the amount of the original payment, but not the transaction status, the transaction number or the refunded amount. A report whose words are not covered by the signature may ask a person to look. It should not book money.
- **Performance and scalability:** a refund notice costs a few short reads and writes on one order, under the order lock that the payment path takes anyway. Every other notice does the same work as before, except that it locks the payment session when it reads it, and that a payment is compared with the earlier notices of its order. The order list counts the open marks of the orders it shows.
- **Maintenance and the long term:** the rule is one pure function that both the webhook and the status check use. The mark could also have been a flag on the order, but a flag knows no amount, no second refund and nobody who closed it. The payment events could not carry it: they hold one row per notice, and a row cannot be changed. The number of the recorded payment (D8) has no column of its own: the answer that the session keeps holds it already, also for a payment that was recorded before the upgrade.
- **Compatibility:** one new table, one new route, one new field on the order and one on the order list. Two existing readings change, and both now set the payment session to `refunded`: a reported chargeback, which was read as an open payment, and the cancellation of a recorded payment, which was refused as a step back and stood only in the payment events and the audit log.
- **Operations:** no new setting and no new job.
- **Accessibility and UI/UX:** the mark says in words what happened, in the list as well as on the order, and never by color alone. **SEO:** not affected.

## Consequences

- **Reports from before the upgrade open no mark by themselves.** Refund notices were dropped, and the cancellation of a recorded payment stood only in the payment events and the audit log. "Check status" on the order asks the provider about its newest payment and opens the mark. Compare the provider's list of refunds, chargebacks and canceled payments with the orders once after the upgrade. An order that was paid in parts also has an older payment, and that one has to be looked up at the provider.
- **A notice about an open DANA or ShopeePay payment that is on record from before the upgrade still holds the key of that payment (D3).** The notice of the payment itself is then dropped once more as a repeat, and the scheduled job records the payment when it asks the provider.
- **Nothing asks about recorded payments on a schedule.** `commerce:payments:reconcile` asks about open payment sessions only. If a notice about returned money never arrives, "Check status" is the way to find out.
- **A mark that came with a notice is a claim until the provider confirms it.** If the provider knows nothing of it, somebody else knows the notification address, and the address has to be replaced. The steps are in [`docs/cms.md`](../cms.md). Such a notice also sets the payment session of a paid order to `refunded`, and nothing sets it back. Staff see that status, and nothing else depends on it.
- **If the notice of the payment itself was lost, the mark stands on an unpaid order.** Staff record the payment first, or cancel the order.
- **A reversal booked here for money that went another way hides an equal refund at the provider,** because the two cannot be told apart. In the same way, a report without an amount counts as known once a refund along that payment is on record here.
- **While a refund ordered here is still in progress, a notice about the same payment counts as this system's own.** If that call then fails, the bank's confirmation or a status check opens the mark.
- **A second partial refund that names no amount is not seen** when the first one is on record already. The next report that names the total opens the mark. The same holds for partial chargebacks, and Midtrans does not document which fields those carry.
- **Midtrans does not write down that every attempt on one payment page has a number of its own,** only that `transaction_id` belongs to the specific transaction. If two attempts shared a number, a denied one would open one mark too many, and a person would close it. It does not say either which attempt a status check describes.
- **A payment entered by hand has no provider reference,** so a refund recorded on it does not count as recorded here. The mark then shows less than was booked, and a person has to compare.
- **A purchased download stays open until staff act.** Access follows the order and its recorded money (ADR-0069), and a mark changes neither.
- To record the refund, staff record a return and settle its refund as made outside the system, or record a reversal on the payment. Both exist already, and neither calls the provider. A canceled payment is recorded as a reversal.

## Implementation record: issue #712

- `CAP-712-01`: staff learn of money that was returned at the payment provider and decide what to do about the order.
- `REQ-712-01`: a refund notice is recorded and is not taken for a repeat of the payment notice (`TST-712-01`: `commerce-money-back-webhook-key.test.ts`).
- `REQ-712-02`: each refund opens one mark, however often and in whatever order it is reported, and a refund booked here opens none (`TST-712-02`: `commerce-money-back-notice.test.ts`, `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-03`: a report changes no order, payment, point or commission (`TST-712-03`: `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-04`: a mark is closed once, with a reason, by staff of the same tenant who may change orders (`TST-712-04`: `commerce-money-back-routes.integration.test.ts`).
- `REQ-712-05`: an open mark is never deleted, and a closed one never changes (`TST-712-05`: `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-06`: staff find the mark on the dashboard, in the order list and on the order, and close it by keyboard, in English and Indonesian, on a phone as well (`TST-712-06`: `admin-commerce-money-back.e2e.ts`).
- `REQ-712-07`: a payment that the provider cancels or denies after it was recorded opens one mark, in whichever order the two notices arrive, and the end of any other attempt opens none (`TST-712-07`: `commerce-money-back-notice.test.ts`, `commerce-money-back-webhook-key.test.ts`, `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-08`: a cancellation that arrives before its payment is not lost when an earlier attempt on the same payment page was denied (`TST-712-08`: `commerce-money-back-notices.integration.test.ts`).
