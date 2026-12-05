/**
 * diff.ts — what has to change for a zone to match its manifest (issue #537).
 *
 * PURE. It takes the desired records and the records a provider reported and
 * returns a plan; it reads nothing, writes nothing and knows no provider. A
 * second provider is added beside `cloudflare.ts` without touching this file.
 *
 * ## The rules, in the order they are applied
 *
 * 1. **Ownership first.** A provider record whose comment does not start with
 *    the managed marker is unmanaged. It can never become an `update` or a
 *    `delete`; it is counted and otherwise left out of the plan.
 * 2. **A desired record that an unmanaged record stands in the way of is a
 *    `conflict`, not a `create`.** Same type, name and content as an unmanaged
 *    record, or a CNAME meeting any unmanaged record at its name (and the
 *    reverse). The provider would refuse the write, and overwriting or
 *    adopting the record is exactly what rule 1 forbids. A conflict is drift.
 * 3. **Identity is type + name + content.** A managed record with the same
 *    identity is `unchanged` when TTL, proxy flag, priority and comment also
 *    match, and an `update` listing the fields that differ otherwise.
 * 4. **A changed content is an update in place when it can be.** Desired
 *    records left over are paired with managed records left over at the same
 *    type and name; each pair is an `update` of `content`. This keeps a
 *    changed address a single request instead of a delete plus a create with
 *    a gap between them.
 * 5. Desired records still left over are `create`; managed records still left
 *    over are `delete`.
 *
 * Every list is sorted, so the same input always prints the same plan.
 */
import {
  isManagedComment,
  managedComment,
  normalizeContent,
  normalizeName,
  type DesiredRecord,
  type ProviderRecord
} from "./records.ts";

export interface FieldChange {
  field: "content" | "ttl" | "proxied" | "priority" | "comment";
  from: string;
  to: string;
}

export interface CreateAction {
  record: DesiredRecord;
}
export interface UpdateAction {
  record: DesiredRecord;
  existing: ProviderRecord;
  changes: FieldChange[];
}
export interface DeleteAction {
  existing: ProviderRecord;
}
export interface UnchangedAction {
  record: DesiredRecord;
  existing: ProviderRecord;
}
export interface ConflictAction {
  record: DesiredRecord;
  /** The unmanaged record in the way. */
  existing: ProviderRecord;
  reason: string;
}

export interface ZonePlan {
  zone: string;
  creates: CreateAction[];
  updates: UpdateAction[];
  deletes: DeleteAction[];
  unchanged: UnchangedAction[];
  conflicts: ConflictAction[];
  /** Records in the zone the tool does not own and did not consider. */
  unmanagedCount: number;
}

function identity(record: { type: string; name: string; content: string }): string {
  return `${groupKey(record)}\u0000${normalizeContent(record.type, record.content)}`;
}

function groupKey(record: { type: string; name: string }): string {
  return `${record.type.toUpperCase()}\u0000${normalizeName(record.name)}`;
}

function sortKey(record: { type: string; name: string; content: string }): string {
  return `${normalizeName(record.name)}\u0000${record.type}\u0000${record.content}`;
}

function byRecord<T>(pick: (item: T) => { type: string; name: string; content: string }) {
  return (a: T, b: T) => {
    const left = sortKey(pick(a));
    const right = sortKey(pick(b));
    return left < right ? -1 : left > right ? 1 : 0;
  };
}

/** The fields, other than content, on which a managed record differs from the manifest. */
function fieldChanges(desired: DesiredRecord, existing: ProviderRecord): FieldChange[] {
  const changes: FieldChange[] = [];
  const desiredContent = normalizeContent(desired.type, desired.content);
  const existingContent = normalizeContent(existing.type, existing.content);
  if (desiredContent !== existingContent) {
    changes.push({ field: "content", from: existingContent, to: desiredContent });
  }
  if (desired.ttl !== existing.ttl) {
    changes.push({ field: "ttl", from: String(existing.ttl), to: String(desired.ttl) });
  }
  if (desired.proxied !== existing.proxied) {
    changes.push({ field: "proxied", from: String(existing.proxied), to: String(desired.proxied) });
  }
  if (desired.type === "MX" && desired.priority !== existing.priority) {
    changes.push({ field: "priority", from: String(existing.priority), to: String(desired.priority) });
  }
  const comment = managedComment(desired.comment);
  if (comment !== existing.comment) {
    changes.push({ field: "comment", from: existing.comment, to: comment });
  }
  return changes;
}

