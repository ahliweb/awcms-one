---
bump: patch
type: fix
impact: public
---

# Payments whose notification was lost are recorded again when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, `commerce:payments:reconcile` failed on every run (issue #683). A customer who paid, and whose payment notification never arrived, kept an unpaid order until somebody checked it in the admin.

- The job now logs in as the web application's role, like the route that receives the notifications ([ADR-0067](../docs/adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.md)). The worker role gets no new right: it may delete old payments, so it must not record them.
- `ops/run-job-compose.sh` and `run-job.sh` choose the login. Install the `run-job.sh` of this release; a timer of your own has to give the job the web application's `DATABASE_URL`.
- The first runs also find old payments, up to about 90 days back. An order that has closed in the meantime stays closed and needs a person, and so does an order that somebody settled by hand: `docs/deployment.md` says how to find them.
- If the payment provider is down, an expired session that the job could not ask about now waits for the next run. Until now it was closed without a question. For a session that was asked about and got no answer, the log names the order.
