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
 * Covered: the `commerce:*` commands that open the worker's connection and the
 * commerce domain-event consumers, which `domain-events:dispatch` runs as the
 * same role. The generic engines that read a commerce descriptor have gates of
 * their own (`data-lifecycle:worker-grants:check`,
 * `reporting-projection-worker-grants`), and the scan file names what it cannot
 * see.
 *
 * What the scan finds beyond the grants is reviewed by hand below. The lists are
 * compared in both directions: a new finding fails, and so does an entry that no
 * longer applies.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import { stripComments } from "../scripts/lib/source-text";
import {
  WORKER_COLUMN_GRANTS,
  WORKER_ROLE_GRANTS
} from "../scripts/security-readiness";
import { commerceModule } from "../src/modules/commerce/module";
import {
  calledFunctions,
  type LocatedNeed,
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
      "awcms_channel_accounts SELECT in publish-authorization-directory.ts#isBotPublishAuthorized"
    ],
    reason:
      "asked for a Telegram channel that borrows its bot's token; a campaign looks up a WhatsApp sender"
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
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: [
      "awcms_whatsapp_consents UPDATE",
      "awcms_whatsapp_delivery_attempts UPDATE",
      "awcms_whatsapp_media_requests UPDATE",
      "awcms_whatsapp_messages UPDATE in whatsapp-recipient-erasure.ts#eraseTarget",
      "awcms_whatsapp_service_windows UPDATE",
      "awcms_whatsapp_suppressions UPDATE"
    ],
    reason:
      "`eraseRecipient` of the WhatsApp port, which runs as the application role; a campaign only enqueues"
  },
  {
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: [
      "awcms_channel_accounts SELECT in whatsapp-media-requests.ts#requestInboundMedia",
      "awcms_tenant_modules SELECT in whatsapp-extension-call.ts#hasSwitchedOff"
    ],
    reason:
      "`requestInboundMedia` of the WhatsApp port; no commerce code asks for a file somebody sent"
  },
  {
    entryPoints: [
      "commerce:orders:expire",
      "commerce.booking_expired_order_canceller",
      "commerce.booking_cancelled_order_canceller"
    ],
    needs: ["awcms_commerce_affiliate_commissions INSERT"],
    reason: "a commission is earned by a completed order only"
  }
];

/**
 * Reads of a table whose columns are granted one by one. The scan cannot tell
 * which columns a SELECT names. The integration test in `reason` runs each of
 * these statements as the worker, so a column that is not granted fails there.
 */
const COLUMN_READS: Reviewed[] = [
  {
    entryPoints: [
      "commerce.booking_order_paid_confirmer",
      "commerce.booking_order_cancelled_hold_releaser"
    ],
    needs: [
      "awcms_tenant_users SELECT in booking-adapter-settings.ts#fetchBookingServiceActor"
    ],
    reason: "commerce-booking-worker-read"
  },
  {
    entryPoints: ["commerce:customer-auth:purge"],
    needs: [
      "awcms_commerce_customer_otps SELECT in customer-account-store.ts#purgeCustomerAuthForTenant",
      "awcms_commerce_customer_sessions SELECT in customer-account-store.ts#purgeCustomerAuthForTenant"
    ],
    reason: "commerce-worker-credential-columns"
  },
  {
    entryPoints: ["commerce:customer-push:maintenance"],
    needs: [
      "awcms_commerce_customer_sessions SELECT in customer-push-maintenance.ts#purgeCustomerPushForTenant"
    ],
    reason: "commerce-customer-push"
  },
  {
    entryPoints: ["commerce:customer-push:dispatch"],
    needs: [
      "awcms_commerce_customer_sessions SELECT in customer-push-dispatch.ts#loadSendFacts",
      "awcms_tenant_modules SELECT in auth-context.ts#resolveModuleEnabled"
    ],
    reason: "commerce-customer-push-fanout"
  },
  {
    entryPoints: ["commerce.customer_push_enqueuer"],
    needs: [
      "awcms_commerce_customer_sessions SELECT in customer-push-enqueue.ts#enqueueCustomerPushForEvent"
    ],
    reason: "commerce-customer-push-fanout"
  },
  {
    entryPoints: [
      "commerce:customer-push:dispatch",
      "commerce.customer_push_enqueuer"
    ],
    needs: [
      "awcms_tenant_domains SELECT in customer-push-facts.ts#loadActiveDomainHostnames"
    ],
    reason: "commerce-customer-push-fanout"
  },
  {
    entryPoints: [
      "commerce.order_paid_commission_attributor",
      "commerce.order_cancelled_commission_reverser",
      "commerce.refund_settled_commission_reverser"
    ],
    needs: [
      "awcms_hr_commission_intake_settings SELECT in hr-commission-intake-store.ts#readIntakeEnabled",
      "awcms_tenant_modules SELECT in auth-context.ts#resolveModuleEnabled"
    ],
    reason: "commerce-commission-attribution, commerce-commission-reversal"
  },
  {
    entryPoints: ["commerce.order_paid_commission_attributor"],
    needs: [
      "awcms_tenant_settings SELECT in commission-attribution.ts#fetchTenantTimeZone"
    ],
    reason: "commerce-commission-attribution"
  },
  {
    entryPoints: [
      "commerce:campaigns:dispatch",
      "commerce:customer-push:dispatch",
      "commerce.customer_push_enqueuer",
      "commerce.order_paid_loyalty_earner"
    ],
    needs: [
      "awcms_module_settings SELECT in module-settings.ts#fetchSettingsRow"
    ],
    reason:
      "commerce-campaign-segment-audience, commerce-customer-push-fanout, commerce-loyalty"
  },
  {
    entryPoints: ["commerce:campaigns:dispatch"],
    needs: [
      "awcms_channel_account_capabilities SELECT in channel-account-port-adapter.ts#evaluateAccountForCapability",
      "awcms_channel_accounts SELECT in channel-account-port-adapter.ts#createChannelAccountPortAdapter",
      "awcms_channel_accounts SELECT in channel-account-port-adapter.ts#loadSenderAccount",
      "awcms_channel_provider_connections SELECT in channel-account-port-adapter.ts#evaluateAccountForCapability",
      "awcms_channel_provider_risk_acknowledgements SELECT in risk-acknowledgement-check.ts#hasActiveRiskAcknowledgement"
    ],
    reason:
      "commerce-whatsapp-sender-matrix, through the upstream dispatcher that shares this lookup"
  }
];

