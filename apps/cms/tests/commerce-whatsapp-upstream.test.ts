import { join, resolve } from "node:path";

import { describe, expect, test } from "bun:test";

import { installExtensionPointSource } from "../src/modules/_shared/extension-point-source";
import { listModules } from "../src/modules";
import {
  otpExpiresAt,
  toEnqueueResult,
  upstreamIdempotencyKey
} from "../src/modules/commerce/application/whatsapp-upstream-enqueue";
import { toOutboxState } from "../src/modules/commerce/application/whatsapp-upstream-status";
import {
  documentDeliveryFailureReason,
  type WhatsappNotQueuedReason
} from "../src/modules/commerce/domain/whatsapp-enqueue-types";
import {
  COMMERCE_UPSTREAM_TEMPLATE_PLANS,
  COMMERCE_WHATSAPP_TEMPLATE_VERSION
} from "../src/modules/commerce/domain/whatsapp-upstream-templates";
import {
  renderWhatsappTemplate as renderCommerceTemplate,
  whatsappTemplateVariables,
  WHATSAPP_TEMPLATE_KEYS
} from "../src/modules/commerce/domain/whatsapp-templates";
import {
  getWhatsappTemplate,
  renderWhatsappTemplate as renderUpstreamTemplate
} from "../src/modules/whatsapp-delivery/domain/whatsapp-templates";

/**
 * Issue #392 (ADR-0133 section 6 phase 2) - the parts of commerce's WhatsApp
 * adapter that need no database: the mapping from commerce's message to the
 * port's input and back, the template registration, and the proof that a fresh
 * `whatsapp:dispatch` process knows the templates. The queue-level behavior is
 * `tests/integration/commerce-whatsapp-compat.integration.test.ts`, and the
 * availability rule is `commerce-whatsapp-channel-availability.test.ts`.
 */
const CMS_ROOT = resolve(import.meta.dir, "..");

// The commerce templates are declared in the module descriptor (ADR-0164) and
// resolved from the installed source, as the web entry and every dispatcher
// script install it; this file's in-process lookups need the same.
installExtensionPointSource(listModules);

