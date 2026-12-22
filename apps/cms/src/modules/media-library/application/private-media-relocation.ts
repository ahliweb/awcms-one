/**
 * Moves private files that were stored in the public bucket before the private
 * one existed (ADR-0186). Until then they cannot be served: a download is refused
 * unless the record names the private bucket.
 *
 * Per file: compare the original with its record, write the copy, read the copy
 * back and compare it too, remove the original, and only then change the record.
 * So a record that names the private bucket has no public copy left, and a run
 * that stops anywhere is completed by the next one.
 *
 * Storage is never called inside a database transaction (ADR-0006).
 */
import type { PrivateReconcileStorage } from "./private-reconcile-storage";
import { withTenantOrThrow } from "../../../lib/database/tenant-context";
import { recordAuditEvent } from "../../logging/application/audit-log";
import type { NewsMediaR2Client } from "../infrastructure/media-r2-client";

const UPLOAD_TIMEOUT_SECONDS = 120;

export type RelocationOutcome =
  /** The private bucket has the file and the public one no longer does. */
  | "moved"
  /** An upload that never finished: its bytes are removed, and `news-media:reconcile` clears the record. */
  | "discarded"
  /** Neither bucket has the file. */
  | "missing"
  /** The stored bytes are not the ones that were checked at upload. */
  | "mismatched"
  /** Storage did not do its part, or the record changed meanwhile. Run it again. */
  | "failed";

export type RelocationResult = {
  mediaObjectId: string;
  outcome: RelocationOutcome;
  detail?: string;
};

export type RelocationStorage = {
  publicClient: NewsMediaR2Client;
  privateStorage: PrivateReconcileStorage;
};

type PrivateFile = {
  id: string;
  bucket_name: string;
  object_key: string;
  mime_type: string;
  size_bytes: string | null;
  checksum_sha256: string | null;
  status: string;
};

/** The file's bytes, or why they are not the ones its record describes. */
async function readRecorded(
  client: NewsMediaR2Client,
  file: PrivateFile
): Promise<Uint8Array | "absent" | "different"> {
  const head = await client.headObject(file.object_key);
  if (!head.ok) throw new Error(head.error);
  if (!head.exists) return "absent";

  const object = await client.getObject(
    file.object_key,
    Number(file.size_bytes)
  );
  if (!object.ok) throw new Error(object.error);
  if (object.sizeExceeded) return "different";

  const checksum = new Bun.CryptoHasher("sha256")
    .update(object.bytes)
    .digest("hex");
  return checksum === file.checksum_sha256 ? object.bytes : "different";
}

async function upload(
  client: NewsMediaR2Client,
  file: PrivateFile,
  bytes: Uint8Array
): Promise<void> {
  const url = client.presignUploadUrl({
    objectKey: file.object_key,
    mimeType: file.mime_type,
    ttlSeconds: UPLOAD_TIMEOUT_SECONDS
  });
  const response = await fetch(url, {
    method: "PUT",
    headers: { "content-type": file.mime_type },
    body: bytes as BodyInit,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_SECONDS * 1000)
  });
  if (!response.ok) {
    throw new Error(`The private bucket answered HTTP ${response.status}.`);
  }
}

async function remove(
  client: NewsMediaR2Client,
  file: PrivateFile
): Promise<void> {
  const removed = await client.deleteObject(file.object_key);
  if (!removed.ok) throw new Error(removed.error);
}

async function relocateBytes(
  file: PrivateFile,
  { publicClient, privateStorage }: RelocationStorage,
  commit: boolean
): Promise<RelocationOutcome> {
  if (file.status !== "verified") {
    if (commit) await remove(publicClient, file);
    return "discarded";
  }

  const original = await readRecorded(publicClient, file);
  if (original === "different") return "mismatched";
  if (original === "absent") {
    // An earlier run may have stopped after it removed the original.
    const copy = await readRecorded(privateStorage.client, file);
    return copy instanceof Uint8Array ? "moved" : "missing";
  }

  if (commit) {
    await upload(privateStorage.client, file, original);
    const copy = await readRecorded(privateStorage.client, file);
    if (!(copy instanceof Uint8Array)) {
      throw new Error("The copy in the private bucket is not the original.");
    }
    await remove(publicClient, file);
  }
  return "moved";
}

/** `false` when the record is no longer the one that was read. */
async function recordPrivateBucket(
  tx: Bun.SQL,
  tenantId: string,
  file: PrivateFile,
  outcome: RelocationOutcome,
  bucket: string,
  correlationId: string | undefined
): Promise<boolean> {
  const updated = (await tx`
    UPDATE awcms_news_media_objects
    SET bucket_name = ${bucket}, updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${file.id}
      AND bucket_name = ${file.bucket_name} AND status = ${file.status}
    RETURNING id
  `) as { id: string }[];
  if (updated.length === 0) return false;

  await recordAuditEvent(tx, {
    tenantId,
    moduleKey: "media_library",
    action: "news_media.object.relocated",
    resourceType: "news_media_object",
    resourceId: file.id,
    severity: "info",
    message: "A private file left the public media bucket.",
    attributes: { outcome },
    correlationId
  });
  return true;
}

/**
 * One result per private file recorded outside the private bucket. Without
 * `commit` it reads and compares as usual, changes nothing, and `moved` and
 * `discarded` say what would happen.
 */
export async function relocatePrivateMediaForTenant(
  sql: Bun.SQL,
  tenantId: string,
  storage: RelocationStorage,
  options: { commit: boolean; correlationId?: string }
): Promise<RelocationResult[]> {
  const { bucket } = storage.privateStorage;
  const files: PrivateFile[] = await withTenantOrThrow(
    sql,
    tenantId,
    async (tx) => tx`
      SELECT id, bucket_name, object_key, mime_type, size_bytes,
             checksum_sha256, status
      FROM awcms_news_media_objects
      WHERE tenant_id = ${tenantId} AND visibility = 'private'
        AND bucket_name <> ${bucket}
      ORDER BY created_at, id
    `,
    { workClass: "maintenance" }
  );

  const results: RelocationResult[] = [];
  for (const file of files) {
    const result: RelocationResult = {
      mediaObjectId: file.id,
      outcome: "failed"
    };
    results.push(result);

    try {
      result.outcome = await relocateBytes(file, storage, options.commit);
    } catch (error) {
      // A storage error can name the key, which opens the public copy.
      result.detail = String(error).replaceAll(file.object_key, "(key)");
      continue;
    }

    if (
      options.commit &&
      (result.outcome === "moved" || result.outcome === "discarded")
    ) {
      const recorded = await withTenantOrThrow(
        sql,
        tenantId,
        (tx) =>
          recordPrivateBucket(
            tx,
            tenantId,
            file,
            result.outcome,
            bucket,
            options.correlationId
          ),
        { workClass: "maintenance" }
      );
      if (!recorded) {
        result.outcome = "failed";
        result.detail = "The record changed during the move.";
      }
    }
  }
  return results;
}
