/**
 * commerce-private-media-relocate.ts - `bun run commerce:private-media:relocate`.
 * Moves receipts and protected downloads that were stored in the public media
 * bucket to the private one; `private-media-relocation.ts` says how.
 *
 *   bun run commerce:private-media:relocate             # read and compare only
 *   bun run commerce:private-media:relocate --commit    # move them
 *
 * Run by an operator after the upgrade to AWCMS v11, never on a timer, and as
 * `awcms_app`: `awcms_worker` may not change the bucket of a record. It can be
 * stopped and run again. Exit code 1 while a file is not where it belongs.
 */
import { parseArgs } from "node:util";

import { getDatabaseClient } from "../src/lib/database/client";
import { fetchRetentionTenants } from "../src/lib/jobs/batching";
import { logScriptFailure } from "../src/lib/logging/error-log";
import {
  relocatePrivateMediaForTenant,
  type RelocationStorage
} from "../src/modules/media-library/application/private-media-relocation";
import { buildPrivateReconcileStorage } from "../src/modules/media-library/application/private-reconcile-storage";
import { resolveNewsMediaR2Config } from "../src/modules/media-library/domain/media-r2-config";
import {
  createNewsMediaR2Client,
  type NewsMediaR2ClientConfig
} from "../src/modules/media-library/infrastructure/media-r2-client";
import { createMediaObjectWriter } from "../src/modules/media-library/infrastructure/media-r2-writer";

const LABEL = "commerce:private-media:relocate";

/** For one read or write of a whole file. The storage client's own limit is 10 seconds. */
const FILE_TIMEOUT_MS = 120_000;

export function buildRelocationStorage(
  env: NodeJS.ProcessEnv = process.env,
  createClient: typeof createNewsMediaR2Client = createNewsMediaR2Client,
  createWriter: typeof createMediaObjectWriter = createMediaObjectWriter
): RelocationStorage {
  const withFileLimit = (config: NewsMediaR2ClientConfig) => ({
    ...config,
    timeoutMs: FILE_TIMEOUT_MS
  });
  // The writer opens the bucket that was accepted as private, with its key pair.
  let writePrivate: RelocationStorage["writePrivate"] | undefined;
  const { storage, reason } = buildPrivateReconcileStorage(env, (config) => {
    writePrivate = createWriter(withFileLimit(config));
    return createClient(withFileLimit(config));
  });
  if (!storage || !writePrivate) {
    throw new Error(`Private media storage is not usable: ${reason}`);
  }
  return {
    publicClient: createClient(withFileLimit(resolveNewsMediaR2Config(env))),
    privateStorage: storage,
    writePrivate
  };
}

export async function main(
  buildStorage: () => RelocationStorage = buildRelocationStorage
): Promise<void> {
  const sql = getDatabaseClient();

  try {
    const { values } = parseArgs({
      options: { commit: { type: "boolean", default: false } }
    });
    const storage = buildStorage();

    const correlationId = crypto.randomUUID();
    const total = {
      moved: 0,
      discarded: 0,
      missing: 0,
      mismatched: 0,
      failed: 0
    };

    for (const { id } of await fetchRetentionTenants(sql)) {
      const results = await relocatePrivateMediaForTenant(sql, id, storage, {
        commit: values.commit,
        correlationId
      });
      for (const { mediaObjectId, outcome, detail } of results) {
        total[outcome] += 1;
        if (outcome !== "moved" && outcome !== "discarded") {
          console.log(
            `tenant=${id} object=${mediaObjectId} ${outcome} ${detail ?? ""}`.trimEnd()
          );
        }
      }
    }

    const counts = Object.entries(total).map(([name, n]) => `${name}=${n}`);
    console.log(
      `${LABEL} ${values.commit ? "complete" : "report"} - ` +
        `correlationId=${correlationId} ${counts.join(" ")}`
    );
    if (!values.commit && total.moved + total.discarded > 0) {
      console.log("Nothing was changed. Run it again with --commit.");
    }
    if (total.missing + total.mismatched + total.failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    logScriptFailure(`${LABEL} FAILED`, error);
  } finally {
    await sql.close({ timeout: 1 });
  }
  // The time limits end the wait, not the request. One that the storage never
  // answers would keep this process alive for another six minutes.
  process.exit();
}

if (import.meta.main) {
  await main();
}
