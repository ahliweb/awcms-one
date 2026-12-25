/**
 * The ids that a request to the store carries (Issue #755), read from the contract and from the route files: a new route or field takes
 * part in the tests by itself.
 *
 * "An id" is what the contract declares as `format: uuid`: a part of the address, of the query or of the JSON body. An order code, a
 * slug, a kind or a token is not one. What is only named like an id is listed apart, so that a test can ask why.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

import { listFilesRecursive } from "../../scripts/lib/repo-files";

const CMS_ROOT = path.resolve(import.meta.dir, "../..");
const ROUTES = path.join(CMS_ROOT, "src/pages/api/v1/commerce");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

/** A parameter or a field with such a name carries an id: `id`, `productId`, `resourceIds`. */
const ID_NAME = /^id$|Ids?$/;

type AnyRecord = Record<string, unknown>;

export type StoreOperation = {
  /** `PATCH /api/v1/commerce/orders/{id}/status`, as the contract writes it. */
  name: string;
  method: (typeof METHODS)[number];
  /** The route file, relative to `src/pages/api/v1/commerce`. */
  file: string;
  /** Every parameter of the address, in order. */
  params: string[];
  /** Those of them that are ids. */
  ids: string[];
  /** The ids in the query. */
  queryIds: string[];
  /** The ids in the JSON body: `customerId`, `lines[].productId`, `productIds[]`. */
  bodyIds: string[];
  /** What is named like an id without being declared as one: `{sessionId}`, `?productId`, `lines[].productId`. */
  undeclaredIds: string[];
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

function isId(doc: AnyRecord, schema: unknown): boolean {
  if (!schema) return false;
  const own = resolve(doc, schema);
  const choices = [own.oneOf, own.anyOf].flat().filter(Boolean);
  return own.format === "uuid" || choices.some((choice) => isId(doc, choice));
}

/** Where in a JSON body of this schema the ids stand. */
function idsInBody(doc: AnyRecord, schema: unknown, at = ""): string[] {
  if (!schema) return [];
  const own = resolve(doc, schema);
  if (isId(doc, own)) return [at];
  const parts = [own.allOf, own.oneOf, own.anyOf].flat().filter(Boolean);
  const fields = Object.entries((own.properties ?? {}) as AnyRecord);
  return [
    ...parts.flatMap((part) => idsInBody(doc, part, at)),
    ...idsInBody(doc, own.items, `${at}[]`),
    ...fields.flatMap(([name, field]) =>
      idsInBody(doc, field, at ? `${at}.${name}` : name)
    )
  ];
}

/** Where in a JSON body of this schema a field is named like an id without being declared as one. */
function undeclaredIdsInBody(
  doc: AnyRecord,
  schema: unknown,
  at = ""
): string[] {
  if (!schema) return [];
  const own = resolve(doc, schema);
  const parts = [own.allOf, own.oneOf, own.anyOf].flat().filter(Boolean);
  const fields = Object.entries((own.properties ?? {}) as AnyRecord);
  return [
    ...parts.flatMap((part) => undeclaredIdsInBody(doc, part, at)),
    ...undeclaredIdsInBody(doc, own.items, `${at}[]`),
    ...fields.flatMap(([name, field]) => {
      const here = at ? `${at}.${name}` : name;
      if (idsInBody(doc, field, here).includes(here)) return [];
      if (idsInBody(doc, field, here).includes(`${here}[]`)) return [];
      return ID_NAME.test(name)
        ? [here]
        : undeclaredIdsInBody(doc, field, here);
    })
  ];
}

/** `orders/[id]/index.ts` is the address `/api/v1/commerce/orders/{id}`. */
function addressOf(file: string): string {
  const route = file.replace(/\.ts$/, "").replace(/\/index$/, "");
  return `/api/v1/commerce/${route.replace(/\[(\w+)\]/g, "{$1}")}`;
}

export function listStoreOperations(): StoreOperation[] {
  const doc = readContract();
  const paths = doc.paths as Record<string, AnyRecord>;
  const operations: StoreOperation[] = [];
  for (const file of listFilesRecursive(ROUTES, {
    extensions: [".ts"],
    relativeTo: ROUTES
  }).sort()) {
    const address = addressOf(file);
    const params = [...address.matchAll(/\{(\w+)\}/g)].map(
      (match) => match[1]!
    );
    const item = paths[address];
    if (!item) throw new Error(`the contract has no path ${address}`);
    for (const method of METHODS) {
      const operation = item[method.toLowerCase()] as AnyRecord | undefined;
      if (!operation) continue;
      const declared = [
        ...((item.parameters as unknown[]) ?? []),
        ...((operation.parameters as unknown[]) ?? [])
      ].map((parameter) => resolve(doc, parameter));
      const idsOf = (place: string) =>
        declared
          .filter(
            (parameter) => parameter.in === place && isId(doc, parameter.schema)
          )
          .map((parameter) => String(parameter.name));
      const undeclared = declared.filter(
        ({ name, schema }) => ID_NAME.test(String(name)) && !isId(doc, schema)
      );
      const content = resolve(doc, operation.requestBody ?? {}).content as
        Record<string, AnyRecord> | undefined;
      const body = content?.["application/json"]?.schema;
      operations.push({
        name: `${method} ${address}`,
        method,
        file,
        params,
        ids: params.filter((name) => idsOf("path").includes(name)),
        queryIds: idsOf("query"),
        bodyIds: [...new Set(idsInBody(doc, body))],
        undeclaredIds: [
          ...new Set([
            ...undeclared.map(({ name, in: place }) =>
              place === "query" ? `?${name}` : `{${name}}`
            ),
            ...undeclaredIdsInBody(doc, body)
          ])
        ]
      });
    }
  }
  return operations;
}

/** A copy of the body in which the id at `place` (`lines[].productId`) has another value. */
export function withIdInBody(
  body: unknown,
  place: string,
  id: string
): unknown {
  const copy = structuredClone(body ?? {}) as AnyRecord;
  let at = copy;
  const steps = place.split(".");
  for (const [index, step] of steps.entries()) {
    const name = step.replace("[]", "");
    const isList = step !== name;
    if (index === steps.length - 1) {
      at[name] = isList ? [id] : id;
    } else {
      const inside = isList ? (at[name] as unknown[])?.[0] : at[name];
      const next = (inside ?? {}) as AnyRecord;
      at[name] = isList ? [next] : next;
      at = next;
    }
  }
  return copy;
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
