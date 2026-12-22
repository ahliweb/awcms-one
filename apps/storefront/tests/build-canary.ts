/**
 * The build output canary (issue #639): after a stub-backed build, no
 * build-time secret value and no personal data may be in what it wrote.
 *
 * Two checks, with different reach:
 *
 * - **Secrets** are searched in EVERY file under `dist/`, the server half and
 *   binaries included, as the exact values the build was given.
 * - **Personal data** is judged on the published static output (`dist/client/`)
 *   by the detector of `bun run audit:data-pribadi`
 *   (`packages/gerbang/lib/data-pribadi.mjs`), not by a second one.
 *   `dist/server/` is left out: it is not published, and it bundles third-party
 *   code with its authors' copyright lines.
 *
 * ## What is not a finding
 *
 * The stub build renders the reference store's published contact and the
 * newsletter form's placeholder. The gate's own allow-list already records
 * each of those, with a reason, against a source file. This module reads those
 * entries for the files a build takes its content from (`apps/storefront/src/`
 * and the stub fixtures) and blanks exactly the addresses and numbers those
 * files hold before scanning. Any other address or number still fails, and no
 * allow-list entry exists for `dist/`.
 *
 * ## Private stub data
 *
 * The stub's customer is made of placeholder values, which the detector
 * ignores by design. So the customer's e-mail address is also searched for, as
 * an exact value, in the published output: no page may be built with it.
 *
 * A finding names a path, a line and a category. It never carries the value.
 *
 * Not a test file itself (no `.test.` in the name).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { scanText } from "../../../packages/gerbang/lib/data-pribadi.mjs";
import { EMAIL_PATTERN, MOBILE_PHONE_PATTERN } from "../../../packages/gerbang/lib/data-pribadi-config.mjs";

const REPO_ROOT = new URL("../../../", import.meta.url).pathname;
const ALLOWLIST_PATH = "packages/gerbang/data-pribadi-allowlist.json";
/** Allow-list entries under these paths describe content a stub build renders. */
const BUILD_INPUT_PREFIXES = ["apps/storefront/src/", "apps/storefront/tests/fixtures/"];

const CUSTOMER_FIXTURE_PATH = "apps/storefront/tests/fixtures/awcms/customer-accounts.json";

export type CanaryFinding = { path: string; line: number; category: string };

export type PublicValues = { emails: ReadonlySet<string>; phones: ReadonlySet<string> };

/** One mobile number in one form, whatever its separators and `0`/`+62` prefix. */
function phoneKey(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^0/, "62");
}

/** The addresses and numbers the gate's allow-list already accepts in the build's inputs. */
export function allowListedPublicValues(): PublicValues {
  const emails = new Set<string>();
  const phones = new Set<string>();
  const { entries } = JSON.parse(readFileSync(join(REPO_ROOT, ALLOWLIST_PATH), "utf8")) as {
    entries: { path: string; category: string; line?: number }[];
  };

  for (const entry of entries) {
    if (!BUILD_INPUT_PREFIXES.some((prefix) => entry.path.startsWith(prefix))) continue;
    const file = join(REPO_ROOT, entry.path);
    if (!existsSync(file)) continue;
    // An entry may name one file or a directory prefix.
    const sources = statSync(file).isDirectory() ? listAllFiles(file) : [file];
    for (const sourcePath of sources) {
      const source = readFileSync(sourcePath, "utf8");
      const text = entry.line === undefined ? source : (source.split("\n")[entry.line - 1] ?? "");
      if (entry.category === "email") {
        for (const match of text.matchAll(EMAIL_PATTERN)) emails.add(match[0].toLowerCase());
      }
      if (entry.category === "mobile-phone") {
        for (const match of text.matchAll(MOBILE_PHONE_PATTERN)) phones.add(phoneKey(match[0]));
      }
    }
  }

  return { emails, phones };
}

/** The stub customers' e-mail addresses, which no published file may hold. */
export function privateFixtureValues(): string[] {
  const accounts = JSON.parse(readFileSync(join(REPO_ROOT, CUSTOMER_FIXTURE_PATH), "utf8")) as { email?: string }[];
  const values = accounts.flatMap((account) => (account.email ? [account.email] : []));
  if (values.length === 0) throw new Error("build canary: the customer fixture holds no e-mail address to search for");
  return values;
}

function listAllFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? listAllFiles(full) : [full];
  });
}

/**
 * Scan a build directory. `secrets` maps a variable NAME to the value the
 * build was given; the name is what a finding reports.
 */
export function scanBuildOutput(
  distDir: string,
  secrets: Readonly<Record<string, string>>,
  allowed: PublicValues = allowListedPublicValues(),
  privateValues: readonly string[] = privateFixtureValues()
): CanaryFinding[] {
  const findings: CanaryFinding[] = [];

  for (const file of listAllFiles(distDir)) {
    const path = relative(distDir, file).split(sep).join("/");
    const content = readFileSync(file);

    const search = (value: string, category: string) => {
      for (let at = content.indexOf(value); at !== -1; at = content.indexOf(value, at + 1)) {
        const line = content.subarray(0, at).toString("utf8").split("\n").length;
        findings.push({ path, line, category });
      }
    };

    for (const [name, value] of Object.entries(secrets)) {
      if (value === "") throw new Error(`build canary: ${name} is empty, so there is nothing to search for`);
      search(value, `build-secret:${name}`);
    }
    if (path.startsWith("client/")) {
      for (const value of privateValues) search(value, "private-fixture:customer-email");
    }

    // A NUL byte near the start means the file is not text, as the gate judges it.
    if (!path.startsWith("client/") || content.subarray(0, 8192).includes(0)) continue;

    const text = content
      .toString("utf8")
      .replace(EMAIL_PATTERN, (match) => (allowed.emails.has(match.toLowerCase()) ? "" : match))
      .replace(MOBILE_PHONE_PATTERN, (match) => (allowed.phones.has(phoneKey(match)) ? "" : match));
    for (const { line, category } of scanText(text)) findings.push({ path, line, category });
  }

  return findings;
}

/** Throws, naming every finding by path, line and category, when the build output is not clean. */
export function assertCleanBuildOutput(distDir: string, secrets: Readonly<Record<string, string>>): void {
  const findings = scanBuildOutput(distDir, secrets);
  if (findings.length === 0) return;
  const lines = findings.map(({ path, line, category }) => `  ${path}:${line} [${category}]`);
  throw new Error(`build canary: ${findings.length} finding(s) in the build output (values not shown)\n${lines.join("\n")}`);
}
