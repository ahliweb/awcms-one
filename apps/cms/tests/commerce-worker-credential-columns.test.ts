/**
 * The static contract of sql/1073: the column lists the migration grants
 * `awcms_worker` are the lists `security:readiness` pins, they cover every
 * commerce credential table, and each one still holds what the purge of that
 * table reads. No database here; the grants themselves are proved by
 * `integration/commerce-worker-credential-columns.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  CREDENTIAL_COLUMNS,
  WORKER_COLUMN_GRANTS,
  WORKER_ROLE_GRANTS
} from "../scripts/security-readiness";
import { stripSqlComments } from "../scripts/sql-grants";
import { commerceModule } from "../src/modules/commerce/module";

const sqlOf = (name: string): string =>
  stripSqlComments(
    readFileSync(path.resolve(import.meta.dir, "../sql", name), "utf8")
  );

const statements = sqlOf("1073_awcms_commerce_worker_credential_columns.sql");
/** Adds reference columns to three of the five lists, and grants no table. */
const referenceStatements = sqlOf(
  "1211_awcms_commerce_worker_purge_reference_columns.sql"
);

const grantedColumns = new Map<string, string[]>();
for (const match of `${statements}\n${referenceStatements}`.matchAll(
  /GRANT\s+SELECT\s*\(([^)]*)\)\s+ON\s+(\w+)\s+TO\s+awcms_worker;/g
)) {
  grantedColumns.set(match[2]!, [
    ...(grantedColumns.get(match[2]!) ?? []),
    ...match[1]!.split(",").map((column) => column.trim())
  ]);
}

const credentialTables = CREDENTIAL_COLUMNS.filter((qualified) =>
  qualified.startsWith("awcms_commerce_")
).map((qualified) => qualified.split(".")[0]!);

describe("sql/1073 and sql/1211 (static)", () => {
  test("it narrows every commerce table that holds a credential column", () => {
    const revoked = [
      ...statements.matchAll(
        /REVOKE\s+SELECT\s+ON\s+(\w+)\s+FROM\s+awcms_worker;/g
      )
    ].map((match) => match[1]!);

    expect(revoked.length).toBe(5);
    expect(revoked.sort()).toEqual([...credentialTables].sort());
    expect([...grantedColumns.keys()].sort()).toEqual(revoked);
  });

  test("each column list equals the pinned one and names no credential column", () => {
    for (const [table, columns] of grantedColumns) {
      expect([...columns].sort(), table).toEqual(
        [...(WORKER_COLUMN_GRANTS[table]?.SELECT ?? [])].sort()
      );
      expect(WORKER_ROLE_GRANTS[table], table).toEqual(["DELETE"]);
      for (const column of columns) {
        expect(CREDENTIAL_COLUMNS).not.toContain(`${table}.${column}`);
      }
    }
  });

  test("the purge of each table can still read its key, tenant and cursor", () => {
    for (const [table, columns] of grantedColumns) {
      const descriptor = (commerceModule.dataLifecycle ?? []).find(
        (entry) => entry.tableName === table
      );

      expect(descriptor, table).toBeDefined();
      expect(columns, table).toContain("id");
      expect(columns, table).toContain("tenant_id");
      expect(columns, table).toContain(descriptor!.cursorColumn);
    }
  });
});
