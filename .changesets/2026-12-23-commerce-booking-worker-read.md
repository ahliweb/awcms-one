---
bump: patch
type: fix
impact: public
---

# Bookings, booking campaigns and booking loyalty programs work when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, every booking consumer failed, because that role may not read a reservation (issue #684). A paid booking stayed unconfirmed until its hold ended, and a campaign or a loyalty program restricted to a booking segment reached nobody.

- Migration `1077` adds one read function with an owner role of its own. It returns the schedule, the state and the order reference of a reservation, and on request its number of nights. It never returns the customer reference or the note. The worker still cannot read the reservations themselves.
- The worker may now write exactly the columns that the consumers write, on three commerce tables.
- `domain-events:dispatch` no longer needs the application login for bookings.
- A campaign that is stuck in `sending` goes out on the first run after the upgrade. Cancel it before the upgrade if it is out of date. `docs/deployment.md` says how to repeat what failed earlier.
