/**
 * `sql/1072` against a REAL PostgreSQL (issue #394, ADR-0065 D6): the migration
 * that drops commerce's own WhatsApp tables and mode columns refuses to run
 * unless both tables are empty for EVERY tenant. It deletes no row, so its
 * refusal is the only thing between a deployment and lost messages.
 *
 * The harness's database is already migrated, so the legacy objects are created
 * again from the SQL files that first created them (`925`, `1027`), by
 * the role the harness migrates with and then demotes: a table OWNER that is not
 * a superuser, the one connection for which FORCE ROW LEVEL SECURITY matters.
 * Every scenario runs the real file, not a copy of it.
 *
 * Before the drops it carries one choice over: a tenant in `upstream` mode keeps
 * WhatsApp sign-in, now the `whatsappSignIn` commerce feature.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { splitSqlStatements } from "../../scripts/lib/sql-statements";
import {
  adminUrlForDatabase,
  EPHEMERAL_DATABASE_NAME,
  getAdminSql,
  getOwnerSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const CMS_ROOT = resolve(import.meta.dir, "../..");
const MIGRATION = "1072_awcms_commerce_whatsapp_legacy_drop.sql";
const TENANT_A = "39400000-0000-4000-8000-00000000000a";
const TENANT_B = "39400000-0000-4000-8000-00000000000b";
const PHONE = "+6281234567890";

const sqlFile = (name: string) =>
  readFileSync(join(CMS_ROOT, "sql", name), "utf8");

/** The part of `text` from `from` up to, not including, `to`. */
function between(text: string, from: string, to: string): string {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`"${from}" to "${to}" not found`);

  return text.slice(start, end);
}

async function createLegacyObjects(): Promise<void> {
  const tables = between(
    sqlFile("925_awcms_commerce_whatsapp_outbox_otp_channel.sql"),
    "CREATE TABLE IF NOT EXISTS awcms_commerce_whatsapp_messages",
    "ALTER TABLE awcms_commerce_customer_otps"
  );

  await getOwnerSql().begin(async (tx) => {
    await tx.unsafe(tables);
    await tx.unsafe(sqlFile("1027_awcms_commerce_whatsapp_mode.sql"));
  });
}

type LegacyState = {
  messages: boolean;
  attempts: boolean;
  modeColumns: number;
  forced: number;
};

async function legacyState(): Promise<LegacyState> {
  const [row] = (await getAdminSql()`
    SELECT
      to_regclass('public.awcms_commerce_whatsapp_messages') IS NOT NULL AS messages,
      to_regclass('public.awcms_commerce_whatsapp_delivery_attempts') IS NOT NULL AS attempts,
      (SELECT count(*)::int FROM information_schema.columns
        WHERE table_name = 'awcms_commerce_store_settings'
          AND column_name LIKE 'whatsapp_mode%') AS "modeColumns",
      (SELECT count(*)::int FROM pg_class
        WHERE relname IN ('awcms_commerce_whatsapp_messages',
                          'awcms_commerce_whatsapp_delivery_attempts')
          AND relforcerowsecurity) AS forced
  `) as LegacyState[];

  return row!;
}

const PRESENT: LegacyState = {
  messages: true,
  attempts: true,
  modeColumns: 2,
  forced: 2
};
const DROPPED: LegacyState = {
  messages: false,
  attempts: false,
  modeColumns: 0,
  forced: 0
};

async function seedMessage(tenantId: string, status: string): Promise<string> {
  const rows = (await getAdminSql()`
    INSERT INTO awcms_commerce_whatsapp_messages
      (tenant_id, to_phone, to_phone_hash, to_phone_masked, template_key,
       body_rendered, status)
    VALUES (${tenantId}, ${PHONE}, 'hash', 'masked', 'commerce.order_paid',
            'Pesanan telah dibayar', ${status})
    RETURNING id
  `) as { id: string }[];

  return rows[0]!.id;
}

/** The tenant's stored `commerce` settings, or `null` without a row. */
async function commerceSettings(tenantId: string): Promise<unknown> {
  const rows = (await getAdminSql()`
    SELECT settings FROM awcms_module_settings
    WHERE tenant_id = ${tenantId} AND module_key = 'commerce'
  `) as { settings: unknown }[];

  return rows[0]?.settings ?? null;
}

