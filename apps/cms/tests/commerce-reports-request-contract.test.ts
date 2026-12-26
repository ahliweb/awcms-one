/**
 * What the report and expense operations read, beside their contract (issue
 * #724): the request bodies of the expenses and their categories, and the
 * query strings. The answers are tested in
 * `integration/commerce-expenses-contract.integration.test.ts` and
 * `integration/commerce-reports-contract.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import {
  OUTSTANDING_BALANCES_DEFAULT_LIMIT,
  OUTSTANDING_BALANCES_MAX_LIMIT
} from "../src/modules/commerce/application/payment-allocation-directory";
import {
  EXPENSE_STATUSES,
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
  queryParameters,
  queryProblem,
  readRoutes,
  testRequestBodies,
  type RequestBodies
} from "./support/commerce-request-conformance";

const CATEGORIES = "/api/v1/commerce/expense-categories";
const EXPENSES = "/api/v1/commerce/expenses";
const REPORTS = "/api/v1/reports/commerce";
const ID = "11111111-1111-4111-8111-111111111111";
const KEY = crypto.randomUUID();

const EXPENSE = {
  categoryId: ID,
  amount: "125000.00",
  tenderType: "cash",
  occurredOn: "2026-10-03",
  description: "Beli kantong belanja"
};

type Operation = RequestBodies & {
  /** Texts: a value that is no text is refused, never read as "no text". */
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

describe("request bodies of the expense operations", () => {
  testRequestBodies(OPERATIONS);

  for (const { method, route, validate, accepted, texts } of OPERATIONS) {
    test(`${method} ${route}: a text of another type is refused, never read as none`, () => {
      const bodies = texts.flatMap((field) =>
        [5, ["x"], { x: 1 }, true].map((value) => ({
          ...accepted[0],
          [field]: value
        }))
      );
      expect(bodies.filter((body) => validate!(body).valid)).toEqual([]);
    });
  }
});

const params = (query: string) => new URLSearchParams(query);
const range = (query: string) =>
  validateSalesReportRange({
    from: params(query).get("from"),
    to: params(query).get("to")
  });

/** Query parameters that one function reads, beside what the contract says of them. */
type QueryParameters = {
  names: string[];
  routes: string[];
  /** Missing where the route reads the text itself; its side is then tested with the route. */
  read?: (name: string, text: string) => { valid: boolean };
  /** Texts that work, among them both ends of a range of numbers. */
  accepted: string[];
  refused: string[];
  /** Set where `accepted` holds every word that works. */
  isList?: true;
  /** The number that stands for a missing one. */
  absent?: number;
};

const NOW = new Date("2026-10-31T05:00:00Z");
const DAYS = {
  names: ["from", "to"],
  accepted: ["2026-10-03", "2026-10-31"],
  refused: ["2026-02-30", "2026-10-3", "03-10-2026", "yesterday"]
};
const listFilter = (name: string, text: string) =>
  parseExpenseListFilters(new URLSearchParams({ [name]: text }));

