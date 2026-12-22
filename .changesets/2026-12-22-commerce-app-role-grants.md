---
bump: patch
type: fix
impact: internal
---

# The go-live check no longer fails on the commerce tables and report views

`bun run security:readiness` failed on every migrated database (issue #685). Fifteen commerce tables take a privilege away from the web application's role on purpose, such as deleting a ledger entry, but the check did not know that and reported them as unreachable. The six views behind the commerce reports were not on its reviewed list.

- The fifteen tables and the grants on the six views are declared. One table lets the web application change a single column; the check now compares that column with its declaration.
- Migration `1074` makes the six views read-only for the web application. It never wrote through them.
- A database that already runs v0.23.x needs only the ordinary `bun run db:migrate`.
- On the six views the check accepts the two application roles only. If you gave another login access to every table, for a reporting tool for example, the check names it: revoke that login's access to the six views.
- An integration test runs both checks in `local-ci/check-cms`, where they did not run against a database before.
