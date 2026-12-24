/**
 * The answers of the expense operations beside their contract (issue #724).
 * One store is walked through every state an expense has (draft, waiting for
 * approval, posted, rejected, reversed, canceled), through the real handlers,
 * and each answer is held to the bundled OpenAPI document.
 *
 * Request bodies are compared with their validators in
 * `../commerce-reports-request-contract.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { APIRoute } from "astro";

import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import {
  bootstrapOwner,
  headers,
  seedPrincipal,
  type Principal
} from "./booking-route-fixtures";
import { csvExample } from "../support/commerce-csv-conformance";
import { requestProblem } from "../support/commerce-request-conformance";
import { assertResponseConforms } from "../support/contract-conformance";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import * as categories from "../../src/pages/api/v1/commerce/expense-categories/index";
import * as category from "../../src/pages/api/v1/commerce/expense-categories/[id]";
import * as expenses from "../../src/pages/api/v1/commerce/expenses/index";
import * as expense from "../../src/pages/api/v1/commerce/expenses/[id]/index";
import * as cancel from "../../src/pages/api/v1/commerce/expenses/[id]/cancel";
import * as decision from "../../src/pages/api/v1/commerce/expenses/[id]/decision";
import * as post from "../../src/pages/api/v1/commerce/expenses/[id]/post";
import * as receipt from "../../src/pages/api/v1/commerce/expenses/[id]/receipt";
import * as receiptUrl from "../../src/pages/api/v1/commerce/expenses/[id]/receipt-url";
import * as reverse from "../../src/pages/api/v1/commerce/expenses/[id]/reverse";
import * as exportCsv from "../../src/pages/api/v1/commerce/expenses/export.csv";
import * as summary from "../../src/pages/api/v1/commerce/expenses/summary";
import { POST as createRegister } from "../../src/pages/api/v1/commerce/registers/index";
import { POST as openSession } from "../../src/pages/api/v1/commerce/register-sessions/index";

const CATEGORIES = "/api/v1/commerce/expense-categories";
const EXPENSES = "/api/v1/commerce/expenses";
const MISSING = "00000000-0000-4000-8000-0000000000aa";
const TODAY = new Date().toISOString().slice(0, 10);
const RANGE = `?from=${TODAY}&to=${TODAY}`;

const OPERATIONS = {
  listCommerceExpenseCategories: ["GET", CATEGORIES, categories.GET],
  createCommerceExpenseCategory: ["POST", CATEGORIES, categories.POST],
  getCommerceExpenseCategory: ["GET", `${CATEGORIES}/{id}`, category.GET],
  updateCommerceExpenseCategory: [
    "PATCH",
    `${CATEGORIES}/{id}`,
    category.PATCH
  ],
  listCommerceExpenses: ["GET", EXPENSES, expenses.GET],
  createCommerceExpense: ["POST", EXPENSES, expenses.POST],
  getCommerceExpense: ["GET", `${EXPENSES}/{id}`, expense.GET],
  updateCommerceExpense: ["PATCH", `${EXPENSES}/{id}`, expense.PATCH],
  cancelCommerceExpense: ["POST", `${EXPENSES}/{id}/cancel`, cancel.POST],
  decideCommerceExpense: ["POST", `${EXPENSES}/{id}/decision`, decision.POST],
  postCommerceExpense: ["POST", `${EXPENSES}/{id}/post`, post.POST],
  attachCommerceExpenseReceipt: [
    "POST",
    `${EXPENSES}/{id}/receipt`,
    receipt.POST
  ],
  getCommerceExpenseReceiptUrl: [
    "GET",
    `${EXPENSES}/{id}/receipt-url`,
    receiptUrl.GET
  ],
  reverseCommerceExpense: ["POST", `${EXPENSES}/{id}/reverse`, reverse.POST],
  exportCommerceExpensesCsv: ["GET", `${EXPENSES}/export.csv`, exportCsv.GET],
  getCommerceExpenseSummary: ["GET", `${EXPENSES}/summary`, summary.GET]
} satisfies Record<string, [string, string, APIRoute]>;

type OperationId = keyof typeof OPERATIONS;

const R2_ENV = {
  NEWS_MEDIA_R2_ENABLED: "true",
  NEWS_MEDIA_R2_ACCOUNT_ID: "acct-test",
  NEWS_MEDIA_R2_ACCESS_KEY_ID: "key-test",
  NEWS_MEDIA_R2_SECRET_ACCESS_KEY: "secret-test",
  NEWS_MEDIA_R2_BUCKET: "bucket-test",
  NEWS_MEDIA_R2_PUBLIC_BASE_URL: "https://media.example.test",
  NEWS_MEDIA_R2_PRIVATE_BUCKET: "private-bucket-test",
  NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID: "private-key-test",
  NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY: "private-secret-test"
} as const;

let ready = false;
let owner: Principal;
let clerk: Principal;

const answered = new Set<OperationId>();
let mismatches: string[] = [];

type CallOptions = {
  who?: Principal;
  id?: string;
  query?: string;
  body?: unknown;
  /** `false` leaves the `Idempotency-Key` out. */
  keyed?: boolean;
  /** The status the handler answers; `200` when left out. */
  status?: number;
};

