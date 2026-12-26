/**
 * One sorted line per fact that the migrations left in a database: relations,
 * columns, constraints, indexes, policies, triggers, functions, views, types,
 * grants and seed rows. Two databases with equal lines have the same schema.
 *
 * Left out on purpose, because they say in which order things were created and
 * not what exists: object ids, column positions, generated ids and times.
 */
const OWN_SCHEMAS = `SELECT oid FROM pg_namespace
  WHERE nspname <> 'information_schema' AND nspname !~ '^pg_'`;
const OF_AN_EXTENSION = `SELECT objid FROM pg_depend
  WHERE deptype = 'e' AND classid = 'pg_proc'::regclass`;
const GRANTEE = `coalesce(nullif(a.grantee, 0)::regrole::text, 'PUBLIC')`;

const CATALOG_QUERIES: readonly string[] = [
  `SELECT format('relation|%s|kind=%s|owner=%s|rls=%s|force=%s|options=%s|comment=%s', c.relname, c.relkind,
            pg_get_userbyid(c.relowner), c.relrowsecurity, c.relforcerowsecurity, c.reloptions, obj_description(c.oid, 'pg_class')) AS line
     FROM pg_class c WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND c.relkind IN ('r','p','v','m','S','f')`,
  `SELECT format('relation-grant|%s|%s|%s|%s', c.relname, ${GRANTEE}, a.privilege_type, a.is_grantable) AS line
     FROM pg_class c, aclexplode(coalesce(c.relacl, acldefault(CASE c.relkind WHEN 'S' THEN 's' ELSE 'r' END::"char", c.relowner))) a
     WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND c.relkind IN ('r','p','v','m','S','f')`,
  `SELECT format('column|%s.%s|%s|notnull=%s|default=%s|%s%s|comment=%s', c.relname, t.attname, format_type(t.atttypid, t.atttypmod),
            t.attnotnull, pg_get_expr(d.adbin, d.adrelid), t.attidentity, t.attgenerated, col_description(c.oid, t.attnum)) AS line
     FROM pg_attribute t JOIN pg_class c ON c.oid = t.attrelid LEFT JOIN pg_attrdef d ON d.adrelid = t.attrelid AND d.adnum = t.attnum
     WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND c.relkind IN ('r','p','v','m','f') AND t.attnum > 0 AND NOT t.attisdropped`,
  `SELECT format('column-grant|%s.%s|%s|%s|%s', c.relname, t.attname, ${GRANTEE}, a.privilege_type, a.is_grantable) AS line
     FROM pg_attribute t JOIN pg_class c ON c.oid = t.attrelid, aclexplode(t.attacl) a
     WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND t.attnum > 0 AND NOT t.attisdropped`,
  `SELECT format('constraint|%s|%s|%s|valid=%s', conrelid::regclass, conname, pg_get_constraintdef(oid), convalidated) AS line
     FROM pg_constraint WHERE connamespace IN (${OWN_SCHEMAS}) AND conrelid <> 0`,
  `SELECT format('index|%s|valid=%s', pg_get_indexdef(i.indexrelid), i.indisvalid) AS line
     FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid WHERE c.relnamespace IN (${OWN_SCHEMAS})`,
  `SELECT format('policy|%s|%s|%s|%s|%s|using=%s|check=%s', tablename, policyname, permissive, roles, cmd, qual, with_check) AS line
     FROM pg_policies WHERE schemaname::regnamespace IN (${OWN_SCHEMAS})`,
  `SELECT format('trigger|%s|enabled=%s', pg_get_triggerdef(t.oid), t.tgenabled) AS line
     FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid WHERE NOT t.tgisinternal AND c.relnamespace IN (${OWN_SCHEMAS})`,
  `SELECT format('function|%s(%s)|owner=%s|comment=%s|%s', p.proname, pg_get_function_identity_arguments(p.oid),
            pg_get_userbyid(p.proowner), obj_description(p.oid, 'pg_proc'), pg_get_functiondef(p.oid)) AS line
     FROM pg_proc p WHERE p.pronamespace IN (${OWN_SCHEMAS}) AND p.prokind IN ('f','p') AND p.oid NOT IN (${OF_AN_EXTENSION})`,
  `SELECT format('function-grant|%s(%s)|%s|%s', p.proname, pg_get_function_identity_arguments(p.oid), ${GRANTEE}, a.privilege_type) AS line
     FROM pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
     WHERE p.pronamespace IN (${OWN_SCHEMAS}) AND p.oid NOT IN (${OF_AN_EXTENSION})`,
  `SELECT format('view|%s|%s', c.relname, pg_get_viewdef(c.oid)) AS line
     FROM pg_class c WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND c.relkind IN ('v','m')`,
  `SELECT format('type|%s|%s|%s', t.typname, t.typtype,
            (SELECT string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) FROM pg_enum e WHERE e.enumtypid = t.oid)) AS line
     FROM pg_type t WHERE t.typnamespace IN (${OWN_SCHEMAS}) AND t.typtype IN ('e','d')`,
  `SELECT format('schema-grant|%s|%s|%s', n.nspname, ${GRANTEE}, a.privilege_type) AS line
     FROM pg_namespace n, aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a WHERE n.oid IN (${OWN_SCHEMAS})`,
  `SELECT format('default-grant|%s|%s|%s|%s', pg_get_userbyid(d.defaclrole), d.defaclobjtype, ${GRANTEE}, a.privilege_type) AS line
     FROM pg_default_acl d, aclexplode(d.defaclacl) a`,
  `SELECT format('extension|%s|%s', extname, extversion) AS line FROM pg_extension`
];

/** The tables, each with its columns that hold a generated id or a time. */
const TABLES = `SELECT c.relname AS name, c.oid::regclass::text AS reference,
    coalesce((SELECT json_agg(t.attname) FROM pg_attribute t
      WHERE t.attrelid = c.oid AND t.attnum > 0 AND NOT t.attisdropped
        AND (t.atttypid IN ('uuid'::regtype, 'timestamptz'::regtype, 'timestamp'::regtype, 'date'::regtype)
             OR (c.relname = 'awcms_schema_migrations' AND t.attname = 'id'))), '[]') AS generated
  FROM pg_class c WHERE c.relnamespace IN (${OWN_SCHEMAS}) AND c.relkind IN ('r','p')`;

export async function catalogSnapshot(sql: Bun.SQL): Promise<string[]> {
  const lines: string[] = [];

  for (const query of CATALOG_QUERIES) {
    const rows = (await sql.unsafe(query)) as { line: string }[];

    for (const row of rows) lines.push(row.line);
  }

  const tables = (await sql.unsafe(TABLES)) as {
    name: string;
    reference: string;
    generated: string[];
  }[];

  for (const table of tables) {
    // `reference` is a regclass that the server quoted, not input of a caller.
    const rows = (await sql.unsafe(
      `SELECT to_jsonb(t) AS data FROM ${table.reference} t`
    )) as { data: Record<string, unknown> }[];

    for (const { data } of rows) {
      for (const column of table.generated) delete data[column];

      lines.push(`row|${table.name}|${JSON.stringify(data)}`);
    }
  }

  return lines.sort();
}
