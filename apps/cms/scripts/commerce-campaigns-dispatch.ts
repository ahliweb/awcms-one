/**
 * commerce-campaigns-dispatch.ts — `bun run commerce:campaigns:dispatch`.
 *
 * Issue #114 (contract #106/ADR-0017 D9). Internal worker entrypoint for the
 * campaign dispatcher
 * (`src/modules/commerce/application/campaign-dispatch.ts`) — intended to
 * run on a schedule (cron/systemd timer/k8s CronJob), not exposed over
 * HTTP. Mirrors `scripts/commerce-whatsapp-dispatch.ts`: iterates every
 * `active` tenant and drains its due campaign backlog, looping per tenant
 * until a pass claims nothing.
 */
import { installExtensionPointSource } from "../src/modules/_shared/extension-point-source";
import { listModules } from "../src/modules";
import { getWorkerDatabaseClient } from "../src/lib/database/client";
import { logScriptFailure } from "../src/lib/logging/error-log";
import {
  emailRecipientRingPreflightRefusal,
  installEmailRecipientRingFromEnv
} from "../src/modules/email/domain/email-recipient-ring-env";
import { dispatchCampaignQueue } from "../src/modules/commerce/application/campaign-dispatch";
import {
  iterateTenantsForJob,
  NO_FURTHER_PASS
} from "./lib/commerce-tenant-loop";

// Composition root (ADR-0164): the campaign fan-out renders the
// `derived.commerce_campaign` e-mail and enqueues the `commerce.campaign`
// WhatsApp template, both declared in the commerce descriptor, so this process
// installs the descriptor source itself. awcms-one: this root is not in
// upstream's COMPOSITION_ROOTS list, so
// `tests/commerce-campaigns-dispatch-composition-root.test.ts` pins it.
installExtensionPointSource(listModules);
// The campaign e-mail hashes its recipient under the keyed ring (ADR-0179), so
// this process installs it; without a ring the enqueue fails closed.
installEmailRecipientRingFromEnv();

const MAX_PASSES_PER_TENANT = 10;

async function main() {
  // With e-mail on and no usable ring no campaign e-mail can be queued: refuse
  // before any statement, so no recipient page is consumed.
  const refusal = emailRecipientRingPreflightRefusal(
    "commerce:campaigns:dispatch"
  );

  if (refusal !== null) {
    console.error(refusal);
    process.exitCode = 1;
    return;
  }

  const sql = getWorkerDatabaseClient();
  const correlationId = crypto.randomUUID();

  try {
    let totalClaimed = 0;
    let totalSent = 0;
    let totalEnqueued = 0;
    let totalSkipped = 0;
    let totalCancelled = 0;
    let totalDeferred = 0;

    const { tenants, failedTenants } = await iterateTenantsForJob(
      sql,
      "commerce:campaigns:dispatch",
      async (tenantId) => {
        const result = await dispatchCampaignQueue(sql, tenantId, {
          correlationId
        });

        totalClaimed += result.claimed;
        totalSent += result.sent;
        totalEnqueued += result.recipientsEnqueued;
        totalSkipped += result.recipientsSkipped;
        totalCancelled += result.cancelledMidFlight;
        totalDeferred += result.segmentPagesDeferred;

        // A refused segment page (Issue #362) is retried on the NEXT run, not
        // by re-claiming the same campaign nine more times in this one.
        return result.segmentPagesDeferred > 0
          ? NO_FURTHER_PASS
          : { count: result.claimed };
      },
      { maxPasses: MAX_PASSES_PER_TENANT }
    );

    console.log(
      `commerce:campaigns:dispatch complete — correlationId=${correlationId} ` +
        `tenants=${tenants.length} claimed=${totalClaimed} sent=${totalSent} ` +
        `recipientsEnqueued=${totalEnqueued} recipientsSkipped=${totalSkipped} ` +
        `cancelledMidFlight=${totalCancelled} segmentPagesDeferred=${totalDeferred} ` +
        `failedTenants=${failedTenants.length}`
    );
  } catch (error) {
    logScriptFailure("commerce:campaigns:dispatch FAILED", error);
  } finally {
    await sql.close({ timeout: 1 });
  }
}

if (import.meta.main) {
  await main();
}
