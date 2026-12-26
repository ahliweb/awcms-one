/**
 * `commerce:private-media:relocate` reads whole files, three times each, and
 * writes them once. The storage client gives up after 10 seconds unless it is
 * told otherwise, and a large download on a slow line would then never be moved.
 */
import { beforeEach, describe, expect, test } from "bun:test";

import { buildRelocationStorage } from "../scripts/commerce-private-media-relocate";
import type {
  NewsMediaR2Client,
  NewsMediaR2ClientConfig
} from "../src/modules/media-library/infrastructure/media-r2-client";
import type { MediaObjectWriter } from "../src/modules/media-library/infrastructure/media-r2-writer";

// Built at run time: a literal "...secret... = <string>" is what gitleaks flags.
const RUN = crypto.randomUUID().replaceAll("-", "");

const env = {
  NEWS_MEDIA_R2_ENABLED: "true",
  NEWS_MEDIA_R2_ACCOUNT_ID: "acct",
  NEWS_MEDIA_R2_BUCKET: "pub-bucket",
  NEWS_MEDIA_R2_ACCESS_KEY_ID: `pub${RUN.slice(0, 10)}`,
  NEWS_MEDIA_R2_SECRET_ACCESS_KEY: `pubs${RUN.slice(10)}`,
  NEWS_MEDIA_R2_PRIVATE_BUCKET: "prv-bucket",
  NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID: `prv${RUN.slice(0, 10)}`,
  NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY: `prvs${RUN.slice(10)}`
} as unknown as NodeJS.ProcessEnv;

let given: NewsMediaR2ClientConfig[];
let givenToWriter: NewsMediaR2ClientConfig[];
const createClient = (config: NewsMediaR2ClientConfig): NewsMediaR2Client => {
  given.push(config);
  return { of: config.bucket } as unknown as NewsMediaR2Client;
};
const writePrivate: MediaObjectWriter = async () => {};
const createWriter = (config: NewsMediaR2ClientConfig): MediaObjectWriter => {
  givenToWriter.push(config);
  return writePrivate;
};

describe("buildRelocationStorage", () => {
  beforeEach(() => {
    given = [];
    givenToWriter = [];
  });

  test("a read may take two minutes in either bucket, and so may the write", () => {
    buildRelocationStorage(env, createClient, createWriter);
    expect(
      [...given, ...givenToWriter].map(({ bucket, timeoutMs }) => ({
        bucket,
        timeoutMs
      }))
    ).toEqual([
      { bucket: "prv-bucket", timeoutMs: 120_000 },
      { bucket: "pub-bucket", timeoutMs: 120_000 },
      { bucket: "prv-bucket", timeoutMs: 120_000 }
    ]);
  });

  test("each bucket is opened with its own key and used in its own role", () => {
    const storage = buildRelocationStorage(env, createClient, createWriter);
    expect(given.map(({ accessKeyId }) => accessKeyId)).toEqual([
      env.NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID!,
      env.NEWS_MEDIA_R2_ACCESS_KEY_ID!
    ]);
    expect(givenToWriter).toEqual([
      expect.objectContaining({
        accessKeyId: env.NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID!,
        secretAccessKey: env.NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY!
      })
    ]);
    expect(storage).toEqual({
      publicClient: { of: "pub-bucket" },
      privateStorage: { bucket: "prv-bucket", client: { of: "prv-bucket" } },
      writePrivate
    } as unknown as typeof storage);
  });

  test("without a usable private bucket it opens nothing", () => {
    const { NEWS_MEDIA_R2_PRIVATE_BUCKET: _, ...rest } = env;
    expect(() =>
      buildRelocationStorage(
        rest as NodeJS.ProcessEnv,
        createClient,
        createWriter
      )
    ).toThrow("Private media storage is not usable");
    expect([...given, ...givenToWriter]).toEqual([]);
  });
});
