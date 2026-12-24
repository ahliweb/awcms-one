/**
 * `resetDatabase()` leaves the next test a database without rows that is
 * otherwise as the migrations made it, and it does no work for the hundreds of
 * tables that the test before did not use.
 *
 * Gated on `DATABASE_URL` (harness section Gating).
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
  assertRejected,
  getAdminSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

/** The names that a query returns in its column `name`. */
async function names(query: Promise<unknown>): Promise<string[]> {
  return ((await query) as { name: string }[]).map((row) => row.name);
}

const addTenantsWithOffice = (count: number) => getAdminSql()`
  WITH tenants AS (
    INSERT INTO awcms_tenants (tenant_code, tenant_name)
    SELECT 'tenant-' || n, 'Tenant ' || n FROM generate_series(1, ${count}::int) AS n
    RETURNING id
  )
  INSERT INTO awcms_offices (tenant_id, office_code, office_name)
  SELECT id, 'main', 'Main office' FROM tenants
`;

/** Every table with what TRUNCATE renews: its file and its statistics. */
async function tables() {
  const rows = (await getAdminSql()`
    SELECT relname AS name, pg_relation_filenode(oid)::text AS file,
           pg_relation_size(oid)::int AS size, reltuples::int AS estimate
    FROM pg_class WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace
  `) as { name: string; file: string; size: number; estimate: number }[];
  return new Map(rows.map((row) => [row.name, row]));
}

suite("resetDatabase", () => {
  beforeAll(setupIntegrationDatabase, 300_000);
  afterAll(teardownIntegrationDatabase);
  beforeEach(resetDatabase);

  test("renews the tables that hold something and leaves the others alone", async () => {
    const before = await tables();
    await addTenantsWithOffice(3);

    await resetDatabase();

    const after = await tables();
    expect(
      [...after.values()]
        .filter((table) => table.file !== before.get(table.name)?.file)
        .map(({ name, size }) => ({ name, size }))
        .sort((a, b) => a.name.localeCompare(b.name))
    ).toEqual([
      { name: "awcms_offices", size: 0 },
      { name: "awcms_tenants", size: 0 }
    ]);
  });

  test("keeps the rows that the migrations own", async () => {
    const after = await tables();
    for (const name of [
      "awcms_schema_migrations",
      "awcms_permissions",
      "awcms_email_worker_categories",
      "awcms_workflow_resource_retention"
    ]) {
      expect([name, after.get(name)!.size > 0]).toEqual([name, true]);
    }
  });

  test("keeps the foreign keys and the triggers of the tables it empties", async () => {
    const withTriggers = () =>
      names(getAdminSql()`
        SELECT relname AS name FROM pg_class
        WHERE relhastriggers AND relnamespace = 'public'::regnamespace ORDER BY relname
      `);
    const before = await withTriggers();
    expect(before).toContain("awcms_offices");
    await addTenantsWithOffice(1);

    await resetDatabase();

    expect(await withTriggers()).toEqual(before);
    const error = await assertRejected(
      getAdminSql()`
        INSERT INTO awcms_offices (tenant_id, office_code, office_name)
        VALUES (gen_random_uuid(), 'main', 'Main office')
      `,
      "an office of a tenant that does not exist"
    );
    expect((error as { errno?: string }).errno).toBe("23503");
  });

  test("starts every number again, also of a table that stayed empty", async () => {
    await getAdminSql()`
      SELECT nextval(format('%I', sequencename)::regclass) FROM pg_sequences
      WHERE schemaname = 'public'
    `;

    await resetDatabase();

    expect(
      await names(getAdminSql()`
        SELECT sequencename AS name FROM pg_sequences
        WHERE schemaname = 'public' AND last_value IS NOT NULL ORDER BY sequencename
      `)
    ).toEqual([
      // Belongs to no table, so TRUNCATE does not start it again either.
      "awcms_abac_policy_version_seq",
      "awcms_schema_migrations_id_seq"
    ]);
  });

  test("leaves no planner statistics behind, also of an empty table", async () => {
    await addTenantsWithOffice(20);
    await getAdminSql()`ANALYZE awcms_tenants, awcms_user_groups`;
    const analyzed = await tables();
    expect(analyzed.get("awcms_tenants")!.estimate).toBe(20);
    expect(analyzed.get("awcms_user_groups")!.estimate).toBe(0);

    await resetDatabase();

    const after = await tables();
    expect(after.get("awcms_tenants")!.estimate).toBe(-1);
    expect(after.get("awcms_user_groups")!.estimate).toBe(-1);
  });

  test("makes every session plan its statements anew, also for an empty table", async () => {
    const session = await getAdminSql().reserve();
    const plan = async () =>
      JSON.stringify(
        await session.unsafe("EXPLAIN EXECUTE groups_by_code('x')")
      );
    try {
      await session.unsafe("SET plan_cache_mode = force_generic_plan");
      await session.unsafe(
        "PREPARE groups_by_code AS SELECT id FROM awcms_user_groups WHERE group_code = $1"
      );
      const forAnEmptyTable = await plan();

      await resetDatabase();
      await addTenantsWithOffice(1);
      await getAdminSql()`
        INSERT INTO awcms_user_groups (tenant_id, group_code, group_name)
        SELECT id, 'group-' || n, 'Group ' || n
        FROM awcms_tenants, generate_series(1, 2000) AS n
      `;

      expect(await plan()).not.toBe(forAnEmptyTable);
    } finally {
      await session.unsafe("DEALLOCATE groups_by_code");
      await session.unsafe("RESET plan_cache_mode");
      session.release();
    }
  });

  // An operator's reset tooling runs this TRUNCATE. The harness did as well, so
  // every suite broke when a migration added a guard that refuses it (sql/169).
  test("skips the guards against TRUNCATE, and they still let a superuser pass", async () => {
    await addTenantsWithOffice(3);
    const everyTable = [...(await tables()).keys()].map((name) => `"${name}"`);
    const session = await getAdminSql().reserve();
    try {
      await session`BEGIN`;
      await session.unsafe(
        `TRUNCATE ${everyTable.join(", ")} RESTART IDENTITY CASCADE`
      );
      expect(await session`SELECT id FROM awcms_tenants`).toHaveLength(0);
    } finally {
      await session`ROLLBACK`;
      session.release();
    }
  });

  test("waits for an open transaction, whichever table that writes to next", async () => {
    const blocked = async () =>
      (await getAdminSql()`SELECT 1 FROM pg_locks WHERE NOT granted`).length >
      0;
    const writer = await getAdminSql().reserve();
    let finished = false;
    try {
      await writer`BEGIN`;
      await writer`INSERT INTO awcms_tenants (tenant_code, tenant_name) VALUES ('late', 'Late')`;
      const reset = resetDatabase().then(() => {
        finished = true;
      });
      while (!finished && !(await blocked())) await Bun.sleep(20);
      expect(finished).toBe(false);

      await writer`
        INSERT INTO awcms_user_groups (tenant_id, group_code, group_name)
        SELECT id, 'late', 'Late' FROM awcms_tenants
      `;
      await writer`COMMIT`;
      await reset;
    } finally {
      await writer`ROLLBACK`;
      writer.release();
    }

    const after = await tables();
    expect(after.get("awcms_tenants")!.size).toBe(0);
    expect(after.get("awcms_user_groups")!.size).toBe(0);
  });
});
