/**
 * Issue #567 — what one last look at the provider decides for a gateway
 * session past its own `expires_at`. Pure: no database, no provider.
 *
 * The integration half is "K1", "R3", "R4" and "R5" of
 * `tests/integration/commerce-payment-unknown-outcomes.integration.test.ts`.
 * What is checked here is the decision table itself, so a future edit has to
 * say which outcome it means to change — in particular that an unanswered
 * probe can never become `expire_session_and_order`, which is the whole of
 * ADR-0059 D2's "unknown is settled by reconciliation or by a human".
 */
import { describe, expect, test } from "bun:test";

import {
  decideExpiry,
  type ExpiryDecision,
  type ExpiryProbe
} from "../src/modules/commerce/domain/payment-expiry-decision";
import type { PaymentGatewayStatus } from "../src/modules/commerce/domain/payment-gateway-provider";

/** Every `PaymentGatewayStatus`, so a new one added upstream fails this file. */
const EVERY_STATUS: PaymentGatewayStatus[] = [
  "pending",
  "paid",
  "expired",
  "failed",
  "refunded"
];

const EXPECTED: Readonly<Record<PaymentGatewayStatus, ExpiryDecision>> = {
  paid: { kind: "apply", status: "paid" },
  failed: { kind: "apply", status: "failed" },
  refunded: { kind: "apply", status: "refunded" },
  pending: { kind: "expire_session_and_order" },
  expired: { kind: "expire_session_and_order" }
};

describe("the last look before a gateway session is expired (Issue #567)", () => {
  test("every provider status the port can report has a decision", () => {
    for (const status of EVERY_STATUS) {
      expect({
        status,
        decision: decideExpiry({ kind: "answered", status })
      }).toEqual({ status, decision: EXPECTED[status] });
    }
  });

  test("a terminal provider fact is applied through the normal path, never expired away", () => {
    for (const status of ["paid", "failed", "refunded"] as const) {
      expect(decideExpiry({ kind: "answered", status })).toEqual({
        kind: "apply",
        status
      });
    }
  });

  test("only a provider that CONFIRMS no payment expires the order as well", () => {
    expect(decideExpiry({ kind: "answered", status: "pending" })).toEqual({
      kind: "expire_session_and_order"
    });
    expect(decideExpiry({ kind: "answered", status: "expired" })).toEqual({
      kind: "expire_session_and_order"
    });
  });

  test("an unanswered probe expires the session and NEVER the order (ADR-0059 D2)", () => {
    const decision = decideExpiry({ kind: "unreachable" });
    expect(decision).toEqual({ kind: "expire_session_only" });
    // Stated as its own assertion because this is the decision that was made,
    // not a consequence of the rank: a timeout must not read as "expired".
    expect(decision.kind).not.toBe("expire_session_and_order");
  });

  test("an unanswered probe is never an `apply`, so no money is claimed on a question nobody answered", () => {
    expect(decideExpiry({ kind: "unreachable" }).kind).not.toBe("apply");
  });

  test("the decision is a total function of the probe, with no hidden state", () => {
    const probes: ExpiryProbe[] = [
      { kind: "unreachable" },
      ...EVERY_STATUS.map((status): ExpiryProbe => ({
        kind: "answered",
        status
      }))
    ];
    for (const probe of probes) {
      expect(decideExpiry(probe)).toEqual(decideExpiry(probe));
    }
  });
});
