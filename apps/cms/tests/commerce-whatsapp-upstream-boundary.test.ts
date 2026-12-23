import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, test } from "bun:test";

/**
 * ADR-0133 section 6, END CONDITION 1 (Issue #392), complete since issue #394
 * (ADR-0065): "every commerce caller - customer OTP, order-paid, campaigns, and
 * document delivery - enqueues through the upstream port, verified by a
 * downstream test that fails if a commerce file imports its own WhatsApp table
 * or provider".
 *
 * Commerce owns no WhatsApp queue, provider, dispatcher, purge or delivery mode
 * any more, so the rule has no exception left: `LEGACY_TABLE_FILES` is empty and
 * stays empty. What this file proves:
 *
 *   1. No commerce source file names a legacy table, or imports or names a
 *      legacy provider, dispatcher, purge, writer or router.
 *   2. The files on the send path import nothing outside the port, the
 *      `whatsapp_delivery` adapter and templates, and commerce's own pure
 *      `domain/`.
 *   3. Every sender calls that one path.
 *   4. No commerce source file names the removed `whatsapp_mode` column, or,
 *      except the preflight that reports them, a removed variable.
 */
const CMS_ROOT = resolve(import.meta.dir, "..");
const COMMERCE = "src/modules/commerce";

/** Every file on the send path: it may name only what the header above allows. */
const SEND_PATH_FILES = [
  "application/whatsapp-upstream-enqueue.ts",
  "application/whatsapp-upstream-status.ts",
  "application/whatsapp-channel-availability.ts",
  "domain/whatsapp-upstream-templates.ts"
];

/** The commerce files that may name a legacy WhatsApp table: none (ADR-0065). */
const LEGACY_TABLE_FILES = new Set<string>();

/** Commerce files that SEND a WhatsApp message. */
const CALLERS = [
  "application/whatsapp-otp-channel-adapter.ts",
  "application/campaign-dispatch.ts",
  "application/document-delivery-directory.ts"
];

const LEGACY_TABLE = /awcms_commerce_whatsapp_(messages|delivery_attempts)/;
/** The modules of the removed path, by the last part of an import specifier. */
const LEGACY_MODULE =
  /(^|\/)(whatsapp-(dispatch|enqueue|enqueue-legacy|queue-purge|message-directory|mode|mode-flip|mode-http|provider|provider-resolver|config|cutover)|fonnte-provider|meta-whatsapp-provider|log-whatsapp-provider)$/;
/** The names those modules exported, and the providers they called. */
const LEGACY_NAME =
  /\b(enqueueLegacyWhatsappMessage|enqueueWhatsappMessage|dispatchWhatsappQueue|createFonnteWhatsappProvider|createMetaWhatsappProvider|createLogWhatsappProvider|resolveWhatsappProvider|flipWhatsappMode|readWhatsappMode)\b|api\.fonnte\.com|graph\.facebook\.com/;
/** The variables only the removed path read (ADR-0065 D7). */
const REMOVED_VARIABLE =
  /\bCOMMERCE_(WHATSAPP_(ENABLED|PROVIDER|SEND)|FONNTE|META_WA)/;