describe("the mapping to and from the port (Issue #392)", () => {
  test("an idempotency key is `commerce:<identity>`, a fresh one when the caller has none, and never longer than the queue allows", () => {
    expect(upstreamIdempotencyKey("campaign:c1:u1", "commerce.campaign")).toBe(
      "commerce:campaign:c1:u1"
    );

    const a = upstreamIdempotencyKey(undefined, "commerce.customer_otp");
    const b = upstreamIdempotencyKey(undefined, "commerce.customer_otp");

    expect(a).not.toBe(b);
    expect(a.startsWith("commerce:commerce.customer_otp:")).toBe(true);

    const long = upstreamIdempotencyKey("x".repeat(500), "commerce.campaign");

    expect(long.length).toBeLessThanOrEqual(200);
    expect(long).toBe(
      upstreamIdempotencyKey("x".repeat(500), "commerce.campaign")
    );
  });

  test("a security message expires when the code does, not later", () => {
    const now = new Date("2026-10-14T10:00:00.000Z");

    expect(otpExpiresAt({ expiresInMinutes: "10" }, now).toISOString()).toBe(
      "2026-10-14T10:10:00.000Z"
    );
    // An unusable variable falls back to the 10 minutes `OTP_TTL_SECONDS` is,
    // and a hostile one is capped at a day.
    for (const bad of [
      {},
      { expiresInMinutes: "x" },
      { expiresInMinutes: "-5" }
    ] as Record<string, string>[]) {
      expect(otpExpiresAt(bad, now).toISOString()).toBe(
        "2026-10-14T10:10:00.000Z"
      );
    }
    expect(
      otpExpiresAt({ expiresInMinutes: "999999" }, now).getTime() -
        now.getTime()
    ).toBe(24 * 60 * 60_000);
  });

  test("a queued or replayed message carries its id and says `enqueued`", () => {
    for (const status of ["queued", "duplicate"] as const) {
      expect(toEnqueueResult({ status, messageId: "m-1" }, "body")).toEqual({
        id: "m-1",
        bodyRendered: "body",
        enqueued: true
      });
    }
  });

  test("every refusal and suppression is RETURNED with its reason, never thrown", () => {
    expect(
      toEnqueueResult({ status: "suppressed", reason: "opt_out" }, "b")
    ).toEqual({
      id: "",
      bodyRendered: "b",
      enqueued: false,
      reason: "SUPPRESSED_OPT_OUT"
    });
    expect(
      toEnqueueResult({ status: "suppressed", reason: "hard_failure" }, "b")
    ).toMatchObject({ enqueued: false, reason: "SUPPRESSED_HARD_FAILURE" });

    for (const reason of [
      "CONSENT_REQUIRED",
      "TEMPLATE_UNKNOWN",
      "DISABLED",
      "RATE_LIMITED",
      "RECIPIENT_INVALID",
      "RECIPIENT_UNRESOLVED",
      "EXPIRY_REQUIRED",
      "MISCONFIGURED",
      "SENDER_UNAVAILABLE",
      "SENDER_AFFINITY_CONFLICT",
      "REPLY_TARGET_UNKNOWN",
      "CONSENT_SCOPE_REQUIRED",
      "BUSINESS_SCOPE_UNRESOLVED",
      "TEMPLATE_NOT_APPROVED",
      "OUTSIDE_SERVICE_WINDOW"
    ] as const) {
      expect(toEnqueueResult({ status: "refused", reason }, "b")).toMatchObject(
        {
          id: "",
          enqueued: false,
          reason
        }
      );
    }
  });

  test("a not-queued document delivery maps onto the two failure reasons its CHECK allows", () => {
    const mapped: Record<WhatsappNotQueuedReason, string> = {
      SUPPRESSED_HARD_FAILURE: "RECIPIENT_SUPPRESSED",
      SUPPRESSED_OPT_OUT: "RECIPIENT_SUPPRESSED",
      CONSENT_REQUIRED: "RECIPIENT_SUPPRESSED",
      RECIPIENT_INVALID: "RECIPIENT_SUPPRESSED",
      RECIPIENT_UNRESOLVED: "RECIPIENT_SUPPRESSED",
      TEMPLATE_UNKNOWN: "TEMPLATE_UNAVAILABLE",
      DISABLED: "TEMPLATE_UNAVAILABLE",
      RATE_LIMITED: "TEMPLATE_UNAVAILABLE",
      EXPIRY_REQUIRED: "TEMPLATE_UNAVAILABLE",
      MISCONFIGURED: "TEMPLATE_UNAVAILABLE",
      SENDER_UNAVAILABLE: "TEMPLATE_UNAVAILABLE",
      SENDER_AFFINITY_CONFLICT: "TEMPLATE_UNAVAILABLE",
      REPLY_TARGET_UNKNOWN: "TEMPLATE_UNAVAILABLE",
      CONSENT_SCOPE_REQUIRED: "RECIPIENT_SUPPRESSED",
      BUSINESS_SCOPE_UNRESOLVED: "TEMPLATE_UNAVAILABLE",
      TEMPLATE_NOT_APPROVED: "TEMPLATE_UNAVAILABLE",
      OUTSIDE_SERVICE_WINDOW: "TEMPLATE_UNAVAILABLE"
    };

    for (const [reason, expected] of Object.entries(mapped)) {
      expect(
        documentDeliveryFailureReason(reason as WhatsappNotQueuedReason)
      ).toBe(expected as "RECIPIENT_SUPPRESSED" | "TEMPLATE_UNAVAILABLE");
    }
  });

  test("an expired queue message reads as failed in commerce's status vocabulary, and the port exposes no provider id", () => {
    const base = {
      messageId: "m",
      templateKey: "commerce.customer_otp",
      purpose: "security" as const,
      recipientMasked: "+62*****90",
      failureCode: "expired",
      sentAt: null,
      createdAt: "2026-10-14T10:00:00.000Z"
    };

    expect(toOutboxState({ ...base, status: "expired" })).toEqual({
      status: "failed",
      providerMessageId: null,
      retryCount: 0,
      lastError: "expired",
      sentAt: null
    });
    expect(toOutboxState({ ...base, status: "retry_wait" }).status).toBe(
      "retry_wait"
    );
  });
});

