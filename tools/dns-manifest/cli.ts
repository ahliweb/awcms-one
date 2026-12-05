/**
 * cli.ts — the command layer of `tools/dns-manifest.ts` (issue #537).
 *
 * Everything the command needs from the outside world arrives as an argument
 * of {@link runCli}: the arguments, the token, how to read a file, where to
 * print, how to ask for confirmation, which providers exist. The entry point
 * supplies the real ones; `tests/dns-manifest-cli.test.mjs` supplies fakes.
 * This file itself reads no environment variable and opens no socket.
 *
 * ## Exit codes
 *
 * | Code | Meaning |
 * | ---- | ------- |
 * | 0    | `plan`: the plan was printed (with `--check`: and there is no drift). `apply`: every change it was allowed to make was made, and no record is in conflict. |
 * | 1    | `plan --check`: drift. `apply`: a request failed, or a record is in conflict. |
 * | 2    | The command did not run: bad arguments, an invalid manifest, no token, no confirmation. |
 */
import { createCloudflareProvider, type FetchLike } from "./cloudflare.ts";
import { diffZone, zoneHasDrift, type ZonePlan } from "./diff.ts";
import { parseManifest, type Manifest } from "./manifest.ts";
import { ProviderError, type DnsProvider, type ZoneHandle } from "./provider.ts";
import { MANAGED_MARKER, describeRecord, toRecordWrite, type DesiredRecord } from "./records.ts";
import { createScrubber, safeForeignText } from "./secret.ts";

/** The environment variable the entry point reads the token from. */
export const TOKEN_ENV_NAME = "DNS_MANIFEST_API_TOKEN";

/** What an operator types to confirm an interactive apply. */
export const CONFIRMATION_WORD = "apply";

export const EXIT_OK = 0;
export const EXIT_DRIFT_OR_FAILURE = 1;
export const EXIT_NOT_RUN = 2;

export interface ProviderContext {
  token: string;
  fetch: FetchLike;
}

export type ProviderFactory = (context: ProviderContext) => DnsProvider;

export interface CliDeps {
  argv: string[];
  /** The API token, or undefined/empty when the environment has none. */
  token: string | undefined;
  readFile: (path: string) => string;
  stdout: (line: string) => void;
  stderr: (line: string) => void;
  fetch: FetchLike;
  /** Asks the operator a question; absent when there is no terminal to ask on. */
  confirm?: (question: string) => Promise<string | null> | string | null;
  /** Provider name -> factory. Defaults to {@link DEFAULT_PROVIDERS}. */
  providers?: Record<string, ProviderFactory>;
}

export const DEFAULT_PROVIDERS: Record<string, ProviderFactory> = {
  cloudflare: (context) => createCloudflareProvider({ token: context.token, fetch: context.fetch })
};

export const USAGE = `Usage:
  bun tools/dns-manifest.ts [plan] --manifest <file> [--check]
  bun tools/dns-manifest.ts apply  --manifest <file> [--yes] [--allow-delete]

Commands:
  plan    (default) Read the provider's records and print what would change. Changes nothing.
  apply   Make the changes of the plan, after confirmation.

Options:
  --manifest <file>  The DNS manifest (JSON). Required.
  --check            plan only: exit 1 when the zone does not match the manifest.
  --yes              apply only: confirm without the interactive question.
  --allow-delete     apply only: also delete managed records the manifest no longer lists.
  --help             Show this text.

The API token is read from the ${TOKEN_ENV_NAME} environment variable and is never printed.
Only records whose comment starts with "${MANAGED_MARKER}" are ever updated or deleted.`;

interface ParsedArgs {
  command: "plan" | "apply";
  manifestPath: string;
  check: boolean;
  yes: boolean;
  allowDelete: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): { ok: true; args: ParsedArgs } | { ok: false; error: string } {
  const args: ParsedArgs = { command: "plan", manifestPath: "", check: false, yes: false, allowDelete: false, help: false };
  let commandSeen = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--check") args.check = true;
    else if (arg === "--yes") args.yes = true;
    else if (arg === "--allow-delete") args.allowDelete = true;
    else if (arg === "--manifest") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) return { ok: false, error: "--manifest needs a file path." };
      args.manifestPath = value;
      index += 1;
    } else if (arg.startsWith("--manifest=")) {
      args.manifestPath = arg.slice("--manifest=".length);
    } else if (!arg.startsWith("-") && !commandSeen && (arg === "plan" || arg === "apply")) {
      args.command = arg;
      commandSeen = true;
    } else {
      return { ok: false, error: `unknown argument "${arg}".` };
    }
  }
  if (args.help) return { ok: true, args };
  if (args.manifestPath === "") return { ok: false, error: "--manifest <file> is required." };
  if (args.command === "plan" && (args.yes || args.allowDelete)) {
    return { ok: false, error: "--yes and --allow-delete belong to apply; plan changes nothing." };
  }
  if (args.command === "apply" && args.check) {
    return { ok: false, error: "--check belongs to plan." };
  }
  return { ok: true, args };
}

