/**
 * records.ts — the record model `tools/dns-manifest.ts` (issue #537) shares
 * between the manifest, the diff and every provider, plus the two rules that
 * model depends on: the managed marker and content normalisation.
 *
 * Pure: no I/O, no clock, no environment. Importing it runs nothing.
 *
 * ## The managed marker
 *
 * A record this tool created carries {@link MANAGED_MARKER} at the START of
 * its provider-side comment. That prefix is the tool's only claim of
 * ownership: a record whose comment does not start with it is "unmanaged" and
 * is never updated and never deleted, whatever the manifest says. The tool
 * never adopts a record on its own; an operator who wants an existing record
 * managed adds the marker to its comment by hand, which is a reviewed,
 * deliberate act instead of a side effect of a first `apply`.
 */

/** The prefix of the provider-side comment that marks a record as managed. */
export const MANAGED_MARKER = "managed-by:dns-manifest";

/**
 * The longest provider-side comment the tool will write. Cloudflare caps a
 * record comment at 100 characters on its free plan; refusing a longer one in
 * the manifest is better than a failed request halfway through an apply.
 */
export const MAX_PROVIDER_COMMENT_LENGTH = 100;

/** The record types the manifest accepts. Others are refused, never guessed at. */
export const SUPPORTED_RECORD_TYPES = ["A", "AAAA", "CNAME", "MX", "TXT"] as const;
export type RecordType = (typeof SUPPORTED_RECORD_TYPES)[number];

/** `"auto"` lets the provider choose; a number is seconds. */
export type RecordTtl = "auto" | number;

/** One record as the manifest wants it, already validated and normalised. */
export interface DesiredRecord {
  type: RecordType;
  /** Fully-qualified, lower case, no trailing dot. */
  name: string;
  content: string;
  ttl: RecordTtl;
  proxied: boolean;
  /** MX only. */
  priority?: number;
  /** The operator's own note, WITHOUT the managed marker. */
  comment: string;
}

/** One record as a provider reports it. */
export interface ProviderRecord {
  /** The provider's own identifier, opaque to the diff. */
  id: string;
  type: string;
  name: string;
  content: string;
  ttl: RecordTtl;
  proxied: boolean;
  priority?: number;
  /** The provider-side comment, verbatim (marker included when present). */
  comment: string;
}

/** What a provider is asked to write: a desired record with its final comment. */
export interface RecordWrite {
  type: RecordType;
  name: string;
  content: string;
  ttl: RecordTtl;
  proxied: boolean;
  priority?: number;
  comment: string;
}

/** True when a provider-side comment claims the record for this tool. */
export function isManagedComment(comment: string | null | undefined): boolean {
  if (typeof comment !== "string") return false;
  return comment === MANAGED_MARKER || comment.startsWith(`${MANAGED_MARKER} `);
}

/** The provider-side comment for a managed record: the marker, then the operator's note. */
export function managedComment(note: string): string {
  const trimmed = note.trim();
  return trimmed === "" ? MANAGED_MARKER : `${MANAGED_MARKER} ${trimmed}`;
}

/** Lower case, no trailing dot. */
export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\.$/, "");
}

/**
 * Content in the one form both sides are compared in, so a provider that
 * reports `Example.NET.` for a CNAME target, or wraps a TXT value in quotes,
 * does not read as drift for ever.
 */
export function normalizeContent(type: string, content: string): string {
  const trimmed = content.trim();
  switch (type) {
    case "CNAME":
    case "MX":
      return normalizeName(trimmed);
    case "AAAA":
      return trimmed.toLowerCase();
    case "TXT": {
      // One pair of surrounding quotes with none inside is presentation, not
      // content. A multi-string TXT (`"a" "b"`) is left exactly as written.
      const unwrapped = /^"([^"]*)"$/.exec(trimmed);
      return unwrapped ? unwrapped[1] : trimmed;
    }
    default:
      return trimmed;
  }
}

/** A desired record in the shape a provider writes. */
export function toRecordWrite(record: DesiredRecord): RecordWrite {
  const write: RecordWrite = {
    type: record.type,
    name: record.name,
    content: record.content,
    ttl: record.ttl,
    proxied: record.proxied,
    comment: managedComment(record.comment)
  };
  if (record.priority !== undefined) write.priority = record.priority;
  return write;
}

/** `A example.com -> 192.0.2.10`, the one-line form every report uses. */
export function describeRecord(record: { type: string; name: string; content: string }): string {
  return `${record.type} ${record.name} -> ${record.content}`;
}
