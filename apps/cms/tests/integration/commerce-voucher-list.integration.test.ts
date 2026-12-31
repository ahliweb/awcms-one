/**
 * The list of the voucher screen, against a real PostgreSQL: it shows a voucher
 * in the state that a checkout would find it in, finds it by code or name, and
 * shows every voucher once, in both directions.
 *
 * Gated on `DATABASE_URL` (harness).
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { decodeDirectionalCursor } from "../../src/modules/_shared/keyset-search";
import {
  listVouchersPage,
  VOUCHER_STATES,
  type VoucherListFilter
} from "../../src/modules/commerce/application/voucher-directory";
import { evaluateVoucher } from "../../src/modules/commerce/domain/voucher-arithmetic";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "f1726100-0000-4000-8000-000000000001";
const OTHER_TENANT = "f1726100-0000-4000-8000-000000000002";
const NOW = new Date("2026-12-25T05:00:00.000Z");
const MINUTE = 60_000;
const from = (minutes: number): Date =>
  new Date(NOW.getTime() + minutes * MINUTE);

type Seed = {
  code: string;
  name?: string;
  type?: "percentage" | "nominal" | "free_shipping";
  status?: "active" | "inactive";
  startsAt?: Date;
  endsAt?: Date;
  quota?: number;
  usedCount?: number;
  createdAt?: string;
  deleted?: boolean;
  tenantId?: string;
};

async function seed(...vouchers: Seed[]): Promise<void> {
  for (const voucher of vouchers) {
    await getAdminSql()`
      INSERT INTO awcms_commerce_vouchers
        (tenant_id, code, name, type, value, status, starts_at, ends_at,
         quota, used_count, created_at, deleted_at)
      VALUES (${voucher.tenantId ?? TENANT}, ${voucher.code},
              ${voucher.name ?? "Hemat"}, ${voucher.type ?? "percentage"}, 10,
              ${voucher.status ?? "active"},
              ${voucher.startsAt ?? from(-60)}, ${voucher.endsAt ?? from(60)},
              ${voucher.quota ?? 0}, ${voucher.usedCount ?? 0},
              ${voucher.createdAt ?? NOW.toISOString()}::timestamptz,
              ${voucher.deleted ? NOW : null})`;
  }
}

function list(filter: Partial<VoucherListFilter> = {}) {
  return withTenantOrThrow(getRuntimeSql(), TENANT, (tx) =>
    listVouchersPage(tx, TENANT, {
      q: null,
      type: null,
      state: null,
      limit: 25,
      cursor: null,
      now: NOW,
      ...filter
    })
  );
}

const codes = async (
  filter: Partial<VoucherListFilter> = {}
): Promise<string[]> => (await list(filter)).items.map(({ code }) => code);

suite("the list of the voucher screen", () => {
  beforeAll(setupIntegrationDatabase);
  afterAll(teardownIntegrationDatabase);
  beforeEach(async () => {
    await resetDatabase();
    for (const [id, code] of [
      [TENANT, "voucher-list"],
      [OTHER_TENANT, "voucher-list-other"]
    ]) {
      await getAdminSql()`
        INSERT INTO awcms_tenants (id, tenant_code, tenant_name)
        VALUES (${id!}, ${code!}, ${code!})`;
    }
  });

  test("a voucher has the state that a checkout would find it in", async () => {
    await seed(
      { code: "RUNNING" },
      { code: "STARTS-NOW", startsAt: NOW },
      { code: "STARTS-LATER", startsAt: new Date(NOW.getTime() + 1) },
      { code: "ENDS-NOW", endsAt: NOW },
      { code: "ENDED", endsAt: new Date(NOW.getTime() - 1) },
      { code: "ONE-LEFT", quota: 3, usedCount: 2 },
      { code: "USED-UP", quota: 3, usedCount: 3 },
      { code: "ENDED-AND-USED-UP", endsAt: from(-1), quota: 1, usedCount: 1 },
      { code: "OFF", status: "inactive" },
      { code: "OFF-AND-ENDED", status: "inactive", endsAt: from(-1) }
    );

    const { items } = await list();
    expect(
      Object.fromEntries(items.map(({ code, state }) => [code, state]))
    ).toEqual({
      RUNNING: "active",
      "STARTS-NOW": "active",
      "STARTS-LATER": "scheduled",
      "ENDS-NOW": "active",
      ENDED: "ended",
      "ONE-LEFT": "active",
      "USED-UP": "used_up",
      "ENDED-AND-USED-UP": "ended",
      OFF: "inactive",
      "OFF-AND-ENDED": "inactive"
    });

    const reasons = {
      not_started: "scheduled",
      expired: "ended",
      quota_exhausted: "used_up",
      min_order: "never: the cart is large enough"
    };
    for (const voucher of items.filter(({ status }) => status === "active")) {
      const found = evaluateVoucher(
        {
          ...voucher,
          startsAt: new Date(voucher.startsAt),
          endsAt: new Date(voucher.endsAt)
        },
        "1000000.00",
        "0.00",
        NOW
      );
      expect([voucher.code, voucher.state]).toEqual([
        voucher.code,
        found.valid ? "active" : reasons[found.reason]
      ]);
    }

    for (const state of VOUCHER_STATES) {
      expect((await codes({ state })).toSorted()).toEqual(
        items
          .filter((voucher) => voucher.state === state)
          .map(({ code }) => code)
          .toSorted()
      );
    }
  });

  test("a search finds a code or a name, and its signs mean themselves", async () => {
    await seed(
      { code: "HEMAT10", name: "Akhir tahun" },
      { code: "ONGKIR", name: "Hemat ongkos kirim" },
      { code: "KOPI_50", name: "Diskon 50% kopi" },
      { code: "KOPIX50", name: "Diskon kopi" }
    );

    expect((await codes({ q: "hemat" })).toSorted()).toEqual([
      "HEMAT10",
      "ONGKIR"
    ]);
    expect(await codes({ q: "i_5" })).toEqual(["KOPI_50"]);
    expect(await codes({ q: "50%" })).toEqual(["KOPI_50"]);
    expect(await codes({ q: "teh" })).toEqual([]);
  });

  test("a type narrows the list, together with a state and a search", async () => {
    await seed(
      { code: "PERCENT", type: "percentage" },
      { code: "FLAT", type: "nominal" },
      { code: "FLAT-OFF", type: "nominal", status: "inactive" },
      { code: "SHIPPING", type: "free_shipping" }
    );

    expect((await codes({ type: "nominal" })).toSorted()).toEqual([
      "FLAT",
      "FLAT-OFF"
    ]);
    expect(
      await codes({ type: "nominal", state: "inactive", q: "flat" })
    ).toEqual(["FLAT-OFF"]);
  });

  test("every voucher of the shop appears once, newest first, in both directions", async () => {
    // Four of the seven share one moment, down to the microsecond.
    await seed(
      { code: "V1", createdAt: "2026-12-01 03:00:00.000001+00" },
      { code: "V2", createdAt: "2026-12-02 03:00:00.000001+00" },
      ...["V3", "V4", "V5", "V6"].map((code) => ({
        code,
        createdAt: "2026-12-03 03:00:00.123456+00"
      })),
      { code: "V7", createdAt: "2026-12-04 03:00:00.000001+00" },
      { code: "GONE", deleted: true },
      { code: "ELSEWHERE", tenantId: OTHER_TENANT }
    );
    const whole = await codes();
    expect(whole).toHaveLength(7);
    expect([whole[0], ...whole.slice(-2)]).toEqual(["V7", "V2", "V1"]);

    const forward = [await list({ limit: 3 })];
    while (forward.at(-1)!.nextCursor !== null) {
      const cursor = decodeDirectionalCursor(forward.at(-1)!.nextCursor!);
      forward.push(await list({ limit: 3, cursor }));
    }
    expect(forward.map(({ items }) => items.length)).toEqual([3, 3, 1]);
    const back = [forward.at(-1)!];
    while (back.at(-1)!.prevCursor !== null) {
      const cursor = decodeDirectionalCursor(back.at(-1)!.prevCursor!);
      back.push(await list({ limit: 3, cursor }));
    }

    const walked = (pages: typeof forward) =>
      pages.flatMap(({ items }) => items.map(({ code }) => code));
    expect(walked(forward)).toEqual(whole);
    expect(walked(back.toReversed())).toEqual(whole);
  });
});
