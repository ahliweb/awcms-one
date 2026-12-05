/**
 * manifest.ts — parse and validate a DNS manifest (issue #537).
 *
 * Pure: it takes the file's TEXT and returns either a validated manifest or
 * the full list of problems. Reading the file is the caller's job.
 *
 * The manifest is JSON on purpose: Bun parses it with no dependency, and a
 * new dependency in this repository is the owner's decision.
 *
 * ```json
 * {
 *   "version": 1,
 *   "provider": "cloudflare",
 *   "zones": [
 *     {
 *       "name": "example.com",
 *       "zoneId": "optional provider zone id",
 *       "records": [
 *         { "type": "A", "name": "@", "content": "192.0.2.10", "ttl": "auto", "proxied": true, "comment": "storefront" }
 *       ]
 *     }
 *   ]
 * }
 * ```
 *
 * `name` is `@` for the zone apex, a label relative to the zone (`www`), or a
 * fully-qualified name inside the zone (`www.example.com`).
 */
import {
  MAX_PROVIDER_COMMENT_LENGTH,
  SUPPORTED_RECORD_TYPES,
  managedComment,
  normalizeContent,
  normalizeName,
  type DesiredRecord,
  type RecordTtl,
  type RecordType
} from "./records.ts";

export const MANIFEST_VERSION = 1;

export interface ManifestZone {
  /** Lower case, no trailing dot. */
  name: string;
  /** The provider's zone identifier, when the operator supplies it. */
  zoneId?: string;
  records: DesiredRecord[];
}

export interface Manifest {
  version: number;
  provider: string;
  zones: ManifestZone[];
}

export type ManifestResult = { ok: true; manifest: Manifest } | { ok: false; errors: string[] };