/** Calls the real handler and holds its answer to the contract. */
async function call(
  operationId: OperationId,
  options: CallOptions = {}
): Promise<any> {
  const [method, route, handler] = OPERATIONS[operationId];
  const status = options.status ?? 200;
  resetRateLimitForTests();
  if (options.body !== undefined && status < 300) {
    expect(requestProblem(method, route, options.body)).toBeNull();
  }
  const result = await invoke<any>(handler as APIRoute, {
    method,
    path: `${route.replace("{id}", options.id ?? "")}${options.query ?? ""}`,
    headers: headers(
      options.who ?? owner,
      options.keyed === false ? {} : { "idempotency-key": crypto.randomUUID() }
    ),
    ...(options.id ? { params: { id: options.id } } : {}),
    ...(options.body === undefined ? {} : { body: options.body })
  });
  expect({
    operationId,
    status: result.status,
    error: result.status === status ? undefined : result.body
  }).toEqual({ operationId, status, error: undefined });
  try {
    if (typeof result.body === "string") {
      const example = csvExample(route);
      expect(example?.split("\n")[0]).toBe(result.body.split("\n")[0]);
    } else {
      assertResponseConforms(method, route, {
        status: result.status,
        body: result.body
      });
    }
  } catch (error) {
    mismatches.push(`${operationId} ${status}: ${(error as Error).message}`);
  }
  if (status < 300) answered.add(operationId);
  return typeof result.body === "string" ? result.body : result.body.data;
}

/** Every mismatch of one test at once, not only the first. */
function expectNoMismatch(): void {
  const found = mismatches;
  mismatches = [];
  expect(found).toEqual([]);
}

async function configure(features: {
  expenses: boolean;
  register: boolean;
}): Promise<void> {
  resetRateLimitForTests();
  const result = await invoke(patchModuleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    headers: headers(owner),
    params: { moduleKey: "commerce" },
    body: {
      features: { pos: true, ...features },
      cashUp: { approvalThreshold: "500000.00" },
      expenses: { approvalThreshold: "50000.00" }
    }
  });
  expect(result.status).toBe(200);
}

