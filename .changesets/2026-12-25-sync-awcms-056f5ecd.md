---
bump: patch
type: dependency
impact: public
---

# Sync `apps/cms` with twenty more upstream commits

The embedded `apps/cms` moves from upstream `bba905ea` to `056f5ecd`, AWCMS v11.0.0 still. It brings no migration.

- **Failures.** A request that fails on the server answers `500`, or `503` while the database refuses new work. It used to answer `404`, as if the address did not exist.
- **Schedules.** Saving an ad or a homepage section no longer moves its schedule. Check yours once: schedules that earlier saves moved are not corrected.
- **Times and dates.** The admin shows a time as a date with its zone, not the way the database stores it. A date or time that does not exist is refused.
- **Refused input.** Access policies, the redirect import, business-scope assignments and exceptions, and legal holds refuse a field of the wrong type or one they do not know.
- **Phones.** Tables and detail screens of the admin fit a window of 320 px.
- **Scheduled jobs.** A job that takes a lock now asks the server whether it is a PgBouncer, so an unusual port or host name no longer hides one. Only a PgBouncer that is told to accept `statement_timeout` stays unseen.
- **Contract.** `GET /api/v1/commerce/entitlements` no longer lists a `limit`, which it never read.

The upgrade guide in [`docs/deployment.md`](../docs/deployment.md) names what a client of the API may notice.
