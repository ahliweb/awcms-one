---
bump: patch
type: fix
impact: public
---

# The quota of a flash sale decides the price of a booking

A room or a time slot can still be booked when its flash sale is used up, at the normal price (issue #740).

- While the quota that is left covers every night, the booking has the flash price and takes its nights from the quota. Otherwise all of its nights have the normal price; a price is never split. Nights that a change of dates adds are priced the same way. The rule is D8 of [ADR-0072](../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md).
- When two bookings meet and the quota covers only one of them, both are made, one of them at the normal price.
- The storefront compares the total of the held room with the one it had shown. When they differ, it names both before the shopper pays. What a deposit leaves to pay now comes from the held booking too, not from the earlier quote.
- When a hold is refused because the price changed, the page shows the new price and keeps the chosen payment method.
- **API:** no new field. `settlement.total` of a new reservation can differ from an earlier quote; a client should show it before the shopper pays.
- No migration and no new setting.