describe("the commerce.* templates registered with whatsapp_delivery (Issue #392)", () => {
  test("every commerce key is registered with its purpose, once, at the commerce wording", () => {
    expect(Object.keys(COMMERCE_UPSTREAM_TEMPLATE_PLANS).sort()).toEqual(
      [...WHATSAPP_TEMPLATE_KEYS].sort()
    );

    const purposes = Object.fromEntries(
      WHATSAPP_TEMPLATE_KEYS.map((key) => [
        key,
        getWhatsappTemplate(key)?.purpose
      ])
    );

    expect(purposes).toEqual({
      "commerce.customer_otp": "security",
      "commerce.order_paid": "transactional",
      "commerce.campaign": "marketing",
      "commerce.document": "transactional"
    });

    for (const key of WHATSAPP_TEMPLATE_KEYS) {
      const registered = getWhatsappTemplate(key)!;

      expect(registered.version).toBe(COMMERCE_WHATSAPP_TEMPLATE_VERSION);
      expect([...registered.variables]).toEqual([
        ...whatsappTemplateVariables(key)
      ]);
    }
  });

  test("the OTP code is the one secret variable", () => {
    expect([
      ...(getWhatsappTemplate("commerce.customer_otp")!.secretVariables ?? [])
    ]).toEqual(["code"]);

    for (const key of WHATSAPP_TEMPLATE_KEYS.filter(
      (k) => k !== "commerce.customer_otp"
    )) {
      expect(getWhatsappTemplate(key)!.secretVariables ?? []).toEqual([]);
    }
  });

  test("the registered template and commerce's own rendering say the same thing for single-line values", () => {
    const samples: Record<string, Record<string, string>> = {
      "commerce.customer_otp": {
        code: "123456",
        expiresInMinutes: "10",
        storeName: "Toko Uji"
      },
      "commerce.order_paid": {
        orderCode: "BJ-1",
        total: "30000.00",
        storeName: "Toko Uji"
      },
      "commerce.campaign": { body: "Diskon hari ini", storeName: "Toko Uji" },
      "commerce.document": {
        documentLabel: "Struk",
        documentNumber: "RCP-1",
        storeName: "Toko Uji",
        body: "Total 30000.00",
        link: ""
      }
    };

    for (const key of WHATSAPP_TEMPLATE_KEYS) {
      expect(
        renderUpstreamTemplate(getWhatsappTemplate(key)!, samples[key]!).body
      ).toBe(renderCommerceTemplate(key, samples[key]!));
    }
  });
});

describe("a fresh whatsapp:dispatch process knows the commerce templates (Issue #392)", () => {
  test("importing only the dispatch script resolves every commerce.* template from the descriptors", async () => {
    // A fresh process: the dispatch script installs the descriptor source itself
    // (ADR-0164), so only a child can show what the dispatcher process sees.
    const script = `
      await import(${JSON.stringify(join(CMS_ROOT, "scripts/whatsapp-dispatch.ts"))});
      const { getWhatsappTemplate } = await import(${JSON.stringify(
        join(
          CMS_ROOT,
          "src/modules/whatsapp-delivery/domain/whatsapp-templates.ts"
        )
      )});
      const out = {};
      for (const key of ${JSON.stringify([...WHATSAPP_TEMPLATE_KEYS, "commerce.not_a_key"])}) {
        out[key] = getWhatsappTemplate(key)?.purpose ?? null;
      }
      console.log(JSON.stringify(out));
    `;
    const proc = Bun.spawn([process.execPath, "-e", script], {
      cwd: CMS_ROOT,
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, DATABASE_URL: "", WHATSAPP_ENABLED: "false" }
    });
    const [stdout, stderr, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited
    ]);

    expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
    expect(JSON.parse(stdout.trim().split("\n").pop()!)).toEqual({
      "commerce.customer_otp": "security",
      "commerce.order_paid": "transactional",
      "commerce.campaign": "marketing",
      "commerce.document": "transactional",
      "commerce.not_a_key": null
    });
  });
});
