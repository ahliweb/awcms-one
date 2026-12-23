/**
 * Which `Idempotency-Key` a commerce admin screen sends (issue #699).
 *
 * A key drawn inside a click handler is new on every click, so a click after a
 * lost answer saves the work twice. The screens therefore send through
 * `commerceSend`, which keeps the key until the request has succeeded. The few
 * sources that set the header themselves are listed here with their reason.
 *
 * Pure: reads the client scripts, no database and no browser.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { beforeAll, describe, expect, test } from "bun:test";
// TypeScript 7 has its parser in the native compiler; the synchronous client
// does not start under Bun, the asynchronous one does.
import * as ts from "typescript/ast";
import { API } from "typescript/async";

import { listFilesRecursive } from "../scripts/lib/repo-files";
import { astroScripts } from "../scripts/lib/single-flight-scan";
import { stripComments } from "../scripts/lib/source-text";

const ROOT = path.resolve(import.meta.dir, "..");
const COMMERCE =
  /(?:^|\/)(?:commerce[^/]*|front-desk[^/]*|Commerce[^/]*)(?:\/|\.)/;

const OWN_KEY: Record<string, string> = {
  "src/lib/ui/commerce-send-client.ts": "the sender itself",
  "src/lib/ui/commerce-catalog-import-client.ts": "one key per reviewed file",
  "src/lib/ui/commerce-products-bulk-client.ts":
    "one key per product and run; the two routes do not read it",
  "src/pages/admin/commerce-pos.astro":
    "one key per cart: a cart changed after a lost answer is refused, not sold twice",
  "src/pages/admin/commerce-customers.astro":
    "a data export is not stored, so the server cannot give it back a second time",
  "src/pages/admin/commerce-reports.astro":
    "a second press asks for a new report file"
};

const scripts = ["src/pages/admin", "src/components", "src/lib/ui"]
  .flatMap((dir) =>
    listFilesRecursive(path.join(ROOT, dir), {
      extensions: [".astro", ".ts"],
      excludeSuffixes: [".d.ts"],
      relativeTo: ROOT
    })
  )
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => COMMERCE.test(file))
  .sort()
  .map((file) => {
    const text = readFileSync(path.join(ROOT, file), "utf8");
    return {
      file,
      code: stripComments(file.endsWith(".astro") ? astroScripts(text) : text)
    };
  });

const having = (pattern: RegExp): string[] =>
  scripts.filter(({ code }) => pattern.test(code)).map(({ file }) => file);

/** `file` and the components and client modules it is built from. */
function reach(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  const text = readFileSync(path.join(ROOT, file), "utf8");
  for (const [, specifier] of text.matchAll(/\bfrom\s+"(\.[^"]+)"/g)) {
    const target = path.posix.join(path.posix.dirname(file), specifier!);
    const next = target.endsWith(".astro") ? target : `${target}.ts`;
    if (
      /^src\/(?:components|lib\/ui)\//.test(next) &&
      existsSync(path.join(ROOT, next))
    ) {
      reach(next, seen);
    }
  }
  return seen;
}