/** Real gaps with an open issue. Remove the entry in the change that closes it. */
const KNOWN_GAPS: Reviewed[] = [];

/** The `commerce:*` commands that open the worker's connection. */
function commands(): EntryPoint[] {
  const { scripts } = JSON.parse(
    readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as { scripts: Record<string, string> };

  return Object.entries(scripts)
    .filter(([name]) => name.startsWith("commerce:"))
    .map(([name, command]) => ({
      name,
      file: path.join(ROOT, command.replace(/^bun /, ""))
    }))
    .filter(({ file }) =>
      stripComments(readFileSync(file, "utf8")).includes(
        "getWorkerDatabaseClient("
      )
    )
    .map(({ name, file }) => ({ name, start: [{ file, name: "main" }] }));
}

/** A consumer loads its implementation inside `handle`, by relative path. */
function consumers(scan: PrivilegeScan): EntryPoint[] {
  const declaredIn = ["module.ts", "booking-adapter-consumers.ts"];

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
  if (privilege === "DELETE" || columns === null) return false;

  const granted = WORKER_COLUMN_GRANTS[table]?.[privilege];

  return (
    granted !== undefined && columns.every((column) => granted.includes(column))
  );
}

/** A read of a column-granted table names its statement: each one is reviewed. */
function described({ table, privilege, columns, where }: LocatedNeed): string {
  return columns === null &&
    privilege !== "DELETE" &&
    WORKER_COLUMN_GRANTS[table]?.[privilege]
    ? `${table} ${privilege} in ${where}`
    : `${table} ${privilege}`;
}

/** The SQL functions that a migration lets `awcms_worker` execute, by name. */
function executableByWorker(): Set<string> {
  const directory = path.join(ROOT, "sql");

  return new Set(
    readdirSync(directory)
      .filter((file) => file.endsWith(".sql"))
      .flatMap((file) =>
        [
          ...readFileSync(path.join(directory, file), "utf8").matchAll(
            /\bGRANT\s+EXECUTE\s+ON\s+FUNCTION\s+(awcms_\w+)\s*\([^;]*?\)\s+TO\s+[^;]*\bawcms_worker\b/gi
          )
        ].map((match) => match[1]!)
      )
  );
}

const scan = new PrivilegeScan(ROOT);
const entryPoints = [...commands(), ...consumers(scan)];

describe("commerce worker entry points", () => {
  test("every command and consumer is found in the source", () => {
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
          found.set(`${name}: ${described(need)}`, need.where);
        }
      }
    }

    const reviewed = [...NOT_TAKEN, ...COLUMN_READS, ...KNOWN_GAPS].flatMap(
      (entry) =>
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
    // Nothing that `needs` followed ended at a name it could not find.
    expect([...scan.unresolved]).toEqual([]);
    // Follows every import of every entry point: on a busy host that takes longer
    // than bun's 5 s.
  }, 60_000);

  test("every SQL function they call may be executed by awcms_worker", () => {
    const called = new Set(
      entryPoints.flatMap(({ start }) => scan.functions(start))
    );
    const executable = executableByWorker();

    expect([...called]).toContain("awcms_commerce_booking_reservation_facts");
    // A campaign asks the channel account adapter for its WhatsApp sender. The
    // social publisher uses the same adapter and reports to it through these two,
    // as a role of its own; no commerce entry point does. The first one belongs
    // to `eraseRecipient` of the WhatsApp port (see NOT_TAKEN).
    expect([...called].filter((name) => !executable.has(name)).sort()).toEqual([
      "awcms_record_erased_whatsapp_recipient",
      "awcms_social_report_credential_rejected",
      "awcms_social_report_telegram_channel_check"
    ]);
  }, 60_000);
});

