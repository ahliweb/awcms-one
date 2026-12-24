/**
 * The operations of the store that take an id in their address (Issue #755), read from the contract and from the route files: a new route
 * takes part in the tests by itself.
 *
 * "An id" is a path parameter that the contract declares as `format: uuid`. An order code, a slug, a kind or a token is not one.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

import { listFilesRecursive } from "../../scripts/lib/repo-files";

const CMS_ROOT = path.resolve(import.meta.dir, "../..");
const ROUTES = path.join(CMS_ROOT, "src/pages/api/v1/commerce");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type AnyRecord = Record<string, unknown>;

export type PathIdOperation = {
  /** `PATCH /api/v1/commerce/orders/{id}/status`, as the contract writes it. */
  name: string;
  method: (typeof METHODS)[number];
  /** The route file, relative to `src/pages/api/v1/commerce`. */
  file: string;
  /** Every parameter of the address, in order. */
  params: string[];
  /** Those of them that are ids. */
  ids: string[];
};

function readContract(): AnyRecord {
  return parseYaml(
    readFileSync(
      path.join(CMS_ROOT, "openapi/awcms-public-api.openapi.yaml"),
      "utf8"
    )
  ) as AnyRecord;
}

function resolve(doc: AnyRecord, value: unknown): AnyRecord {
  const ref = (value as { $ref?: string }).$ref;
  if (!ref) return value as AnyRecord;
  return ref
    .slice(2)
    .split("/")
    .reduce((at, key) => at[key] as AnyRecord, doc);
}

/** `orders/[id]/index.ts` is the address `/api/v1/commerce/orders/{id}`. */
function addressOf(file: string): string {
  const route = file.replace(/\.ts$/, "").replace(/\/index$/, "");
  return `/api/v1/commerce/${route.replace(/\[(\w+)\]/g, "{$1}")}`;
}

export function listPathIdOperations(): PathIdOperation[] {
  const doc = readContract();
  const paths = doc.paths as Record<string, AnyRecord>;
  const operations: PathIdOperation[] = [];
  for (const file of listFilesRecursive(ROUTES, {
    extensions: [".ts"],
    relativeTo: ROUTES
  }).sort()) {
    const address = addressOf(file);
    const params = [...address.matchAll(/\{(\w+)\}/g)].map(
      (match) => match[1]!
    );
    if (params.length === 0) continue;
    const item = paths[address];
    if (!item) throw new Error(`the contract has no path ${address}`);
    for (const method of METHODS) {
      const operation = item[method.toLowerCase()] as AnyRecord | undefined;
      if (!operation) continue;
      const declared = [
        ...((item.parameters as unknown[]) ?? []),
        ...((operation.parameters as unknown[]) ?? [])
      ].map((parameter) => resolve(doc, parameter));
      const ids = params.filter((name) =>
        declared.some(
          (parameter) =>
            parameter.in === "path" &&
            parameter.name === name &&
            resolve(doc, parameter.schema).format === "uuid"
        )
      );
      if (ids.length > 0) {
        operations.push({
          name: `${method} ${address}`,
          method,
          file,
          params,
          ids
        });
      }
    }
  }
  return operations;
}

/** A request body of each operation that takes one, generated from the contract (`bun run api:fixtures:generate`). */
export function readRequestFixtures(): Map<string, unknown> {
  const pack = JSON.parse(
    readFileSync(
      path.join(CMS_ROOT, "fixtures/api-contract/contract-fixtures.json"),
      "utf8"
    )
  ) as { operations: Record<string, { request?: { value?: unknown } }> };
  return new Map(
    Object.entries(pack.operations)
      .filter(([, operation]) => operation.request !== undefined)
      .map(([name, operation]) => [name, operation.request!.value])
  );
}

export function routeFilePath(file: string): string {
  return path.join(ROUTES, file);
}