describe("the Idempotency-Key of the commerce admin screens", () => {
  test("the scan sees the screens and their client modules", () => {
    expect(scripts.length).toBeGreaterThan(45);
    expect(having(/\bcommerceSend\b/).length).toBeGreaterThan(12);
  });

  test("no screen draws a key with crypto.randomUUID, which a plain-http address does not have", () => {
    expect(having(/\brandomUUID\b/)).toEqual([]);
  });

  test("only the listed sources draw a key and set the header themselves", () => {
    const listed = Object.keys(OWN_KEY).sort();
    expect(having(/["']Idempotency-Key["']/i)).toEqual(listed);
    expect(having(/\b(?:newKey|createIdempotencyKeySource)\b/)).toEqual(listed);
  });

  test("every page that sends can ask whether a late press is a new request", () => {
    const sending = scripts
      .map(({ file }) => file)
      .filter(
        (file) =>
          file.startsWith("src/pages/admin/") &&
          reach(file).has("src/lib/ui/commerce-send-client.ts")
      );
    expect(sending.length).toBeGreaterThan(12);
    expect(
      sending.filter(
        (page) => !reach(page).has("src/components/CommerceConfirmDialog.astro")
      )
    ).toEqual([]);
  });
});

// Issue #706: an answer that did not come must not read as "could not save".
// Checked per handler, not per file: one covered handler would hide the others.
const SENDERS = new Set(["commerceSend", "commerceRequest"]);
/** What a handler reaches when it tells "no answer" apart from a refusal. */
const ANSWER_AWARE = new Set([
  "commerceFailureText",
  "commerceMutateAndReload",
  "isOutcomeUnknown"
]);
const WIRING = new Set([
  "onAction",
  "onSubmit",
  "onSubmitAll",
  "addEventListener"
]);

/**
 * Handlers that do not tell "no answer" apart yet. The counter's checkout does;
 * parking and resuming a sale were outside the scope of issue #706.
 */
const KNOWN_SILENT = [
  'src/pages/admin/commerce-pos.astro: onAction("#pos-hold")',
  'src/pages/admin/commerce-pos.astro: onAction("#pos-resume")'
];

const calleeName = ({ expression }: ts.CallExpression): string =>
  ts.isIdentifier(expression)
    ? expression.text
    : ts.isPropertyAccessExpression(expression)
      ? expression.name.text
      : "";

function calls(node: ts.Node): ts.CallExpression[] {
  const found: ts.CallExpression[] = [];
  const visit = (child: ts.Node): void => {
    if (ts.isCallExpression(child)) found.push(child);
    child.forEachChild(visit);
  };
  visit(node);
  return found;
}

/**
 * The callback wired to the element or the function declaration around the call,
 * else the top-level statement.
 */
function handlerOf(call: ts.CallExpression): ts.Node {
  let node: ts.Node = call;
  while (node.parent && !ts.isSourceFile(node.parent)) {
    if (ts.isFunctionDeclaration(node)) return node;
    const { parent } = node;
    if (
      (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
      ts.isCallExpression(parent) &&
      WIRING.has(calleeName(parent)) &&
      parent.arguments.includes(node)
    ) {
      return node;
    }
    node = parent;
  }
  return node;
}

/** The top-level functions of one script, by name. */
function topLevelFunctions(source: ts.SourceFile): Map<string, ts.Node> {
  const functions = new Map<string, ts.Node>();
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      functions.set(statement.name.text, statement);
    } else if (ts.isVariableStatement(statement)) {
      for (const { name, initializer } of statement.declarationList
        .declarations) {
        if (
          ts.isIdentifier(name) &&
          initializer &&
          (ts.isArrowFunction(initializer) ||
            ts.isFunctionExpression(initializer))
        ) {
          functions.set(name.text, initializer);
        }
      }
    }
  }
  return functions;
}

function reachesAnswerText(
  node: ts.Node,
  functions: Map<string, ts.Node>,
  seen = new Set<string>()
): boolean {
  return calls(node).some((call) => {
    if (!ts.isIdentifier(call.expression)) return false;
    const name = call.expression.text;
    if (ANSWER_AWARE.has(name)) return true;
    const next = functions.get(name);
    if (!next || seen.has(name)) return false;
    seen.add(name);
    return reachesAnswerText(next, functions, seen);
  });
}

function describeHandler(handler: ts.Node, source: ts.SourceFile): string {
  const wiring = handler.parent;
  return ts.isCallExpression(wiring)
    ? `${calleeName(wiring)}(${wiring.arguments[0]!.getText(source)})`
    : handler.getText(source).split("\n")[0]!;
}

/** Every handler of one script that sends a keyed request, and the silent ones. */
function sendingHandlers(
  file: string,
  source: ts.SourceFile
): { all: string[]; silent: string[] } {
  const functions = topLevelFunctions(source);
  const handlers = new Set(
    calls(source)
      .filter(
        (call) =>
          ts.isIdentifier(call.expression) && SENDERS.has(call.expression.text)
      )
      .map(handlerOf)
  );
  const all: string[] = [];
  const silent: string[] = [];
  for (const handler of handlers) {
    const label = `${file}: ${describeHandler(handler, source)}`;
    all.push(label);
    if (!reachesAnswerText(handler, functions)) silent.push(label);
  }
  return { all, silent };
}

async function scanHandlers(): Promise<ReturnType<typeof sendingHandlers>[]> {
  const api = new API();
  try {
    const found = [];
    for (const { file } of scripts) {
      if (file === "src/lib/ui/commerce-send-client.ts") continue;
      const text = readFileSync(path.join(ROOT, file), "utf8");
      const lease = await api.createSourceFile(
        path.join(ROOT, `${file}.ts`),
        file.endsWith(".astro") ? astroScripts(text) : text
      );
      found.push(sendingHandlers(file, lease.sourceFile));
      await lease.dispose();
    }
    return found;
  } finally {
    await api.close();
  }
}

describe("an answer that did not come (Issue #706)", () => {
  let handlers: Awaited<ReturnType<typeof scanHandlers>> = [];
  beforeAll(async () => {
    handlers = await scanHandlers();
  }, 60_000);

  test("the scan sees every handler, not only every file", () => {
    expect(handlers.flatMap(({ all }) => all).length).toBeGreaterThan(35);
  });

  test("every handler that sends a keyed request can say that no answer came", () => {
    expect(handlers.flatMap(({ silent }) => silent)).toEqual(KNOWN_SILENT);
  });
});