const HOSTNAME = /^(?=.{1,253}$)(?:(?:\*|_?[a-z0-9](?:[a-z0-9-_]{0,61}[a-z0-9])?)\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const IPV6 = /^[0-9a-f:]+$/;
const ZONE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const MIN_TTL = 60;
const MAX_TTL = 86_400;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unknownKeys(value: Record<string, unknown>, allowed: string[]): string[] {
  return Object.keys(value).filter((key) => !allowed.includes(key));
}

/**
 * The fully-qualified form of a manifest `name` inside `zone`.
 *
 * A name that does not already end in the zone is RELATIVE to it, dots or not:
 * `www.example.net` in the zone `example.com` is `www.example.net.example.com`.
 * The plan prints the full name, so a reviewer sees what would be written.
 */
export function qualifyName(name: string, zone: string): string {
  const normalized = normalizeName(name);
  if (normalized === "@" || normalized === zone) return zone;
  if (normalized.endsWith(`.${zone}`)) return normalized;
  return `${normalized}.${zone}`;
}

function validateRecord(
  raw: unknown,
  zone: string,
  where: string,
  errors: string[]
): DesiredRecord | null {
  if (!isPlainObject(raw)) {
    errors.push(`${where}: a record must be an object.`);
    return null;
  }
  const before = errors.length;

  for (const key of unknownKeys(raw, ["type", "name", "content", "ttl", "proxied", "priority", "comment"])) {
    errors.push(`${where}: unknown field "${key}".`);
  }

  const type = typeof raw.type === "string" ? raw.type.toUpperCase() : "";
  if (!(SUPPORTED_RECORD_TYPES as readonly string[]).includes(type)) {
    errors.push(`${where}: "type" must be one of ${SUPPORTED_RECORD_TYPES.join(", ")}.`);
  }

  let name = "";
  if (typeof raw.name !== "string" || raw.name.trim() === "") {
    errors.push(`${where}: "name" must be a non-empty string ("@" for the zone apex).`);
  } else {
    name = qualifyName(raw.name, zone);
    if (!HOSTNAME.test(name)) errors.push(`${where}: "name" resolves to "${name}", which is not a valid DNS name.`);
  }

  let content = "";
  if (typeof raw.content !== "string" || raw.content.trim() === "") {
    errors.push(`${where}: "content" must be a non-empty string.`);
  } else {
    content = normalizeContent(type, raw.content);
    if (type === "A" && !IPV4.test(content)) errors.push(`${where}: an A record's content must be an IPv4 address.`);
    if (type === "AAAA" && !(IPV6.test(content) && content.includes(":"))) {
      errors.push(`${where}: an AAAA record's content must be an IPv6 address.`);
    }
    if ((type === "CNAME" || type === "MX") && !HOSTNAME.test(content)) {
      errors.push(`${where}: a ${type} record's content must be a host name.`);
    }
  }

  let ttl: RecordTtl = "auto";
  if (raw.ttl !== undefined && raw.ttl !== "auto") {
    if (typeof raw.ttl !== "number" || !Number.isInteger(raw.ttl) || raw.ttl < MIN_TTL || raw.ttl > MAX_TTL) {
      errors.push(`${where}: "ttl" must be "auto" or a whole number of seconds from ${MIN_TTL} to ${MAX_TTL}.`);
    } else {
      ttl = raw.ttl;
    }
  }

  let proxied = false;
  if (raw.proxied !== undefined) {
    if (typeof raw.proxied !== "boolean") errors.push(`${where}: "proxied" must be true or false.`);
    else proxied = raw.proxied;
  }
  if (proxied && !["A", "AAAA", "CNAME"].includes(type)) {
    errors.push(`${where}: only A, AAAA and CNAME records can be proxied.`);
  }
  if (proxied && ttl !== "auto") {
    errors.push(`${where}: a proxied record's ttl is chosen by the provider; use "auto".`);
  }

  let priority: number | undefined;
  if (type === "MX") {
    if (typeof raw.priority !== "number" || !Number.isInteger(raw.priority) || raw.priority < 0 || raw.priority > 65_535) {
      errors.push(`${where}: an MX record needs a whole-number "priority" from 0 to 65535.`);
    } else {
      priority = raw.priority;
    }
  } else if (raw.priority !== undefined) {
    errors.push(`${where}: "priority" is only valid on an MX record.`);
  }

  let comment = "";
  if (raw.comment !== undefined) {
    if (typeof raw.comment !== "string" || /[\r\n]/.test(raw.comment)) {
      errors.push(`${where}: "comment" must be a single-line string.`);
    } else {
      comment = raw.comment.trim();
      const written = managedComment(comment);
      if (written.length > MAX_PROVIDER_COMMENT_LENGTH) {
        errors.push(
          `${where}: "comment" is too long: with the managed marker it is ${written.length} characters, ` +
            `and the limit is ${MAX_PROVIDER_COMMENT_LENGTH}.`
        );
      }
    }
  }

  if (errors.length > before) return null;
  const record: DesiredRecord = { type: type as RecordType, name, content, ttl, proxied, comment };
  if (priority !== undefined) record.priority = priority;
  return record;
}

/** The identity of a record inside a zone: two manifest entries may not share it. */
export function recordIdentity(record: { type: string; name: string; content: string }): string {
  return `${record.type}\u0000${normalizeName(record.name)}\u0000${normalizeContent(record.type, record.content)}`;
}

/** Parse the text of a manifest file. Every problem is reported, not only the first. */
export function parseManifest(text: string): ManifestResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return { ok: false, errors: [`the manifest is not valid JSON: ${(error as Error).message}`] };
  }
  if (!isPlainObject(raw)) return { ok: false, errors: ["the manifest must be a JSON object."] };

  const errors: string[] = [];
  for (const key of unknownKeys(raw, ["$comment", "version", "provider", "zones"])) {
    errors.push(`unknown top-level field "${key}".`);
  }
  if (raw.version !== MANIFEST_VERSION) errors.push(`"version" must be ${MANIFEST_VERSION}.`);
  if (typeof raw.provider !== "string" || raw.provider.trim() === "") {
    errors.push(`"provider" must name a DNS provider (for example "cloudflare").`);
  }
  if (!Array.isArray(raw.zones) || raw.zones.length === 0) {
    errors.push(`"zones" must be a non-empty array.`);
    return { ok: false, errors };
  }

  const zones: ManifestZone[] = [];
  const seenZones = new Set<string>();
  raw.zones.forEach((rawZone, zoneIndex) => {
    const zoneWhere = `zones[${zoneIndex}]`;
    if (!isPlainObject(rawZone)) {
      errors.push(`${zoneWhere}: a zone must be an object.`);
      return;
    }
    for (const key of unknownKeys(rawZone, ["name", "zoneId", "records"])) {
      errors.push(`${zoneWhere}: unknown field "${key}".`);
    }
    if (typeof rawZone.name !== "string" || !HOSTNAME.test(normalizeName(rawZone.name)) || !rawZone.name.includes(".")) {
      errors.push(`${zoneWhere}: "name" must be the zone's domain name (for example "example.com").`);
      return;
    }
    const zoneName = normalizeName(rawZone.name);
    if (seenZones.has(zoneName)) errors.push(`${zoneWhere}: zone "${zoneName}" is listed twice.`);
    seenZones.add(zoneName);

    let zoneId: string | undefined;
    if (rawZone.zoneId !== undefined) {
      if (typeof rawZone.zoneId !== "string" || !ZONE_ID.test(rawZone.zoneId)) {
        errors.push(`${zoneWhere}: "zoneId" must be the provider's zone identifier (letters, digits, "-" or "_").`);
      } else {
        zoneId = rawZone.zoneId;
      }
    }

    if (!Array.isArray(rawZone.records)) {
      errors.push(`${zoneWhere}: "records" must be an array (it may be empty).`);
      return;
    }
    const records: DesiredRecord[] = [];
    const seenRecords = new Set<string>();
    const cnameNames = new Set<string>();
    const otherNames = new Set<string>();
    rawZone.records.forEach((rawRecord, recordIndex) => {
      const where = `${zoneWhere}.records[${recordIndex}]`;
      const record = validateRecord(rawRecord, zoneName, where, errors);
      if (!record) return;
      const identity = recordIdentity(record);
      if (seenRecords.has(identity)) errors.push(`${where}: the same record (type, name and content) is listed twice.`);
      seenRecords.add(identity);
      (record.type === "CNAME" ? cnameNames : otherNames).add(record.name);
      if (record.type === "CNAME" && records.some((r) => r.type === "CNAME" && r.name === record.name)) {
        errors.push(`${where}: "${record.name}" already has a CNAME; a name can hold only one.`);
      }
      records.push(record);
    });
    for (const name of cnameNames) {
      if (otherNames.has(name)) {
        errors.push(`${zoneWhere}: "${name}" has a CNAME and another record; a CNAME cannot share its name.`);
      }
    }

    const zone: ManifestZone = { name: zoneName, records };
    if (zoneId !== undefined) zone.zoneId = zoneId;
    zones.push(zone);
  });

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    manifest: { version: MANIFEST_VERSION, provider: (raw.provider as string).trim().toLowerCase(), zones }
  };
}
