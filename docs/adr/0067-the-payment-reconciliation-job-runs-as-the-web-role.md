🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0067-the-payment-reconciliation-job-runs-as-the-web-role.id.md)

# ADR-0067 — The payment reconciliation job runs as the web role, not as the jobs' worker role

- **Status:** Accepted
- **Date:** 23 December 2026
- **Decision maker:** ahliweb, the owner. Chosen on 23 December 2026 in the standard choice dialog: "Login aplikasi web (Disarankan)" (the web application's login, recommended), which names the more precise rule for expired sessions (D4) as part of it. The other two options were a new login for this job alone and wider rights for the worker.
- **Related:** issue [#683](https://github.com/ahliweb/awcms-one/issues/683); issue [#567](https://github.com/ahliweb/awcms-one/issues/567) (the owner's rule for an expired session, which D4 makes more precise); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.md) (the payment ledger); [ADR-0059](0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md) (an expired session is asked about one last time); [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md) (the webhook this job backs up); `awcms` ADR-0147, `awcms` ADR-0160 and `awcms` ADR-0162 (the three scheduled jobs that run as the web role today)

## Context

`commerce:payments:reconcile` exists for the webhook that gets lost. Every two minutes it asks the payment provider about each session that is still open, and records the answer the way the webhook route does: it settles the payment in the ledger and moves the order to `paid` or `expired`.

Where the scheduled jobs log in as `awcms_worker`, as they do with `compose.production.yaml`, the job has never worked. Its first statement locks the open sessions, a lock needs the `UPDATE` privilege, and the worker holds only `SELECT` and `DELETE` on that table. PostgreSQL refuses, and the run ends before it asks the provider anything. A shopper who paid and whose webhook was lost keeps an unpaid order until somebody uses the status check on that order in the admin, and the order can expire first. That check runs as the web role, `awcms_app`, and works.

The missing `UPDATE` is not an oversight that a grant should fill. It is only the first refusal: the job also writes the payment ledger, and there the worker has to stay out. It runs the retention engine and may delete old ledger rows, and `sql/942` states the rule for that table: the role that records payments must not be the role that can remove them.

## Decision

### D1 — The job opens the web role's connection

It logs in as `awcms_app`, like the webhook route whose work it repeats. That role may record a payment and move an order. It cannot delete a ledger row, and row-level security binds it to one tenant at a time.

### D2 — The exception is named

`APP_ROLE_SCHEDULED_EXCEPTIONS` lists the job with a reason and this ADR, and a test refuses a scheduled job that keeps the web role's login without such an entry. The routing follows the code: `bun run jobs:env-allowlist:generate` reads from the job's imports that it opens the web role's connection, and writes the block that `ops/run-job-compose.sh` and `run-job.sh` read. Compose then starts the job in `jobs-app`, and the host runner leaves it `DATABASE_URL`.

The list accepts a decision of this repository, written `awcms-one ADR-0067`. Both ADR series count from 0001, so a bare number still means upstream's.

### D3 — No privilege changes

`awcms_worker` keeps exactly what it has, and there is no migration.

### D4 — A question that was never sent decides nothing

Before it expires a session, the job asks the provider one last time. By the owner's decision of 1 December 2026 (issue #567), a session that gets no answer is expired and its order is left alone.

The job treated a second case the same way. After five failed calls in a row, the circuit breaker of the payment adapter sends nothing for 30 seconds, and every session that came up in that time was expired without a question. That mattered little while few sessions were due. The first runs of the repaired job meet up to 200 old sessions per tenant, and an outage at that moment would have closed nearly all of them.

Such a session now stays as it is, and the next run asks. The job counts these as `expiryDeferred`. The status check in the admin follows the same rule. A session that was asked about and got no answer is still expired, and the job's log names its order.

## What was weighed

1. **The web role, as a named exception (D1).** Recommended.
2. **A database role for this job alone,** with its own login and connection string.
3. **More privileges for the worker role.**
4. **The worker job only finds the payments, and the web application records them.**

- **Pros and cons:** option 1 repairs every deployment with the release itself, at the price of one more scheduled process that holds the web role's login. Option 2 gives the narrowest login, but a scan of the job's code finds 29 tables, 20 of them written, so the role would not be narrow. Option 3 is the smallest change and the wrong one. Option 4 leaves the roles as they are, at the price of a new internal route and a job that no longer works alone.
- **Security:** option 1 opens no new path. The webhook route records payments with the same role on requests from the internet, while this job only asks the provider. Option 2 limits what a stolen job login could read. Option 3 lets one login both record a payment and delete it, which `sql/942` forbids. Option 4 needs a new authenticated way to have a payment recorded, which is one more thing to attack. One weakness remains with option 1: on compose and with the host runner, the process of this job also receives the worker's login, as `hr-commission:intents:post` does. Its code opens only the web role's connection, but whoever takes over that process holds both.
- **Performance and scalability:** the same in all three. The job, its schedule and its limits per run do not change.
- **Maintenance and the long term:** the job shares its code with the webhook route. With options 2 and 3 every change to that code needs a second list of grants, and a forgotten entry stops the job without a sign in the web application. That is how this defect came about.
- **Compatibility:** option 1 needs no migration and no new variable. Option 2 needs both.
- **Operations:** option 1 needs the runner script of the same release, which the upgrade already asks for. With option 2 the job stays broken on a deployment until its operator has created the login. With option 4 it stands still whenever the web application is down.
- **The rule in D4:** the alternative was to keep every session that gets no answer. The job starts with the oldest, so a few sessions that the provider never answers would open the breaker on every run and block all the others.
- **Accessibility, SEO and UI/UX:** not affected.

## Consequences

- **The first runs also handle old sessions.** The job has no age limit and starts with the oldest. If the provider confirms a payment and the order is still waiting, the order is settled. If the order has expired or was canceled in the meantime, the payment is recorded and the order stays closed: its own status is still `expired` or `cancelled`, and its payment status becomes `paid`, or `dp_paid` or `partially_paid` for a deposit or a balance. An order that somebody settled by hand in the meantime now holds two payments, which may be one and the same. An amount that does not match the order is not credited. These orders need a person: a refund, a new order, or a reversal of the entry made by hand. [`docs/deployment.md`](../deployment.md) says how to find them.
- **This goes back about 90 days.** The retention job deletes a session 90 days after it expired, unless a legal hold keeps it.
- **An outage still costs a few sessions.** Each run that meets it asks about five sessions before the breaker opens, and expires those. The status check in the admin can ask again for each order that the log names.
- **An operator who starts jobs by hand** gives this one the web role's `DATABASE_URL`.
- The worker's test of commerce privileges ([`docs/pengujian.md`](../pengujian.md)) no longer lists the job as a known gap.

## Implementation record: issue #683

- `CAP-683-02`: a payment whose webhook was lost is settled without a person, whichever login the other jobs use.
- `REQ-683-04`: the scheduled job settles such a payment on a deployment with separate database roles (`TST-683-04`: `commerce-payment-gateway.integration.test.ts` starts the job as its own process with both logins).
- `REQ-683-05`: compose and the host runner give the job the web role's login (`TST-683-05`: `tests/compose-produksi.test.mjs` and `jobs-app-role-exceptions.test.ts`).
- `REQ-683-06`: an exception that cites a decision of this repository is checked against this repository's ADRs (`TST-683-06`: `jobs-app-role-exceptions.test.ts`).
- `REQ-683-08`: a session whose question was never sent stays as it is until the next run, and the log names the order of a session that was expired without an answer (`TST-683-08`: `commerce-payment-gateway-providers.test.ts`, `commerce-payment-expiry-decision.test.ts`, and the cases R6, R7 and H4 of `commerce-payment-unknown-outcomes.integration.test.ts`).