function settings(record: DesiredRecord): string {
  const parts = [`ttl ${record.ttl}`];
  if (record.proxied) parts.push("proxied");
  if (record.priority !== undefined) parts.push(`priority ${record.priority}`);
  return parts.join(", ");
}

/** The plan of one zone as printable lines. Pure. */
export function renderZonePlan(plan: ZonePlan): string[] {
  const lines = [`Zone ${plan.zone}`];
  for (const action of plan.creates) {
    lines.push(`  + create     ${describeRecord(action.record)} (${settings(action.record)})`);
  }
  for (const action of plan.updates) {
    lines.push(`  ~ update     ${describeRecord(action.record)}`);
    for (const change of action.changes) lines.push(`      ${change.field}: ${change.from} -> ${change.to}`);
  }
  for (const action of plan.deletes) {
    lines.push(`  - delete     ${describeRecord(action.existing)}`);
  }
  for (const action of plan.conflicts) {
    lines.push(`  ! conflict   ${describeRecord(action.record)}`);
    lines.push(`      ${action.reason}`);
  }
  for (const action of plan.unchanged) {
    lines.push(`  = unchanged  ${describeRecord(action.record)}`);
  }
  lines.push(`  (${plan.unmanagedCount} unmanaged record(s) in this zone are not this tool's and are left alone)`);
  return lines;
}

interface Totals {
  creates: number;
  updates: number;
  deletes: number;
  unchanged: number;
  conflicts: number;
}

function totalsOf(plans: ZonePlan[]): Totals {
  const sum = (pick: (plan: ZonePlan) => number) => plans.reduce((total, plan) => total + pick(plan), 0);
  return {
    creates: sum((plan) => plan.creates.length),
    updates: sum((plan) => plan.updates.length),
    deletes: sum((plan) => plan.deletes.length),
    unchanged: sum((plan) => plan.unchanged.length),
    conflicts: sum((plan) => plan.conflicts.length)
  };
}

function summaryLine(totals: Totals): string {
  return (
    `Summary: ${totals.creates} to create, ${totals.updates} to update, ${totals.deletes} to delete, ` +
    `${totals.unchanged} unchanged, ${totals.conflicts} in conflict.`
  );
}

interface PlannedZone {
  handle: ZoneHandle;
  plan: ZonePlan;
}

async function planAll(manifest: Manifest, provider: DnsProvider): Promise<PlannedZone[]> {
  const planned: PlannedZone[] = [];
  for (const zone of manifest.zones) {
    const handle = await provider.resolveZone(zone);
    const existing = await provider.listRecords(handle);
    planned.push({ handle, plan: diffZone(zone.name, zone.records, existing) });
  }
  return planned;
}

