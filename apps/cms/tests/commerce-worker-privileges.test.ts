/**
 * Every table privilege that a commerce worker entry point needs is granted to
 * `awcms_worker` (Issue #683).
 *
 * Two defects shipped because nothing compared the two: the payment
 * reconciliation job and the download entitlement consumer ran statements that
 * their role may not run, while their own tests connected as `awcms_app`. This
 * file follows each entry point through the code (`support/worker-privilege-scan`)
 * and compares what it finds with the readiness matrices, which
 * `security:readiness` holds to the database.
 *
 * Covered: the scheduled `commerce:*` jobs and the commerce domain-event
 * consumers, which `domain-events:dispatch` runs as the same role. The generic
 * engines that read a commerce descriptor have gates of their own
 * (`data-lifecycle:worker-grants:check`, `reporting-projection-worker-grants`).
 *
 * The scan over-reports, so what it finds beyond the grants is reviewed by hand
 * below. Both lists are compared in both directions: a new finding fails, and so
 * does an entry that no longer applies.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import { APP_ROLE_SCHEDULED_EXCEPTIONS } from "../scripts/jobs-env-allowlist";
import {
  WORKER_COLUMN_GRANTS,
  WORKER_ROLE_GRANTS
} from "../scripts/security-readiness";
import { commerceModule } from "../src/modules/commerce/module";
import {
  PrivilegeScan,
  type SymbolRef,
  type TableNeed,
  tableNeeds
} from "./support/worker-privilege-scan";

const ROOT = path.resolve(import.meta.dir, "..");
const COMMERCE = path.join(ROOT, "src/modules/commerce");

type EntryPoint = { name: string; start: SymbolRef[] };
type Reviewed = { entryPoints: string[]; needs: string[]; reason: string };

/** The scan reaches these statements; the entry point never runs them. */
const NOT_TAKEN: Reviewed[] = [
  {
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: [
      "awcms_channel_account_health INSERT",
      "awcms_channel_account_health UPDATE",
      "awcms_channel_accounts UPDATE"
    ],
    reason:
      "social publishing alone reports a rejected credential; a campaign only looks up its sender"
  },
  {
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: ["awcms_offices SELECT"],
    reason:
      "read for a message whose caller names a business scope, which commerce never does"
  },
  {
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: ["awcms_profile_identifiers SELECT"],
    reason: "read for a profile recipient; commerce passes a phone number"
  },
  {
    entryPoints: [
      "commerce:orders:expire",
      "commerce.booking_expired_order_canceller"
    ],
    needs: [
      "awcms_commerce_affiliate_commissions INSERT",
      "awcms_commerce_affiliate_commissions UPDATE"
    ],
    reason: "an order that expires neither earns nor voids a commission"
  },
  {
    entryPoints: ["commerce.booking_cancelled_order_canceller"],
    needs: ["awcms_commerce_affiliate_commissions INSERT"],
    reason: "a commission is earned by a completed order only"
  }
];

/** Real gaps with an open issue. Remove the entry in the change that closes it. */
const KNOWN_GAPS: Reviewed[] = [
  {
    entryPoints: ["commerce:payments:reconcile"],
    needs: [
      "awcms_commerce_payment_gateway_sessions UPDATE",
      "awcms_commerce_payment_events INSERT",
      "awcms_commerce_payment_allocations INSERT",
      "awcms_commerce_payment_allocations UPDATE",
      "awcms_commerce_affiliate_commissions INSERT",
      "awcms_commerce_affiliate_commissions UPDATE"
    ],
    reason: "#683: the job records payments, which the worker must not"
  },
  {
    entryPoints: [
      "commerce:campaigns:dispatch",
      "commerce.order_paid_loyalty_earner",
      "commerce.booking_order_paid_confirmer",
      "commerce.booking_order_cancelled_hold_releaser",
      "commerce.booking_late_payment_flagger",
      "commerce.booking_rescheduled_link_reconciler"
    ],
    needs: ["awcms_booking_reservations SELECT"],
    reason: "#684: upstream keeps reservations away from the worker"
  },
  {
    entryPoints: [
      "commerce.booking_order_paid_confirmer",
      "commerce.booking_expired_order_canceller",
      "commerce.booking_cancelled_order_canceller",
      "commerce.booking_order_cancelled_hold_releaser",
      "commerce.booking_late_payment_flagger",
      "commerce.booking_rescheduled_link_reconciler",
      "commerce.booking_no_show_decision_recorder"
    ],
    needs: ["awcms_commerce_booking_reservation_links UPDATE"],
    reason: "#684: the booking consumers write the link they reconcile"
  },
  {
    entryPoints: ["commerce.booking_rescheduled_link_reconciler"],
    needs: ["awcms_commerce_booking_reservation_links INSERT"],
    reason: "#684: a reschedule adds a link"
  },
  {
    entryPoints: ["commerce.booking_no_show_decision_recorder"],
    needs: ["awcms_commerce_booking_refund_decisions INSERT"],
    reason: "#684: a no-show records a refund decision"
  },
  {
    entryPoints: ["commerce.booking_cancelled_order_canceller"],
    needs: ["awcms_commerce_affiliate_commissions UPDATE"],
    reason: "#684: a canceled order voids its commission"
  }
];

