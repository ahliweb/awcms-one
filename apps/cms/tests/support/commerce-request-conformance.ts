/**
 * Checks a request body against the generated OpenAPI bundle (issue #724): the
 * counterpart of `assertResponseConforms` (`contract-conformance.ts`, the
 * core's file), which looks at JSON answers only. `responseExample` hands out
 * what the contract shows as an answer, also a CSV file.
 */
import { expect, test } from "bun:test";

import type { AnySchema, ValidateFunction } from "ajv";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

import { EXAMPLE_FORMATS } from "../../scripts/api-contract-examples";
import { ROOT_ID, createAjv, seg } from "../../scripts/api-contract-lint";
import { BUNDLED_PATH } from "../../scripts/openapi-bundle";

type Node = Record<string, any>;

let cached: { doc: Node; ajv: ReturnType<typeof createAjv> } | undefined;
const compiled = new Map<string, ValidateFunction>();

function load(): { doc: Node; ajv: ReturnType<typeof createAjv> } {
  if (!cached) {
    const doc = parseYaml(
      readFileSync(path.resolve(process.cwd(), BUNDLED_PATH), "utf8")
    ) as Node;
    const ajv = createAjv(doc, EXAMPLE_FORMATS);
    ajv.addSchema(doc as AnySchema, ROOT_ID);
    cached = { doc, ajv };
  }
  return cached;
}

/** What the contract has against this JSON body, or null when it accepts it. */
export function requestProblem(
  method: string,
  route: string,
  body: unknown
): string | null {
  const pointer = `/paths/${seg(route)}/${method.toLowerCase()}/requestBody/content/application~1json/schema`;
  let validate = compiled.get(pointer);
  if (!validate) {
    validate = load().ajv.compile({ $ref: `${ROOT_ID}#${pointer}` });
    compiled.set(pointer, validate);
  }
  if (validate(body)) return null;
  const error = validate.errors?.[0];
  return `${method.toUpperCase()} ${route}: ${error?.instancePath || "(root)"} ${error?.message ?? "is invalid"}`;
}

/** The names of the top-level fields that the contract offers for this body. */
export function requestFields(method: string, route: string): string[] {
  const { doc } = load();
  const names = new Set<string>();
  const collect = (schema: Node): void => {
    if (typeof schema.$ref === "string") {
      collect(doc.components.schemas[schema.$ref.split("/").at(-1)!]);
      return;
    }
    if (schema.oneOf || schema.anyOf) {
      throw new Error(
        `${method.toUpperCase()} ${route} offers its fields as alternatives, and this helper reads one list only.`
      );
    }
    Object.keys(schema.properties ?? {}).forEach((name) => names.add(name));
    (schema.allOf ?? []).forEach(collect);
  };
  collect(
    doc.paths[route][method.toLowerCase()].requestBody.content[
      "application/json"
    ].schema
  );
  return [...names].sort();
}

/** The example of this operation's `200`: parsed JSON, or the text of a file. */
export function responseExample(
  method: string,
  route: string,
  type = "application/json"
): any {
  const answer =
    load().doc.paths[route]?.[method.toLowerCase()]?.responses?.["200"];
  const example = answer?.content?.[type]?.example;
  if (example === undefined) {
    throw new Error(
      `${method.toUpperCase()} ${route} shows no ${type} example.`
    );
  }
  return example;
}

/** The request bodies of one operation. */
export type RequestBodies = {
  method: string;
  route: string;
  /** Missing where the route reads the body itself; its side is then tested with the route. */
  validate?: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, or a value is wrong. */
  refused: Record<string, unknown>[];
};

/** Registers the tests that hold the contract beside the validator, or alone where there is none. */
export function testRequestBodies(operations: RequestBodies[]): void {
  for (const operation of operations) {
    const { method, route, validate, accepted, refused } = operation;
    const name = `${method.toUpperCase()} ${route.replace("/api/v1/commerce", "")}`;
    const sides = validate ? "the validator and the contract" : "the contract";
    // Read here and not in a test: the first call parses the whole contract.
    const offered = requestFields(method, route);

    test(`${name}: a body that works is accepted by ${sides}`, () => {
      expect(
        accepted.map((body) => ({
          validator: validate?.(body).valid,
          contract: requestProblem(method, route, body)
        }))
      ).toEqual(
        accepted.map(() => ({ validator: validate && true, contract: null }))
      );
    });

    test(`${name}: every field on offer works`, () => {
      expect(offered).toEqual(
        [...new Set(accepted.flatMap((body) => Object.keys(body)))].sort()
      );
    });

    test(`${name}: a body that never works is refused by ${sides}`, () => {
      expect(
        refused.map((body) => ({
          validator: validate?.(body).valid,
          contract: requestProblem(method, route, body) === null
        }))
      ).toEqual(
        refused.map(() => ({ validator: validate && false, contract: false }))
      );
    });
  }
}
