/**
 * A CSV answer beside its contract (issue #724). `assertResponseConforms` reads
 * JSON answers only, so a CSV answer is compared by its header line: the one of
 * the server with the one of the example in the bundled contract.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

import { BUNDLED_PATH } from "../../scripts/openapi-bundle";

type Node = Record<string, any>;

let cached: Node | undefined;

/** The CSV example of this operation's `200`, or null when it declares none. */
export function csvExample(route: string): string | null {
  cached ??= parseYaml(
    readFileSync(path.resolve(process.cwd(), BUNDLED_PATH), "utf8")
  ) as Node;
  const example =
    cached.paths[route]?.get?.responses?.["200"]?.content?.["text/csv"]
      ?.example;
  return typeof example === "string" ? example : null;
}
