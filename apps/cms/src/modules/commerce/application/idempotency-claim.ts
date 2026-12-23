/**
 * Claiming an `Idempotency-Key` before the work it protects.
 *
 * Reading the key from the shared store first and storing the result last is
 * enough for a retry that comes later. It is not enough for a retry that
 * OVERLAPS its first attempt (a client that stopped waiting and sent it again,
 * two tabs that share one cart): both read, both find nothing, and both do the
 * work. The store's unique index names one winner, but only after the loser has
 * written its expense, its receipt e-mail or its counter sale.
 *
 * `claimIdempotencyKey` makes the second request wait before it reads. It takes
 * a transaction-scoped advisory lock on the key, so a request that had to wait
 * finds what the first one committed and answers as any later repeat does. The
 * lock ends with the transaction: a first attempt that failed leaves the key
 * free.
 *
 * ## A lost race is still possible, and no staff route answers it
 *
 * A writer that does not queue here (a process of the previous release during a
 * rolling update) can still store its result first, and `saveIdempotencyRecord`
 * then throws `IdempotencyRaceLostError`. Let it through: `withTenant` rolls the
 * transaction back and answers with the winner's record. A handler that catches
 * it and RETURNS an answer commits the loser's work.
 */
import {
  findIdempotencyRecord,
  type IdempotencyActor,
  type IdempotencyRecord
} from "../../_shared/idempotency";

/**
 * The answer stored under `idempotencyKey`, or `null`: the key then belongs to
 * the caller until its transaction ends.
 */
export async function claimIdempotencyKey(
  tx: Bun.SQL,
  tenantId: string,
  requestScope: string,
  idempotencyKey: string,
  actor: IdempotencyActor
): Promise<IdempotencyRecord | null> {
  // The actor is part of the lock because it is part of the store's unique key:
  // two people who present one key own two records and need not queue.
  await tx`
    SELECT pg_advisory_xact_lock(hashtextextended(${`idem:${tenantId}:${requestScope}:${actor}:${idempotencyKey}`}, 0))
  `;
  // A second statement on purpose: it reads with a snapshot taken after the wait.
  return findIdempotencyRecord(
    tx,
    tenantId,
    requestScope,
    idempotencyKey,
    actor
  );
}
