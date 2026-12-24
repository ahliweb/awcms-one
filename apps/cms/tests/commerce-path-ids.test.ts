/**
 * A route of the store checks the form of every id in its address before the id reaches the database (Issue #755).
 *
 * PostgreSQL ends the request with an error for a value that is no UUID. What the routes answer instead is proven against a database in
 * `tests/integration/commerce-path-ids.integration.test.ts`; this test reads the source, so that it also covers the operations that
 * another refusal hides there, and names a new route that forgot the check.
 */
import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

import {
  listPathIdOperations,
  routeFilePath,
  type PathIdOperation
} from "./support/commerce-path-ids";

/** The functions of the store that tell whether a value has the form of an id. */
const CHECKS =
  "(?:isUuid|requireUuidParam|parseCustomerIdParam|isCommissionUuid|isCrmLeadLinkUuid|UUID_PATTERN\\.test)";

/** The source of one handler; the whole file when the handler hands its context on to a function of the file. */
function handlerSource(source: string, method: string): string {
  const starts = [
    ...source.matchAll(/^export (?:const|async function|function) ([A-Z]+)\b/gm)
  ];
  const at = starts.findIndex((match) => match[1] === method);
  const part =
    at < 0 ? source : source.slice(starts[at]!.index, starts[at + 1]?.index);
  return part.includes("params") ? part : source;
}

/** `orderId` for `id` in `const { id: orderId, noticeId } = params`. */
function nameFromDestructuring(
  handler: string,
  id: string
): string | undefined {
  const names = handler.match(/const \{([^}]*)\} = params\b/)?.[1] ?? "";
  const entry = names.match(
    new RegExp(`(?:^|[\\s,])${id}(?::\\s*(\\w+))?(?=\\s*(?:,|$))`)
  );
  return entry ? (entry[1] ?? id) : undefined;
}

export function uncheckedIds(
  source: string,
  operation: Pick<PathIdOperation, "method" | "ids">
): string[] {
  const handler = handlerSource(source, operation.method);
  return operation.ids.filter((id) => {
    const name =
      handler.match(new RegExp(`const (\\w+) = params\\.${id}\\b`))?.[1] ??
      nameFromDestructuring(handler, id);
    const value = name ? `(?:params\\.${id}|${name})` : `params\\.${id}`;
    return !new RegExp(`${CHECKS}\\(\\s*${value}\\b`).test(handler);
  });
}

/** Operations that leave the check to a function of the module, each with its name. */
const CHECKED_IN_THE_MODULE: Record<string, string> = {
  "DELETE /api/v1/commerce/storefront/account/push/subscriptions/{id}":
    "handleCustomerPushRevokeOne",
  "DELETE /api/v1/commerce/storefront/account/wishlist/{productId}":
    "removeAccountWishlistItem"
};

const operations = listPathIdOperations();

describe("an id in the address of a store route", () => {
  test("is checked for its form in every operation", () => {
    expect(operations.length).toBeGreaterThanOrEqual(150);
    const unchecked = operations
      .filter((operation) => !(operation.name in CHECKED_IN_THE_MODULE))
      .flatMap((operation) =>
        uncheckedIds(
          readFileSync(routeFilePath(operation.file), "utf8"),
          operation
        ).map((id) => `${operation.name}: ${id}`)
      );
    expect(unchecked).toEqual([]);
  });

  test("the rule sees a handler without the check beside one that has it", () => {
    const source = `
      export const GET = route(({ params }) => {
        if (!isUuid(params.id)) return notFound();
        return read(params.id);
      });
      export const DELETE = route(({ params }) => {
        const rowId = params.id;
        return remove(rowId);
      });
      export const POST = route(({ params }) => {
        const { id: orderId, noticeId } = params;
        if (!isUuid(orderId)) return notFound();
        return review(orderId, noticeId);
      });
    `.replace(/^ {6}/gm, "");
    expect(uncheckedIds(source, { method: "GET", ids: ["id"] })).toEqual([]);
    expect(uncheckedIds(source, { method: "DELETE", ids: ["id"] })).toEqual([
      "id"
    ]);
    expect(
      uncheckedIds(source, { method: "POST", ids: ["id", "noticeId"] })
    ).toEqual(["noticeId"]);
  });
});
