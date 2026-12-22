---
bump: patch
type: fix
impact: internal
---

# The scheduled jobs' database role can no longer read commerce credential hashes

`awcms_worker`, the role the scheduled jobs use, could read five commerce columns that hold a credential hash (issue #681): a shopper's one-time code and session token, the private link of a delivered document, a gift-card or store-credit code, and the token of the payment webhook address. No job reads them, and `bun run security:readiness` failed on every migrated database because of it.

- Migration `1073` limits the role to the columns its jobs need. What the jobs delete, and everything the web application may do, stays the same.
- A database that already runs v0.23.x needs only the ordinary `bun run db:migrate`.
- `security:readiness` now knows the commerce credential columns, nine columns that only look like one, and the lookup policy of the payment webhook.
- An integration test runs those checks in `local-ci/check-cms`, where they did not run against a database before.
