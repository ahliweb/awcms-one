/**
 * Provider-side response conformance of the store's loyalty points, stored value
 * and customer operations (issue #724): the REAL handlers of
 * `/api/v1/commerce/{loyalty, stored-value, customers}` answer, and each answer
 * (status and body) is checked against the generated OpenAPI bundle. So is each
 * JSON body that they accept.
 *
 * The data is seeded through the handlers themselves, except what no handler of
 * these operations creates: customers, a customer account, an open order, an
 * earned ledger entry, and damaged balances for the two reconcile reports.
 * Each pair of states that changes an answer is covered: no account yet and an
 * account, a draft, an active and a retired program, an empty and a filled
 * ledger, an expired balance, a reconcile with and without differences.
 *
 * It claims nothing about authorization or tenant isolation.
 *
 * Gated on `DATABASE_URL`.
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
  stepUp,
  type Principal
} from "./booking-route-fixtures";
import { requestProblem } from "../support/commerce-request-conformance";
import { assertResponseConforms } from "../support/contract-conformance";
import { getDatabaseClient } from "../../src/lib/database/client";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import {
  appendLedgerEntry,
  findOrCreateAccountLocked
} from "../../src/modules/commerce/application/loyalty-ledger";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import * as accounts from "../../src/pages/api/v1/commerce/loyalty/accounts/index";
import * as account from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/index";
import * as adjust from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/adjust";
import * as redeem from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/redeem";
import * as ledger from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/ledger";
import * as programs from "../../src/pages/api/v1/commerce/loyalty/programs/index";
import * as program from "../../src/pages/api/v1/commerce/loyalty/programs/[id]/index";
import * as activate from "../../src/pages/api/v1/commerce/loyalty/programs/[id]/activate";
import * as retire from "../../src/pages/api/v1/commerce/loyalty/programs/[id]/retire";
import * as settings from "../../src/pages/api/v1/commerce/loyalty/redemption-settings";
import * as loyaltyReconcile from "../../src/pages/api/v1/commerce/loyalty/reconcile";
import * as summary from "../../src/pages/api/v1/commerce/loyalty/summary";
import * as customers from "../../src/pages/api/v1/commerce/customers/index";
import * as customer from "../../src/pages/api/v1/commerce/customers/[id]";
import * as subjectExport from "../../src/pages/api/v1/commerce/customers/[id]/subject-export";
import * as subjectErasure from "../../src/pages/api/v1/commerce/customers/[id]/subject-erasure";
import * as decide from "../../src/pages/api/v1/commerce/customer-subject-requests/[id]/decide";
import * as svPrograms from "../../src/pages/api/v1/commerce/stored-value/programs/index";
import * as svProgram from "../../src/pages/api/v1/commerce/stored-value/programs/[kind]";
import * as svAccounts from "../../src/pages/api/v1/commerce/stored-value/accounts/index";
import * as svAccount from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/index";
import * as svLedger from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/ledger";
import * as svLoad from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/load";
import * as svAdjust from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/adjust";
import * as svStatus from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/status";
import * as svExpire from "../../src/pages/api/v1/commerce/stored-value/expire";
import * as svReconcile from "../../src/pages/api/v1/commerce/stored-value/reconcile";

const BASE = "/api/v1/commerce";

/** The operations under test: operationId -> method, contract route and success status. */
const OPERATIONS = {
  listCommerceLoyaltyAccounts: ["get", "/loyalty/accounts", 200],
  getCommerceLoyaltyAccount: ["get", "/loyalty/accounts/{customerId}", 200],
  adjustCommerceLoyaltyPoints: [
    "post",
    "/loyalty/accounts/{customerId}/adjust",
    201
  ],
  redeemCommerceLoyaltyPoints: [
    "post",
    "/loyalty/accounts/{customerId}/redeem",
    201
  ],
  listCommerceLoyaltyLedger: [
    "get",
    "/loyalty/accounts/{customerId}/ledger",
    200
  ],
  listCommerceLoyaltyPrograms: ["get", "/loyalty/programs", 200],
  createCommerceLoyaltyProgram: ["post", "/loyalty/programs", 201],
  getCommerceLoyaltyProgram: ["get", "/loyalty/programs/{id}", 200],
  updateCommerceLoyaltyProgram: ["patch", "/loyalty/programs/{id}", 200],
  activateCommerceLoyaltyProgram: [
    "post",
    "/loyalty/programs/{id}/activate",
    200
  ],
  retireCommerceLoyaltyProgram: ["post", "/loyalty/programs/{id}/retire", 200],
  getCommerceLoyaltyRedemptionSettings: [
    "get",
    "/loyalty/redemption-settings",
    200
  ],
  putCommerceLoyaltyRedemptionSettings: [
    "put",
    "/loyalty/redemption-settings",
    200
  ],
  deleteCommerceLoyaltyRedemptionSettings: [
    "delete",
    "/loyalty/redemption-settings",
    200
  ],
  reconcileCommerceLoyalty: ["post", "/loyalty/reconcile", 200],
  getCommerceLoyaltySummary: ["get", "/loyalty/summary", 200],
  listCommerceCustomers: ["get", "/customers", 200],
  getCommerceCustomer: ["get", "/customers/{id}", 200],
  updateCommerceCustomer: ["patch", "/customers/{id}", 200],
  exportCommerceCustomerSubjectData: [
    "post",
    "/customers/{id}/subject-export",
    200
  ],
  requestCommerceCustomerSubjectErasure: [
    "post",
    "/customers/{id}/subject-erasure",
    202
  ],
  listCommerceStoredValuePrograms: ["get", "/stored-value/programs", 200],
  upsertCommerceStoredValueProgram: [
    "put",
    "/stored-value/programs/{kind}",
    200
  ],
  listCommerceStoredValueAccounts: ["get", "/stored-value/accounts", 200],
  issueCommerceStoredValueAccount: ["post", "/stored-value/accounts", 201],
  getCommerceStoredValueAccount: ["get", "/stored-value/accounts/{id}", 200],
  listCommerceStoredValueLedger: [
    "get",
    "/stored-value/accounts/{id}/ledger",
    200
  ],
  loadCommerceStoredValueAccount: [
    "post",
    "/stored-value/accounts/{id}/load",
    201
  ],
  adjustCommerceStoredValueAccount: [
    "post",
    "/stored-value/accounts/{id}/adjust",
    201
  ],
  changeCommerceStoredValueAccountStatus: [
    "post",
    "/stored-value/accounts/{id}/status",
    201
  ],
  sweepCommerceStoredValueExpiry: ["post", "/stored-value/expire", 200],
  reconcileCommerceStoredValue: ["post", "/stored-value/reconcile", 200]
} as const;

