🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0072-an-order-locks-every-limited-count-before-it-writes.id.md)

# ADR-0072 — An order locks every limited count before it writes, always in the same order

- **Status:** Proposed
- **Date:** 24 December 2026
- **Decision maker:** proposed in the implementing pull request for ahliweb's review; D8 is ahliweb's decision of 25 December 2026.
- **Related:** issue [#740](https://github.com/ahliweb/awcms-one/issues/740); [ADR-0036](0036-bundles-are-component-stocked-products-sold-as-one-line.md) D6 (its rule for bundles in `counter` mode becomes the rule for every order); [ADR-0038](0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md) (the inventory ledger, which stays the guard of the stock in `ledger` mode); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.md) D4 (the lock on the order row); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md) (returns).

## Context

An order takes from up to three kinds of limited count: the stock of a product or variant, the quota of a flash sale, and the quota of a voucher.

The cart reads these counts without locking them. The order then changed them one line at a time, in the order of the cart, after its first rows were written. Two things that met at the same moment could both start from the same count. The database's own check (`stock >= 0`) can only answer with an error, so the shopper who came second read about a server problem instead of a sold-out product. Two orders with the same products in another order waited for each other until PostgreSQL ended one of them.

Giving counts back had the same weakness. A cancel read the status of the order without locking it, so two changes of one order could both give its units back.

## Decision

### D1 — Lock, check once more, then write

A new order and a sale at the till first quote the cart as before. If the cart can be ordered, they lock every count it takes from and compare the locked counts with what the order needs. If one no longer covers the order, the answer is the one that already exists for a changed cart (`409 CART_CHANGED` with a new quote), and nothing has been written.

What is compared are the counts only. Prices, times and shipping are as the quote read them.

### D2 — One order of locks for everyone

1. the order, when there is one already, and for a booking the rows of Booking;
2. products, then variants, then the products of a flash sale, each by ascending id;
3. the voucher;
4. a customer who is new, then the accounts: loyalty points, gift card, store credit.

A new order, a sale at the till, a cancel, an expiry and a return all follow it. A return locks the units that go back on the shelf before it plans the refund, because the plan locks a gift card. A catalog import locks the existing products that it changes by ascending id as well (ADR-0027).

The locks are `FOR NO KEY UPDATE`: another row may still refer to a locked product, so a new order line elsewhere does not wait.

In `ledger` mode the stock is left out. The inventory ledger locks and checks its own balances when the sale is posted, and a refusal there undoes the order (ADR-0038). Flash sales and vouchers are locked in both modes. A booking order locks only the flash sale that its price comes from (D8): its capacity is Booking's, and it carries no voucher.

### D3 — Lines that share a count are counted together

A cart can take from one count more than once: the same product on two lines, or a product alone and inside a bundle. Each line now sees what the lines before it took, in the cart as well as in the order. For a flash sale, the number shown as available is the smaller one of the quota that is left and the stock.

### D4 — A voucher has one form of its code

The code is trimmed and written in upper case wherever a voucher is looked up, stored on an order or counted. An order stores the code only when the voucher applied, so the code on an order means that one use was counted. Canceling such an order gives that use back.

### D5 — A change of status locks the order first

The second of two changes sees the status that the first one left. An order is canceled once or expires once, and its units go back once. An expiry that comes second does nothing, and its caller is told so.

A cancel after a return gives back only the units that no return has dealt with. The return has put a returned unit back on the shelf, or set it aside as damaged or for inspection. The tax and the sales reports have always counted it this way.

### D6 — The expiry job gives each order its own transaction

It lists what is due, then takes the orders one by one. An order that somebody else is working on is left to them. If the inventory ledger refuses one, or one ends with an error, that order stays as it is for the next run and the job goes on. The run then ends as failed, and the log names the order. Only a database that takes no work ends the run at once. A run that is out of time stops before the next order and leaves the rest to the next run. The job used to keep the products of all listed orders locked until the last one was done.

A run lets at most 500 orders of a shop expire, the oldest first. An order that cannot expire is tried once in every run and does not count towards the 500, so the run goes on behind it. If it did count, 500 orders of that kind would keep every later one from expiring.

### D7 — An edit writes the stock only when it names it

The database keeps the count it has when an edit of a product or variant says nothing about the stock. The product form sends the stock only when somebody changed the number, so saving a page that was opened earlier does not undo the sales made since then.

### D8 — A booking has the flash price for all of its nights, or for none

The quota of a flash sale limits the price of a booking, not the booking. While the quota that is left covers every night, the booking has the flash price and takes its nights from the quota. When it does not, the whole booking has the normal price and takes nothing. A price is never split over the nights. A time slot counts as one.

A booking is priced, then held in Booking, and only then is the flash sale locked. That is the order in which a cancel and a change of dates take the same rows. If somebody else took the quota while the hold was placed, the hold is undone and the booking is priced once more. If the price is lost a second time, the answer is `409 CART_CHANGED`.

Extra nights after a change of dates are priced the same way, on their own.

## Alternatives

- **Subtract only if enough is left** (`UPDATE … WHERE stock >= n`) and look at the number of changed rows. That stops a count from going below zero, but the rows are still locked in the order of the cart, and by then the order is half written.
- **Quote the whole cart again under the locks**, as ADR-0036 did for bundles. The quote reads much more than the counts, and everyone else waits for those products while it does.
- **Try again after a deadlock.** That hides the problem and makes a busy moment slower.
- **`SERIALIZABLE` transactions.** Every caller would have to repeat its work after a conflict, on every path that touches an order.
- **Refuse a booking once the quota is used up.** A free room would stay empty although the guest may take it at the normal price.

## Consequences

- **One to three more statements per order.** 35 instead of 34 for three products, 41 instead of 38 with a flash sale and a voucher. The times differ less than they vary (24 December 2026, the old and the new code in turn, PostgreSQL 18.7 on a busy server: median 456 ms against 410 ms, and 491 ms against 700 ms).
- **Buyers who meet no longer fail.** Eight at the same moment, each with three of the same five products: the old code ended 42 of 96 orders with a deadlock, the new one none. The eight finished in 4.3 s instead of 6.8 s.
- **The expiry job takes longer and gets out of the way.** 150 due orders took 95 s instead of 35 s. A shopper who orders meanwhile waited up to 28 s before, and 4 s at most now.
- **A voucher or a product that is in many carts at once is a queue.** Each order waits for the one before it to finish. It also did before, only later in the order.
- **`voucherCode` of an order is `null` when the voucher did not apply.** Orders from before keep the code they have. The cart shows a voucher code in upper case.
- **A stock number that somebody types still replaces the count,** also when units were sold since the page was opened. The form cannot tell how many were meant. A later step could send the number it started from and refuse a mismatch.
- **A voucher that ends between the cart and the order** still gives an order without the discount, because the request does not say which total the shopper saw.
- **Two waits can still end in a deadlock, as before.** In `ledger` mode an order takes the accounts before the ledger and a cancel the other way round. A refund that gives back points on an order paid with a gift card takes that card before the points, while a sale takes the points first. Both need the same customer in two places at the same moment. PostgreSQL then ends one of the two. Nothing is counted twice, and the request can be sent again.
- **A booking can cost more than the page had shown.** Its request names no price, so the server cannot know what the shopper saw. The storefront compares the total of the hold with the one it had shown and names both before the shopper pays. A hold that is not paid ends by itself.

## Implementation record: issue #740

- `CAP-740-01`: whoever comes second to a limited count is told so, and a count is never taken or given back twice.
- `REQ-740-01`: two orders, or two sales at the till, for the last unit end with one order and one changed cart (`TST-740-01`: `commerce-order-counts.integration.test.ts`, "stock"; `commerce-order-counts-domain.test.ts`).
- `REQ-740-02`: orders, cancels and returns that share products finish in any order of their lines (`TST-740-02`: `commerce-order-counts.integration.test.ts`, "stock" and "giving counts back").
- `REQ-740-03`: lines of one cart that share a count are counted together (`TST-740-03`: `commerce-orders-domain.test.ts`, "one count, several lines").
- `REQ-740-04`: flash-sale and voucher quotas are counted under the same locks, however the code is typed (`TST-740-04`: `commerce-order-counts.integration.test.ts`, "quotas").
- `REQ-740-05`: an order is canceled or expires once, and gives its counts back once, after a return only what is left (`TST-740-05`: `commerce-order-counts.integration.test.ts`, "giving counts back").
- `REQ-740-06`: the expiry job holds the counts of one order at a time (`TST-740-06`: `commerce-order-counts.integration.test.ts`, "the expiry job finishes one order before it takes the products of the next").
- `REQ-740-07`: a sale, a return and a customer who is new to both finish when they meet (`TST-740-07`: `commerce-order-counts.integration.test.ts`, "what else an order touches").
- `REQ-740-08`: saving a product keeps the units sold since the page was opened (`TST-740-08`: `commerce-row-edit.test.ts`, `commerce-order-counts.integration.test.ts`, `admin-commerce-product-stock.e2e.ts`).
- `REQ-740-09`: an order that cannot expire costs the orders after it nothing, and the run does not end as a success (`TST-740-09`: `commerce-order-counts.integration.test.ts`, "an order that cannot expire"; `commerce-inventory-adapter.integration.test.ts` for a refusal of the inventory ledger).
- `REQ-740-10`: nothing reports an order as expired that stayed open (`TST-740-10`: `commerce-payment-unknown-outcomes.integration.test.ts`, "K4").
- `REQ-740-11`: a booking has the flash price only while the quota covers all of it, also when two bookings meet, and the shopper is told when the price has moved (`TST-740-11`: `commerce-orders-domain.test.ts`; `commerce-booking-hold-to-order.integration.test.ts`, "a flash sale"; `commerce-booking-reschedule.integration.test.ts` and `commerce-booking-storefront-reads.integration.test.ts`, "flash price"; `booking.e2e.ts`, "a price that moved between the summary and the hold").
