/**
 * What the report and expense operations read, beside their contract (issue
 * #724): the request bodies of the expenses and their categories, and the
 * query strings that are refused. The answers are tested in
 * `integration/commerce-expenses-contract.integration.test.ts` and
 * `integration/commerce-reports-contract.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import {
  parseExpenseListFilters,
  parseExpenseReportRange,
  validateAttachReceiptInput,
  validateCreateExpenseCategoryInput,
  validateCreateExpenseInput,
  validateExpenseDecisionInput,
  validateReverseExpenseInput,
  validateUpdateExpenseCategoryInput,
  validateUpdateExpenseInput
} from "../src/modules/commerce/domain/expense";
import { validateRetentionRange } from "../src/modules/commerce/domain/retention";
import {
  validateSalesByProductLimit,
  validateSalesReportRange
} from "../src/modules/commerce/domain/sales-report-query";
import {
  requestFields,
  requestProblem
} from "./support/commerce-request-conformance";

const CATEGORIES = "/api/v1/commerce/expense-categories";
const EXPENSES = "/api/v1/commerce/expenses";
const ID = "11111111-1111-4111-8111-111111111111";
const KEY = crypto.randomUUID();

const EXPENSE = {
  categoryId: ID,
  amount: "125000.00",
  tenderType: "cash",
  occurredOn: "2026-10-03",
  description: "Beli kantong belanja"
};

type Operation = {
  method: string;
  route: string;
  validate: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, or a value is wrong. */
  refused: Record<string, unknown>[];
  /** Optional texts: a value that is no text is refused, never read as "no text". */
  texts: string[];
};

const OPERATIONS: Operation[] = [
  {
    method: "POST",
    route: CATEGORIES,
    validate: validateCreateExpenseCategoryInput,
    accepted: [{ code: "OPS-1", name: "Perlengkapan toko" }],
    refused: [
      {},
      { code: "OPS-1" },
      { name: "Perlengkapan toko" },
      { code: "", name: "Perlengkapan toko" },
      { code: "OPS-1", name: "" },
      { code: 5, name: "Perlengkapan toko" }
    ],
    texts: ["code", "name"]
  },
  {
    method: "PATCH",
    route: `${CATEGORIES}/{id}`,
    validate: validateUpdateExpenseCategoryInput,
    accepted: [{ name: "Perlengkapan" }, { active: false }],
    refused: [{}, { name: "" }, { name: null }, { active: "false" }],
    texts: ["name"]
  },
  {
    method: "POST",
    route: EXPENSES,
    validate: (body) => validateCreateExpenseInput(body, KEY),
    accepted: [
      EXPENSE,
      { ...EXPENSE, payeeName: "Toko Contoh", registerSessionId: ID },
      { ...EXPENSE, payeeName: null, registerSessionId: null }
    ],
    refused: [
      {},
      { ...EXPENSE, categoryId: undefined },
      { ...EXPENSE, amount: 125000 },
      { ...EXPENSE, tenderType: "card" },
      { ...EXPENSE, description: "" },
      { ...EXPENSE, payeeName: 5 }
    ],
    texts: ["description", "payeeName"]
  },
  {
    method: "PATCH",
    route: `${EXPENSES}/{id}`,
    validate: validateUpdateExpenseInput,
    accepted: [
      { categoryId: ID, amount: "5000" },
      { tenderType: "manual_qris", occurredOn: "2026-10-03" },
      { description: "Diperbaiki", payeeName: "Toko Contoh" },
      { payeeName: null, registerSessionId: null },
      { registerSessionId: ID }
    ],
    refused: [{}, { amount: 5000 }, { description: null }, { payeeName: [] }],
    texts: ["description", "payeeName"]
  },
  {
    method: "POST",
    route: `${EXPENSES}/{id}/decision`,
    validate: (body) => validateExpenseDecisionInput(body, KEY),
    accepted: [
      { decision: "approve" },
      { decision: "approve", note: null },
      { decision: "reject", note: "Bukti tidak sesuai" }
    ],
    refused: [{}, { decision: "maybe" }, { decision: "approve", note: 5 }],
    texts: ["note"]
  },
  {
    method: "POST",
    route: `${EXPENSES}/{id}/reverse`,
    validate: (body) => validateReverseExpenseInput(body, KEY),
    accepted: [{ reason: "Dicatat dua kali" }],
    refused: [{}, { reason: "" }, { reason: 5 }],
    texts: ["reason"]
  },
  {
    method: "POST",
    route: `${EXPENSES}/{id}/receipt`,
    validate: validateAttachReceiptInput,
    accepted: [{ mediaObjectId: ID }],
    refused: [{}, { mediaObjectId: "bukti.jpg" }],
    texts: []
  }
];

/** What the server receives: JSON drops the keys that are undefined. */
const sent = (body: unknown): unknown => JSON.parse(JSON.stringify(body));

