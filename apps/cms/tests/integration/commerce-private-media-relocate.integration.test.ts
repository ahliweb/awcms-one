/**
 * Moving private files out of the public bucket, where they were stored before
 * the private one existed (`commerce:private-media:relocate`). Real PostgreSQL as
 * `awcms_app`, and the real storage client against a local server that holds both
 * buckets.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  appRoleUrlForDatabase,
  EPHEMERAL_DATABASE_NAME,
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";
import { resetProviderCircuitBreakersForTests } from "../../src/lib/database/circuit-breaker";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { resolvePrivateDownloadTarget } from "../../src/modules/media-library/application/media-private-download";
import { relocatePrivateMediaForTenant } from "../../src/modules/media-library/application/private-media-relocation";
import { createNewsMediaR2Client } from "../../src/modules/media-library/infrastructure/media-r2-client";
import { createMediaObjectWriter } from "../../src/modules/media-library/infrastructure/media-r2-writer";

const TENANT = "26800000-0268-4000-8000-0000000000a1";
const OTHER_TENANT = "26800000-0268-4000-8000-0000000000a2";
const ACTOR = "26800000-0268-4000-8000-0000000000cc";
const PUBLIC = "public-bucket";
const PRIVATE = "private-bucket";

type Stored = { bytes: Uint8Array<ArrayBuffer>; type: string | null };
type SeededFile = {
  id: string;
  objectKey: string;
  bytes: Uint8Array<ArrayBuffer>;
};

const suite = integrationEnabled ? describe : describe.skip;

suite("relocating private files (Issue #268)", () => {
  const buckets: Record<string, Map<string, Stored>> = {
    [PUBLIC]: new Map(),
    [PRIVATE]: new Map()
  };
  /** Lets a test answer a request itself; `undefined` leaves it to the bucket. */
  let intercept: (
    method: string,
    bucket: string
  ) => Response | undefined | Promise<Response | undefined>;
  let server: ReturnType<typeof Bun.serve>;

  beforeAll(async () => {
    await setupIntegrationDatabase();
    server = Bun.serve({
      port: 0,
      async fetch(request) {
        const [, bucket, ...path] = new URL(request.url).pathname.split("/");
        const key = decodeURIComponent(path.join("/"));
        const files = buckets[bucket!]!;
        const intercepted = await intercept(request.method, bucket!);
        if (intercepted) return intercepted;

        if (request.method === "PUT") {
          files.set(key, {
            bytes: await request.bytes(),
            type: request.headers.get("content-type")
          });
          return new Response("");
        }
        if (request.method === "DELETE") {
          files.delete(key);
          return new Response(null, { status: 204 });
        }
        const file = files.get(key);
        return file
          ? new Response(file.bytes)
          : new Response("", { status: 404 });
      }
    });
  });
  afterAll(async () => {
    await server.stop(true);
    await teardownIntegrationDatabase();
  });
  beforeEach(async () => {
    resetProviderCircuitBreakersForTests();
    intercept = () => undefined;
    for (const files of Object.values(buckets)) files.clear();
    await resetDatabase();
    for (const [index, id] of [TENANT, OTHER_TENANT].entries()) {
      await getAdminSql()`
        INSERT INTO awcms_tenants (id, tenant_code, tenant_name)
        VALUES (${id}, ${`shop-${index}`}, ${`Shop ${index}`})
      `;
    }
  });

  /** A verified private file, recorded and stored in the public bucket. */
  async function seedFile({
    tenantId = TENANT,
    visibility = "private",
    status = "verified",
    recordedIn = PUBLIC,
    storedIn = recordedIn,
    content = "the receipt",
    trashed = false
  }: {
    tenantId?: string;
    visibility?: "public" | "private";
    status?: string;
    recordedIn?: string;
    storedIn?: string | null;
    content?: string;
    trashed?: boolean;
  } = {}): Promise<SeededFile> {
    const id = crypto.randomUUID();
    const objectKey = `news-media/${tenantId}/2026/11/${id}.pdf`;
    const bytes = new TextEncoder().encode("the receipt");
    const finished = status === "verified";
    await getAdminSql()`
      INSERT INTO awcms_news_media_objects
        (id, tenant_id, bucket_name, object_key, public_url, visibility, mime_type,
         size_bytes, checksum_sha256, status, created_by_tenant_user_id, deleted_at)
      VALUES
        (${id}, ${tenantId}, ${recordedIn}, ${objectKey},
         ${visibility === "public" ? `https://media.example.test/${objectKey}` : null},
         ${visibility}, 'application/pdf',
         ${finished ? bytes.byteLength : null},
         ${finished ? new Bun.CryptoHasher("sha256").update(bytes).digest("hex") : null},
         ${status}, ${ACTOR}, ${trashed ? new Date() : null})
    `;
    if (storedIn) {
      buckets[storedIn]!.set(objectKey, {
        bytes: new TextEncoder().encode(content),
        type: "application/pdf"
      });
    }
    return { id, objectKey, bytes };
  }

  function relocate({ commit = true, timeoutMs = 5_000 } = {}) {
    const access = (bucket: string) => ({
      accountId: "test-account",
      accessKeyId: `${bucket}-key`,
      secretAccessKey: `${bucket}-secret`,
      bucket,
      endpoint: `http://127.0.0.1:${server.port}`,
      timeoutMs
    });
    return relocatePrivateMediaForTenant(
      getRuntimeSql(),
      TENANT,
      {
        publicClient: createNewsMediaR2Client(access(PUBLIC)),
        privateStorage: {
          client: createNewsMediaR2Client(access(PRIVATE)),
          bucket: PRIVATE
        },
        writePrivate: createMediaObjectWriter(access(PRIVATE))
      },
      { commit }
    );
  }

  /** The bucket the record names, and the buckets that really hold the file. */
  async function whereabouts({ id, objectKey }: SeededFile) {
    const [row] = (await getAdminSql()`
      SELECT bucket_name FROM awcms_news_media_objects WHERE id = ${id}
    `) as { bucket_name: string }[];
    return {
      recorded: row!.bucket_name,
      stored: Object.keys(buckets).filter((name) =>
        buckets[name]!.has(objectKey)
      )
    };
  }

  const NOT_MOVED = { recorded: PUBLIC, stored: [PUBLIC] };
  const MOVED = { recorded: PRIVATE, stored: [PRIVATE] };

  test("a file moves whole, keeps no public copy and can be downloaded again", async () => {
    const receipt = await seedFile();

    expect(await relocate()).toEqual([
      { mediaObjectId: receipt.id, outcome: "moved" }
    ]);

    expect(await whereabouts(receipt)).toEqual(MOVED);
    expect(buckets[PRIVATE]!.get(receipt.objectKey)).toEqual({
      bytes: receipt.bytes,
      type: "application/pdf"
    });
    const target = await withTenantOrThrow(getRuntimeSql(), TENANT, (tx) =>
      resolvePrivateDownloadTarget(tx, TENANT, receipt.id, PRIVATE)
    );
    expect(target.kind).toBe("eligible");
  });

  test("each move leaves one audit row without the file's key", async () => {
    const receipt = await seedFile();
    await relocate();
    await relocate();

    const rows = (await getAdminSql()`
      SELECT * FROM awcms_audit_events WHERE resource_id = ${receipt.id}
    `) as { action: string; attributes: unknown }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      action: "news_media.object.relocated",
      attributes: { outcome: "moved" }
    });
    expect(JSON.stringify(rows)).not.toContain(receipt.objectKey);
  });

  test("without commit it reports the same and changes nothing", async () => {
    const receipt = await seedFile();
    const unfinished = await seedFile({ status: "pending_upload" });

    expect(await relocate({ commit: false })).toEqual(
      expect.arrayContaining([
        { mediaObjectId: receipt.id, outcome: "moved" },
        { mediaObjectId: unfinished.id, outcome: "discarded" }
      ])
    );

    expect(await whereabouts(receipt)).toEqual(NOT_MOVED);
    expect(await whereabouts(unfinished)).toEqual(NOT_MOVED);
  });

  test("a file in the trash moves too, so that it can still be restored", async () => {
    const trashed = await seedFile({ trashed: true });
    await relocate();
    expect(await whereabouts(trashed)).toEqual(MOVED);
  });

  test("a file that no longer matches its record stays where it is", async () => {
    const changed = await seedFile({ content: "not a receipt" });
    const grown = await seedFile({ content: "the receipt and more" });

    expect((await relocate()).map((file) => file.outcome)).toEqual([
      "mismatched",
      "mismatched"
    ]);
    expect(await whereabouts(changed)).toEqual(NOT_MOVED);
    expect(await whereabouts(grown)).toEqual(NOT_MOVED);
  });

  test("a file that no bucket holds is reported, and its record is left alone", async () => {
    const lost = await seedFile({ storedIn: null });

    expect(await relocate()).toEqual([
      { mediaObjectId: lost.id, outcome: "missing" }
    ]);
    expect(await whereabouts(lost)).toEqual({ recorded: PUBLIC, stored: [] });
  });

  test("a damaged copy is not trusted: the original stays", async () => {
    const receipt = await seedFile();
    intercept = (method, bucket) => {
      if (method !== "PUT") return undefined;
      buckets[bucket]!.set(receipt.objectKey, {
        bytes: receipt.bytes.slice(0, 4),
        type: "application/pdf"
      });
      return new Response("");
    };

    const [result] = await relocate();
    expect(result!.outcome).toBe("failed");
    expect(await whereabouts(receipt)).toEqual({
      recorded: PUBLIC,
      stored: [PUBLIC, PRIVATE]
    });
  });

  test("while the public copy cannot be removed the record does not change, and the next run finishes", async () => {
    const receipt = await seedFile();
    intercept = (method, bucket) =>
      method === "DELETE" && bucket === PUBLIC
        ? new Response("", { status: 403 })
        : undefined;

    const [result] = await relocate();
    expect(result!.outcome).toBe("failed");
    expect(await whereabouts(receipt)).toEqual({
      recorded: PUBLIC,
      stored: [PUBLIC, PRIVATE]
    });

    intercept = () => undefined;
    await relocate();
    expect(await whereabouts(receipt)).toEqual(MOVED);
  });

  test("a run that stopped before it updated the record is completed by the next one", async () => {
    const receipt = await seedFile({ storedIn: PRIVATE });

    expect(await relocate()).toEqual([
      { mediaObjectId: receipt.id, outcome: "moved" }
    ]);
    expect(await whereabouts(receipt)).toEqual(MOVED);
  });

  test("one file's storage error does not stop the others and never shows the file's key", async () => {
    const first = await seedFile();
    const second = await seedFile();
    let answered = false;
    // The first answer is held until the test is done, so that call always
    // times out. The limit is wide for the other file, whose calls are answered.
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    intercept = async (method, bucket) => {
      if (method === "HEAD" && bucket === PUBLIC && !answered) {
        answered = true;
        await held;
      }
      return undefined;
    };

    try {
      const results = await relocate({ timeoutMs: 5_000 });

      expect(results.map((file) => file.outcome).sort()).toEqual([
        "failed",
        "moved"
      ]);
      const report = JSON.stringify(results);
      expect(report).toContain("Timed out");
      expect(report).not.toContain(first.objectKey);
      expect(report).not.toContain(second.objectKey);
    } finally {
      release();
    }
  });

  test("the command ends by itself when the storage never answers", async () => {
    const receipt = await seedFile();
    intercept = (method) =>
      method === "PUT" ? new Promise<undefined>(() => {}) : undefined;

    // The real command with a short time limit instead of its two minutes.
    const command = Bun.spawn(
      [
        process.execPath,
        "-e",
        `
        const { buildRelocationStorage, main } = await import("./scripts/commerce-private-media-relocate");
        const { createNewsMediaR2Client } = await import("./src/modules/media-library/infrastructure/media-r2-client");
        const { createMediaObjectWriter } = await import("./src/modules/media-library/infrastructure/media-r2-writer");
        const local = (config) => ({ ...config, endpoint: process.env.TEST_STORAGE_URL, timeoutMs: 500 });
        await main(() =>
          buildRelocationStorage(
            process.env,
            (config) => createNewsMediaR2Client(local(config)),
            (config) => createMediaObjectWriter(local(config))
          )
        );
        `,
        "--",
        "--commit"
      ],
      {
        env: {
          ...process.env,
          DATABASE_URL: appRoleUrlForDatabase(EPHEMERAL_DATABASE_NAME),
          TEST_STORAGE_URL: `http://127.0.0.1:${server.port}`,
          NEWS_MEDIA_R2_ENABLED: "true",
          NEWS_MEDIA_R2_ACCOUNT_ID: "test-account",
          NEWS_MEDIA_R2_BUCKET: PUBLIC,
          NEWS_MEDIA_R2_ACCESS_KEY_ID: `${PUBLIC}-key`,
          NEWS_MEDIA_R2_SECRET_ACCESS_KEY: crypto.randomUUID(),
          NEWS_MEDIA_R2_PRIVATE_BUCKET: PRIVATE,
          NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID: `${PRIVATE}-key`,
          NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY: crypto.randomUUID()
        },
        stdout: "pipe",
        stderr: "pipe",
        timeout: 45_000
      }
    );
    const [stdout, stderr] = await Promise.all([
      new Response(command.stdout).text(),
      new Response(command.stderr).text()
    ]);
    await command.exited;

    expect({ stdout, stderr }).toEqual({
      stdout: expect.stringContaining("failed=1"),
      stderr: ""
    });
    // A command that the test had to stop has a signal instead of an exit code.
    expect({ code: command.exitCode, signal: command.signalCode }).toEqual({
      code: 1,
      signal: null
    });
    expect(await whereabouts(receipt)).toEqual(NOT_MOVED);
  }, 60_000);

  test("an upload that never finished is removed and left to the clean-up of the private bucket", async () => {
    const unfinished = await seedFile({ status: "uploaded" });

    expect(await relocate()).toEqual([
      { mediaObjectId: unfinished.id, outcome: "discarded" }
    ]);
    expect(await whereabouts(unfinished)).toEqual({
      recorded: PRIVATE,
      stored: []
    });
  });

  test("public files, files already moved and other tenants are left alone", async () => {
    const untouched = [
      await seedFile({ visibility: "public" }),
      await seedFile({ tenantId: OTHER_TENANT })
    ];
    const moved = await seedFile({ recordedIn: PRIVATE });

    expect(await relocate()).toEqual([]);

    for (const file of untouched) {
      expect(await whereabouts(file)).toEqual(NOT_MOVED);
    }
    expect(await whereabouts(moved)).toEqual(MOVED);
  });
});
