---
bump: patch
type: fix
impact: public
---

# Extra nights of a booking no longer change a product's stock

When staff add nights to a booking, the extra nights are sold on an order of their own. That order takes nothing from the stock of the product, because Booking holds the capacity. Still, the stock went up by the number of nights when the order was canceled, expired or taken back.

- None of these changes the stock any more, with the plain stock number and with the inventory ledger.
- A return of such a night is recorded with "Not applicable (service)" for the goods, whatever was chosen. The money goes back as before.
- The API contract now names the two values that a stored return can have and a request cannot send: the kind `cancellation` and, for the goods of a line, `not_applicable`.
- **For a shop that uses Booking:** the stock of a service product can be too high from earlier extra nights. It never decides what can be booked. Correct it once if you use the number for something else.
