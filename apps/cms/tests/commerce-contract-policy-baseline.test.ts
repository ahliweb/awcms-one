/**
 * The contract operations of this repository beside upstream's policy gate
 * (`scripts/api-contract-policy.ts`, `awcms` ADR-0167): which of them the gate
 * leaves alone, that this list only shrinks, and that every operation has the
 * basic shape the gate takes for granted.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

import {
  checkContractPolicy,
  createRouteRateLimitProbe
} from "../scripts/api-contract-policy";
import {
  CONTRACT_POLICY_BASELINE,
  CONTRACT_POLICY_EXCEPTIONS
} from "../scripts/api-contract-policy-baseline";
import { COMMERCE_CONTRACT_POLICY_BASELINE } from "../scripts/commerce-contract-policy-baseline";

type Node = Record<string, any>;

const METHODS = ["get", "put", "post", "delete", "patch"] as const;
const OURS = /^\S+ \/api\/v1\/(?:reports\/)?commerce(?:\/|$)/;

const bundle = parseYaml(
  readFileSync(
    path.resolve(import.meta.dir, "../openapi/awcms-public-api.openapi.yaml"),
    "utf8"
  )
) as Node;

/** `METHOD route` and the operation, by operationId. */
function operationsOf(doc: Node): Map<string, { at: string; op: Node }> {
  const found = new Map<string, { at: string; op: Node }>();
  for (const [route, item] of Object.entries(doc.paths as Node)) {
    for (const method of METHODS) {
      const op = item[method] as Node | undefined;
      if (!op) continue;
      found.set(op.operationId, { at: `${method.toUpperCase()} ${route}`, op });
    }
  }
  return found;
}

const operations = operationsOf(bundle);

/** What is wrong with the layout of an operation; empty when it is sound. */
function layoutProblems(doc: Node): string[] {
  const problems: string[] = [];
  for (const { at, op } of operationsOf(doc).values()) {
    if (Object.keys(op.responses ?? {}).length === 0) {
      problems.push(`${at}: declares no response`);
    }
    const strayKeys = Object.keys(op.requestBody ?? {}).filter((key) =>
      /^\d{3}$/.test(key)
    );
    if (strayKeys.length > 0) {
      problems.push(`${at}: responses ${strayKeys} sit in its request body`);
    }
  }
  return problems;
}

describe("the baseline of this repository's own operations", () => {
  test("is pinned to its length and to the routes it exempts", () => {
    // Bringing an operation up to the policy deletes its line and edits these
    // two values in the same diff. A new operation never adds a line.
    const lines = COMMERCE_CONTRACT_POLICY_BASELINE.map(
      (id) => `${id} ${operations.get(id)?.at}`
    );

    expect(lines.length).toBe(285);
    expect(
      new Bun.CryptoHasher("sha256").update(lines.join("\n")).digest("hex")
    ).toBe("0540d7b8bc956a234cdefec40c66bbb820fa122d2c3395e70a887647fd1bd30a");
  });

  test("names operations of this repository only, sorted and once each", () => {
    expect(
      COMMERCE_CONTRACT_POLICY_BASELINE.filter(
        (id) => !OURS.test(operations.get(id)?.at ?? "")
      )
    ).toEqual([]);
    expect([...COMMERCE_CONTRACT_POLICY_BASELINE]).toEqual(
      [...new Set(COMMERCE_CONTRACT_POLICY_BASELINE)].sort()
    );
    expect(
      COMMERCE_CONTRACT_POLICY_BASELINE.filter((id) =>
        CONTRACT_POLICY_BASELINE.includes(id)
      )
    ).toEqual([]);
  });

  test("an operation that meets the policy leaves the list", () => {
    const { violations } = checkContractPolicy(bundle, {
      baseline: CONTRACT_POLICY_BASELINE,
      exceptions: CONTRACT_POLICY_EXCEPTIONS,
      isRateLimited: createRouteRateLimitProbe()
    });
    const violating = new Set(violations.map((v) => v.operationId));

    expect(
      COMMERCE_CONTRACT_POLICY_BASELINE.filter((id) => !violating.has(id))
    ).toEqual([]);
  }, 60_000);
});

describe("the layout of every operation", () => {
  test("each one declares its responses, outside its request body", () => {
    expect(operations.size).toBeGreaterThan(1000);
    expect(layoutProblems(bundle)).toEqual([]);
  });

  test("a lost `responses:` line is reported", () => {
    const op = {
      operationId: "x",
      requestBody: { content: {}, "200": { description: "OK" } }
    };

    expect(layoutProblems({ paths: { "/x": { put: op } } })).toEqual([
      "PUT /x: declares no response",
      "PUT /x: responses 200 sit in its request body"
    ]);
  });
});
