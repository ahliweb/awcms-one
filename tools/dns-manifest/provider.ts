/**
 * provider.ts — the whole surface a DNS provider has to offer (issue #537).
 *
 * This interface is the tool's ONLY point of contact with a network. The
 * manifest parser, the diff and the report never import a provider; the
 * command layer reaches one only through these five methods. A second
 * provider is a second implementation of this file's interface and one line
 * in the command layer's registry.
 *
 * Contract every implementation keeps:
 *
 * - It never puts its credential in a value it returns or an error it throws.
 * - `listRecords` returns EVERY record of the zone (all pages), unmanaged ones
 *   included, with `ttl` reported as `"auto"` when the provider chose it.
 * - A failure is thrown as {@link ProviderError}; nothing is retried by the
 *   caller, so an implementation does its own rate limiting and back-off.
 */
import type { ProviderRecord, RecordWrite } from "./records.ts";

/** A zone as a provider addresses it. `handle` is opaque to every caller. */
export interface ZoneHandle {
  name: string;
  handle: string;
}

export interface DnsProvider {
  /** The name a manifest's `provider` field selects. */
  readonly name: string;
  /** Find the zone. `zoneId`, when the manifest has it, spares the lookup. */
  resolveZone(zone: { name: string; zoneId?: string }): Promise<ZoneHandle>;
  listRecords(zone: ZoneHandle): Promise<ProviderRecord[]>;
  createRecord(zone: ZoneHandle, record: RecordWrite): Promise<void>;
  updateRecord(zone: ZoneHandle, id: string, record: RecordWrite): Promise<void>;
  deleteRecord(zone: ZoneHandle, id: string): Promise<void>;
}

/** The one error type a provider throws. Its message is safe to print. */
export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderError";
  }
}
