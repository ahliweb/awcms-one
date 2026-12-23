/**
 * A scheduled job of the store walks all shops in one run. A shop whose pass
 * fails must not cost the others their turn, and the run must not end as a
 * success (upstream awcms#1598 settled the same for the core's jobs).
 *
 * Each job runs here as the process a scheduler starts, with the two database
 * roles of a deployment, over three shops. For the one in the middle the
 * database refuses every read, whatever table a job asks for first.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

import { commerceModule } from "../../src/modules/commerce/module";
import {
  appRoleUrlForDatabase,
  EPHEMERAL_DATABASE_NAME,
  getAdminSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleUrlForDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const FIRST = "11111111-1111-1111-1111-111111111111";
const BROKEN = "22222222-2222-2222-2222-222222222222";
const LAST = "33333333-3333-3333-3333-333333333333";

/**
 * Notes a visit to a shop in a sequence, which a rollback does not undo. STABLE,
 * so the planner already calls it to estimate a query: an empty table is enough.
 */
const REFUSE_READS_OF_THE_BROKEN_SHOP = `
  CREATE SEQUENCE test_visits_1;
  CREATE SEQUENCE test_visits_3;

  CREATE FUNCTION test_shop() RETURNS uuid
  LANGUAGE plpgsql STABLE SECURITY DEFINER AS $function$
  DECLARE
    shop uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  BEGIN
    IF shop = '${BROKEN}' THEN
      RAISE EXCEPTION 'the test broke this shop';
    END IF;
    IF shop IS NOT NULL THEN
      PERFORM nextval(('test_visits_' || left(shop::text, 1))::regclass);
    END IF;
    RETURN shop;
  END
  $function$;

  DO $do$
  DECLARE
    shop_table regclass;
  BEGIN
    FOR shop_table IN
      SELECT c.oid
      FROM pg_class c
      JOIN pg_attribute a ON a.attrelid = c.oid
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relkind IN ('r', 'p')
        AND c.relrowsecurity
        AND a.attname = 'tenant_id'
        AND a.atttypid = 'uuid'::regtype
    LOOP
      EXECUTE format(
        'CREATE POLICY test_shop ON %s AS RESTRICTIVE USING (tenant_id = test_shop())',
        shop_table
      );
    END LOOP;
  END
  $do$;
`;

const SCHEDULED = (commerceModule.jobs ?? [])
  .filter(({ schedule }) => schedule?.mode === "cron")
  .map(({ command }) => command);

/** Turns on every job that is a no-op without a provider; nothing is sent. */
const SETTINGS = {
  EMAIL_ENABLED: "false",
  COMMERCE_PAYMENT_GATEWAY: "log",
  COMMERCE_WHATSAPP_ENABLED: "true",
  COMMERCE_WHATSAPP_PROVIDER: "log",
  PUSH_ENABLED: "true",
  PUSH_PROVIDER: "web_push",
  PUSH_VAPID_PUBLIC_KEY: Buffer.alloc(65, 4).toString("base64url"),
  PUSH_VAPID_PRIVATE_KEY: Buffer.alloc(32, 1).toString("base64url"),
  PUSH_VAPID_SUBJECT: "mailto:ops@example.test",
  // Random, because the key ring refuses a key that repeats itself.
  PUSH_AUTH_SECRET_ENCRYPTION_KEYS: `test:${randomBytes(32).toString("base64")}`
};

async function runAsScheduled(command: string) {
  const job = Bun.spawn(command.split(" "), {
    cwd: resolve(import.meta.dir, "../.."),
    env: {
      ...process.env,
      ...SETTINGS,
      DATABASE_URL: appRoleUrlForDatabase(EPHEMERAL_DATABASE_NAME),
      WORKER_DATABASE_URL: workerRoleUrlForDatabase(EPHEMERAL_DATABASE_NAME)
    },
    stdout: "pipe",
    stderr: "pipe"
  });
  const [output, errors, exitCode] = await Promise.all([
    new Response(job.stdout).text(),
    new Response(job.stderr).text(),
    job.exited
  ]);
  return { output: `${output}\n${errors}`, exitCode };
}

suite("a scheduled job of the store when one of three shops fails", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
    await resetDatabase();

    const admin = getAdminSql();
    for (const id of [FIRST, BROKEN, LAST]) {
      const code = `shop-${id[0]}`;
      await admin`
        INSERT INTO awcms_tenants
          (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
        VALUES (${id}, ${code}, ${code}, ${code}, 'active', 'en', 'light')
      `;
    }
    await admin.unsafe(REFUSE_READS_OF_THE_BROKEN_SHOP);
  });
  afterAll(teardownIntegrationDatabase);

  beforeEach(async () => {
    await getAdminSql().unsafe(`
      ALTER SEQUENCE test_visits_1 RESTART;
      ALTER SEQUENCE test_visits_3 RESTART;
    `);
  });

  test.each(SCHEDULED)("%s serves the others and says so", async (command) => {
    const { output, exitCode } = await runAsScheduled(command);

    const visits = (await getAdminSql()`
      SELECT sequencename FROM pg_sequences
      WHERE sequencename LIKE 'test_visits_%' AND last_value IS NOT NULL
      ORDER BY sequencename
    `) as { sequencename: string }[];
    expect(
      visits.map(({ sequencename }) => sequencename),
      output
    ).toEqual(["test_visits_1", "test_visits_3"]);

    // One failed shop in the summary, which one it was, and why.
    expect(output).toMatch(/failedTenants"?[=:] ?1\b/);
    expect(output).toContain(BROKEN);
    expect(output).toContain("the test broke this shop");
    expect(exitCode).toBe(1);
  });
});