const QUERIES: QueryParameters[] = [
  {
    ...DAYS,
    routes: readRoutes(REPORTS).filter((route) =>
      queryParameters(route).some(({ name }) => name === "from")
    ),
    read: (name, text) => validateSalesReportRange({ [name]: text }, NOW)
  },
  {
    ...DAYS,
    routes: [`${EXPENSES}/export.csv`, `${EXPENSES}/summary`],
    read: (name, text) =>
      parseExpenseReportRange(
        new URLSearchParams({
          from: "2026-10-03",
          to: "2026-10-31",
          [name]: text
        })
      )
  },
  { ...DAYS, routes: [EXPENSES], read: listFilter },
  {
    names: ["status"],
    routes: [EXPENSES],
    read: listFilter,
    accepted: [...EXPENSE_STATUSES],
    refused: ["paid", "Draft"],
    isList: true
  },
  {
    names: ["categoryId", "registerSessionId"],
    routes: [EXPENSES],
    read: listFilter,
    accepted: [ID],
    refused: ["x", "42", `${ID}0`]
  },
  {
    names: ["limit"],
    routes: [`${REPORTS}/sales-by-product`],
    read: (_, text) => validateSalesByProductLimit(text),
    accepted: ["1", "200"],
    refused: ["0", "201", "-1", "ten"],
    absent: 20
  },
  {
    names: ["months"],
    routes: [`${REPORTS}/retention`, `${REPORTS}/retention.csv`],
    read: (_, months) => validateRetentionRange({ months }),
    accepted: ["1", "36"],
    refused: ["0", "37", "-1", "a year", "100"],
    absent: 12
  },
  {
    names: ["limit"],
    routes: [`${REPORTS}/outstanding-balances`],
    accepted: ["1", String(OUTSTANDING_BALANCES_MAX_LIMIT)],
    refused: ["0", String(OUTSTANDING_BALANCES_MAX_LIMIT + 1)],
    absent: OUTSTANDING_BALANCES_DEFAULT_LIMIT
  },
  {
    names: ["channel"],
    routes: [`${REPORTS}/outstanding-balances`],
    accepted: ["storefront", "pos"],
    refused: ["counter"],
    isList: true
  }
];

describe("query parameters of the reports and the expense list", () => {
  const compared = QUERIES.flatMap((query) =>
    query.routes.flatMap((route) =>
      query.names.map((name) => ({ query, route, name }))
    )
  );
  const offered = readRoutes(REPORTS, EXPENSES, CATEGORIES).flatMap((route) =>
    queryParameters(route).map((parameter) => ({ route, parameter }))
  );
  const stated = (route: string, name: string) =>
    offered.find((one) => one.route === route && one.parameter.name === name)
      ?.parameter;

  test("every parameter on offer is compared, except two that take any text", () => {
    const key = (route: string, name: string) => `${route} ${name}`;
    expect(
      offered.map(({ route, parameter }) => key(route, parameter.name)).sort()
    ).toEqual(
      [
        ...compared.map(({ route, name }) => key(route, name)),
        `${CATEGORIES} includeInactive`,
        `${EXPENSES} cursor`
      ].sort()
    );
  });

  test("the contract takes and refuses the same texts as the reader", () => {
    const wrong = compared.flatMap(({ query, route, name }) =>
      [...query.accepted, ...query.refused].flatMap((text) => {
        const works = query.accepted.includes(text);
        const parameter = stated(route, name);
        const sides = {
          reader: query.read?.(name, text).valid ?? works,
          contract: !!parameter && queryProblem(parameter, text) === null
        };
        return Object.entries(sides)
          .filter(([, valid]) => valid !== works)
          .map(([side]) => `${side}: ${route}?${name}=${text}`);
      })
    );
    expect(wrong).toEqual([]);
  });

  test("the contract names the same words and the same default numbers", () => {
    expect(
      compared.map(({ route, name }) => ({
        route,
        name,
        words: stated(route, name)?.schema.enum,
        absent: stated(route, name)?.schema.default
      }))
    ).toEqual(
      compared.map(({ query, route, name }) => ({
        route,
        name,
        words: query.isList && query.accepted,
        absent: query.absent
      }))
    );
  });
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

  test("the product list holds 20 rows and retention 12 months by default", () => {
    expect(validateSalesByProductLimit(null)).toEqual({
      valid: true,
      value: 20
    });
    expect(validateRetentionRange({ months: null })).toEqual({
      valid: true,
      value: { months: 12 }
    });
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

  test("the expense list needs no filter, and refuses a range that ends before it starts", () => {
    expect(
      parseExpenseListFilters(params("from=2026-10-31&to=2026-10-01")).valid
    ).toBe(false);
    expect(parseExpenseListFilters(params("")).valid).toBe(true);
    // No bound on the span of the list.
    expect(
      parseExpenseListFilters(params("from=2020-01-01&to=2026-12-31")).valid
    ).toBe(true);
  });
});
