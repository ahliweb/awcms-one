---
bump: minor
type: structure
impact: public
---

# The voucher screen starts with the list, and a voucher can be edited whole

The form no longer stands above the vouchers (#726).

- The list uses the page width and has a search by code or name, filters for type and status, and pages of 10, 25 or 50 vouchers. Before, it showed the newest 100 only.
- The status says whether a shopper can use the voucher now: active, not started yet, ended, used up or inactive.
- "Create voucher" and "Edit" open the same form in a view of its own. Every field of a stored voucher can be changed there; before, only its value and its status could.
- Amounts are typed the way the reader writes them (`20.000` in Indonesian, `20,000` in English). An amount in another notation is refused instead of guessed.
- A refused form names the fields to correct.
