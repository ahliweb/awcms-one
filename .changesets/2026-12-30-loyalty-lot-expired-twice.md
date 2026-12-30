---
bump: patch
type: fix
impact: public
---

# A loyalty lot is no longer expired twice after the age purge

The retention job could delete the `expire` marker of a points lot while the lot itself was still held, and it could delete a redemption of a lot that had no marker yet. The expiry job then took the same points again and lowered the customer's balance (#787).

- An `expire` marker now waits until its lot is gone.
- When a row is missing from the history of an account, the expiry job closes every lot older than that row with a zero-point marker and takes nothing from it.