describe("calledFunctions", () => {
  test("names a function in FROM, JOIN and SELECT, and no table", () => {
    expect(
      calledFunctions(`SELECT awcms_first(1) FROM awcms_a a
                       JOIN awcms_second (a.id, ARRAY(SELECT id FROM awcms_b)) f
                         ON f.id = a.id`)
    ).toEqual(["awcms_first", "awcms_second"]);
    expect(
      calledFunctions(
        "INSERT INTO awcms_a (id, name) SELECT id, name FROM awcms_b"
      )
    ).toEqual([]);
  });
});

describe("tableNeeds", () => {
  const needs = (sql: string) =>
    tableNeeds(sql).map(
      ({ table, privilege, columns }) =>
        `${table} ${privilege}${columns?.length ? ` (${columns.join(", ")})` : ""}`
    );

  test("names the columns that an INSERT and its ON CONFLICT write", () => {
    expect(
      needs(`INSERT INTO awcms_a (tenant_id, name) VALUES (1, 'x')
             ON CONFLICT (tenant_id) DO UPDATE SET name = excluded.name`)
    ).toEqual([
      "awcms_a INSERT (tenant_id, name)",
      "awcms_a SELECT",
      "awcms_a UPDATE (name)"
    ]);
  });

  test("an INSERT reads the table for a conflict target or RETURNING only", () => {
    expect(
      needs("INSERT INTO awcms_a (id) VALUES (1) ON CONFLICT DO NOTHING")
    ).toEqual(["awcms_a INSERT (id)"]);
    expect(needs("INSERT INTO awcms_a (id) VALUES (1) RETURNING id")).toEqual([
      "awcms_a INSERT (id)",
      "awcms_a SELECT"
    ]);
  });

  test("a column list it cannot read needs the whole table", () => {
    const unknown = (sql: string) =>
      tableNeeds(sql)
        .filter(({ privilege }) => privilege !== "SELECT")
        .map(({ privilege, columns }) => ({ privilege, columns }));

    expect(unknown("INSERT INTO awcms_a SELECT * FROM awcms_b")).toEqual([
      { privilege: "INSERT", columns: null }
    ]);
    expect(
      unknown(
        "UPDATE awcms_a SET status = 'x', ${tx.unsafe(more)} WHERE id = 1"
      )
    ).toEqual([{ privilege: "UPDATE", columns: null }]);
    expect(unknown("SELECT id FROM awcms_a FOR UPDATE")).toEqual([
      { privilege: "UPDATE", columns: [] }
    ]);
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

  test("a function in FROM is not a table, and the tables around it still are", () => {
    expect(
      needs(`SELECT 1 FROM awcms_a a
             JOIN awcms_facts(a.tenant_id, ARRAY(SELECT b_id FROM awcms_b)) f
               ON f.id = a.id
             JOIN awcms_c c ON c.id = f.id`).sort()
    ).toEqual(["awcms_a SELECT", "awcms_b SELECT", "awcms_c SELECT"]);
    expect(needs("SELECT 1 FROM awcms_facts (1)")).toEqual([]);
  });

  test("DELETE needs DELETE and reads what it joins", () => {
    expect(
      needs(
        "DELETE FROM awcms_a USING awcms_b b WHERE b.id = awcms_a.b_id"
      ).sort()
    ).toEqual(["awcms_a DELETE", "awcms_a SELECT", "awcms_b SELECT"]);
  });
});
