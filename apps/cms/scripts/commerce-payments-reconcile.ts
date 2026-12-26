/**
 * commerce-payments-reconcile.ts — `bun run commerce:payments:reconcile`
 * (Issue #113, contract #106's D2). Internal worker entrypoint, not exposed
 * over HTTP, run on a schedule (`module.ts`'s `jobs` descriptor).
 *
 * For every active tenant, polls every payment-gateway session still
 * `pending` more than two minutes after creation via `provider.fetchStatus`
 * (called OUTSIDE any DB transaction, wrapped in `withTimeout` +
 * `getProviderCircuitBreaker` INSIDE the adapter itself — see
 * `infrastructure/midtrans-provider.ts`'s header) and applies the same
 * transition path the webhook route uses. A session past its own `expires_at`
 * is asked one last time before it is expired (Issue #567); when the open circuit
 * breaker holds that question back, the next run asks it (Issue #683).
 *
 * ## It runs as `awcms_app`, on purpose (Issue #683, awcms-one ADR-0067)
 *
 * It does what the webhook route does: it records a payment and moves the
 * order. `awcms_worker` must not do that, because that role runs the retention
 * engine: "the role that records payments must not be the role that can remove
 * them" (`sql/942`). So the job opens the APP client (`DATABASE_URL`, or
 * `APP_DIRECT_DATABASE_URL` behind PgBouncer), and
 * `APP_ROLE_SCHEDULED_EXCEPTIONS` names it.
 *
 * No-op (skips every tenant, exits 0) when `COMMERCE_PAYMENT_GATEWAY` does
 * not resolve to a configured provider — mirrors
 * `commerce-whatsapp-dispatch.ts`'s own "disabled feature is a clean no-op"
 * shape.
 */
import { getJobAppDatabaseClient } from "../src/lib/database/client";
import {
  applyJobExitCode,
  formatJobOutcomeLine,
  isJobResultOk,
  parseJobCliArgs,
  printJobTelemetry,
  runJob,
  writeJobTelemetry
} from "../src/lib/jobs/job-runner";
import { fetchActiveTenants } from "../src/lib/jobs/batching";
import { reconcilePendingSessionsForTenant } from "../src/modules/commerce/application/payment-reconcile";
import {
  resolvePaymentGatewayProvider,
  resolvePaymentGatewayProviderKey
} from "../src/modules/commerce/infrastructure/payment-gateway-provider-resolver";
import {
  iterateTenantsForJob,
  NO_FURTHER_PASS,
  tenantRunOutcome
} from "./lib/commerce-tenant-loop";

async function main() {
  const sql = getJobAppDatabaseClient(process.env.APP_DIRECT_DATABASE_URL);
  const cliOptions = parseJobCliArgs(process.argv.slice(2));

  try {
    const result = await runJob(
      {
        name: "commerce:payments:reconcile",
        description:
          "Polls every pending, aged payment-gateway session across every active tenant via provider.fetchStatus and applies the same paid/expired transition the webhook route uses; a session past expires_at is asked one last time before it is expired, and when the provider gives no answer the session is expired but its order is left as it is (issue #567, ADR-0059 D2). A question that the open circuit breaker held back changes nothing and is asked by the next run (issue #683).",
        handler: async (ctx) => {
          const providerKey = resolvePaymentGatewayProviderKey();
          const provider = resolvePaymentGatewayProvider();

          if (!providerKey || !provider) {
            return {
              status: "success" as const,
              itemCounts: {
                tenantsChecked: 0,
                checked: 0,
                markedPaid: 0,
                expiredSessions: 0,
                expiredOrders: 0,
                fetchFailures: 0,
                expiryProbeFailures: 0,
                expiryDeferred: 0,
                failedTenants: 0
              },
              detail:
                "No payment-gateway provider configured (COMMERCE_PAYMENT_GATEWAY) — nothing to reconcile."
            };
          }

          const tenants = await fetchActiveTenants(sql);

          if (ctx.dryRun) {
            return {
              status: "success" as const,
              itemCounts: {
                tenantsChecked: tenants.length,
                checked: 0,
                markedPaid: 0,
                expiredSessions: 0,
                expiredOrders: 0,
                fetchFailures: 0,
                expiryProbeFailures: 0,
                expiryDeferred: 0,
                failedTenants: 0
              },
              detail: "dry-run: no session was checked."
            };
          }

          let totalChecked = 0;
          let totalMarkedPaid = 0;
          let totalExpiredSessions = 0;
          let totalExpiredOrders = 0;
          let totalFetchFailures = 0;
          let totalExpiryProbeFailures = 0;
          let totalExpiryDeferred = 0;

          const { failedTenants } = await iterateTenantsForJob(
            sql,
            "commerce:payments:reconcile",
            async (tenantId) => {
              const tenantResult = await reconcilePendingSessionsForTenant(
                sql,
                tenantId,
                new Date(),
                provider,
                providerKey,
                ctx.correlationId
              );

              totalChecked += tenantResult.checked;
              totalMarkedPaid += tenantResult.markedPaid;
              totalExpiredSessions += tenantResult.expiredSessions;
              totalExpiredOrders += tenantResult.expiredOrders;
              totalFetchFailures += tenantResult.fetchFailures;
              totalExpiryProbeFailures += tenantResult.expiryProbeFailures;
              totalExpiryDeferred += tenantResult.expiryDeferred;
              return NO_FURTHER_PASS;
            },
            { tenants, signal: ctx.signal }
          );

          const outcome = tenantRunOutcome(failedTenants);
          return {
            status: outcome.status,
            itemCounts: {
              tenantsChecked: tenants.length,
              checked: totalChecked,
              markedPaid: totalMarkedPaid,
              expiredSessions: totalExpiredSessions,
              expiredOrders: totalExpiredOrders,
              fetchFailures: totalFetchFailures,
              expiryProbeFailures: totalExpiryProbeFailures,
              expiryDeferred: totalExpiryDeferred,
              failedTenants: failedTenants.length
            },
            detail:
              [
                outcome.detail ?? null,
                totalFetchFailures > 0
                  ? `${totalFetchFailures} session(s) could not be checked this tick (timeout/circuit breaker open/provider error) — left pending, retried next run.`
                  : null,
                // Issue #567: a different signal from the line above, and a
                // louder one. These sessions are GONE (past expires_at, now
                // expired) without the provider confirming it, so their orders
                // were left as they are for a human or a later provider
                // fact. A non-zero figure on a healthy provider is worth
                // looking at.
                totalExpiryProbeFailures > 0
                  ? `${totalExpiryProbeFailures} expiring session(s) got no answer from the provider — expired anyway, their orders not changed (ADR-0059 D2: unknown is not expired). The log line commerce.payments.reconcile.expiry_unconfirmed names each order.`
                  : null,
                totalExpiryDeferred > 0
                  ? `${totalExpiryDeferred} expiring session(s) were not asked about because the circuit breaker is open — left as they are, asked by the next run.`
                  : null
              ]
                .filter((line): line is string => line !== null)
                .join(" ") || undefined
          };
        }
      },
      { sql, dryRun: cliOptions.dryRun }
    );

    printJobTelemetry(result);
    await writeJobTelemetry(result, cliOptions.jsonOutputPath);

    if (!isJobResultOk(result)) {
      console.error(formatJobOutcomeLine(result));
    }

    applyJobExitCode(result);
  } finally {
    await sql.close({ timeout: 1 });
  }
}

if (import.meta.main) {
  await main();
}
