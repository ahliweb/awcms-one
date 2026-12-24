/**
 * The request bodies of the store's loyalty points, stored value and customer
 * operations: the contract beside the validator that reads them (issue #724). A
 * client that follows the contract can send every body that works, is told what
 * a body must hold, and is offered no field that is always refused.
 *
 * Bodies only. Whether an account or a customer exists is checked further on, in
 * the handlers that
 * `integration/commerce-customer-value-contract.integration.test.ts` calls. The
 * customer change and the loyalty reconcile read their bodies inside the route,
 * so their server side is tested there too.
 */
import { describe, expect, test } from "bun:test";

import { normaliseSubjectReason } from "../src/modules/commerce/domain/customer-subject-policy";
import { validateRedemptionSettingsInput } from "../src/modules/commerce/domain/loyalty-redemption";
import {
  validateAdjustInput,
  validateCreateLoyaltyProgram,
  validateLoyaltyProgramPatch,
  validateRedeemInput
} from "../src/modules/commerce/domain/loyalty-validation";
import {
  validateAdjustAccountInput,
  validateChangeStatusInput,
  validateIssueAccountInput,
  validateLoadAccountInput,
  validateReconcileInput,
  validateUpsertProgramInput
} from "../src/modules/commerce/domain/stored-value";
import {
  requestFields,
  requestProblem
} from "./support/commerce-request-conformance";

const BASE = "/api/v1/commerce";
const ID = "11111111-1111-4111-8111-111111111111";
const KEY = "key-0001";
const NOW = new Date("2026-12-01T00:00:00.000Z");
const PROGRAM = {
  name: "Poin Kopi",
  earnUnitAmount: "10000.00",
  earnPointsPerUnit: 1
};

type Operation = {
  method: string;
  route: string;
  /** Missing where the route reads the body itself. */
  validate?: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, or a value is wrong. */
  refused: Record<string, unknown>[];
};

/** Each field alone: every change of one field works. */
const each = (changes: Record<string, unknown>): Record<string, unknown>[] =>
  Object.entries(changes).map(([name, value]) => ({ [name]: value }));