/** The unmanaged record that blocks `desired`, with the reason, or null. */
function findConflict(
  desired: DesiredRecord,
  unmanaged: ProviderRecord[]
): { existing: ProviderRecord; reason: string } | null {
  const same = unmanaged.find((record) => identity(record) === identity(desired));
  if (same) {
    return {
      existing: same,
      reason:
        "an unmanaged record with the same type, name and content already exists; " +
        "add the managed marker to its comment to hand it over, or remove it from the manifest"
    };
  }
  const atName = unmanaged.filter((record) => normalizeName(record.name) === desired.name);
  const cname = atName.find((record) => record.type.toUpperCase() === "CNAME");
  if (cname && desired.type !== "CNAME") {
    return { existing: cname, reason: "an unmanaged CNAME holds this name, and a CNAME cannot share its name" };
  }
  if (desired.type === "CNAME" && atName.length > 0) {
    return {
      existing: atName[0],
      reason: `an unmanaged ${atName[0].type} record holds this name, and a CNAME cannot share its name`
    };
  }
  return null;
}

/** The plan that takes `existing` to `desired` for one zone. */
export function diffZone(zone: string, desired: DesiredRecord[], existing: ProviderRecord[]): ZonePlan {
  const managed = existing.filter((record) => isManagedComment(record.comment));
  const unmanaged = existing.filter((record) => !isManagedComment(record.comment));

  const plan: ZonePlan = {
    zone,
    creates: [],
    updates: [],
    deletes: [],
    unchanged: [],
    conflicts: [],
    unmanagedCount: unmanaged.length
  };

  const free = new Set(managed);
  const pending: DesiredRecord[] = [];

  // Rules 2 and 3: conflicts, then exact identity matches.
  for (const record of desired) {
    const conflict = findConflict(record, unmanaged);
    if (conflict) {
      plan.conflicts.push({ record, existing: conflict.existing, reason: conflict.reason });
      continue;
    }
    const match = [...free].find((candidate) => identity(candidate) === identity(record));
    if (!match) {
      pending.push(record);
      continue;
    }
    free.delete(match);
    const changes = fieldChanges(record, match);
    if (changes.length === 0) plan.unchanged.push({ record, existing: match });
    else plan.updates.push({ record, existing: match, changes });
  }

  // Rule 4: pair what is left at the same type and name, in a stable order.
  pending.sort(byRecord((record) => record));
  for (const record of pending) {
    const candidates = [...free]
      .filter((candidate) => groupKey(candidate) === groupKey(record))
      .sort(byRecord((candidate) => candidate));
    const match = candidates[0];
    if (!match) {
      plan.creates.push({ record });
      continue;
    }
    free.delete(match);
    plan.updates.push({ record, existing: match, changes: fieldChanges(record, match) });
  }

  // Rule 5: managed records nothing in the manifest accounts for.
  for (const leftover of free) plan.deletes.push({ existing: leftover });

  plan.creates.sort(byRecord((action) => action.record));
  plan.updates.sort(byRecord((action) => action.record));
  plan.deletes.sort(byRecord((action) => action.existing));
  plan.unchanged.sort(byRecord((action) => action.record));
  plan.conflicts.sort(byRecord((action) => action.record));
  return plan;
}

/** True when the zone does not match its manifest. A conflict is drift: the manifest is not satisfied. */
export function zoneHasDrift(plan: ZonePlan): boolean {
  return plan.creates.length + plan.updates.length + plan.deletes.length + plan.conflicts.length > 0;
}
