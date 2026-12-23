🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0069-access-to-a-purchased-download-follows-the-orders-money.id.md)

# ADR-0069 — Access to a purchased download follows the order's money

- **Status:** Accepted
- **Date:** 23 December 2026
- **Decision maker:** ahliweb, the owner. Chosen on 23 December 2026 in the standard choice dialog: "Ikuti uangnya (Disarankan)" (follow the money, recommended). Access opens when the order is paid in full and closes when the order is canceled or refunded in full. For a partial refund and for a return the administrator decides, as before. The other two options are described under "What was weighed".
- **Related:** issues [#267](https://github.com/ahliweb/awcms-one/issues/267) and [#268](https://github.com/ahliweb/awcms-one/issues/268) (the entitlement and the private download); issue [#683](https://github.com/ahliweb/awcms-one/issues/683) (the command that adds missing entitlements); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.md) (the payment ledger, and an order released at its deposit); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md) (returns and refunds); [ADR-0041](0041-gateway-deposit-sessions-and-mixed-tenders-on-one-order.md) D7 (the event for a deposit order that is paid in full)

## Context

A product can carry one private file. When a customer asks for it, the server looks for an entitlement, a row that says which product was bought in which order, and answers with a link that works for a few minutes.

These rows were designed when an order was either paid or not. Later work added deposits and refunds, and the download did not follow:

- `order.paid` comes as soon as an order may be processed, and for a deposit order that is at the deposit. The rows were added then, so a customer had the whole file for a part of the price.
- Nothing looked at the order again. After a cancellation or a full refund the customer could still fetch the file.

Only an administrator could end access, one row at a time, and nothing told them that there was a reason to.

## Decision

### D1 — Access is worked out when it is asked for

The row keeps its meaning: this customer bought this product in this order. Whether that gives access now is answered from the row and its order together, every time. The download, the check route and both lists use one SQL condition in `apps/cms/src/modules/commerce/application/commerce-entitlement-directory.ts`, and a test fails when another file queries the table.

Nothing has to be written to the entitlement when an order is canceled or refunded, and no job has to run first. As soon as the cancellation or the refund is recorded, the next request is refused.

### D2 — The full price opens it

Access needs an order that is paid in full. A deposit opens nothing. The consumer that adds the rows now also hears `order.settled`, the event of a deposit order whose last payment has arrived.

### D3 — A cancellation or a full refund closes it

Refunded in full means that the payment ledger holds nothing for the order anymore. It makes no difference whether the money went back to the customer's bank or into store credit, or whether staff reversed a payment by hand. After that, only the full price opens access again, not a first part of it.

What counts is what the ledger records. A refund or a chargeback that is made at the payment provider, outside this system, changes neither the order nor the ledger (a decision of issue [#113](https://github.com/ahliweb/awcms-one/issues/113)). The admin does not show it either: the notice that Midtrans sends for a refund has the order ID and the status code of the payment's own notice, and this version drops it as a repeat (issue [#712](https://github.com/ahliweb/awcms-one/issues/712)). Access stays open until staff cancel the order or book the reversal with `POST /api/v1/commerce/orders/{id}/payments/{paymentId}/reversals`. Whether such a notice should do more is a decision of its own.

A partial refund changes nothing, and neither does a return that gives no money back. What such a return means for the file is a question for the shop. The administrator can revoke the entitlement.

### D4 — An administrator's revoke is final

It is the only thing that changes the stored status. It holds for that order whatever happens to the money later, and it can also be given to a row that its order has closed already. When the customer buys the product again, that is a new order with a row of its own.

It lasts as long as its row. The retention job deletes a revoked row ten years later by default, and after one year at the earliest. From then on the backfill command, or an old delivery that is replayed, can add a new row for the same order.

### D5 — The lists show the same answer

`status` is what the customer has now, and `revokedAt` is when access ended. After a full refund that is the time of the newest reversal, and when more than one reason applies, the earliest counts. A row whose order still owes money is left out of the lists. Earlier releases added such rows at the deposit, and they come into force when the rest is paid.

### D6 — It holds for existing orders at once

There is no migration. The process that records the last payment of a deposit order also decides which consumers hear about it, so the server is updated before the jobs or together with them. [`docs/deployment.md`](../deployment.md) says what to run if the jobs came first, what closes at the upgrade, and how to find the deposit orders among it.

## What was weighed

1. **Follow the money.** Chosen.
2. **Follow the money, and close access to a single product when its return is received.**
3. **Leave it as it is** and describe the behavior in the documentation.

- **Pros and cons:** option 1 covers every case in which the payment ledger holds nothing for the order, without new data. Option 2 also covers one returned product among several, and needs a rule for a line of which only some units come back. Option 3 costs nothing and leaves the loss with the shop. None of the three sees a refund that only the payment provider knows about (D3).
- **Security:** options 1 and 2 close a gap in authorization, because a customer could keep what they had not paid for. One condition in one place is what makes that checkable.
- **How the rule is applied** was a choice of its own: work it out on every read (D1), or let consumers of the cancellation and refund events change the stored status. With events, access would close when the job has run, and stay open when the job stands still or an event is missed. Existing rows would need a repair, and a full refund followed by a new payment would need a way back.
- **Performance and scalability:** each row costs one more look-up, of its order by primary key. The payment ledger is read only for an order that still owes money or has given some back. Measured with 100,000 entitlements in one shop: the check before a download takes 0.3 ms (0.2 ms before this decision), and so does a page of a customer's own list. A page of the administrator's list takes 0.5 to 0.7 seconds (0.1 seconds or less before), because it looks up the order of every row before it sorts them. An index on the sort order does not change that, so there is no new index. No screen uses that list.
- **Maintenance and the long term:** no new table, column or job. A new way to pay or to refund needs nothing here as long as it writes to the payment ledger, as ADR-0025 asks.
- **Compatibility:** the API keeps its form. For a client that stores the answer, two things are new: an entitlement can become `revoked` without a revoke, and after a full refund it can become `active` again.
- **Operations:** an administrator no longer has to remember to revoke after a cancellation, or after a full refund that is recorded here. For the upgrade, the order of the update matters (D6).
- **Accessibility, SEO and UI/UX:** not affected. No screen shows entitlements yet, and a refused download still answers `403 ENTITLEMENT_REQUIRED`.

## Consequences

- Customers who opened a file with a deposit lose access at the upgrade, until the rest is paid.
- A link that was issued before access ended works until it expires, five minutes by default and fifteen at most. A file that was already downloaded is out of reach.
- A payment that arrives for a canceled or expired order opens nothing. The order stays closed (ADR-0067), and a person decides about the money.
- If an order is refunded in full before the job has added its rows, and is then paid in full again, no event comes for it. `commerce:entitlements:backfill` finds it.
- An order whose shipping cost the shop keeps counts as refunded in part, although the price of the product went back. Its access stays until an administrator revokes it.
- The retention job deletes payments after ten years by default, and after five at the earliest. From then on nothing shows that a partly refunded order was ever paid in full, and its access ends.
- The ledger sorts its entries by the time at which their transaction began. When a payment and a reversal of one order overlap, they can be read the wrong way round, and an order that was refunded in full can then count as refunded in part. This is rare, and the place to correct it is the ledger.
- The copy of their data that a customer can ask for (ADR-0055) shows the stored status of the row. That status says only whether an administrator revoked it. The order in the same copy says the rest.
- The header of `sql/936` still describes the first design. An applied migration is not edited.

## Implementation record

- `CAP-267-01`: a customer can download what they have paid for, and only that.
- `REQ-267-01`: a deposit opens nothing, and the last payment opens access (`TST-267-01`: "a deposit opens nothing, the rest of the money does", and the registration of the consumer in `domain-event-runtime-consumer-registry.test.ts`).
- `REQ-267-02`: a full refund closes access and a partial one does not; after a full refund only the full price opens it (`TST-267-02`: "a partial refund closes nothing, a full refund does, and then only the full price opens again", "an order paid twice stays open when one payment goes back, and closes with the other", and "access to a purchased download ends when the whole price becomes store credit" in `commerce-returns.integration.test.ts`).
- `REQ-267-03`: a cancellation closes access, and the next download request is refused (`TST-267-03`: "canceling the order closes, although no money went back" and "an order that costs nothing opens without a payment, and canceling it closes"; through the download route itself, "the link is given until the order is canceled, then the answer is 403 without one" and "the link is given until all the money goes back, then the answer is 403 without one" in `commerce-protected-media-download-route.integration.test.ts`).
- `REQ-267-04`: an administrator's revoke outlasts everything that happens to the money (`TST-267-04`: "an administrator's revoke outlasts a refund and a new payment").
- `REQ-267-05`: rows that an earlier release added at the deposit follow the rule without a migration (`TST-267-05`: "access that an earlier release gave at the deposit waits for the rest of the money").
- `REQ-267-06`: the lists, their status filter and the backfill give the same answer as the download (`TST-267-06`: "the admin list filters and pages by the access an order gives now", and the backfill case "adds for an order that was partly refunded, not for one that has paid only its deposit").
- `REQ-267-07`: only two files query the table (`TST-267-07`: `commerce-entitlement-domain.test.ts`).

The database cases without a file name are in `commerce-entitlement-directory.integration.test.ts`. They pay, reverse and cancel through the module's own functions.
