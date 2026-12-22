/**
 * What the two routes that hand out a private file share: the receipt of an
 * expense (Issue #294) and the file behind a paid product (Issue #268). Whether
 * an object may be served at all is `media_library`'s decision
 * (`resolvePrivateDownloadTarget`); this file signs the link and writes the audit
 * row.
 *
 * Import it from those routes only. It reaches the file that reads the media key
 * pairs, and a job is handed every secret its imports reach.
 */
import { recordAuditEvent } from "../../logging/application/audit-log";
import { boundPresignedDownloadTtlSeconds } from "../../media-library/domain/media-r2-config";
import type { ReadyPrivateMediaConfig } from "../../media-library/domain/private-media-readiness";
import { createNewsMediaR2Client } from "../../media-library/infrastructure/media-r2-client";

const AUDIT_MESSAGES = {
  issued: "A download link for a private file was issued.",
  denied_entitlement_required:
    "A download link for a private file was refused: no active entitlement.",
  denied_not_downloadable:
    "A download link for a private file was refused: the file cannot be served."
} as const;

export type MediaDownloadIssuance = {
  tenantId: string;
  mediaObjectId: string;
  outcome: keyof typeof AUDIT_MESSAGES;
  /** Staff only: a customer has no tenant user (ADR-0016 D1). */
  actorTenantUserId?: string;
  correlationId?: string;
};

/**
 * One row per decision, granted or refused. The holder of a link fetches the file
 * from the storage provider, so this decision is the last step the application
 * sees. The row names the object by its id, never the link or the file's key.
 */
export async function recordMediaDownloadIssuance(
  tx: Bun.SQL,
  { mediaObjectId, outcome, ...context }: MediaDownloadIssuance
): Promise<void> {
  await recordAuditEvent(tx, {
    ...context,
    moduleKey: "media_library",
    action: "media.download",
    resourceType: "news_media_object",
    resourceId: mediaObjectId,
    severity: outcome === "issued" ? "info" : "warning",
    message: AUDIT_MESSAGES[outcome],
    attributes: { outcome }
  });
}

/** Signs with the private bucket's own key pair; no request leaves the process. */
export function signPrivateMediaLink(
  storage: ReadyPrivateMediaConfig,
  file: { objectKey: string; mimeType: string }
): { url: string; expiresAt: string } {
  const { ttlSeconds } = boundPresignedDownloadTtlSeconds(
    undefined,
    storage.ttl
  );
  const url = createNewsMediaR2Client(storage.config).presignDownloadUrl({
    objectKey: file.objectKey,
    mimeType: file.mimeType,
    ttlSeconds
  });

  return {
    url,
    expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString()
  };
}
