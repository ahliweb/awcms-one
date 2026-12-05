/**
 * dns-manifest.ts — `bun run dns:plan` / `dns:check` / `dns:apply` (issue #537).
 *
 * A deployment's DNS records, declared in a checked-in manifest and compared
 * with what the DNS provider actually holds:
 *
 *   bun run dns:plan  -- --manifest <file>                 # print the diff, change nothing
 *   bun run dns:check -- --manifest <file>                 # the same, exit 1 on drift
 *   bun run dns:apply -- --manifest <file>                 # make the changes, after confirmation
 *   bun run dns:apply -- --manifest <file> --allow-delete  # ...and delete what the manifest dropped
 *
 * `tools/dns-manifest/manifest.example.json` is the format, with reserved
 * example domains only. A deployment commits its own copy; this repository
 * never carries a real zone name.
 *
 * ## The three promises
 *
 * 1. **`plan` is the default and changes nothing.** `apply` needs a typed
 *    confirmation (or `--yes`), and deleting needs `--allow-delete` as well.
 * 2. **Only records the tool owns are touched.** A managed record carries
 *    `managed-by:dns-manifest` at the start of its comment
 *    (`tools/dns-manifest/records.ts`); every other record in the zone is left
 *    exactly as it is, and is never adopted.
 * 3. **The token is never printed.** It is read here, from
 *    `DNS_MANIFEST_API_TOKEN`, handed to the provider, and scrubbed from every
 *    line the command writes (`tools/dns-manifest/secret.ts`). Unset, the tool
 *    refuses to run.
 *
 * ## Layout
 *
 * This file is only the wiring to the real process. The logic is in
 * `tools/dns-manifest/`: `manifest.ts` (parse and validate), `diff.ts` (the
 * pure diff), `provider.ts` (the provider interface, the only network seam),
 * `cloudflare.ts` (its one implementation so far) and `cli.ts` (the command).
 * Cloudflare is the only provider; a second one implements `provider.ts` and
 * is registered in `cli.ts`, with no change to the diff.
 *
 * Out of scope, by the issue: registrar operations and certificates.
 */
import { readFileSync } from "node:fs";

import { runCli } from "./dns-manifest/cli.ts";

const interactive = process.stdin.isTTY === true && process.stdout.isTTY === true;

const exitCode = await runCli({
  argv: process.argv.slice(2),
  token: process.env.DNS_MANIFEST_API_TOKEN,
  readFile: (path) => readFileSync(path, "utf8"),
  stdout: (line) => console.log(line),
  stderr: (line) => console.error(line),
  fetch: (url, init) => fetch(url, init),
  confirm: interactive ? (question) => prompt(question) : undefined
});

process.exit(exitCode);