const IMPORT_SPECIFIER =
  /^\s*(?:import|export)\b[^"';]*?\bfrom\s+"([^"]+)"|^\s*import\s+"([^"]+)"|\bimport\(\s*"([^"]+)"\s*\)/gm;

function read(file: string): string {
  return readFileSync(join(CMS_ROOT, file), "utf8");
}

function readCommerce(file: string): string {
  return read(join(COMMERCE, file));
}

function specifiers(source: string): string[] {
  return [...source.matchAll(IMPORT_SPECIFIER)].map(
    (match) => (match[1] ?? match[2] ?? match[3])!
  );
}

/** Lines that are not comments: a docblock may EXPLAIN what was removed. */
function code(source: string): string {
  return source
    .split("\n")
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .join("\n");
}

/** Imports of commerce's own removed modules; `whatsapp-delivery`'s files of the same name are the port's. */
function legacyImports(source: string): string[] {
  return specifiers(source).filter(
    (specifier) =>
      !specifier.includes("whatsapp-delivery/") && LEGACY_MODULE.test(specifier)
  );
}

function walk(dir: string, accept: (file: string) => boolean): string[] {
  return readdirSync(join(CMS_ROOT, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) return walk(file, accept);

      return accept(file) ? [file] : [];
    }
  );
}

/** The module, its API routes, its admin screens and its scripts. */
function allCommerceSources(): string[] {
  return [
    ...walk(COMMERCE, (file) => file.endsWith(".ts")),
    ...walk("src/pages/api/v1/commerce", (file) => file.endsWith(".ts")),
    ...walk("src/pages/admin", (file) => file.includes("admin/commerce")),
    ...walk("scripts", (file) => /\/commerce-[^/]*\.ts$/.test(file))
  ];
}

describe("no commerce source names a WhatsApp table, provider, dispatcher, purge or writer of its own (ADR-0133 section 6)", () => {
  test("the scanner finds the files and the imports it is supposed to guard", () => {
    // A regex or a walk that silently stopped matching would make everything
    // below pass while checking nothing.
    const sources = allCommerceSources();

    for (const file of [
      `${COMMERCE}/module.ts`,
      "src/pages/api/v1/commerce/whatsapp/mode.ts",
      "src/pages/admin/commerce-campaigns.astro",
      "scripts/commerce-campaigns-dispatch.ts",
      ...SEND_PATH_FILES.map((file) => join(COMMERCE, file))
    ]) {
      expect(sources).toContain(file);
    }
    expect(
      specifiers(readCommerce("application/whatsapp-upstream-enqueue.ts"))
    ).toContain("../../whatsapp-delivery/application/whatsapp-enqueue");
    expect(specifiers(readCommerce("module.ts"))).toContain(
      "./domain/whatsapp-upstream-templates"
    );
  });

  test("the patterns still recognize what they refuse", () => {
    expect(LEGACY_TABLE.test("FROM awcms_commerce_whatsapp_messages")).toBe(
      true
    );
    expect(
      LEGACY_TABLE.test("FROM awcms_commerce_whatsapp_delivery_attempts")
    ).toBe(true);
    expect(LEGACY_TABLE.test("FROM awcms_whatsapp_messages")).toBe(false);
    expect(
      legacyImports(
        'import { x } from "./whatsapp-enqueue-legacy";\nimport { y } from "../infrastructure/fonnte-provider";\nimport { z } from "../../whatsapp-delivery/application/whatsapp-enqueue";'
      )
    ).toEqual([
      "./whatsapp-enqueue-legacy",
      "../infrastructure/fonnte-provider"
    ]);
  });

  test("the allowlist of files naming a legacy table is empty, and no file names one", () => {
    expect(LEGACY_TABLE_FILES.size).toBe(0);

    const offenders = allCommerceSources().filter(
      (file) =>
        LEGACY_TABLE.test(code(read(file))) && !LEGACY_TABLE_FILES.has(file)
    );

    expect(offenders).toEqual([]);
  });

  test("no file imports or names a legacy provider, dispatcher, purge, writer or router", () => {
    const offenders = allCommerceSources().flatMap((file) => {
      const source = read(file);
      const found = [
        ...legacyImports(source),
        // The preflight asks `whatsapp_delivery`'s own resolver about its
        // credentials, so that one name is the port module's there.
        ...(file === "scripts/commerce-deploy-preflight.ts"
          ? []
          : (code(source).match(LEGACY_NAME) ?? []).slice(0, 1))
      ];

      return found.map((name) => ({ file, name }));
    });

    expect(offenders).toEqual([]);
  });

  test("only the preflight, which reports them, names a removed COMMERCE_* variable", () => {
    expect(
      allCommerceSources().filter((file) =>
        REMOVED_VARIABLE.test(code(read(file)))
      )
    ).toEqual(["scripts/commerce-deploy-preflight.ts"]);
  });

  test("the preflight takes the provider resolver from whatsapp_delivery, not from commerce", () => {
    expect(
      specifiers(read("scripts/commerce-deploy-preflight.ts")).filter(
        (specifier) => specifier.includes("whatsapp-provider-resolver")
      )
    ).toEqual([
      "../src/modules/whatsapp-delivery/infrastructure/whatsapp-provider-resolver"
    ]);
  });
});

describe("the send path imports only the port, whatsapp_delivery and commerce's pure domain", () => {
  for (const file of SEND_PATH_FILES) {
    test(file, () => {
      for (const specifier of specifiers(readCommerce(file))) {
        const allowed =
          specifier.startsWith("node:") ||
          specifier === "../../_shared/ports/whatsapp-delivery-port" ||
          // The descriptor field's type (ADR-0164), `import type` only.
          specifier === "../../_shared/module-contract" ||
          // Whether the tenant has the whatsapp_delivery module enabled.
          (file === "application/whatsapp-channel-availability.ts" &&
            specifier === "../../identity-access/application/auth-context") ||
          // Whether the tenant's own default number is configured: read with
          // whatsapp_delivery's own reader and rule, not through a port method.
          (file === "application/whatsapp-channel-availability.ts" &&
            [
              "../../whatsapp-delivery/application/whatsapp-sender-directory",
              "../../whatsapp-delivery/domain/whatsapp-sender"
            ].includes(specifier)) ||
          // The in-process adapter, the config parsers and the template registry.
          /^\.\.\/\.\.\/whatsapp-delivery\/(application\/whatsapp-enqueue|domain\/whatsapp-(templates|config|recipient))$/.test(
            specifier
          ) ||
          // Commerce's own pure files: types, the template wording and the one
          // check for a production deployment.
          /^(\.\/|\.\.\/domain\/)(deployment-environment|document-delivery|whatsapp-enqueue-types|whatsapp-templates|whatsapp-upstream-templates)$/.test(
            specifier
          );

        expect({ file, specifier, allowed }).toEqual({
          file,
          specifier,
          allowed: true
        });
      }
    });
  }
});

describe("every commerce WhatsApp sender calls the one path (ADR-0065 D3)", () => {
  for (const file of CALLERS) {
    test(`${file} enqueues through ./whatsapp-upstream-enqueue`, () => {
      expect(specifiers(readCommerce(file))).toContain(
        "./whatsapp-upstream-enqueue"
      );
      expect(code(readCommerce(file))).toContain(
        "enqueueUpstreamWhatsappMessage("
      );
    });
  }

  test("and nothing else does: a new sender is added to the list on purpose", () => {
    const senders = walk(COMMERCE, (file) => file.endsWith(".ts"))
      .filter((file) =>
        specifiers(read(file)).some((specifier) =>
          /(^|\/)whatsapp-upstream-enqueue$/.test(specifier)
        )
      )
      .map((file) => relative(COMMERCE, file))
      .sort();

    expect(senders).toEqual([...CALLERS].sort());
  });
});

describe("the per-tenant delivery mode is gone (ADR-0065 D2)", () => {
  // The two permission keys outlive the column by one minor release, so the
  // `410` alias keeps its guard; #676 deletes them and this entry.
  const PERMISSION_KEYS = `${COMMERCE}/domain/commerce-permissions.ts`;

  test("no commerce source file names the whatsapp_mode column", () => {
    const hits = allCommerceSources().flatMap((file) =>
      code(read(file))
        .split("\n")
        .filter((line) => /whatsapp_mode/.test(line))
        .map((line) => `${file}: ${line.trim()}`)
    );

    expect(hits).toEqual([
      `${PERMISSION_KEYS}: export const COMMERCE_WHATSAPP_MODE_ACTIVITY_CODE = "whatsapp_mode";`,
      `${PERMISSION_KEYS}: read: "commerce.whatsapp_mode.read",`,
      `${PERMISSION_KEYS}: manage: "commerce.whatsapp_mode.manage"`
    ]);
  });

  test("the removed files stay removed", () => {
    for (const file of [
      `${COMMERCE}/application/whatsapp-enqueue.ts`,
      `${COMMERCE}/application/whatsapp-mode.ts`,
      `${COMMERCE}/application/whatsapp-mode-flip.ts`,
      `${COMMERCE}/infrastructure/fonnte-provider.ts`,
      `${COMMERCE}/infrastructure/meta-whatsapp-provider.ts`,
      "scripts/commerce-whatsapp-dispatch.ts",
      "src/pages/admin/commerce-whatsapp.astro"
    ]) {
      expect({ file, exists: existsSync(join(CMS_ROOT, file)) }).toEqual({
        file,
        exists: false
      });
    }
  });
});