const OPERATIONS: Operation[] = [
  {
    method: "post",
    route: `${BASE}/loyalty/accounts/{customerId}/adjust`,
    validate: validateAdjustInput,
    accepted: [
      { points: 10, reason: "Koreksi poin" },
      { points: -10, reason: "Koreksi poin" }
    ],
    refused: [
      { points: 10 },
      { reason: "Koreksi poin" },
      { points: "10", reason: "Koreksi poin" },
      { points: 10, reason: "" },
      { points: 10, reason: null },
      { points: 1_000_000_000_001, reason: "Koreksi poin" },
      { points: -1_000_000_000_001, reason: "Koreksi poin" }
    ]
  },
  {
    method: "post",
    route: `${BASE}/loyalty/accounts/{customerId}/redeem`,
    validate: validateRedeemInput,
    accepted: [
      { points: 10, reason: "Tukar di kasir" },
      { points: 10, reason: null },
      { points: 10, reason: "" }
    ],
    refused: [
      {},
      { points: 0 },
      { points: "10" },
      { points: 10, reason: 5 },
      { points: 1_000_000_000_001 }
    ]
  },
  {
    method: "post",
    route: `${BASE}/loyalty/programs`,
    validate: validateCreateLoyaltyProgram,
    accepted: [
      {
        ...PROGRAM,
        minOrderAmount: "0.00",
        maxPointsPerOrder: 100,
        expiryDays: 365,
        notes: "Berlaku di semua toko",
        eligibilitySegmentId: ID,
        eligibilitySegmentVersion: 1
      },
      {
        ...PROGRAM,
        maxPointsPerOrder: null,
        expiryDays: null,
        notes: null,
        eligibilitySegmentId: null,
        eligibilitySegmentVersion: null
      }
    ],
    refused: [
      { earnUnitAmount: "10000.00", earnPointsPerUnit: 1 },
      { ...PROGRAM, name: "" },
      { ...PROGRAM, earnUnitAmount: 10000 },
      { ...PROGRAM, earnPointsPerUnit: 0 },
      { ...PROGRAM, minOrderAmount: null },
      { ...PROGRAM, maxPointsPerOrder: 1_000_000_000_001 },
      { ...PROGRAM, expiryDays: 3651 },
      { ...PROGRAM, eligibilitySegmentVersion: 1_000_001 }
    ]
  },
  {
    method: "patch",
    route: `${BASE}/loyalty/programs/{id}`,
    validate: validateLoyaltyProgramPatch,
    accepted: each({
      name: "Poin Kopi Baru",
      earnUnitAmount: "20000.00",
      earnPointsPerUnit: 2,
      minOrderAmount: "50000.00",
      maxPointsPerOrder: null,
      expiryDays: null,
      notes: null,
      eligibilitySegmentId: null,
      eligibilitySegmentVersion: null
    }),
    refused: [
      {},
      { name: "" },
      { earnPointsPerUnit: "2" },
      { minOrderAmount: null },
      { maxPointsPerOrder: 0 }
    ]
  },
  {
    method: "put",
    route: `${BASE}/loyalty/redemption-settings`,
    validate: validateRedemptionSettingsInput,
    accepted: [
      { rupiahPerPoint: 100, maxGoodsPercent: 50 },
      { rupiahPerPoint: 100, maxGoodsPercent: null }
    ],
    refused: [
      {},
      { rupiahPerPoint: "100" },
      { rupiahPerPoint: 100, maxGoodsPercent: 101 },
      { rupiahPerPoint: 100, unknownField: true }
    ]
  },
  {
    method: "post",
    route: `${BASE}/loyalty/reconcile`,
    accepted: [{}, { repair: true }],
    refused: [{ repair: "true" }, { repair: null }]
  },
  {
    method: "patch",
    route: `${BASE}/customers/{id}`,
    accepted: [{}, { level: 2 }, { status: "blocked" }],
    refused: [{ level: 5 }, { level: "2" }, { level: null }, { status: "gone" }]
  },
  {
    method: "put",
    route: `${BASE}/stored-value/programs/{kind}`,
    validate: validateUpsertProgramInput,
    accepted: [
      {
        enabled: true,
        allowRefundToAccount: true,
        expiryDays: 365,
        maxBalance: "1000000.00"
      },
      {
        enabled: false,
        allowRefundToAccount: false,
        expiryDays: null,
        maxBalance: null
      }
    ],
    refused: [
      { enabled: true },
      { allowRefundToAccount: true },
      { enabled: "true", allowRefundToAccount: true },
      { enabled: true, allowRefundToAccount: true, maxBalance: 1000000 }
    ]
  },
  {
    method: "post",
    route: `${BASE}/stored-value/accounts`,
    validate: (body) => validateIssueAccountInput(body, KEY, NOW),
    accepted: [
      {
        kind: "gift_card",
        amount: "100000.00",
        customerId: ID,
        expiresAt: "2027-06-01T00:00:00.000Z",
        reason: "Hadiah pembukaan toko"
      },
      {
        kind: "store_credit",
        amount: "100000.00",
        customerId: null,
        expiresAt: null,
        reason: null
      }
    ],
    refused: [
      { kind: "gift_card" },
      { amount: "100000.00" },
      { kind: "gift_card", amount: 100000 },
      { kind: "gift_card", amount: "100000.00", customerId: "bukan-uuid" }
    ]
  },
  {
    method: "post",
    route: `${BASE}/stored-value/accounts/{id}/load`,
    validate: (body) => validateLoadAccountInput(body, KEY),
    accepted: [
      { amount: "50000.00", reason: "Isi ulang" },
      { amount: "50000.00", reason: null }
    ],
    refused: [{}, { amount: 50000 }, { amount: "50000.00", reason: 5 }]
  },
  {
    method: "post",
    route: `${BASE}/stored-value/accounts/{id}/adjust`,
    validate: (body) => validateAdjustAccountInput(body, KEY),
    accepted: [{ amount: "-5000.00", reason: "Koreksi saldo" }],
    refused: [
      { amount: "5000.00" },
      { reason: "Koreksi saldo" },
      { amount: -5000, reason: "Koreksi saldo" },
      { amount: "5000.00", reason: "" },
      { amount: "5000.00", reason: null }
    ]
  },
  {
    method: "post",
    route: `${BASE}/stored-value/accounts/{id}/status`,
    validate: (body) => validateChangeStatusInput(body, KEY),
    accepted: [
      { action: "disable", reason: "Kartu hilang" },
      { action: "enable", reason: null },
      { action: "enable" }
    ],
    refused: [{}, { action: "expire" }, { action: "enable", reason: 5 }]
  },
  {
    method: "post",
    route: `${BASE}/stored-value/reconcile`,
    validate: validateReconcileInput,
    accepted: [{}, { repair: true }],
    refused: [{ repair: "true" }, { repair: null }]
  },
  {
    method: "post",
    route: `${BASE}/customers/{id}/subject-erasure`,
    validate: (body) => ({
      valid: normaliseSubjectReason((body as { reason?: unknown }).reason).ok
    }),
    accepted: [{}, { reason: "Permintaan pelanggan" }, { reason: null }],
    refused: [{ reason: 5 }]
  }
];

describe("the loyalty, stored value and customer request bodies: contract and validator", () => {
  for (const operation of OPERATIONS) {
    const { method, route, validate, accepted, refused } = operation;
    const name = `${method.toUpperCase()} ${route.slice(BASE.length)}`;
    // Read here and not in a test: the first call parses the whole contract.
    const offered = requestFields(method, route);
    const server = (body: unknown, otherwise: boolean): boolean =>
      validate ? validate(body).valid : otherwise;

    test(`${name}: a body that works is in the contract`, () => {
      expect(accepted.map((body) => server(body, true))).toEqual(
        accepted.map(() => true)
      );
      expect(
        accepted.map((body) => requestProblem(method, route, body))
      ).toEqual(accepted.map(() => null));
    });

    test(`${name}: every field on offer works`, () => {
      expect(offered).toEqual(
        [...new Set(accepted.flatMap((body) => Object.keys(body)))].sort()
      );
    });

    test(`${name}: a body that never works is refused by both`, () => {
      expect(
        refused.map((body) => ({
          validator: server(body, false),
          contract: requestProblem(method, route, body) === null
        }))
      ).toEqual(refused.map(() => ({ validator: false, contract: false })));
    });
  }
});
