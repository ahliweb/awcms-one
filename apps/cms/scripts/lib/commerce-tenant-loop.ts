/**
 * The loop over all shops that the scheduled jobs of the store share. A shop
 * whose pass throws must not cost the others their turn, and the run must not end
 * as a success (upstream awcms#1598).
 */
import {
  iterateTenantsInBatches,
  type BatchPassResult,
  type IterateTenantsOptions,
  type TenantBatchFailure
} from "../../src/lib/jobs/batching";
import { logScriptFailure } from "../../src/lib/logging/error-log";

/** What a pass returns when its shop needs only one per run. */
export const NO_FURTHER_PASS: BatchPassResult = { count: 0 };

/**
 * `iterateTenantsInBatches` for a store job. The core logs only the class of a
 * shop's error; this also prints the redacted message, as these jobs did while
 * such an error still ended the run, and sets a failing exit code.
 */
export function iterateTenantsForJob<TResult extends BatchPassResult>(
  sql: Bun.SQL,
  job: string,
  pass: (tenantId: string) => Promise<TResult>,
  options: IterateTenantsOptions
) {
  return iterateTenantsInBatches(
    sql,
    async (tenantId) => {
      try {
        return await pass(tenantId);
      } catch (error) {
        logScriptFailure(
          `${job}: the pass for tenant ${tenantId} FAILED`,
          error
        );
        throw error;
      }
    },
    options
  );
}

/**
 * How a run ends: `partial`, and so with a failing exit code, when a shop failed
 * or `unfinished` names work that is left.
 */
export function tenantRunOutcome(
  failedTenants: TenantBatchFailure[],
  unfinished: string | false = false
): { status: "success" | "partial"; detail: string | undefined } {
  const problems = [
    failedTenants.length > 0 &&
      `The pass FAILED for ${failedTenants.length} tenant(s), the others were served: ${failedTenants.map(({ tenantId }) => tenantId).join(", ")}.`,
    unfinished
  ].filter((problem): problem is string => problem !== false);

  return {
    status: problems.length > 0 ? "partial" : "success",
    detail: problems.join(" ") || undefined
  };
}