type OperationId = keyof typeof OPERATIONS;

let ready = false;
let owner: Principal;

const answered = new Set<OperationId>();
let mismatches: string[] = [];

type CallOptions = {
  params?: Record<string, string>;
  query?: string;
  body?: unknown;
  status?: number;
};

/** Calls one operation and records where its body or its answer leaves the contract. */
async function call(
  id: OperationId,
  handler: APIRoute | undefined,
  options: CallOptions = {}
): Promise<any> {
  const [method, template, success] = OPERATIONS[id];
  const route = `${BASE}${template}`;
  const url = route.replace(
    /\{(\w+)\}/g,
    (_, name: string) => options.params?.[name] ?? `missing-${name}`
  );
  resetRateLimitForTests();
  const result = await invoke(handler!, {
    method: method.toUpperCase(),
    path: `${url}${options.query ?? ""}`,
    headers: headers(owner, { "idempotency-key": crypto.randomUUID() }),
    params: options.params,
    body: options.body,
    locals: { correlationId: crypto.randomUUID() }
  });
  const { status } = result;
  const body = result.body as any;

  const expected = options.status ?? success;
  if (status !== expected) {
    throw new Error(
      `${id}: expected ${expected}, got ${status} ${JSON.stringify(body)}`
    );
  }
  answered.add(id);
  // A refused body is one the contract has to refuse as well.
  if (options.body !== undefined) {
    const problem = requestProblem(method, route, options.body);
    if (status < 400 && problem) mismatches.push(problem);
    if (status === 400 && !problem) {
      mismatches.push(`${id}: the contract accepts a refused body`);
    }
  }
  try {
    assertResponseConforms(method, route, { status, body });
  } catch (error) {
    mismatches.push((error as Error).message);
  }

  return body.data;
}

function expectNoMismatch(): void {
  const found = mismatches;
  mismatches = [];
  expect(found).toEqual([]);
}

