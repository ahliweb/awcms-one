/**
 * Hashes, numbering, approval status and the manifest (issue #538).
 * Pure: every function takes its inputs as arguments.
 *
 * Two hashes, on purpose:
 *
 * - `contentHash` covers the document, the profile WITHOUT its approvals, and
 *   the screenshot files the document references. An approval records it, so
 *   an approved version is frozen against content and profile changes (and
 *   the approvals list is left out, or recording an approval would change the
 *   hash it records).
 * - `templateHash` covers the code and CSS that turn content into HTML. A
 *   template change makes the manifest stale (regenerate) but is not a
 *   content change, so it does not unfreeze or invalidate an approval.
 */
import { canonicalJson, sha256Hex } from "./hash.ts";
import type {
  Approval,
  DocumentKind,
  FormalDocument,
  Profile,
} from "./model.ts";

export const MANIFEST_SCHEMA = 1;

export interface ScreenshotHashes {
  /** ref -> sha256 of the file, or null when no file exists (a placeholder is drawn). */
  [ref: string]: string | null;
}

export function computeContentHash(
  doc: FormalDocument,
  profile: Profile,
  screenshots: ScreenshotHashes,
): string {
  const { approvals: _approvals, ...profileWithoutApprovals } = profile;
  return sha256Hex(
    canonicalJson({
      document: doc,
      profile: profileWithoutApprovals,
      screenshots,
    }),
  );
}

export function computeTemplateHash(
  parts: Record<string, string | Uint8Array>,
): string {
  const named: Record<string, string> = {};
  for (const [name, data] of Object.entries(parts))
    named[name] = sha256Hex(data);
  return sha256Hex(canonicalJson(named));
}

const KIND_CODE: Record<DocumentKind, string> = { guide: "UG", sop: "SOP" };

/** Document number: `<PREFIX>/<UG|SOP>/<seq padded to 3>`. Returns null when the profile has no sequence. */
export function documentNumber(
  doc: FormalDocument,
  profile: Profile,
): string | null {
  const seq = profile.numbering.documents[doc.id];
  if (seq === undefined) return null;
  return `${profile.numbering.prefix}/${KIND_CODE[doc.kind]}/${String(seq).padStart(3, "0")}`;
}

export type Status = "draft" | "approved";

export interface Evaluation {
  id: string;
  version: string;
  number: string | null;
  contentHash: string;
  status: Status;
  approval: Approval | null;
  /** Set when an approval for exactly this version exists but the content no longer matches it. */
  frozenViolation: string | null;
}

export function evaluateDocument(
  doc: FormalDocument,
  profile: Profile,
  screenshots: ScreenshotHashes,
): Evaluation {
  const contentHash = computeContentHash(doc, profile, screenshots);
  const approval =
    profile.approvals.find(
      (a) => a.document === doc.id && a.version === doc.version,
    ) ?? null;
  const base = {
    id: doc.id,
    version: doc.version,
    number: documentNumber(doc, profile),
    contentHash,
  };
  if (!approval)
    return { ...base, status: "draft", approval: null, frozenViolation: null };
  if (approval.inputHash !== contentHash) {
    return {
      ...base,
      status: "draft",
      approval: null,
      frozenViolation: `${doc.id} version ${doc.version} is approved (by ${approval.approver}, ${approval.date}) and approved versions are immutable, but its content or the profile changed since. Start a new version: raise "version" in the content file and approve that one.`,
    };
  }
  return { ...base, status: "approved", approval, frozenViolation: null };
}

export interface ManifestEntry {
  id: string;
  version: string;
  status: Status;
  contentHash: string;
  templateHash: string;
  htmlSha256: string;
}
export interface Manifest {
  schema: number;
  documents: ManifestEntry[];
}

export function emptyManifest(): Manifest {
  return { schema: MANIFEST_SCHEMA, documents: [] };
}

export function parseManifest(raw: unknown): Manifest {
  const m = raw as Manifest;
  if (!m || m.schema !== MANIFEST_SCHEMA || !Array.isArray(m.documents)) {
    throw new Error(
      `manifest.json is not a schema ${MANIFEST_SCHEMA} manifest`,
    );
  }
  return m;
}

/**
 * Upsert the current entries. Entries of other versions are kept only when
 * approved (the history of what was signed off); stale drafts are dropped.
 */
export function mergeManifest(
  previous: Manifest,
  current: ManifestEntry[],
): Manifest {
  const currentIds = new Set(current.map((e) => e.id));
  const currentKeys = new Set(current.map((e) => `${e.id}@${e.version}`));
  const kept = previous.documents.filter((e) => {
    if (currentKeys.has(`${e.id}@${e.version}`)) return false;
    return e.status === "approved" || !currentIds.has(e.id);
  });
  const documents = [...kept, ...current].sort((a, b) =>
    a.id === b.id
      ? compareVersions(a.version, b.version)
      : a.id < b.id
        ? -1
        : 1,
  );
  return { schema: MANIFEST_SCHEMA, documents };
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export interface CheckInput {
  evaluation: Evaluation;
  templateHash: string;
  htmlSha256: string;
}

/** Compare what the inputs produce now with the manifest. Returns human-readable problems; empty means current. */
export function checkAgainstManifest(
  inputs: CheckInput[],
  manifest: Manifest,
): string[] {
  const problems: string[] = [];
  for (const { evaluation: ev, templateHash, htmlSha256 } of inputs) {
    if (ev.frozenViolation) {
      problems.push(ev.frozenViolation);
      continue;
    }
    const entry = manifest.documents.find(
      (e) => e.id === ev.id && e.version === ev.version,
    );
    if (!entry) {
      problems.push(
        `${ev.id} version ${ev.version} is not in manifest.json: run "bun run docs:formal:all".`,
      );
      continue;
    }
    if (entry.status === "approved" && entry.contentHash !== ev.contentHash) {
      problems.push(
        `${ev.id} version ${ev.version} was approved in the manifest and is immutable, but its content or the profile changed. Start a new version.`,
      );
      continue;
    }
    const stale: string[] = [];
    if (entry.contentHash !== ev.contentHash) stale.push("content or profile");
    if (entry.templateHash !== templateHash) stale.push("template");
    if (entry.status !== ev.status)
      stale.push(`status (${entry.status} -> ${ev.status})`);
    if (entry.htmlSha256 !== htmlSha256) stale.push("rendered HTML");
    if (stale.length > 0)
      problems.push(
        `${ev.id} version ${ev.version} is stale against its manifest entry (${stale.join(", ")}): run "bun run docs:formal:all".`,
      );
  }
  return problems;
}
