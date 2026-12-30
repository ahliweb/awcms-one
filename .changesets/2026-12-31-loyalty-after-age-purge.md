---
bump: patch
type: fix
impact: public
---

# Loyalty points stay right after the age purge removed old entries

The retention job removes ledger entries that are more than eleven years old. Three calculations still expected a complete history (#788).

- A refund or a cancellation takes no points from a lot when a later entry of the account was removed. That entry may be an earlier reversal, and its points would be taken twice.
- Points that come back after a cancelled order no longer get the expiry date of an old lot that may be empty already.
- The points in circulation are the balances after the newest entries, not the sum of the entries that are left. The daily check no longer reports the entries after a removed one as wrong.