async function seedCustomer(
  name: string,
  phone: string,
  email: string | null
): Promise<string> {
  const rows = (await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone, email)
    VALUES (${owner.tenantId}, ${name}, ${phone}, ${email})
    RETURNING id
  `) as { id: string }[];
  return rows[0]!.id;
}

/** Runs one statement past the guard triggers, to damage a projection on purpose. */
async function damage(
  statement: (sql: Bun.SQL) => Promise<unknown>
): Promise<void> {
  await getHandlerAdminSql().begin(async (sql) => {
    await sql`SET LOCAL session_replication_role = replica`;
    await statement(sql);
  });
}

async function setFeatures(on: boolean): Promise<void> {
  const { status } = await invoke(patchModuleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    headers: headers(owner),
    params: { moduleKey: "commerce" },
    body: { features: { loyalty: on, storedValue: on } }
  });
  expect(status).toBe(200);
}

const suite = integrationEnabled ? describe : describe.skip;
const TIMEOUT = 240_000;

suite(
  "loyalty, stored value and customer operations answer what the contract declares",
  () => {
    let rich = "";
    let bare = "";

    beforeAll(async () => {
      ready = await ensureHandlerDatabaseReady();
      if (!ready) return;
      await resetHandlerDatabase();
      owner = await bootstrapOwner();
    }, TIMEOUT);

    afterAll(async () => {
      if (ready) await teardownHandlerDatabase();
    });

    test(
      "a feature that is off refuses with the declared error",
      async () => {
        if (!ready) return;
        await call("listCommerceLoyaltyPrograms", programs.GET, {
          status: 409
        });
        await call("listCommerceStoredValuePrograms", svPrograms.GET, {
          status: 409
        });
        await setFeatures(true);
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "customers",
      async () => {
        if (!ready) return;
        await call("listCommerceCustomers", customers.GET);
        rich = await seedCustomer(
          "Contoh Pelanggan",
          "+6281234567890",
          "pelanggan@example.com"
        );
        bare = await seedCustomer("Pelanggan Polos", "+6281200000001", null);
        await call("listCommerceCustomers", customers.GET);
        await call("listCommerceCustomers", customers.GET, {
          query: "?cursor=bukan-kursor",
          status: 400
        });
        for (const id of [rich, bare]) {
          await call("getCommerceCustomer", customer.GET, { params: { id } });
        }
        await call("getCommerceCustomer", customer.GET, {
          params: { id: crypto.randomUUID() },
          status: 404
        });
        await call("updateCommerceCustomer", customer.PATCH, {
          params: { id: rich },
          body: { level: 2, status: "active" }
        });
        await call("updateCommerceCustomer", customer.PATCH, {
          params: { id: rich },
          body: {}
        });
        await call("updateCommerceCustomer", customer.PATCH, {
          params: { id: rich },
          body: { level: 9 },
          status: 400
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "loyalty programs and redemption settings",
      async () => {
        if (!ready) return;
        await call("listCommerceLoyaltyPrograms", programs.GET);
        const full = await call("createCommerceLoyaltyProgram", programs.POST, {
          body: {
            name: "Poin Kopi",
            earnUnitAmount: "10000.00",
            earnPointsPerUnit: 1,
            minOrderAmount: "50000.00",
            maxPointsPerOrder: 100,
            expiryDays: 365,
            notes: "Berlaku di semua toko"
          }
        });
        await call("getCommerceLoyaltyProgram", program.GET, {
          params: { id: full.id }
        });
        await call("updateCommerceLoyaltyProgram", program.PATCH, {
          params: { id: full.id },
          body: { notes: null, maxPointsPerOrder: null, expiryDays: null }
        });
        await call("updateCommerceLoyaltyProgram", program.PATCH, {
          params: { id: full.id },
          body: {},
          status: 400
        });
        await call("retireCommerceLoyaltyProgram", retire.POST, {
          params: { id: full.id },
          status: 409
        });
        await call("activateCommerceLoyaltyProgram", activate.POST, {
          params: { id: full.id }
        });
        await call("updateCommerceLoyaltyProgram", program.PATCH, {
          params: { id: full.id },
          body: { name: "Terkunci" },
          status: 409
        });
        const next = await call("createCommerceLoyaltyProgram", programs.POST, {
          body: {
            name: "Poin Kopi 2",
            earnUnitAmount: "20000.00",
            earnPointsPerUnit: 2
          }
        });
        await call("activateCommerceLoyaltyProgram", activate.POST, {
          params: { id: next.id }
        });
        await call("retireCommerceLoyaltyProgram", retire.POST, {
          params: { id: next.id }
        });
        await call("listCommerceLoyaltyPrograms", programs.GET);

        await call("getCommerceLoyaltyRedemptionSettings", settings.GET);
        await call("deleteCommerceLoyaltyRedemptionSettings", settings.DELETE);
        await call("putCommerceLoyaltyRedemptionSettings", settings.PUT, {
          body: { rupiahPerPoint: 100 }
        });
        await call("putCommerceLoyaltyRedemptionSettings", settings.PUT, {
          body: { rupiahPerPoint: 100, maxGoodsPercent: 50 }
        });
        await call("getCommerceLoyaltyRedemptionSettings", settings.GET);
        await call("deleteCommerceLoyaltyRedemptionSettings", settings.DELETE);
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "loyalty points",
      async () => {
        if (!ready) return;
        const of = () => ({ params: { customerId: rich } });

        await call("listCommerceLoyaltyAccounts", accounts.GET);
        await call("getCommerceLoyaltySummary", summary.GET);
        await call("getCommerceLoyaltyAccount", account.GET, of());
        expect(
          (await call("listCommerceLoyaltyLedger", ledger.GET, of())).items
        ).toEqual([]);
        await call("redeemCommerceLoyaltyPoints", redeem.POST, {
          ...of(),
          body: { points: 1 },
          status: 409
        });

        await call("adjustCommerceLoyaltyPoints", adjust.POST, {
          ...of(),
          body: { points: 50, reason: "Koreksi poin" }
        });
        await call("adjustCommerceLoyaltyPoints", adjust.POST, {
          ...of(),
          body: { points: -500, reason: "Koreksi poin" },
          status: 409
        });
        await call("adjustCommerceLoyaltyPoints", adjust.POST, {
          ...of(),
          body: { points: -5, reason: "Koreksi poin" }
        });
        await call("redeemCommerceLoyaltyPoints", redeem.POST, {
          ...of(),
          body: { points: 10, reason: "Tukar di kasir" }
        });
        await call("redeemCommerceLoyaltyPoints", redeem.POST, {
          ...of(),
          body: { points: 5 }
        });

        // An earned lot with an order, a program and an expiry date.
        await withTenantOrThrow(
          getDatabaseClient(),
          owner.tenantId,
          async (tx) => {
            const locked = await findOrCreateAccountLocked(
              tx,
              owner.tenantId,
              rich
            );
            const rows = (await tx`
              SELECT id FROM awcms_commerce_loyalty_programs
              WHERE tenant_id = ${owner.tenantId} LIMIT 1
            `) as { id: string }[];
            await appendLedgerEntry(tx, owner.tenantId, locked, {
              kind: "earn",
              points: 20,
              programId: rows[0]!.id,
              sourceType: "order",
              sourceId: crypto.randomUUID(),
              idempotencyKey: "earn:order:contoh",
              expiresAt: new Date(Date.now() + 86_400_000)
            });
          }
        );

        await call("listCommerceLoyaltyLedger", ledger.GET, of());
        await call("getCommerceLoyaltyAccount", account.GET, of());
        await call("listCommerceLoyaltyAccounts", accounts.GET);
        await call("listCommerceLoyaltyAccounts", accounts.GET, {
          query: "?phone=081234567890"
        });
        expect(
          (
            await call("listCommerceLoyaltyAccounts", accounts.GET, {
              query: "?phone=081200000009"
            })
          ).customer
        ).toBeNull();
        await call("getCommerceLoyaltySummary", summary.GET, {
          query: "?from=2026-01-01&to=2030-01-01"
        });

        await call("reconcileCommerceLoyalty", loyaltyReconcile.POST);
        // One account whose balance drifted, and one without its history.
        await damage(
          (sql) => sql`
            UPDATE awcms_commerce_loyalty_accounts SET balance = balance + 7
            WHERE tenant_id = ${owner.tenantId} AND customer_id = ${rich}
          `
        );
        await damage(
          (sql) => sql`
            UPDATE awcms_commerce_loyalty_ledger SET balance_after = balance_after + 1
            WHERE tenant_id = ${owner.tenantId} AND account_seq = 1
          `
        );
        await damage(
          (sql) => sql`
            INSERT INTO awcms_commerce_loyalty_accounts
              (tenant_id, customer_id, balance, version)
            VALUES (${owner.tenantId}, ${bare}, 5, 1)
          `
        );
        const report = await call(
          "reconcileCommerceLoyalty",
          loyaltyReconcile.POST,
          { body: { repair: false } }
        );
        expect([
          report.drifted.length,
          report.ledgerBreaks.length,
          report.unrepairable.length
        ]).toEqual([2, 1, 1]);
        expect(
          (
            await call("reconcileCommerceLoyalty", loyaltyReconcile.POST, {
              body: { repair: true }
            })
          ).repaired
        ).toBe(1);
        await call("reconcileCommerceLoyalty", loyaltyReconcile.POST, {
          body: { repair: "ya" },
          status: 400
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "stored value",
      async () => {
        if (!ready) return;
        await call("listCommerceStoredValuePrograms", svPrograms.GET);
        await call("listCommerceStoredValueAccounts", svAccounts.GET);
        await call("issueCommerceStoredValueAccount", svAccounts.POST, {
          body: { kind: "gift_card", amount: "100000.00" },
          status: 409
        });
        await call("upsertCommerceStoredValueProgram", svProgram.PUT, {
          params: { kind: "gift_card" },
          body: { enabled: true, allowRefundToAccount: true }
        });
        await call("upsertCommerceStoredValueProgram", svProgram.PUT, {
          params: { kind: "store_credit" },
          body: {
            enabled: true,
            allowRefundToAccount: false,
            expiryDays: 365,
            maxBalance: "1000000.00"
          }
        });
        await call("listCommerceStoredValuePrograms", svPrograms.GET);

        const plain = await call(
          "issueCommerceStoredValueAccount",
          svAccounts.POST,
          { body: { kind: "gift_card", amount: "100000.00" } }
        );
        const owned = await call(
          "issueCommerceStoredValueAccount",
          svAccounts.POST,
          {
            body: {
              kind: "store_credit",
              amount: "250000.00",
              customerId: rich,
              expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
              reason: "Hadiah pembukaan toko"
            }
          }
        );
        const id = plain.account.id;
        const of = { params: { id } };

        await call("loadCommerceStoredValueAccount", svLoad.POST, {
          ...of,
          body: { amount: "50000.00", reason: "Isi ulang" }
        });
        await call("adjustCommerceStoredValueAccount", svAdjust.POST, {
          ...of,
          body: { amount: "-5000.00", reason: "Koreksi saldo" }
        });
        await call("adjustCommerceStoredValueAccount", svAdjust.POST, {
          ...of,
          body: { amount: "-999999.00", reason: "Koreksi saldo" },
          status: 409
        });
        await call("changeCommerceStoredValueAccountStatus", svStatus.POST, {
          ...of,
          body: { action: "disable", reason: "Kartu hilang" }
        });
        await call("loadCommerceStoredValueAccount", svLoad.POST, {
          ...of,
          body: { amount: "50000.00" },
          status: 409
        });
        await call("changeCommerceStoredValueAccountStatus", svStatus.POST, {
          ...of,
          body: { action: "enable" }
        });
        await call("getCommerceStoredValueAccount", svAccount.GET, of);
        await call("getCommerceStoredValueAccount", svAccount.GET, {
          params: { id: crypto.randomUUID() },
          status: 404
        });
        await call("listCommerceStoredValueLedger", svLedger.GET, of);
        expect(
          (
            await call("listCommerceStoredValueLedger", svLedger.GET, {
              ...of,
              query: "?before=1"
            })
          ).items
        ).toEqual([]);
        await call("listCommerceStoredValueAccounts", svAccounts.GET);

        await call("sweepCommerceStoredValueExpiry", svExpire.POST);
        await damage(
          (sql) => sql`
            UPDATE awcms_commerce_stored_value_accounts
            SET expires_at = now() - interval '1 hour'
            WHERE id = ${owned.account.id}
          `
        );
        expect(
          (await call("sweepCommerceStoredValueExpiry", svExpire.POST)).expired
        ).toBe(1);
        const expired = { params: { id: owned.account.id } };
        await call("getCommerceStoredValueAccount", svAccount.GET, expired);
        await call("listCommerceStoredValueLedger", svLedger.GET, expired);
        await call("loadCommerceStoredValueAccount", svLoad.POST, {
          ...expired,
          body: { amount: "1000.00" },
          status: 409
        });

        await call("reconcileCommerceStoredValue", svReconcile.POST);
        await damage(
          (sql) => sql`
            UPDATE awcms_commerce_stored_value_accounts SET balance = balance + 7
            WHERE id = ${id}
          `
        );
        expect(
          (
            await call("reconcileCommerceStoredValue", svReconcile.POST, {
              body: { repair: false }
            })
          ).findings.length
        ).toBe(1);
        await stepUp(owner);
        expect(
          (
            await call("reconcileCommerceStoredValue", svReconcile.POST, {
              body: { repair: true }
            })
          ).repaired
        ).toBe(1);
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "a shopper's export and erasure",
      async () => {
        if (!ready) return;
        const admin = getHandlerAdminSql();
        await admin`
          INSERT INTO awcms_commerce_customer_accounts
            (tenant_id, customer_id, email_normalized, email_verified_at, history_from)
          VALUES (${owner.tenantId}, ${rich}, 'pelanggan@example.com', now(), now())
        `;
        await stepUp(owner);
        for (const id of [rich, bare]) {
          await call("exportCommerceCustomerSubjectData", subjectExport.POST, {
            params: { id }
          });
        }

        await call(
          "requestCommerceCustomerSubjectErasure",
          subjectErasure.POST,
          { params: { id: rich }, body: {} }
        );
        await call(
          "requestCommerceCustomerSubjectErasure",
          subjectErasure.POST,
          {
            params: { id: bare },
            body: { reason: null }
          }
        );
        await call(
          "requestCommerceCustomerSubjectErasure",
          subjectErasure.POST,
          {
            params: { id: bare },
            body: { reason: 5 },
            status: 400
          }
        );
        await call(
          "requestCommerceCustomerSubjectErasure",
          subjectErasure.POST,
          {
            params: { id: crypto.randomUUID() },
            body: {},
            status: 404
          }
        );
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "the answers of a completed erasure and of a refused one",
      async () => {
        if (!ready) return;
        const admin = getHandlerAdminSql();
        const gone = await seedCustomer(
          "Contoh Pelanggan Dihapus",
          "+6281200000002",
          null
        );
        const busy = await seedCustomer(
          "Contoh Pelanggan Sibuk",
          "+6281200000003",
          null
        );
        await admin`
          INSERT INTO awcms_commerce_orders
            (tenant_id, order_code, customer_id, status, payment_method,
             shipping_method, subtotal, total)
          VALUES (${owner.tenantId}, 'ORD-CONTOH', ${busy}, 'paid',
                  'manual_bank', 'self_pickup', 100000, 100000)
        `;
        await stepUp(owner);
        await call(
          "requestCommerceCustomerSubjectErasure",
          subjectErasure.POST,
          {
            params: { id: busy },
            body: {},
            status: 409
          }
        );

        const key = crypto.randomUUID();
        const ask = async () => {
          resetRateLimitForTests();
          const result = await invoke(subjectErasure.POST!, {
            method: "POST",
            path: `${BASE}/customers/${gone}/subject-erasure`,
            headers: headers(owner, { "idempotency-key": key }),
            params: { id: gone },
            body: { reason: "Permintaan pelanggan" },
            locals: { correlationId: crypto.randomUUID() }
          });
          expect(result.status).toBe(202);
          assertResponseConforms(
            "post",
            `${BASE}/customers/{id}/subject-erasure`,
            { status: result.status, body: result.body }
          );
          return (result.body as any).data;
        };
        const pending = await ask();

        // A second person decides; here the maker becomes someone else.
        await damage(
          (sql) => sql`
            UPDATE awcms_commerce_customer_subject_requests
            SET requested_by_tenant_user_id = gen_random_uuid()
            WHERE id = ${pending.request.id}
          `
        );
        const decided = await invoke(decide.POST!, {
          method: "POST",
          path: `${BASE}/customer-subject-requests/${pending.request.id}/decide`,
          headers: headers(owner, { "idempotency-key": crypto.randomUUID() }),
          params: { id: pending.request.id },
          body: { decision: "approve" },
          locals: { correlationId: crypto.randomUUID() }
        });
        expect(decided.status).toBe(200);

        const replayed = await ask();
        expect(replayed.replayed).toBe(true);
        expect(replayed.request.retainedSummary).not.toBeNull();
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "every operation of the slice was answered",
      () => {
        if (!ready) return;
        expect(Object.keys(OPERATIONS)).toHaveLength(32);
        expect<string[]>([...answered].sort()).toEqual(
          Object.keys(OPERATIONS).sort()
        );
      },
      TIMEOUT
    );
  }
);