/** Run the command. Resolves to the process exit code; never throws, never exits. */
export async function runCli(deps: CliDeps): Promise<number> {
  const scrub = createScrubber(deps.token);
  // Every line the command prints goes through the scrubber, whatever built it.
  const out = (line: string) => deps.stdout(scrub(line));
  const err = (line: string) => deps.stderr(scrub(line));

  try {
    const parsed = parseArgs(deps.argv);
    if (!parsed.ok) {
      err(`dns-manifest: ${parsed.error}`);
      err(USAGE);
      return EXIT_NOT_RUN;
    }
    const args = parsed.args;
    if (args.help) {
      out(USAGE);
      return EXIT_OK;
    }

    let text: string;
    try {
      text = deps.readFile(args.manifestPath);
    } catch (error) {
      err(`dns-manifest: cannot read the manifest "${args.manifestPath}" (${safeForeignText((error as Error)?.message, scrub)}).`);
      return EXIT_NOT_RUN;
    }
    const result = parseManifest(text);
    if (!result.ok) {
      err(`dns-manifest: the manifest "${args.manifestPath}" is not valid:`);
      for (const problem of result.errors) err(`  - ${problem}`);
      return EXIT_NOT_RUN;
    }
    const manifest = result.manifest;

    const providers = deps.providers ?? DEFAULT_PROVIDERS;
    const factory = Object.hasOwn(providers, manifest.provider) ? providers[manifest.provider] : undefined;
    if (!factory) {
      err(`dns-manifest: unknown provider "${manifest.provider}". Known: ${Object.keys(providers).sort().join(", ")}.`);
      return EXIT_NOT_RUN;
    }

    if (typeof deps.token !== "string" || deps.token.trim() === "") {
      err(
        `dns-manifest: ${TOKEN_ENV_NAME} is not set. Refusing to run: without a token the provider's ` +
          `records cannot be read, and a plan made without reading them would be a guess.`
      );
      return EXIT_NOT_RUN;
    }

    const provider = factory({ token: deps.token, fetch: deps.fetch });

    out(`DNS manifest ${args.command}: provider ${provider.name}, manifest ${args.manifestPath}`);
    const planned = await planAll(manifest, provider);
    for (const { plan } of planned) {
      out("");
      for (const line of renderZonePlan(plan)) out(line);
    }
    const plans = planned.map((entry) => entry.plan);
    const totals = totalsOf(plans);
    const drift = plans.some(zoneHasDrift);
    out("");
    out(summaryLine(totals));

    if (args.command === "plan") {
      out(drift ? "Drift: the provider does not match the manifest." : "In sync: the provider matches the manifest.");
      if (totals.conflicts > 0) {
        out("A record in conflict is not this tool's to change; resolve it by hand (see the reason printed with it).");
      }
      return args.check && drift ? EXIT_DRIFT_OR_FAILURE : EXIT_OK;
    }

    // apply
    const deletesAllowed = args.allowDelete;
    const writes = totals.creates + totals.updates + (deletesAllowed ? totals.deletes : 0);
    if (!deletesAllowed && totals.deletes > 0) {
      out(`${totals.deletes} deletion(s) withheld: pass --allow-delete to delete managed records the manifest no longer lists.`);
    }
    if (writes === 0) {
      out("Nothing to apply.");
    } else {
      if (!args.yes) {
        if (!deps.confirm) {
          err("dns-manifest: apply needs confirmation, and there is no terminal to ask on. Review the plan above, then pass --yes.");
          return EXIT_NOT_RUN;
        }
        const answer = await deps.confirm(`Type "${CONFIRMATION_WORD}" to make ${writes} change(s):`);
        if ((answer ?? "").trim() !== CONFIRMATION_WORD) {
          err("dns-manifest: not confirmed. Nothing was changed.");
          return EXIT_NOT_RUN;
        }
      }

      let done = 0;
      try {
        for (const { handle, plan } of planned) {
          // Deletes first: a record that must go may be what blocks a create.
          if (deletesAllowed) {
            for (const action of plan.deletes) {
              await provider.deleteRecord(handle, action.existing.id);
              done += 1;
              out(`  deleted  ${describeRecord(action.existing)}`);
            }
          }
          for (const action of plan.updates) {
            await provider.updateRecord(handle, action.existing.id, toRecordWrite(action.record));
            done += 1;
            out(`  updated  ${describeRecord(action.record)}`);
          }
          for (const action of plan.creates) {
            await provider.createRecord(handle, toRecordWrite(action.record));
            done += 1;
            out(`  created  ${describeRecord(action.record)}`);
          }
        }
      } catch (error) {
        err(`dns-manifest: stopped after ${done} of ${writes} change(s): ${describeError(error, scrub)}`);
        err("Run plan again to see what is left; apply is safe to repeat.");
        return EXIT_DRIFT_OR_FAILURE;
      }
      out(`Applied ${done} change(s).`);
    }

    if (totals.conflicts > 0) {
      err(`dns-manifest: ${totals.conflicts} record(s) in conflict were not written; the manifest is not fully applied.`);
      return EXIT_DRIFT_OR_FAILURE;
    }
    return EXIT_OK;
  } catch (error) {
    err(`dns-manifest: ${describeError(error, scrub)}`);
    return error instanceof ProviderError ? EXIT_DRIFT_OR_FAILURE : EXIT_NOT_RUN;
  }
}

/** An error as one printable line: the message only, never a stack, never the token. */
function describeError(error: unknown, scrub: (text: string) => string): string {
  if (error instanceof ProviderError) return scrub(error.message);
  return `unexpected error (${safeForeignText((error as Error)?.message ?? error, scrub)}).`;
}