async function seedMedia(uploader: string): Promise<string> {
  const id = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, mime_type, status, visibility,
       created_by_tenant_user_id)
    VALUES (${id}, ${owner.tenantId}, ${R2_ENV.NEWS_MEDIA_R2_PRIVATE_BUCKET},
      ${`news-media/${owner.tenantId}/2026/10/${id}.pdf`}, 'application/pdf',
      'verified', 'private', ${uploader})
  `;
  return id;
}

async function drawer(): Promise<string> {
  const register = await invoke<{ data: { id: string } }>(createRegister, {
    method: "POST",
    path: "/api/v1/commerce/registers",
    headers: headers(owner),
    body: { code: "KASIR-1", name: "Kasir depan" }
  });
  expect(register.status).toBe(201);
  const session = await invoke<{ data: { id: string } }>(openSession, {
    method: "POST",
    path: "/api/v1/commerce/register-sessions",
    headers: headers(owner, { "idempotency-key": crypto.randomUUID() }),
    body: { registerId: register.body.data.id, openingFloat: "500000.00" }
  });
  expect(session.status).toBe(201);
  return session.body.data.id;
}

const suite = integrationEnabled ? describe : describe.skip;

suite("the expense answers follow the contract (issue #724)", () => {
  const savedEnv: Record<string, string | undefined> = {};
  let categoryId: string;
  let sessionId: string;

  const fields = (over: Record<string, unknown> = {}) => ({
    categoryId,
    amount: "25000.00",
    tenderType: "cash",
    occurredOn: TODAY,
    description: "Beli kantong belanja",
    ...over
  });
  const draft = async (
    over: Record<string, unknown> = {},
    who: Principal = owner
  ) => call("createCommerceExpense", { who, body: fields(over), status: 201 });

  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
    if (!ready) return;
    for (const [name, value] of Object.entries(R2_ENV)) {
      savedEnv[name] = process.env[name];
      process.env[name] = value;
    }
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
    clerk = await seedPrincipal(owner.tenantId, "clerk", [
      "commerce.expenses.read",
      "commerce.expenses.create",
      "commerce.expenses.update",
      "commerce.expense_postings.create",
      "commerce.expense_receipts.create"
    ]);
  });

  afterAll(async () => {
    for (const [name, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await teardownHandlerDatabase();
  });

  test("a switched off feature answers 409 to every operation", async () => {
    if (!ready) return;
    for (const operationId of Object.keys(OPERATIONS) as OperationId[]) {
      const [method, route] = OPERATIONS[operationId];
      await call(operationId, {
        ...(route.includes("{id}") ? { id: MISSING } : {}),
        query: route.endsWith("summary") || route.endsWith(".csv") ? RANGE : "",
        ...(method === "GET"
          ? {}
          : {
              body:
                operationId === "updateCommerceExpenseCategory"
                  ? { name: "X" }
                  : {
                      code: "X",
                      name: "X",
                      decision: "approve",
                      reason: "x",
                      mediaObjectId: MISSING,
                      categoryId: MISSING,
                      amount: "1.00",
                      tenderType: "cash",
                      occurredOn: TODAY,
                      description: "x"
                    }
            }),
        status: 409
      });
    }
    expectNoMismatch();
  });

  test("categories: empty list, create, change, deactivate", async () => {
    if (!ready) return;
    await configure({ expenses: true, register: false });
    expect((await call("listCommerceExpenseCategories")).items).toEqual([]);

    const created = await call("createCommerceExpenseCategory", {
      body: { code: "OPS", name: "Perlengkapan toko" },
      status: 201
    });
    categoryId = created.id;
    await call("getCommerceExpenseCategory", { id: categoryId });
    const idle = await call("createCommerceExpenseCategory", {
      body: { code: "LAMA", name: "Tidak dipakai" },
      status: 201
    });
    const off = await call("updateCommerceExpenseCategory", {
      id: idle.id,
      body: { active: false }
    });
    expect(off.active).toBe(false);
    expect((await call("listCommerceExpenseCategories")).items).toHaveLength(2);
    expect(
      (
        await call("listCommerceExpenseCategories", {
          query: "?includeInactive=false"
        })
      ).items
    ).toHaveLength(1);

    await call("createCommerceExpenseCategory", {
      body: { code: "OPS", name: "Ganda" },
      status: 409
    });
    await call("createCommerceExpenseCategory", { body: {}, status: 400 });
    await call("createCommerceExpenseCategory", {
      body: { code: "BESAR", name: "x".repeat(2_000_000) },
      status: 413
    });
    await call("updateCommerceExpenseCategory", {
      id: categoryId,
      body: {},
      status: 400
    });
    await call("updateCommerceExpenseCategory", {
      id: categoryId,
      body: { name: "x".repeat(2_000_000) },
      status: 413
    });
    await call("updateCommerceExpenseCategory", {
      id: MISSING,
      body: { name: "Lain" },
      status: 404
    });
    await call("getCommerceExpenseCategory", { id: MISSING, status: 404 });
    await call("createCommerceExpense", {
      body: fields({ categoryId: idle.id }),
      status: 409
    });
    expectNoMismatch();
  });

  test("an expense: draft, change, post, reverse, cancel", async () => {
    if (!ready) return;
    expect((await call("listCommerceExpenses")).items).toEqual([]);

    const first = await draft();
    expect(first).toMatchObject({
      status: "draft",
      payeeName: null,
      registerSessionId: null,
      submittedAt: null,
      postedAt: null,
      hasReceipt: false
    });
    const changed = await call("updateCommerceExpense", {
      id: first.id,
      body: { payeeName: "Toko Contoh Sejahtera", amount: "30000.00" }
    });
    expect(changed.payeeName).toBe("Toko Contoh Sejahtera");
    const emptied = await call("updateCommerceExpense", {
      id: first.id,
      body: { payeeName: null }
    });
    expect(emptied.payeeName).toBeNull();
    await call("getCommerceExpense", { id: first.id });

    const posted = await call("postCommerceExpense", { id: first.id });
    expect(posted.outcome).toBe("posted");
    expect(posted.expense).toMatchObject({
      status: "posted",
      decision: "auto",
      postedMovementId: null
    });
    const reversed = await call("reverseCommerceExpense", {
      id: first.id,
      body: { reason: "Dicatat dua kali" }
    });
    expect(reversed.outcome).toBe("reversed");
    expect(reversed.expense.reversalReason).toBe("Dicatat dua kali");

    await call("updateCommerceExpense", {
      id: first.id,
      body: { amount: "1.00" },
      status: 409
    });
    await call("cancelCommerceExpense", { id: first.id, status: 409 });
    await call("postCommerceExpense", { id: first.id, status: 409 });
    await call("reverseCommerceExpense", {
      id: first.id,
      body: { reason: "Lagi" },
      status: 409
    });

    const second = await draft();
    const cancelled = await call("cancelCommerceExpense", { id: second.id });
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.cancelledAt).not.toBeNull();
    await call("getCommerceExpense", { id: second.id });

    // Another employee's draft.
    const third = await draft();
    await call("updateCommerceExpense", {
      who: clerk,
      id: third.id,
      body: { amount: "1.00" },
      status: 403
    });
    await call("cancelCommerceExpense", {
      who: clerk,
      id: third.id,
      status: 403
    });
    await call("updateCommerceExpense", {
      id: third.id,
      body: {},
      status: 400
    });
    await call("createCommerceExpense", { body: {}, status: 400 });
    await call("createCommerceExpense", {
      body: fields(),
      keyed: false,
      status: 400
    });
    await call("cancelCommerceExpense", {
      id: third.id,
      keyed: false,
      status: 400
    });
    await call("postCommerceExpense", {
      id: third.id,
      keyed: false,
      status: 400
    });
    await call("createCommerceExpense", {
      body: fields({ categoryId: MISSING }),
      status: 404
    });
    const big = { description: "x".repeat(2_000_000) };
    await call("createCommerceExpense", { body: big, status: 413 });
    for (const operationId of [
      "updateCommerceExpense",
      "cancelCommerceExpense",
      "postCommerceExpense",
      "decideCommerceExpense",
      "reverseCommerceExpense",
      "attachCommerceExpenseReceipt"
    ] as const) {
      await call(operationId, { id: third.id, body: big, status: 413 });
    }
    for (const operationId of [
      "getCommerceExpense",
      "getCommerceExpenseReceiptUrl",
      "cancelCommerceExpense",
      "postCommerceExpense"
    ] as const) {
      await call(operationId, { id: MISSING, status: 404 });
    }
    expectNoMismatch();
  });

  test("an expense over the threshold waits, is approved or rejected", async () => {
    if (!ready) return;
    const large = await draft({ amount: "75000.00" }, clerk);
    const waiting = await call("postCommerceExpense", {
      who: clerk,
      id: large.id
    });
    expect(waiting.outcome).toBe("pending_approval");
    expect(waiting.expense).toMatchObject({
      status: "pending_approval",
      approvalThreshold: "50000.00",
      decision: null,
      decidedAt: null
    });
    await call("getCommerceExpense", { id: large.id });
    const approved = await call("decideCommerceExpense", {
      id: large.id,
      body: { decision: "approve", note: null }
    });
    expect(approved.outcome).toBe("posted");
    expect(approved.expense.decision).toBe("approved");

    const other = await draft({ amount: "80000.00" }, clerk);
    await call("postCommerceExpense", { who: clerk, id: other.id });
    const rejected = await call("decideCommerceExpense", {
      id: other.id,
      body: { decision: "reject", note: "Bukti tidak sesuai" }
    });
    expect(rejected.outcome).toBe("rejected");
    expect(rejected.expense).toMatchObject({
      status: "draft",
      decision: "rejected",
      decisionNote: "Bukti tidak sesuai"
    });
    await call("decideCommerceExpense", {
      id: other.id,
      body: { decision: "approve" },
      status: 409
    });
    await call("decideCommerceExpense", {
      id: MISSING,
      body: { decision: "approve" },
      status: 404
    });
    await call("decideCommerceExpense", {
      id: other.id,
      body: {},
      status: 400
    });
    await call("reverseCommerceExpense", {
      id: MISSING,
      body: { reason: "x" },
      status: 404
    });
    await call("reverseCommerceExpense", {
      id: large.id,
      body: {},
      status: 400
    });
    // The person who created it may not approve it.
    const own = await draft({ amount: "90000.00" });
    await call("postCommerceExpense", { id: own.id });
    await call("decideCommerceExpense", {
      id: own.id,
      body: { decision: "approve" },
      status: 403
    });
    expectNoMismatch();
  });

  test("an expense from the drawer carries its session and movements", async () => {
    if (!ready) return;
    await call("createCommerceExpense", {
      body: fields({ registerSessionId: MISSING }),
      status: 409
    });
    await configure({ expenses: true, register: true });
    sessionId = await drawer();
    const fromDrawer = await draft({ registerSessionId: sessionId });
    expect(fromDrawer.registerSessionId).toBe(sessionId);
    const posted = await call("postCommerceExpense", { id: fromDrawer.id });
    expect(posted.expense.postedMovementId).not.toBeNull();
    const reversed = await call("reverseCommerceExpense", {
      id: fromDrawer.id,
      body: { reason: "Uang dikembalikan" }
    });
    expect(reversed.expense.reversalSessionId).toBe(sessionId);
    expect(reversed.expense.reversalMovementId).not.toBeNull();
    expectNoMismatch();
  });

  test("a receipt is attached and read through a short link", async () => {
    if (!ready) return;
    const row = await draft({}, clerk);
    await call("getCommerceExpenseReceiptUrl", { id: row.id, status: 404 });
    const mediaObjectId = await seedMedia(clerk.tenantUserId);
    const attached = await call("attachCommerceExpenseReceipt", {
      who: clerk,
      id: row.id,
      body: { mediaObjectId }
    });
    expect(attached.hasReceipt).toBe(true);
    const link = await call("getCommerceExpenseReceiptUrl", { id: row.id });
    expect(link.expenseId).toBe(row.id);

    await call("attachCommerceExpenseReceipt", {
      id: row.id,
      body: {},
      status: 400
    });
    await call("attachCommerceExpenseReceipt", {
      id: row.id,
      body: { mediaObjectId: MISSING },
      status: 404
    });

    delete process.env.NEWS_MEDIA_R2_PRIVATE_BUCKET;
    try {
      await call("getCommerceExpenseReceiptUrl", { id: row.id, status: 502 });
    } finally {
      process.env.NEWS_MEDIA_R2_PRIVATE_BUCKET =
        R2_ENV.NEWS_MEDIA_R2_PRIVATE_BUCKET;
    }
    await getHandlerAdminSql()`
      UPDATE awcms_news_media_objects
      SET bucket_name = ${R2_ENV.NEWS_MEDIA_R2_BUCKET}
      WHERE id = ${mediaObjectId}
    `;
    await call("getCommerceExpenseReceiptUrl", { id: row.id, status: 409 });
    expectNoMismatch();
  });

  test("the list pages, filters, sums and exports", async () => {
    if (!ready) return;
    const page = await call("listCommerceExpenses");
    expect(page.nextCursor).toBeNull();
    await getHandlerAdminSql()`
      INSERT INTO awcms_commerce_expenses
        (tenant_id, category_id, status, amount, tender_type, occurred_on,
         description, created_by_tenant_user_id, updated_by_tenant_user_id)
      SELECT ${owner.tenantId}, ${categoryId}, 'draft', 1000, 'cash',
             ${TODAY}::date, 'Contoh', ${owner.tenantUserId},
             ${owner.tenantUserId}
      FROM generate_series(1, 50)
    `;
    const full = await call("listCommerceExpenses");
    expect(full.items).toHaveLength(50);
    expect(typeof full.nextCursor).toBe("string");
    await call("listCommerceExpenses", {
      query: `?cursor=${encodeURIComponent(full.nextCursor)}`
    });
    await call("listCommerceExpenses", {
      query: `?status=posted&categoryId=${categoryId}&registerSessionId=${sessionId}&from=${TODAY}&to=${TODAY}`
    });
    await call("listCommerceExpenses", { query: "?cursor=x", status: 400 });
    await call("listCommerceExpenses", { query: "?status=paid", status: 400 });

    const empty = await call("getCommerceExpenseSummary", {
      query: "?from=2020-01-01&to=2020-01-31"
    });
    expect(empty).toMatchObject({
      postedTotal: "0.00",
      byCategory: [],
      byTender: [],
      draftCount: 0
    });
    const sums = await call("getCommerceExpenseSummary", { query: RANGE });
    expect(sums.byCategory.length).toBeGreaterThan(0);
    expect(sums.byTender.length).toBeGreaterThan(0);
    await call("getCommerceExpenseSummary", { status: 400 });

    const csv = await call("exportCommerceExpensesCsv", { query: RANGE });
    expect(csv.split("\n").length).toBeGreaterThan(3);
    await call("exportCommerceExpensesCsv", {
      query: "?from=2026-01-01",
      status: 400
    });
    expectNoMismatch();
  });

  test("every operation of the expenses answered", () => {
    if (!ready) return;
    expect<string[]>([...answered].sort()).toEqual(
      Object.keys(OPERATIONS).sort()
    );
    expect(answered.size).toBe(16);
  });
});
