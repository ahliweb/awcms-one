/**
 * Writes one whole object to a media bucket. `media-r2-client.ts` has no such
 * call, because a browser uploads straight to the bucket through a signed
 * address. Moving a stored file (`private-media-relocation.ts`) is the only time
 * the server writes one.
 *
 * It keeps no copy and checks nothing: the caller reads the object back.
 */
import { withTimeout } from "../../../lib/integration/timeout";
import type { NewsMediaR2ClientConfig } from "./media-r2-client";

const DEFAULT_TIMEOUT_MS = 120_000;

export type MediaObjectWriter = (object: {
  objectKey: string;
  mimeType: string;
  bytes: Uint8Array;
}) => Promise<void>;

export function createMediaObjectWriter(
  config: NewsMediaR2ClientConfig
): MediaObjectWriter {
  const storage = new Bun.S3Client({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    bucket: config.bucket,
    endpoint:
      config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`,
    region: "auto"
  });

  return async ({ objectKey, mimeType, bytes }) => {
    await withTimeout(
      storage.write(objectKey, bytes, { type: mimeType }),
      config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      "a write to the media bucket"
    );
  };
}
