/**
 * The SQL functions that tell the media registry purge where a media object is
 * still used, read from the migrations as a migrated database holds them: the
 * LAST definition of each function, in the order the runner applies the files.
 *
 * `sql/870` defines two functions for the tables of upstream `awcms`. `commerce`
 * names its own places in a third one and re-issues the column function of
 * `sql/870` with one more line that calls it
 * (`sql/1076_awcms_commerce_media_registry_references.sql`). A later upstream
 * file that re-issues the column function drops that line; the commerce places
 * then count as unread here and the tests that use this helper turn red.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  listMigrationNames,
  MIGRATIONS_DIR
} from "../../scripts/lib/migrations";

const COLUMN_FUNCTION = "awcms_media_object_has_column_reference";
const COMMERCE_FUNCTION = "awcms_commerce_media_object_is_referenced";

/** Everything from the name of the function to the end of its body. */
export function lastFunctionDefinition(name: string): string {
  let found = "";

  for (const file of listMigrationNames()) {
    const text = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    const start = text.lastIndexOf(`CREATE OR REPLACE FUNCTION ${name}(`);

    if (start === -1) continue;

    const open = text.indexOf("$function$", start);

    found = text.slice(start, text.indexOf("$function$", open + 1));
  }

  if (!found) throw new Error(`no migration defines ${name}`);

  return found;
}

export function lastFunctionBody(name: string): string {
  const definition = lastFunctionDefinition(name);

  return definition.slice(definition.indexOf("$function$"));
}

/** What the column function reads, including the commerce function while it still calls it. */
export function columnReferenceBody(): string {
  const body = lastFunctionBody(COLUMN_FUNCTION);

  return body.includes(
    `OR ${COMMERCE_FUNCTION}(p_tenant_id, p_media_object_id)`
  )
    ? `${body}\n${lastFunctionBody(COMMERCE_FUNCTION)}`
    : body;
}