describe("request bodies of the expense operations", () => {
  for (const operation of OPERATIONS) {
    const name = `${operation.method} ${operation.route}`;

    test(`${name}: a body that works follows the contract`, () => {
      for (const body of operation.accepted) {
        expect({ body, valid: operation.validate(sent(body)).valid }).toEqual({
          body,
          valid: true
        });
        expect(
          requestProblem(operation.method, operation.route, sent(body))
        ).toBeNull();
      }
    });

    test(`${name}: a body that never works is not offered`, () => {
      for (const body of operation.refused) {
        expect({ body, valid: operation.validate(sent(body)).valid }).toEqual({
          body,
          valid: false
        });
        expect({
          body,
          problem: requestProblem(operation.method, operation.route, sent(body))
        }).not.toEqual({ body, problem: null });
      }
    });

    test(`${name}: the contract offers the fields that are read`, () => {
      const used = new Set(operation.accepted.flatMap(Object.keys));
      expect(requestFields(operation.method, operation.route).sort()).toEqual(
        [...used].sort()
      );
    });

    test(`${name}: a text of another type is refused, never read as none`, () => {
      for (const field of operation.texts) {
        for (const value of [5, ["x"], { x: 1 }, true]) {
          const body = { ...operation.accepted[0], [field]: value };
          expect({ body, valid: operation.validate(body).valid }).toEqual({
            body,
            valid: false
          });
        }
      }
    });
  }
});

const params = (query: string) => new URLSearchParams(query);
const range = (query: string) =>
  validateSalesReportRange({
    from: params(query).get("from"),
    to: params(query).get("to")
  });

describe("query strings of the reports and the expense list", () => {
  test("a sales or operational range may be left out, in part or whole", () => {
    const now = new Date("2026-10-31T05:00:00Z");
    // `to` is today, `from` is 29 days before `to`.
    expect(validateSalesReportRange({}, now)).toEqual({
      valid: true,
      value: { from: "2026-10-02", to: "2026-10-31" }
    });
    expect(validateSalesReportRange({ to: "2026-03-30" }, now)).toEqual({
      valid: true,
      value: { from: "2026-03-01", to: "2026-03-30" }
    });
    expect(validateSalesReportRange({ from: "2026-10-30" }, now)).toEqual({
      valid: true,
      value: { from: "2026-10-30", to: "2026-10-31" }
    });
    // A `from` after today, without `to`, is a range that ends before it starts.
    expect(validateSalesReportRange({ from: "2026-11-01" }, now).valid).toBe(
      false
    );
  });

  test("a sales or operational range that is refused", () => {
    for (const query of [
      "from=2026-02-30",
      "to=yesterday",
      "from=2026-10-31&to=2026-10-01",
      "from=2025-01-01&to=2026-01-02"
    ]) {
      expect({ query, valid: range(query).valid }).toEqual({
        query,
        valid: false
      });
    }
    expect(range("from=2025-01-01&to=2026-01-01").valid).toBe(true);
  });

  test("the product list holds 1 to 200 rows, 20 by default", () => {
    expect(validateSalesByProductLimit(null)).toEqual({
      valid: true,
      value: 20
    });
    for (const limit of ["1", "200"]) {
      expect(validateSalesByProductLimit(limit).valid).toBe(true);
    }
    for (const limit of ["0", "201", "-1", "ten"]) {
      expect(validateSalesByProductLimit(limit).valid).toBe(false);
    }
  });

  test("retention covers 1 to 36 months, 12 by default", () => {
    expect(validateRetentionRange({ months: null })).toEqual({
      valid: true,
      value: { months: 12 }
    });
    for (const months of ["1", "36"]) {
      expect(validateRetentionRange({ months }).valid).toBe(true);
    }
    for (const months of ["0", "37", "-1", "a year", "100"]) {
      expect(validateRetentionRange({ months }).valid).toBe(false);
    }
  });

  test("the expense summary and export need both days", () => {
    for (const query of [
      "",
      "from=2026-10-01",
      "to=2026-10-31",
      "from=2026-02-30&to=2026-10-31",
      "from=2026-10-31&to=2026-10-01",
      "from=2025-01-01&to=2026-01-02"
    ]) {
      expect({
        query,
        valid: parseExpenseReportRange(params(query)).valid
      }).toEqual({ query, valid: false });
    }
    expect(
      parseExpenseReportRange(params("from=2025-01-01&to=2026-01-01")).valid
    ).toBe(true);
  });

  test("the expense list refuses a wrong filter and takes none", () => {
    for (const query of [
      "status=paid",
      "categoryId=x",
      "registerSessionId=x",
      "from=2026-02-30",
      "from=2026-10-31&to=2026-10-01"
    ]) {
      expect({
        query,
        valid: parseExpenseListFilters(params(query)).valid
      }).toEqual({ query, valid: false });
    }
    expect(parseExpenseListFilters(params("")).valid).toBe(true);
    // No bound on the span of the list.
    expect(
      parseExpenseListFilters(params("from=2020-01-01&to=2026-12-31")).valid
    ).toBe(true);
  });
});
