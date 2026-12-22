/**
 * commerce-entitlements-backfill.ts - `bun run commerce:entitlements:backfill`
 * (Issue #683). Adds the entitlements that paid orders should have and do not;
 * `application/commerce-entitlement-backfill.ts` says how they came to miss them.
 *
 *   bun run commerce:entitlements:backfill             # count, change nothing
 *   bun run commerce:entitlements:backfill --commit    # add them
 *
 *   --tenant <uuid>       only this tenant (default: every active tenant)
 *   --since YYYY-MM-DD    only orders placed on or after this day, UTC
 *
 * Run by an operator, never on a timer, and as `awcms_worker`: the role of the
 * consumer whose work it repeats. It can be stopped and run again.
 */
import { getWorkerDatabaseClient } from "../src/lib/database/client";
import { assertUuid } from "../src/lib/database/tenant-context";
import { fetchActiveTenants } from "../src/lib/jobs/batching";
import { logScriptFailure } from "../src/lib/logging/error-log";
import { backfillEntitlementsForTenant } from "../src/modules/commerce/application/commerce-entitlement-backfill";

const LABEL = "commerce:entitlements:backfill";

export type BackfillArgs = {
  commit: boolean;
  tenantId: string | null;
  since: string | null;
};

function assertDay(value: string): string {
  const day = new Date(`${value}T00:00:00Z`);

  // The comparison refuses 2026-02-30, which Date moves to the next month.
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    throw new Error(`Expected a day as YYYY-MM-DD, received: ${value}`);
  }

  return value;
}

export function parseBackfillArgs(argv: readonly string[]): BackfillArgs {
  const args: BackfillArgs = { commit: false, tenantId: null, since: null };
  const rest = [...argv];

  while (rest.length > 0) {
    const flag = rest.shift()!;

    if (flag === "--commit") args.commit = true;
    else if (flag === "--tenant")
      args.tenantId = assertUuid(rest.shift() ?? "");
    else if (flag === "--since") args.since = assertDay(rest.shift() ?? "");
    else throw new Error(`Unknown argument: ${flag}`);
  }

  return args;
}

async function main(): Promise<void> {
  const sql = getWorkerDatabaseClient();

  try {
    const args = parseBackfillArgs(process.argv.slice(2));
    const tenants = (await fetchActiveTenants(sql)).filter(
      ({ id }) => args.tenantId === null || id === args.tenantId
    );

    if (args.tenantId !== null && tenants.length === 0) {
      throw new Error(`No active tenant has the id ${args.tenantId}`);
    }

    const correlationId = crypto.randomUUID();
    const total = { orders: 0, missing: 0, granted: 0 };

    for (const { id } of tenants) {
      const result = await backfillEntitlementsForTenant(sql, id, {
        commit: args.commit,
        since: args.since,
        correlationId
      });

      total.orders += result.orders;
      total.missing += result.missing;
      total.granted += result.granted;

      if (result.oldestOrderAt) {
        console.log(
          `tenant=${id} orders=${result.orders} missing=${result.missing} ` +
            `granted=${result.granted} ` +
            `oldestOrder=${result.oldestOrderAt.toISOString().slice(0, 10)}`
        );
      }
    }

    console.log(
      `${LABEL} ${args.commit ? "complete" : "report"} - ` +
        `correlationId=${correlationId} tenants=${tenants.length} ` +
        `orders=${total.orders} missing=${total.missing} granted=${total.granted}`
    );
    if (!args.commit && total.missing > 0) {
      console.log(
        "Nothing was changed. Run it again with --commit to add them."
      );
    }
  } catch (error) {
    logScriptFailure(`${LABEL} FAILED`, error);
  } finally {
    await sql.close({ timeout: 1 });
  }
}

if (import.meta.main) {
  await main();
}
