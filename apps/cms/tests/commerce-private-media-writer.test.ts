/**
 * The media library's storage client reads, lists and removes. Moving a private
 * file (`commerce:private-media:relocate`) also has to write one, and does it
 * through the same kind of client. Real client, local server, no network.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { createMediaObjectWriter } from "../src/modules/media-library/infrastructure/media-r2-writer";

const KEY =
  "news-media/26800000-0268-4000-8000-0000000000a1/2026/11/receipt.pdf";
const FILE = {
  objectKey: KEY,
  mimeType: "application/pdf",
  bytes: new TextEncoder().encode("the receipt")
};

type Received = { method: string; path: string; type: string | null };

describe("createMediaObjectWriter", () => {
  let server: ReturnType<typeof Bun.serve>;
  let received: Received[];
  let stored: Uint8Array;
  let answer: () => Response | Promise<Response>;

  beforeEach(() => {
    received = [];
    stored = new Uint8Array();
    answer = () => new Response("");
    server = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      async fetch(request) {
        received.push({
          method: request.method,
          path: new URL(request.url).pathname,
          type: request.headers.get("content-type")
        });
        stored = await request.bytes();
        return answer();
      }
    });
  });

  afterEach(() => server.stop(true));

  const writer = (timeoutMs = 10_000) =>
    createMediaObjectWriter({
      accountId: "test-account",
      accessKeyId: "test-key",
      secretAccessKey: crypto.randomUUID(),
      bucket: "private-bucket",
      endpoint: `http://127.0.0.1:${server.port}`,
      timeoutMs
    });

  test("a file arrives whole, once, under its own key and with its own type", async () => {
    await writer()(FILE);

    expect(received).toEqual([
      { method: "PUT", path: `/private-bucket/${KEY}`, type: "application/pdf" }
    ]);
    expect(stored).toEqual(FILE.bytes);
  });

  test("a large file is one request too", async () => {
    const bytes = crypto.getRandomValues(new Uint8Array(65_536));
    const large = new Uint8Array(12 * 1024 * 1024);
    for (let at = 0; at < large.length; at += bytes.length) {
      large.set(bytes, at);
    }
    await writer()({ ...FILE, bytes: large });

    expect(received).toHaveLength(1);
    expect(Bun.hash(stored)).toBe(Bun.hash(large));
  });

  test("a refusal by the bucket is an error, not a written file", async () => {
    answer = () =>
      new Response("<Error><Code>AccessDenied</Code></Error>", { status: 403 });

    await expect(writer()(FILE)).rejects.toThrow("AccessDenied");
  });

  test("it stops waiting at its time limit", async () => {
    answer = async () => {
      await Bun.sleep(2_000);
      return new Response("");
    };

    await expect(writer(100)(FILE)).rejects.toThrow("Timed out after 100ms");
  });
});