function scheduledJobs(): EntryPoint[] {
  const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");
  const scripts = JSON.parse(read("package.json")).scripts as Record<
    string,
    string
  >;
  const asWebRole = new Set(
    APP_ROLE_SCHEDULED_EXCEPTIONS.map((exception) => exception.target)
  );

  return [
    ...read("ops/awcms-jobs.crontab").matchAll(
      /^[^#\n]*\$AWCMS_RUN_JOB (commerce:[\w:-]+)/gm
    )
  ]
    .map((match) => match[1]!)
    .filter((target) => !asWebRole.has(target))
    .map((target) => ({
      name: target,
      start: [
        {
          file: path.join(ROOT, scripts[target]!.replace(/^bun /, "")),
          name: "main"
        }
      ]
    }));
}

/** A consumer loads its implementation inside `handle`, by relative path. */
function consumers(scan: PrivilegeScan): EntryPoint[] {
  const declaredIn = ["module.ts", "application/booking-adapter-consumers.ts"];

  return (commerceModule.domainEventConsumers ?? []).map(
    ({ name, handle }) => ({
      name,
      start: [
        ...String(handle).matchAll(
          /\{([^{}]*)\}\s*=\s*await\s+import\(\s*"([^"]+)"\s*\)/g
        )
      ].flatMap(([, names, specifier]) => {
        const file = declaredIn
          .map((from) =>
            scan.resolveImport(path.join(COMMERCE, from), specifier!)
          )
          .find((found) => found !== null);

        return file
          ? names!.split(",").map((exported) => ({
              file,
              name: exported.trim().split(":")[0]!.trim()
            }))
          : [];
      })
    })
  );
}

function isGranted({ table, privilege, columns }: TableNeed): boolean {
  if (WORKER_ROLE_GRANTS[table]?.includes(privilege)) return true;
  if (privilege === "DELETE") return false;

  const granted = WORKER_COLUMN_GRANTS[table]?.[privilege];

  return (
    granted !== undefined &&
    (columns ?? []).every((column) => granted.includes(column))
  );
}

const scan = new PrivilegeScan(ROOT);
const entryPoints = [...scheduledJobs(), ...consumers(scan)];

describe("commerce worker entry points", () => {
  test("every job and consumer is found in the source", () => {
    expect(entryPoints.length).toBeGreaterThan(25);
    expect(
      entryPoints
        .filter(
          ({ start }) =>
            start.length === 0 ||
            start.some((ref) => scan.declaration(ref) === null)
        )
        .map(({ name }) => name)
    ).toEqual([]);
  });

  test("every privilege they need is granted to awcms_worker, or reviewed", () => {
    const found = new Map<string, string>();

    for (const { name, start } of entryPoints) {
      for (const need of scan.needs(start)) {
        if (!isGranted(need)) {
          found.set(`${name}: ${need.table} ${need.privilege}`, need.where);
        }
      }
    }

    const reviewed = [...NOT_TAKEN, ...KNOWN_GAPS].flatMap((entry) =>
      entry.entryPoints.flatMap((name) =>
        entry.needs.map((need) => `${name}: ${need}`)
      )
    );

    expect({
      notGranted: [...found]
        .filter(([need]) => !reviewed.includes(need))
        .map(([need, where]) => `${need} (${where})`),
      noLongerFound: reviewed.filter((need) => !found.has(need))
    }).toEqual({ notGranted: [], noLongerFound: [] });
  });
});

describe("tableNeeds", () => {
  const needs = (sql: string) =>
    tableNeeds(sql).map(
      ({ table, privilege, columns }) =>
        `${table} ${privilege}${columns ? ` (${columns.join(", ")})` : ""}`
    );

  test("names the columns that an INSERT and its ON CONFLICT write", () => {
    expect(
      needs(`INSERT INTO awcms_a (tenant_id, name) VALUES (1, 'x')
             ON CONFLICT (tenant_id) DO UPDATE SET name = excluded.name`)
    ).toEqual(["awcms_a INSERT (tenant_id, name)", "awcms_a UPDATE (name)"]);
  });

  test("reads the columns of an UPDATE and the tables it joins", () => {
    expect(
      needs(`UPDATE awcms_a AS a SET status = 'done', updated_at = now()
             FROM awcms_b b WHERE b.id = a.id`)
    ).toEqual([
      "awcms_a UPDATE (status, updated_at)",
      "awcms_a SELECT",
      "awcms_b SELECT"
    ]);
  });

  test("a row lock needs UPDATE on the tables of its own query only", () => {
    expect(
      needs(`SELECT id FROM awcms_a
             WHERE id IN (SELECT a_id FROM awcms_b) FOR UPDATE SKIP LOCKED`)
    ).toEqual(["awcms_b SELECT", "awcms_a SELECT", "awcms_a UPDATE"]);
  });

  test("FOR UPDATE OF locks the named table alone", () => {
    expect(
      needs(`SELECT a.id FROM awcms_a a JOIN awcms_b b ON b.id = a.b_id
             FOR UPDATE OF a`)
    ).toEqual(["awcms_a SELECT", "awcms_a UPDATE", "awcms_b SELECT"]);
  });

  test("reads a table joined to one without an alias", () => {
    expect(
      needs("SELECT 1 FROM awcms_a JOIN awcms_b ON true JOIN awcms_c c ON true")
    ).toEqual(["awcms_a SELECT", "awcms_b SELECT", "awcms_c SELECT"]);
  });

  test("DELETE needs DELETE and reads what it joins", () => {
    expect(
      needs(
        "DELETE FROM awcms_a USING awcms_b b WHERE b.id = awcms_a.b_id"
      ).sort()
    ).toEqual(["awcms_a DELETE", "awcms_a SELECT", "awcms_b SELECT"]);
  });
});
