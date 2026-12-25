/**
 * commerce-orders-expire.ts — `bun run commerce:orders:expire` (Issue #29).
 * Internal worker entrypoint, not exposed over HTTP, run on a schedule
 * (cron/systemd timer — `module.ts`'s `jobs` descriptor: every 1-5 minutes).
 *
 * For every active tenant, moves every `pending_payment` order whose
 * `expires_at` has elapsed to `expired`, restocking its line items and
 * un-redeeming its voucher (if any), each order in a transaction of its own
 * (ADR-0072). Built on the shared worker runner, the same shape
 * `commerce-flash-sales-tick.ts` already follows for this module's other
 * scheduled job.
 */
import { getWorkerDatabaseClient } from "../src/lib/database/client";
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
import { expireOrdersForTenant } from "../src/modules/commerce/application/order-directory";
import {
  iterateTenantsForJob,
  NO_FURTHER_PASS,
  tenantRunOutcome
} from "./lib/commerce-tenant-loop";

async function main() {
  const sql = getWorkerDatabaseClient();
  const cliOptions = parseJobCliArgs(process.argv.slice(2));

  try {
    const result = await runJob(
      {
        name: "commerce:orders:expire",
        description:
          "Moves every pending_payment order in every active tenant whose expires_at has elapsed to expired, restocking its line items and un-redeeming its voucher.",
        handler: async (ctx) => {
          const tenants = await fetchActiveTenants(sql);

          if (ctx.dryRun) {
            return {
              status: "success" as const,
              itemCounts: {
                tenantsChecked: tenants.length,
                expired: 0,
                partialTenants: 0,
                failedTenants: 0
              },
              detail: "dry-run: no order was expired."
            };
          }

          let totalExpired = 0;
          let partialTenants = 0;

          const { failedTenants } = await iterateTenantsForJob(
            sql,
            "commerce:orders:expire",
            async (tenantId) => {
              const tenantResult = await expireOrdersForTenant(
                sql,
                tenantId,
                new Date(),
                { correlationId: ctx.correlationId, signal: ctx.signal }
              );

              totalExpired += tenantResult.expiredCount;
              if (tenantResult.partial) partialTenants += 1;
              if (tenantResult.failedCount > 0) {
                // The others have expired. The run must not end as a success.
                throw new Error(
                  `${tenantResult.failedCount} order(s) could not expire; the log names them.`
                );
              }
              return NO_FURTHER_PASS;
            },
            { tenants, signal: ctx.signal }
          );

          return {
            ...tenantRunOutcome(
              failedTenants,
              partialTenants > 0 &&
                `${partialTenants} tenant(s) still had an expiry backlog remaining after this run's batch bound.`
            ),
            itemCounts: {
              tenantsChecked: tenants.length,
              expired: totalExpired,
              partialTenants,
              failedTenants: failedTenants.length
            }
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
