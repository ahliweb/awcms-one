---
bump: minor
type: dependency
impact: public
---

# Sync `apps/cms` to upstream awcms `c8beaf22` and pin Bun 1.4.5

The embedded `apps/cms` subtree moves from upstream `ff876138` to `c8beaf22` (39 upstream commits, AWCMS v10.12.0 still), pulled with a merge commit, and the repository's Bun pin moves from 1.4.4 to 1.4.5. The two travel together because `apps/cms`'s own `packageManager` is upstream's (it moved in ahliweb/awcms#1549) and upstream's launch-manifest test requires the Bun that runs local CI to equal it. Upstream keeps 40 registered modules (41 here, with `commerce`) and ends at `sql/432`; no migration collides with this repo's `880`-`883` and `901`+ bands.

- **Bun 1.4.5 everywhere it is pinned:** root `packageManager`, the `engines.bun` floor, `apps/storefront/Dockerfile`'s `ARG BUN_VERSION`, and (from upstream) `apps/cms`'s `packageManager` and production image base. A contributor or CI host on 1.4.4 is refused by the pin check until it installs 1.4.5. No dependency changed: `bun.lock` is byte-identical.
- Upstream: a daily payroll catalog check under its own catalog-only database role (`sql/420`), the cross-process invalidation of the ABAC policy cache (`sql/432`), the claim of an external channel-account id on verification (`sql/416`), a realtime wake hint over LISTEN/NOTIFY that is off by default (`sql/418`), a fail-closed challenge seam for pre-session forms with Turnstile as its first provider, the contract-derived fixtures pack with its `api:fixtures:check` gate, a configurable Mailketing v2 auth scheme, the synthetic backup-restore drill, three admin screens (omnichannel assignee picker, `crm_follow_up` rule editor, website-engagement sources), and `CommissionAccrualPort` 2.0.0, whose returned record no longer carries `amount` and `employmentId`.
- `commerce` needed no source change: it submits commissions through the intake port and reads no accrual record, declares no challenge provider, and writes none of the tables the new migrations put triggers on.
- **Operators on the compose path:** `ops/run-job-compose.sh` does not yet route upstream's dedicated-role jobs (issue #609). There are three in the generated crontab: `payroll:catalog-boundary:job`, new with this sync, and `social-publishing:dispatch` and `telegram-engagement:dispatch`, which predate it (the `f476fdbb` sync). All three run in the `jobs` service, which holds a shared database login, and each is a clean no-op until switched on (the payroll check prints `SKIPPED (not activated)` while `PAYROLL_CATALOG_AUDIT_DATABASE_URL` is unset). Do not activate any of them on compose until #609 lands. See [`docs/deployment.md`](../docs/deployment.md).
- The storefront consumer contract fixture is re-frozen: upstream tightened two responses the storefront reads (`GET /api/v1/blog/posts`, `POST /api/v1/newsletter/subscribe`) by making fields required and swapping one `$ref` for an equivalent or stricter schema. Nothing the storefront reads was removed and no storefront source changed.
- One upstream test gains an explicit 60 s timeout here (`payroll-mutation-masking-and-catalog-job-1095.test.ts`): its import-closure trace takes about 8 s with the commerce lineage.
- One new generated divergent path: `apps/cms/fixtures/api-contract/contract-fixtures.json` is regenerated here because the bundled OpenAPI document carries the `commerce` operations.
- The client asset budget rises to 574,500 B (measured 574,365 B) for upstream's four admin-side additions; `commerce` added no browser byte.
- `AGENTS.md` (and its mirror) record the sync, the divergence verdicts and the lessons.
