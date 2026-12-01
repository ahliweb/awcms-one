/**
 * Issue #568 — the forward-only rule for a gateway session's status, as a pure
 * table. No database, no provider: the whole point of
 * `domain/payment-session-status.ts` is that the rule can be read and checked
 * without either.
 *
 * The integration half of this issue lives in
 * `tests/integration/commerce-payment-unknown-outcomes.integration.test.ts`
 * (K2, K3) and `sql/1026`'s own trigger is exercised by
 * `tests/integration/commerce-gateway-deposit.integration.test.ts`. What is
 * checked here is the TABLE itself, cell by cell, so a future edit to the rank
 * has to state which transition it means to change.
 */
import { describe, expect, test } from "bun:test";

import {
  GATEWAY_SESSION_STATUSES,
  canMoveGatewaySessionStatus,
  gatewaySessionStatusesThatMayMoveTo,
  isGatewaySessionStatus,
  type GatewaySessionStatus
} from "../src/modules/commerce/domain/payment-session-status";

/**
 * The decision table of issue #568, written out rather than derived, so this
 * test fails on a rank change instead of agreeing with it. Rows are `from`,
 * and each lists every `to` that is ALLOWED.
 */
const ALLOWED: Readonly<Record<GatewaySessionStatus, GatewaySessionStatus[]>> =
  {
    created: ["created", "pending", "expired", "failed", "paid", "refunded"],
    pending: ["pending", "expired", "failed", "paid", "refunded"],
    expired: ["expired", "paid", "refunded"],
    failed: ["failed", "paid", "refunded"],
    paid: ["paid", "refunded"],
    refunded: ["refunded"]
  };

describe("gateway session status transitions (Issue #568)", () => {
  test("the vocabulary is exactly sql/926's own status CHECK", () => {
    expect([...GATEWAY_SESSION_STATUSES].sort()).toEqual([
      "created",
      "expired",
      "failed",
      "paid",
      "pending",
      "refunded"
    ]);
  });

  test("every from/to pair matches the decision table", () => {
    for (const from of GATEWAY_SESSION_STATUSES) {
      for (const to of GATEWAY_SESSION_STATUSES) {
        expect({
          from,
          to,
          allowed: canMoveGatewaySessionStatus(from, to)
        }).toEqual({ from, to, allowed: ALLOWED[from].includes(to) });
      }
    }
  });

  test("a settled session is never demoted: paid moves only to paid or refunded", () => {
    expect(canMoveGatewaySessionStatus("paid", "pending")).toBe(false);
    expect(canMoveGatewaySessionStatus("paid", "expired")).toBe(false);
    expect(canMoveGatewaySessionStatus("paid", "failed")).toBe(false);
    expect(canMoveGatewaySessionStatus("paid", "created")).toBe(false);
    expect(canMoveGatewaySessionStatus("paid", "refunded")).toBe(true);
  });

  test("the same status is always allowed, because the replay guard is keyed on the event, not the status", () => {
    // A redelivery under a NEW event key re-writes `paid` over `paid`
    // (`W2`/`W5` in the integration suite); a `last_checked_at` refresh does
    // the same. Refusing it would throw on a legitimate callback.
    for (const status of GATEWAY_SESSION_STATUSES) {
      expect(canMoveGatewaySessionStatus(status, status)).toBe(true);
    }
  });

  test("a late provider-paid fact is still recorded from either terminal non-payment", () => {
    // `W1` (a paid webhook after the session and order expired) and `W4` (the
    // first session reported paid after it had failed) both depend on this.
    expect(canMoveGatewaySessionStatus("expired", "paid")).toBe(true);
    expect(canMoveGatewaySessionStatus("failed", "paid")).toBe(true);
  });

  test("the two terminal non-payments are never rewritten as each other", () => {
    expect(canMoveGatewaySessionStatus("expired", "failed")).toBe(false);
    expect(canMoveGatewaySessionStatus("failed", "expired")).toBe(false);
  });

  test("a status outside the vocabulary is refused on either side, never guessed", () => {
    expect(isGatewaySessionStatus("unknown")).toBe(false);
    expect(isGatewaySessionStatus("paid")).toBe(true);
    expect(canMoveGatewaySessionStatus("pending", "unknown")).toBe(false);
    expect(canMoveGatewaySessionStatus("unknown", "paid")).toBe(false);
    // Not a prototype walk: `constructor` is not a status.
    expect(isGatewaySessionStatus("constructor")).toBe(false);
    expect(isGatewaySessionStatus("toString")).toBe(false);
  });

  test("the UPDATE predicate is the inverse of the table, and always admits the target itself", () => {
    for (const to of GATEWAY_SESSION_STATUSES) {
      const movableFrom = gatewaySessionStatusesThatMayMoveTo(to);
      expect(movableFrom).toContain(to);
      expect([...movableFrom].sort()).toEqual(
        [
          ...GATEWAY_SESSION_STATUSES.filter((from) =>
            ALLOWED[from].includes(to)
          )
        ].sort()
      );
    }
  });

  test("the predicate for 'pending' admits only 'created' and 'pending' — the regression this issue fixes", () => {
    expect([...gatewaySessionStatusesThatMayMoveTo("pending")].sort()).toEqual([
      "created",
      "pending"
    ]);
  });
});
