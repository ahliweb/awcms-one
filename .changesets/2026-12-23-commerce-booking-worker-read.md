---
bump: patch
type: fix
impact: public
---

# Bookings, booking campaigns and booking loyalty programs work when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, every booking consumer failed, because that role may not read a reservation (issue #684). A paid booking stayed unconfirmed until its hold ended, and a campaign or a loyalty program restricted to a booking segment reached nobody.

- Migration `1077` adds one read function with an owner role of its own. It returns the schedule, the state and the order reference of a reservation, and on request its number of nights. It never returns the customer reference or the note, and it leaves out reservations that belong to no order. The worker still cannot read the reservations themselves.
- The worker may now write exactly the columns that the consumers write, on three commerce tables.
- `domain-events:dispatch` no longer needs the application login for bookings.
- A no-show that the job records late, for example after a replay, is judged by the moment it was marked. Before, the hours were counted from the moment of the recording, which could change the amount that is kept.
- **Before the upgrade:** cancel a campaign that is stuck in `sending` and out of date, because it goes out on the first run afterwards. Run the migration before the new `cms` image serves.
- `docs/deployment.md` says how to repeat what failed earlier.
