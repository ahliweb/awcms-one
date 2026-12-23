/**
 * A commerce flow behind an `Idempotency-Key` CLAIMS the key
 * (`application/idempotency-claim.ts`) and lets a lost race through.
 *
 * A plain lookup lets two identical requests that overlap both do the work, and
 * a staff handler that answers `IdempotencyRaceLostError` itself commits the
 * loser's work. Neither mistake shows in a test that sends the requests one
 * after the other, so a new flow is held to both rules here, by its source;
 * `integration/commerce-idempotency-race.integration.test.ts` shows what they
 * are for.
 */
import { Glob } from "bun";
import { describe, expect, test } from "bun:test";
import path from "node:path";

import { stripComments } from "../scripts/lib/source-text";

const ROOT = path.join(import.meta.dir, "..");
const COMMERCE = ["src/modules/commerce", "src/pages/api/v1/commerce"];

const CLAIM = "src/modules/commerce/application/idempotency-claim.ts";

/**
 * Looked up without a claim, each with the reason. Both ask the payment
 * provider while the route's transaction is open: a second request that waited
 * for the key would hold a connection for as long as the provider takes.
 */
const LOOKED_UP_ONLY = {
  "src/pages/api/v1/commerce/orders/[id]/payment-gateway/reconcile.ts":
    "It reads the provider's state and settles it under the order lock, so a second run changes nothing.",
  "src/pages/api/v1/commerce/returns/[id]/refunds/[refundId]/execute.ts":
    "The refund row is the guard: its id is the provider's own idempotency key, and a settled refund is reported, not repeated."
};

/** They take the storefront's own lock on the key, and look it up after that. */
const QUEUES_ITSELF = [
  "src/modules/commerce/application/customer-otp-verify-idempotency.ts",
  "src/modules/commerce/application/storefront-idempotency.ts"
];

/** The one place that may handle a lost race: outside the rolled-back transaction, by running the request again. */
const RACE_HANDLED = "src/pages/api/v1/commerce/storefront/orders/index.ts";

const sources = new Map<string, string>();
for (const directory of COMMERCE) {
  for (const file of new Glob(`${directory}/**/*.ts`).scanSync({ cwd: ROOT })) {
    sources.set(
      file,
      stripComments(await Bun.file(path.join(ROOT, file)).text())
    );
  }
}

/** The commerce files whose code (not comments) names `identifier`. */
const filesNaming = (identifier: string): string[] =>
  [...sources]
    .filter(([, code]) => new RegExp(`\\b${identifier}\\b`).test(code))
    .map(([file]) => file)
    .sort();

describe("an Idempotency-Key in commerce", () => {
  test("is claimed, never only looked up", () => {
    expect(filesNaming("claimIdempotencyKey").length).toBeGreaterThan(20);
    expect(filesNaming("findIdempotencyRecord")).toEqual(
      [CLAIM, ...Object.keys(LOOKED_UP_ONLY)].sort()
    );
  });

  test("is claimed in every file that stores an answer under it", () => {
    const claimed = filesNaming("claimIdempotencyKey");
    expect(
      filesNaming("saveIdempotencyRecord").filter(
        (file) => !claimed.includes(file)
      )
    ).toEqual([...QUEUES_ITSELF, ...Object.keys(LOOKED_UP_ONLY)].sort());
    for (const file of QUEUES_ITSELF) {
      expect(filesNaming("acquireCustomerAuthLock")).toContain(file);
    }
  });

  test("whose race was lost is not answered from inside the transaction", () => {
    expect(filesNaming("IdempotencyRaceLostError")).toEqual([RACE_HANDLED]);
  });
});