async function seedMode(tenantId: string, mode: string): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_store_settings (tenant_id, whatsapp_mode)
    VALUES (${tenantId}, ${mode})
  `;
}

/** The `commerce` module row, and the tenant's settings as this JSON text. */
async function seedSettings(tenantId: string, json?: string): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT DO NOTHING
  `;
  if (json === undefined) return;
  await getAdminSql()`
    INSERT INTO awcms_module_settings (tenant_id, module_key, settings)
    VALUES (${tenantId}, 'commerce', ${json}::text::jsonb)
  `;
}

async function forcedSettingsTables(): Promise<string[]> {
  const rows = (await getAdminSql()`
    SELECT relname FROM pg_class
    WHERE relname IN ('awcms_commerce_store_settings', 'awcms_module_settings')
      AND relrowsecurity AND relforcerowsecurity
    ORDER BY relname
  `) as { relname: string }[];

  return rows.map((row) => row.relname);
}

const BOTH_FORCED = ["awcms_commerce_store_settings", "awcms_module_settings"];

/**
 * Runs the real file in one transaction, as the migration runner does, as the
 * demoted owner with ONE tenant set: the worst case for the count.
 */
async function runMigration(currentTenant = TENANT_A): Promise<string | null> {
  try {
    await getOwnerSql().begin(async (tx) => {
      await tx.unsafe(`SET LOCAL app.current_tenant_id = '${currentTenant}'`);
      await tx.unsafe(sqlFile(MIGRATION));
    });

    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

suite(
  "sql/1072 drops the legacy WhatsApp tables only when they are empty",
  () => {
    beforeAll(async () => {
      await setupIntegrationDatabase();
    }, 120000);

    afterAll(async () => {
      await teardownIntegrationDatabase();
    }, 60000);

    beforeEach(async () => {
      // A scenario that stopped at the refusal leaves the tables behind.
      await getAdminSql().unsafe(`
      DROP TABLE IF EXISTS awcms_commerce_whatsapp_delivery_attempts;
      DROP TABLE IF EXISTS awcms_commerce_whatsapp_messages;
      ALTER TABLE awcms_commerce_store_settings
        DROP COLUMN IF EXISTS whatsapp_mode,
        DROP COLUMN IF EXISTS whatsapp_mode_changed_at;
    `);
      await resetDatabase();
      for (const [id, code] of [
        [TENANT_A, "drop-a"],
        [TENANT_B, "drop-b"]
      ] as const) {
        await getAdminSql()`
        INSERT INTO awcms_tenants
          (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
        VALUES (${id}, ${code}, ${code}, ${code}, 'active', 'en', 'light')
      `;
      }
    }, 60000);

    test("a database migrated from nothing no longer has them", async () => {
      expect(await legacyState()).toEqual(DROPPED);
    });

    test("the fixture is honest: the owner is not a superuser, and under FORCE it cannot see another tenant's row", async () => {
      await createLegacyObjects();
      await seedMessage(TENANT_B, "queued");
      const [seen] = (await getOwnerSql().begin(async (tx) => {
        await tx.unsafe(`SET LOCAL app.current_tenant_id = '${TENANT_A}'`);

        return tx.unsafe(`
        SELECT (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) AS super,
               count(*)::int AS n FROM awcms_commerce_whatsapp_messages`);
      })) as unknown as { super: boolean; n: number }[];

      expect(seen).toEqual({ super: false, n: 0 });
    });

    test("one message of ANOTHER tenant stops it, whatever its status; nothing is dropped and FORCE is still on", async () => {
      for (const status of ["queued", "sent", "failed"]) {
        await getAdminSql().unsafe(
          "DROP TABLE IF EXISTS awcms_commerce_whatsapp_delivery_attempts; DROP TABLE IF EXISTS awcms_commerce_whatsapp_messages; ALTER TABLE awcms_commerce_store_settings DROP COLUMN IF EXISTS whatsapp_mode, DROP COLUMN IF EXISTS whatsapp_mode_changed_at;"
        );
        await createLegacyObjects();
        await seedMessage(TENANT_B, status);

        const refusal = await runMigration();
        if (status === "queued") console.log(`[sql/1072 refusal] ${refusal}`);

        expect(refusal).toContain(
          `1 message row(s) (by status: ${status}=1), 0 delivery attempt row(s)`
        );
        expect(await legacyState()).toEqual(PRESENT);
      }
    });

    test("the refusal counts every tenant and says where to go, without a number, a body or a tenant id", async () => {
      await createLegacyObjects();
      await seedMessage(TENANT_A, "sent");
      await seedMessage(TENANT_B, "sent");
      await seedMessage(TENANT_B, "queued");

      const refusal = await runMigration();

      expect(refusal).toContain(
        "3 message row(s) (by status: queued=1, sent=2)"
      );
      expect(refusal).toContain("ADR-0065");
      expect(refusal).toContain("docs/deployment.md");
      for (const secret of [PHONE, "Pesanan", TENANT_A, TENANT_B]) {
        expect(refusal).not.toContain(secret);
      }
    });

    test("a delivery attempt alone stops it too", async () => {
      await createLegacyObjects();
      // The foreign key makes an attempt without its message impossible, so the
      // key is dropped: the second count must stand on its own.
      await getAdminSql().unsafe(`
      ALTER TABLE awcms_commerce_whatsapp_delivery_attempts
        DROP CONSTRAINT awcms_commerce_whatsapp_delivery_attempts_message_id_fkey;
      INSERT INTO awcms_commerce_whatsapp_delivery_attempts
        (tenant_id, message_id, attempt_no, outcome)
      VALUES ('${TENANT_B}', gen_random_uuid(), 1, 'failure');
    `);

      expect(await runMigration()).toContain(
        "0 message row(s) (by status: none), 1 delivery attempt row(s)"
      );
      expect(await legacyState()).toEqual(PRESENT);
    });

    test("both tables empty: the tables and the two columns go, settings rows stay, and a second run changes nothing", async () => {
      await createLegacyObjects();
      await getAdminSql()`
      INSERT INTO awcms_commerce_store_settings (tenant_id, whatsapp_mode)
      VALUES (${TENANT_A}, 'upstream')
    `;
      expect(await legacyState()).toEqual(PRESENT);

      expect(await runMigration()).toBeNull();
      expect(await legacyState()).toEqual(DROPPED);

      expect(await runMigration()).toBeNull();
      expect(await legacyState()).toEqual(DROPPED);

      const [settings] = (await getAdminSql()`
      SELECT count(*)::int AS n FROM awcms_commerce_store_settings
      WHERE tenant_id = ${TENANT_A}
    `) as { n: number }[];
      expect(settings!.n).toBe(1);
    });

    test("an upstream tenant without a settings row gets one with WhatsApp sign-in on, seen across tenants; a second run changes nothing", async () => {
      await createLegacyObjects();
      await seedSettings(TENANT_B);
      // The migration runs with TENANT_A set: only lifting FORCE shows it B.
      await seedMode(TENANT_B, "upstream");

      expect(await runMigration(TENANT_A)).toBeNull();
      const expected = { features: { whatsappSignIn: true } };
      expect(await commerceSettings(TENANT_B)).toEqual(expected);
      expect(await commerceSettings(TENANT_A)).toBeNull();
      expect(await forcedSettingsTables()).toEqual(BOTH_FORCED);

      // The tenant changes its mind; a second run must not turn it on again.
      await getAdminSql()`
        UPDATE awcms_module_settings
        SET settings = '{"features": {"whatsappSignIn": false}}'::jsonb
        WHERE tenant_id = ${TENANT_B}
      `;
      expect(await runMigration(TENANT_A)).toBeNull();
      expect(await commerceSettings(TENANT_B)).toEqual({
        features: { whatsappSignIn: false }
      });
      expect(await forcedSettingsTables()).toEqual(BOTH_FORCED);
    });

    test("an upstream tenant's other settings and features are kept; a legacy tenant is not touched", async () => {
      await createLegacyObjects();
      await seedSettings(
        TENANT_A,
        '{"registerVariance": "5.00", "features": {"pos": false, "loyalty": true}}'
      );
      const legacy = { features: { documents: true }, other: [1] };
      await seedSettings(TENANT_B, JSON.stringify(legacy));
      await seedMode(TENANT_A, "upstream");
      await seedMode(TENANT_B, "legacy");

      expect(await runMigration()).toBeNull();
      expect(await commerceSettings(TENANT_A)).toEqual({
        registerVariance: "5.00",
        features: { pos: false, loyalty: true, whatsappSignIn: true }
      });
      expect(await commerceSettings(TENANT_B)).toEqual(legacy);
    });

    test("a settings or features value that is not an object becomes one instead of failing", async () => {
      await createLegacyObjects();
      await seedSettings(TENANT_A, "[1]");
      await seedSettings(TENANT_B, '{"kept": 1, "features": null}');
      await seedMode(TENANT_A, "upstream");
      await seedMode(TENANT_B, "upstream");

      expect(await runMigration()).toBeNull();
      expect(await commerceSettings(TENANT_A)).toEqual({
        features: { whatsappSignIn: true }
      });
      expect(await commerceSettings(TENANT_B)).toEqual({
        kept: 1,
        features: { whatsappSignIn: true }
      });
    });

    test("a database without the commerce module row is migrated and gets no settings row", async () => {
      await createLegacyObjects();
      await seedMode(TENANT_A, "upstream");

      expect(await runMigration()).toBeNull();
      expect(await commerceSettings(TENANT_A)).toBeNull();
      expect(await legacyState()).toEqual(DROPPED);
    });

    test("a refused migration leaves the settings and FORCE as they were", async () => {
      await createLegacyObjects();
      const before = { features: { pos: false } };
      await seedSettings(TENANT_A, JSON.stringify(before));
      await seedSettings(TENANT_B);
      await seedMode(TENANT_A, "upstream");
      await seedMode(TENANT_B, "upstream");
      await seedMessage(TENANT_B, "queued");

      expect(await runMigration()).toContain("nothing was dropped");
      expect(await commerceSettings(TENANT_A)).toEqual(before);
      expect(await commerceSettings(TENANT_B)).toBeNull();
      expect(await forcedSettingsTables()).toEqual(BOTH_FORCED);
    });

    test("run outside a transaction, statement by statement as `psql -f` does, a refusal still undoes everything", async () => {
      await createLegacyObjects();
      await seedSettings(TENANT_A);
      await seedMode(TENANT_A, "upstream");
      await seedMessage(TENANT_B, "queued");
      const refusals: string[] = [];

      for (const statement of splitSqlStatements(sqlFile(MIGRATION))) {
        // psql goes on after an error unless ON_ERROR_STOP is set.
        try {
          await getOwnerSql().unsafe(statement);
        } catch (error) {
          refusals.push(error instanceof Error ? error.message : String(error));
        }
      }

      expect(refusals[0]).toContain("nothing was dropped");
      expect(await legacyState()).toEqual(PRESENT);
      expect(await commerceSettings(TENANT_A)).toBeNull();
      expect(await forcedSettingsTables()).toEqual(BOTH_FORCED);
    });

    test("through the real runner: a refusal exits non-zero and records nothing; once the tables are empty the same command succeeds", async () => {
      const admin = getAdminSql();
      const migrate = async () => {
        const child = Bun.spawn([process.execPath, "scripts/db-migrate.ts"], {
          cwd: CMS_ROOT,
          stdout: "pipe",
          stderr: "pipe",
          env: {
            ...process.env,
            DATABASE_URL: adminUrlForDatabase(EPHEMERAL_DATABASE_NAME)
          }
        });
        const [stdout, stderr, code] = await Promise.all([
          new Response(child.stdout).text(),
          new Response(child.stderr).text(),
          child.exited
        ]);

        return { code, output: `${stdout}\n${stderr}` };
      };
      const recorded = async () =>
        (
          (await admin`
          SELECT count(*)::int AS n FROM awcms_schema_migrations
          WHERE migration_name = ${MIGRATION}
        `) as { n: number }[]
        )[0]!.n;

      expect(await recorded()).toBe(1);
      await createLegacyObjects();
      await seedMessage(TENANT_B, "sent");
      await admin`DELETE FROM awcms_schema_migrations WHERE migration_name = ${MIGRATION}`;

      const refused = await migrate();
      expect(refused.code).not.toBe(0);
      expect(refused.output).toContain("The legacy commerce WhatsApp tables");
      expect(refused.output).not.toContain(PHONE);
      expect(await recorded()).toBe(0);
      expect(await legacyState()).toEqual(PRESENT);

      await admin`DELETE FROM awcms_commerce_whatsapp_messages`;
      const applied = await migrate();
      expect({ code: applied.code, recorded: await recorded() }).toEqual({
        code: 0,
        recorded: 1
      });
      expect(await legacyState()).toEqual(DROPPED);
    }, 120000);
  }
);
