/**
 * `tools/dns-manifest.ts` end to end (issue #537), against test doubles only:
 * an in-memory provider, and an in-memory stand-in for Cloudflare's HTTP API
 * behind the real Cloudflare provider. No test here opens a socket, and no
 * real credential or real zone exists anywhere in it.
 *
 * The four acceptance criteria of the issue, and where each is proven:
 *
 *   1. exact plan, convergence, second apply a no-op  -> "plan and apply against a fake provider"
 *   2. unmanaged records never modified or deleted    -> "records without the managed marker"
 *   3. the token never appears anywhere               -> "the token never reaches output"
 *   4. --check exit codes                             -> "--check"
 */
import { describe, expect, test } from "bun:test";

import { createCloudflareProvider, CLOUDFLARE_API_BASE } from "../tools/dns-manifest/cloudflare.ts";
import {
  CONFIRMATION_WORD,
  DEFAULT_PROVIDERS,
  EXIT_DRIFT_OR_FAILURE,
  EXIT_NOT_RUN,
  EXIT_OK,
  TOKEN_ENV_NAME,
  runCli
} from "../tools/dns-manifest/cli.ts";
import { ProviderError } from "../tools/dns-manifest/provider.ts";
import { MANAGED_MARKER } from "../tools/dns-manifest/records.ts";
import { REDACTED, createScrubber, safeForeignText } from "../tools/dns-manifest/secret.ts";
import { createFakeCloudflare, createFakeProvider, runCaptured } from "./support/dns-fakes.mjs";

// Assembled at run time and obviously not a credential: nothing token-shaped is committed.
const TOKEN = ["not", "a", "real", "token", "used", "only", "by", "this", "test", "7f3a9c"].join("-");
const MANIFEST_PATH = "fixture.dns.json";
const ZONE = "example.com";

function manifestText(records, { provider = "fake", zone = {} } = {}) {
  return JSON.stringify({ version: 1, provider, zones: [{ name: ZONE, records, ...zone }] });
}

const managed = (record) => ({ ttl: "auto", proxied: false, comment: MANAGED_MARKER, ...record });
const byHand = (record) => ({ ttl: "auto", proxied: false, comment: "", ...record });

/** A zone with something for every kind of action, and three records that are not the tool's. */
function seededZone() {
  return [
    managed({ type: "A", name: ZONE, content: "192.0.2.10" }),
    managed({ type: "A", name: `api.${ZONE}`, content: "192.0.2.20", ttl: 3600 }),
    managed({ type: "A", name: `old.${ZONE}`, content: "192.0.2.99" }),
    byHand({ type: "TXT", name: `_dmarc.${ZONE}`, content: "v=DMARC1; p=none", comment: "set by hand" }),
    byHand({ type: "A", name: `legacy.${ZONE}`, content: "198.51.100.5" }),
    byHand({ type: "MX", name: ZONE, content: "mail.example.org", priority: 5, comment: `note ${MANAGED_MARKER}` })
  ];
}

const DESIRED = [
  { type: "A", name: "@", content: "192.0.2.10" },
  { type: "A", name: "api", content: "192.0.2.20", ttl: 300 },
  { type: "CNAME", name: "www", content: "example.com", proxied: true, comment: "alias" }
];

function run(fake, argv, { records = DESIRED, token = TOKEN, confirm } = {}) {
  return runCaptured(runCli, {
    argv: [...argv, "--manifest", MANIFEST_PATH],
    token,
    readFile: () => manifestText(records),
    providers: { fake: () => fake.provider },
    confirm
  });
}

const unmanagedOf = (records) => records.filter((record) => !record.comment.startsWith(`${MANAGED_MARKER}`));

describe("plan and apply against a fake provider", () => {
  test("plan prints the exact create / update / delete / unchanged set and changes nothing", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const before = fake.snapshot(ZONE);

    const result = await run(fake, ["plan"]);

    expect(result.code).toBe(EXIT_OK);
    const actions = result.stdout.split("\n").filter((line) => /^ {2}[+~=!-] /.test(line));
    expect(actions).toEqual([
      "  + create     CNAME www.example.com -> example.com (ttl auto, proxied)",
      "  ~ update     A api.example.com -> 192.0.2.20",
      "  - delete     A old.example.com -> 192.0.2.99",
      "  = unchanged  A example.com -> 192.0.2.10"
    ]);
    expect(result.stdout).toContain("      ttl: 3600 -> 300");
    expect(result.stdout).toContain("Summary: 1 to create, 1 to update, 1 to delete, 1 unchanged, 0 in conflict.");
    expect(result.stdout).toContain("(3 unmanaged record(s) in this zone are not this tool's and are left alone)");
    expect(fake.writes).toEqual([]);
    expect(fake.snapshot(ZONE)).toEqual(before);
  });

  test("plan is the default command", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const result = await run(fake, []);
    expect(result.code).toBe(EXIT_OK);
    expect(result.stdout).toContain("DNS manifest plan:");
    expect(fake.writes).toEqual([]);
  });

  test("apply converges to the manifest, and a second apply is a no-op", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });

    const first = await run(fake, ["apply", "--yes", "--allow-delete"]);
    expect(first.code).toBe(EXIT_OK);
    expect(fake.writes.map((write) => write.op)).toEqual(["delete", "update", "create"]);
    expect(first.stdout).toContain("Applied 3 change(s).");

    // Converged: the managed records are exactly the manifest's.
    const managedNow = fake
      .snapshot(ZONE)
      .filter((record) => record.comment.startsWith(MANAGED_MARKER))
      .map(({ id: _id, ...record }) => record)
      .sort((a, b) => (a.name + a.type < b.name + b.type ? -1 : 1));
    expect(managedNow).toEqual([
      { type: "A", name: "api.example.com", content: "192.0.2.20", ttl: 300, proxied: false, comment: MANAGED_MARKER },
      { type: "A", name: "example.com", content: "192.0.2.10", ttl: "auto", proxied: false, comment: MANAGED_MARKER },
      { type: "CNAME", name: "www.example.com", content: "example.com", ttl: "auto", proxied: true, comment: `${MANAGED_MARKER} alias` }
    ]);

    const afterFirst = fake.snapshot(ZONE);
    const writesAfterFirst = fake.writes.length;

    const second = await run(fake, ["apply", "--yes", "--allow-delete"]);
    expect(second.code).toBe(EXIT_OK);
    expect(second.stdout).toContain("Summary: 0 to create, 0 to update, 0 to delete, 3 unchanged, 0 in conflict.");
    expect(second.stdout).toContain("Nothing to apply.");
    expect(fake.writes.length).toBe(writesAfterFirst);
    expect(fake.snapshot(ZONE)).toEqual(afterFirst);

    const check = await run(fake, ["plan", "--check"]);
    expect(check.code).toBe(EXIT_OK);
  });

  test("deleting is a separate opt-in: apply without --allow-delete keeps the stale managed record", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });

    const result = await run(fake, ["apply", "--yes"]);

    expect(result.code).toBe(EXIT_OK);
    expect(fake.writes.map((write) => write.op)).toEqual(["update", "create"]);
    expect(result.stdout).toContain("1 deletion(s) withheld: pass --allow-delete");
    expect(fake.snapshot(ZONE).some((record) => record.name === `old.${ZONE}`)).toBe(true);
    // The zone still does not match the manifest, and --check says so.
    expect((await run(fake, ["plan", "--check"])).code).toBe(EXIT_DRIFT_OR_FAILURE);
  });

  test("apply stops at the first failed request and reports how far it got", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    fake.provider.createRecord = async () => {
      throw new ProviderError("POST /zones/x/dns_records: HTTP 500 (boom).");
    };

    const result = await run(fake, ["apply", "--yes", "--allow-delete"]);

    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(result.stderr).toContain("stopped after 2 of 3 change(s)");
    expect(result.stderr).toContain("HTTP 500 (boom)");
  });
});

describe("confirmation", () => {
  test("apply without --yes and without a terminal refuses and writes nothing", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const result = await run(fake, ["apply", "--allow-delete"]);
    expect(result.code).toBe(EXIT_NOT_RUN);
    expect(result.stderr).toContain("apply needs confirmation");
    expect(fake.writes).toEqual([]);
  });

  test.each([["no"], [""], [null], ["yes"], ["APPLY"]])("the answer %p is not a confirmation", async (answer) => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const result = await run(fake, ["apply"], { confirm: () => answer });
    expect(result.code).toBe(EXIT_NOT_RUN);
    expect(result.stderr).toContain("not confirmed. Nothing was changed.");
    expect(fake.writes).toEqual([]);
  });

  test("typing the confirmation word applies, and confirming does not also allow deletions", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const questions = [];
    const result = await run(fake, ["apply"], {
      confirm: (question) => {
        questions.push(question);
        return CONFIRMATION_WORD;
      }
    });
    expect(result.code).toBe(EXIT_OK);
    expect(questions).toEqual([`Type "${CONFIRMATION_WORD}" to make 2 change(s):`]);
    expect(fake.writes.map((write) => write.op)).toEqual(["update", "create"]);
  });

  test("plan refuses the apply-only flags instead of ignoring them", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    for (const flag of ["--yes", "--allow-delete"]) {
      const result = await run(fake, ["plan", flag]);
      expect(result.code).toBe(EXIT_NOT_RUN);
    }
    expect((await run(fake, ["apply", "--check"])).code).toBe(EXIT_NOT_RUN);
    expect(fake.writes).toEqual([]);
  });
});

describe("records without the managed marker are never modified or deleted", () => {
  const MANIFESTS = {
    "the ordinary manifest": DESIRED,
    "an empty manifest (delete everything managed)": [],
    "a manifest that names the unmanaged records exactly": [
      { type: "TXT", name: "_dmarc", content: "v=DMARC1; p=none", ttl: 300, comment: "ours now?" },
      { type: "A", name: "legacy", content: "198.51.100.5", ttl: 300 },
      { type: "MX", name: "@", content: "mail.example.org", priority: 50 }
    ],
    "a manifest with other content at the unmanaged names": [
      { type: "A", name: "legacy", content: "192.0.2.77" },
      { type: "MX", name: "@", content: "mail.example.net", priority: 10 },
      { type: "CNAME", name: "_dmarc", content: "example.net" }
    ]
  };

  test.each(Object.entries(MANIFESTS))("apply --yes --allow-delete with %s", async (_label, records) => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const before = unmanagedOf(fake.snapshot(ZONE));
    const unmanagedIds = new Set(before.map((record) => record.id));
    const liveBefore = fake.live(ZONE).filter((record) => unmanagedIds.has(record.id));
    expect(before).toHaveLength(3);

    await run(fake, ["apply", "--yes", "--allow-delete"], { records });

    // Byte for byte the same records, the very same objects, and no write ever named one.
    expect(unmanagedOf(fake.snapshot(ZONE)).filter((record) => unmanagedIds.has(record.id))).toEqual(before);
    for (const record of liveBefore) expect(fake.live(ZONE)).toContain(record);
    for (const write of fake.writes) expect(unmanagedIds.has(write.id)).toBe(false);
  });

  test("a manifest record identical to an unmanaged one is reported as a conflict and apply exits 1", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    const result = await run(fake, ["apply", "--yes", "--allow-delete"], {
      records: [...DESIRED, { type: "A", name: "legacy", content: "198.51.100.5", ttl: 300 }]
    });
    expect(result.stdout).toContain("  ! conflict   A legacy.example.com -> 198.51.100.5");
    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(result.stderr).toContain("1 record(s) in conflict were not written");
    const legacy = fake.snapshot(ZONE).filter((record) => record.name === `legacy.${ZONE}`);
    expect(legacy).toHaveLength(1);
    expect(legacy[0].comment).toBe("");
    expect(legacy[0].ttl).toBe("auto");
  });

  test("every record the tool writes carries the marker", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    await run(fake, ["apply", "--yes", "--allow-delete"]);
    const written = fake.writes.filter((write) => write.record);
    expect(written.length).toBeGreaterThan(0);
    for (const write of written) expect(write.record.comment.startsWith(MANAGED_MARKER)).toBe(true);
  });
});

describe("--check", () => {
  test("exits non-zero on drift and zero when in sync", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });

    const drift = await run(fake, ["plan", "--check"]);
    expect(drift.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(drift.stdout).toContain("Drift: the provider does not match the manifest.");
    expect(fake.writes).toEqual([]);

    await run(fake, ["apply", "--yes", "--allow-delete"]);

    const inSync = await run(fake, ["plan", "--check"]);
    expect(inSync.code).toBe(EXIT_OK);
    expect(inSync.stdout).toContain("In sync: the provider matches the manifest.");
  });

  test("without --check, plan exits zero even on drift", async () => {
    const fake = createFakeProvider({ [ZONE]: seededZone() });
    expect((await run(fake, ["plan"])).code).toBe(EXIT_OK);
  });

  test.each([
    ["a record to create", [{ type: "A", name: "new", content: "192.0.2.1" }], [], EXIT_DRIFT_OR_FAILURE],
    ["a managed record to delete", [], [managed({ type: "A", name: `x.${ZONE}`, content: "192.0.2.1" })], EXIT_DRIFT_OR_FAILURE],
    [
      "a field to update",
      [{ type: "A", name: "x", content: "192.0.2.1", ttl: 300 }],
      [managed({ type: "A", name: `x.${ZONE}`, content: "192.0.2.1" })],
      EXIT_DRIFT_OR_FAILURE
    ],
    [
      "a conflict with an unmanaged record",
      [{ type: "A", name: "x", content: "192.0.2.1" }],
      [byHand({ type: "A", name: `x.${ZONE}`, content: "192.0.2.1" })],
      EXIT_DRIFT_OR_FAILURE
    ],
    ["only unmanaged records and an empty manifest", [], [byHand({ type: "A", name: `x.${ZONE}`, content: "192.0.2.1" })], EXIT_OK],
    ["an empty zone and an empty manifest", [], [], EXIT_OK]
  ])("%s", async (_label, records, zone, expected) => {
    const fake = createFakeProvider({ [ZONE]: zone });
    expect((await run(fake, ["plan", "--check"], { records })).code).toBe(expected);
  });
});

describe("the command refuses to run", () => {
  test.each([[undefined], [""], ["   "]])("without a token (%p): exit 2, and no provider is even built", async (token) => {
    let built = 0;
    const result = await runCaptured(runCli, {
      argv: ["plan", "--manifest", MANIFEST_PATH],
      token,
      readFile: () => manifestText(DESIRED),
      providers: {
        fake: () => {
          built += 1;
          throw new Error("must not be reached");
        }
      }
    });
    expect(result.code).toBe(EXIT_NOT_RUN);
    expect(result.stderr).toContain(`${TOKEN_ENV_NAME} is not set. Refusing to run`);
    expect(built).toBe(0);
  });

  test("with an invalid manifest, an unreadable one, an unknown provider or no --manifest", async () => {
    const base = { token: TOKEN, providers: { fake: () => createFakeProvider({ [ZONE]: [] }).provider } };
    const invalid = await runCaptured(runCli, {
      ...base,
      argv: ["--manifest", MANIFEST_PATH],
      readFile: () => manifestText([{ type: "A", name: "@", content: "nope" }])
    });
    expect(invalid.code).toBe(EXIT_NOT_RUN);
    expect(invalid.stderr).toContain("IPv4 address");

    const unreadable = await runCaptured(runCli, { ...base, argv: ["--manifest", "missing.json"] });
    expect(unreadable.code).toBe(EXIT_NOT_RUN);
    expect(unreadable.stderr).toContain('cannot read the manifest "missing.json"');

    const unknown = await runCaptured(runCli, {
      ...base,
      argv: ["--manifest", MANIFEST_PATH],
      readFile: () => manifestText([], { provider: "nowhere" })
    });
    expect(unknown.code).toBe(EXIT_NOT_RUN);
    expect(unknown.stderr).toContain('unknown provider "nowhere"');

    const noManifest = await runCaptured(runCli, { ...base, argv: ["plan"] });
    expect(noManifest.code).toBe(EXIT_NOT_RUN);
  });

  test("the shipped provider registry holds Cloudflare and nothing else", () => {
    expect(Object.keys(DEFAULT_PROVIDERS)).toEqual(["cloudflare"]);
  });
});

// ---------------------------------------------------------------------------
// The real Cloudflare provider, driven through a fake of Cloudflare's HTTP API.
// ---------------------------------------------------------------------------

const ZONE_ID = "0a1b2c3d4e5f60718293a4b5c6d7e8f9";

function cloudflareZone(records = []) {
  return createFakeCloudflare({ token: TOKEN, zones: { [ZONE]: { id: ZONE_ID, records } } });
}

function testProvider(fake, overrides = {}) {
  const sleeps = [];
  const provider = createCloudflareProvider({
    token: TOKEN,
    fetch: fake.fetch,
    minIntervalMs: 0,
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    ...overrides
  });
  return { provider, sleeps };
}

function runCloudflare(fake, argv, { records = DESIRED, zone = { zoneId: ZONE_ID }, token = TOKEN } = {}) {
  return runCaptured(runCli, {
    argv: [...argv, "--manifest", MANIFEST_PATH],
    token,
    readFile: () => manifestText(records, { provider: "cloudflare", zone }),
    fetch: fake.fetch,
    providers: { cloudflare: (context) => createCloudflareProvider({ ...context, minIntervalMs: 0, sleep: async () => {} }) }
  });
}

const cfManaged = (record) => ({ ttl: 1, proxied: false, comment: MANAGED_MARKER, ...record });

describe("the Cloudflare provider", () => {
  test("plan, apply, converge and a no-op second apply, through the real provider", async () => {
    const fake = cloudflareZone([
      cfManaged({ type: "A", name: ZONE, content: "192.0.2.10" }),
      cfManaged({ type: "A", name: `api.${ZONE}`, content: "192.0.2.20", ttl: 3600 }),
      cfManaged({ type: "A", name: `old.${ZONE}`, content: "192.0.2.99" }),
      { type: "TXT", name: `_dmarc.${ZONE}`, content: '"v=DMARC1; p=none"', ttl: 300, comment: null }
    ]);
    const handMade = fake.snapshot(ZONE).find((record) => record.type === "TXT");

    const plan = await runCloudflare(fake, ["plan", "--check"]);
    expect(plan.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(plan.stdout).toContain("Summary: 1 to create, 1 to update, 1 to delete, 1 unchanged, 0 in conflict.");
    expect(fake.requests.every((request) => request.method === "GET")).toBe(true);

    const first = await runCloudflare(fake, ["apply", "--yes", "--allow-delete"]);
    expect(first.code).toBe(EXIT_OK);
    expect(fake.requests.filter((request) => request.method !== "GET").map((request) => request.method)).toEqual([
      "DELETE",
      "PATCH",
      "POST"
    ]);

    const writesBefore = fake.requests.filter((request) => request.method !== "GET").length;
    const second = await runCloudflare(fake, ["apply", "--yes", "--allow-delete"]);
    expect(second.code).toBe(EXIT_OK);
    expect(second.stdout).toContain("Nothing to apply.");
    expect(fake.requests.filter((request) => request.method !== "GET").length).toBe(writesBefore);

    expect((await runCloudflare(fake, ["plan", "--check"])).code).toBe(EXIT_OK);
    // The record made by hand is still there, untouched.
    expect(fake.snapshot(ZONE).find((record) => record.id === handMade.id)).toEqual(handMade);
  });

  test("the body it writes: auto ttl is Cloudflare's 1, the comment carries the marker, proxied only where it applies", async () => {
    const fake = cloudflareZone();
    await runCloudflare(fake, ["apply", "--yes"], {
      records: [
        { type: "A", name: "@", content: "192.0.2.10", proxied: true, comment: "origin" },
        { type: "MX", name: "@", content: "mail.example.net", priority: 10, ttl: 3600 }
      ]
    });
    const bodies = fake.requests.filter((request) => request.method === "POST").map((request) => request.body);
    expect(bodies).toEqual([
      { type: "A", name: ZONE, content: "192.0.2.10", ttl: 1, comment: `${MANAGED_MARKER} origin`, proxied: true },
      { type: "MX", name: ZONE, content: "mail.example.net", ttl: 3600, comment: MANAGED_MARKER, priority: 10 }
    ]);
  });

  test("every request goes to Cloudflare's API host, and nowhere else", async () => {
    const fake = cloudflareZone([cfManaged({ type: "A", name: `old.${ZONE}`, content: "192.0.2.99" })]);
    await runCloudflare(fake, ["apply", "--yes", "--allow-delete"], { zone: {} });
    expect(fake.requests.length).toBeGreaterThan(3);
    for (const request of fake.requests) {
      expect(request.host).toBe(new URL(CLOUDFLARE_API_BASE).host);
      expect(request.path.startsWith("/client/v4/")).toBe(true);
      expect(request.authorization).toBe(`Bearer ${TOKEN}`);
    }
  });

  test("a zoneId in the manifest spares the zone lookup; without it the zone is found by name", async () => {
    const withId = cloudflareZone();
    await runCloudflare(withId, ["plan"]);
    expect(withId.requests.some((request) => request.path.startsWith("/client/v4/zones?"))).toBe(false);

    const byName = cloudflareZone();
    const result = await runCloudflare(byName, ["plan"], { zone: {} });
    expect(result.code).toBe(EXIT_OK);
    expect(byName.requests[0].path).toBe(`/client/v4/zones?name=${ZONE}&per_page=50`);
  });

  test("a zone the token cannot see is an error that names the fix", async () => {
    const fake = createFakeCloudflare({ token: TOKEN, zones: {} });
    const result = await runCloudflare(fake, ["plan"], { zone: {} });
    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(result.stderr).toContain('put the zone\'s id in the manifest as "zoneId"');
  });

  test("it reads every page of a zone", async () => {
    const records = Array.from({ length: 7 }, (_unused, index) =>
      cfManaged({ type: "A", name: `h${index}.${ZONE}`, content: `192.0.2.${index + 1}` })
    );
    const fake = createFakeCloudflare({ token: TOKEN, zones: { [ZONE]: { id: ZONE_ID, records } }, pageSize: 3 });
    const { provider } = testProvider(fake);
    const listed = await provider.listRecords({ name: ZONE, handle: ZONE_ID });
    expect(listed).toHaveLength(7);
    expect(fake.requests).toHaveLength(3);
  });

  test("requests are spaced at least minIntervalMs apart", async () => {
    const fake = cloudflareZone();
    let clock = 1000;
    const sleeps = [];
    const provider = createCloudflareProvider({
      token: TOKEN,
      fetch: fake.fetch,
      minIntervalMs: 300,
      now: () => clock,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      }
    });
    const zone = { name: ZONE, handle: ZONE_ID };
    await provider.listRecords(zone);
    await provider.listRecords(zone);
    clock += 100;
    await provider.listRecords(zone);
    clock += 500;
    await provider.listRecords(zone);
    expect(sleeps).toEqual([300, 200]);
  });

  test("a 429 is retried after Retry-After, for a write too; then it gives up", async () => {
    const fake = cloudflareZone();
    const limited = () => fake.json(429, { success: false, errors: [{ code: 10000, message: "rate limited" }] }, { "retry-after": "2" });
    const zone = { name: ZONE, handle: ZONE_ID };
    const write = { type: "A", name: ZONE, content: "192.0.2.10", ttl: "auto", proxied: false, comment: MANAGED_MARKER };

    const { provider, sleeps } = testProvider(fake);
    fake.script(limited(), limited());
    await provider.createRecord(zone, write);
    expect(sleeps).toEqual([2000, 2000]);
    expect(fake.snapshot(ZONE)).toHaveLength(1);

    const second = testProvider(fake, { maxRetries: 2 });
    fake.script(limited(), limited(), limited());
    await expect(second.provider.createRecord(zone, write)).rejects.toThrow(/HTTP 429/);
    expect(fake.snapshot(ZONE)).toHaveLength(1);
  });

  test("a write that failed with a 5xx or a network error is never sent twice; a read is retried", async () => {
    const fake = cloudflareZone();
    const zone = { name: ZONE, handle: ZONE_ID };
    const write = { type: "A", name: ZONE, content: "192.0.2.10", ttl: "auto", proxied: false, comment: MANAGED_MARKER };
    const { provider } = testProvider(fake);

    fake.script(fake.json(502, { success: false, errors: [{ code: 1, message: "bad gateway" }] }));
    await expect(provider.createRecord(zone, write)).rejects.toThrow(/HTTP 502/);
    fake.script(() => {
      throw new Error("socket hang up");
    });
    await expect(provider.createRecord(zone, write)).rejects.toThrow(/the request failed \(socket hang up\)/);
    expect(fake.requests.filter((request) => request.method === "POST")).toHaveLength(2);
    expect(fake.snapshot(ZONE)).toHaveLength(0);

    fake.script(fake.json(503, { success: false, errors: [] }), () => {
      throw new Error("socket hang up");
    });
    expect(await provider.listRecords(zone)).toEqual([]);
  });

  test("deleting a record that is already gone is success", async () => {
    const fake = cloudflareZone();
    const { provider } = testProvider(fake);
    await provider.deleteRecord({ name: ZONE, handle: ZONE_ID }, "no-such-record");
  });

  test("redirects are refused, so the bearer token cannot follow one", async () => {
    const seen = [];
    const provider = createCloudflareProvider({
      token: TOKEN,
      minIntervalMs: 0,
      fetch: async (_url, init) => {
        seen.push(init.redirect);
        return new Response(JSON.stringify({ success: true, result: [], result_info: { total_pages: 1 } }));
      }
    });
    await provider.listRecords({ name: ZONE, handle: ZONE_ID });
    expect(seen).toEqual(["error"]);
  });
});

describe("the token never reaches output, logs or error messages", () => {
  /** Hostile responses: each one tries to get the token echoed back to the terminal. */
  const HOSTILE = {
    "a 403 whose error message echoes the Authorization header": (fake) =>
      fake.script(({ authorization }) =>
        fake.json(403, { success: false, errors: [{ code: 9109, message: `Invalid access token: ${authorization}` }] })
      ),
    "a 400 whose error message contains the bare token": (fake) =>
      fake.script(() => fake.json(400, { success: false, errors: [{ code: 1, message: `bad token ${TOKEN} here` }] })),
    "a 500 with a non-JSON body that contains the token": (fake) => {
      const body = () => new Response(`<html>upstream said Bearer ${TOKEN}</html>`, { status: 500 });
      fake.script(body, body, body, body);
    },
    "a network error whose message contains the token": (fake) => {
      const fail = () => {
        throw new Error(`connect failed for request with headers {"Authorization":"Bearer ${TOKEN}"}`);
      };
      fake.script(fail, fail, fail, fail);
    },
    "a network error that is not an Error at all": (fake) => {
      const fail = () => {
        throw `Bearer ${TOKEN}`;
      };
      fake.script(fail, fail, fail, fail);
    },
    "a 200 that is not the envelope and contains the token": (fake) =>
      fake.script(() => new Response(JSON.stringify(`token=${TOKEN}`), { status: 200 })),
    "a URL-encoded token in an error message": (fake) =>
      fake.script(() =>
        fake.json(400, { success: false, errors: [{ code: 1, message: `at /x?token=${encodeURIComponent(`${TOKEN} +`)}` }] })
      ),
    "a record list whose records carry the token in a name, content and comment": (fake) =>
      fake.script(() =>
        fake.json(200, {
          success: true,
          errors: [],
          result: [
            { id: "x1", type: "TXT", name: `${TOKEN}.${ZONE}`, content: TOKEN, ttl: 1, comment: `${MANAGED_MARKER} ${TOKEN}` },
            { id: "x2", type: "A", name: ZONE, content: "192.0.2.10", ttl: 1, comment: `${MANAGED_MARKER} was ${TOKEN}` }
          ],
          result_info: { page: 1, total_pages: 1 }
        })
      )
  };

  const COMMANDS = [["plan"], ["plan", "--check"], ["apply", "--yes", "--allow-delete"]];

  for (const [label, arrange] of Object.entries(HOSTILE)) {
    for (const argv of COMMANDS) {
      test(`${label} (${argv.join(" ")})`, async () => {
        const fake = cloudflareZone([cfManaged({ type: "A", name: `old.${ZONE}`, content: "192.0.2.99" })]);
        arrange(fake);
        const result = await runCloudflare(fake, argv);
        // The fake was really reached with the real token: the test is not vacuous.
        expect(fake.requests.length).toBeGreaterThan(0);
        expect(fake.requests[0].authorization).toBe(`Bearer ${TOKEN}`);
        expect(result.all.length).toBeGreaterThan(0);
        expect(result.all).not.toContain(TOKEN);
        expect(result.all).not.toContain(encodeURIComponent(TOKEN));
      });
    }
  }

  test("a failing write during apply does not print it either", async () => {
    const fake = cloudflareZone();
    const result = await (async () => {
      const original = fake.fetch;
      const fetch = async (url, init) => {
        if (init.method === "POST") {
          return fake.json(400, { success: false, errors: [{ code: 9, message: `rejected, sent Authorization: Bearer ${TOKEN}` }] });
        }
        return original(url, init);
      };
      return runCloudflare({ ...fake, fetch }, ["apply", "--yes"]);
    })();
    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(result.stderr).toContain("stopped after 0 of 3 change(s)");
    expect(result.all).not.toContain(TOKEN);
  });

  test("the successful paths, the usage text and every refusal do not print it", async () => {
    const fake = cloudflareZone([cfManaged({ type: "A", name: `old.${ZONE}`, content: "192.0.2.99" })]);
    const outputs = [
      await runCloudflare(fake, ["plan"]),
      await runCloudflare(fake, ["apply", "--yes", "--allow-delete"]),
      await runCloudflare(fake, ["apply", "--yes", "--allow-delete"]),
      await runCloudflare(fake, ["apply"]),
      await runCloudflare(fake, ["--help"]),
      await runCloudflare(fake, ["plan", "--no-such-flag"]),
      await runCloudflare(fake, ["plan"], { records: [{ type: "A", name: "@", content: "nope" }] }),
      // An argument and a manifest path that ARE the token (a paste into the wrong place).
      await runCaptured(runCli, { argv: ["plan", TOKEN], token: TOKEN }),
      await runCaptured(runCli, { argv: ["plan", "--manifest", `${TOKEN}.json`], token: TOKEN }),
      await runCaptured(runCli, {
        argv: ["plan", "--manifest", MANIFEST_PATH],
        token: TOKEN,
        readFile: () => `{"version": "${TOKEN}"`
      })
    ];
    for (const output of outputs) {
      expect(output.all.length).toBeGreaterThan(0);
      expect(output.all).not.toContain(TOKEN);
    }
  });

  test("a wrong token is refused by the provider without being printed", async () => {
    const wrong = `${TOKEN}-wrong`;
    const fake = cloudflareZone();
    const result = await runCloudflare(fake, ["plan"], { token: wrong });
    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(result.stderr).toContain("HTTP 403");
    expect(result.stderr).toContain("Zone / DNS / Edit");
    expect(result.all).not.toContain(wrong);
    expect(result.all).not.toContain(TOKEN);
  });

  test("a malformed token is refused before any request, without being printed", async () => {
    const malformed = `${TOKEN}\r\nX-Injected: 1`;
    const fake = cloudflareZone();
    const result = await runCloudflare(fake, ["plan"], { token: malformed });
    expect(result.code).toBe(EXIT_DRIFT_OR_FAILURE);
    expect(fake.requests).toEqual([]);
    expect(result.all).not.toContain(TOKEN);
  });

  test("an error thrown by the provider does not carry it in its message or stack", async () => {
    const fake = cloudflareZone();
    fake.script(({ authorization }) => fake.json(401, { success: false, errors: [{ code: 1, message: authorization }] }));
    const { provider } = testProvider(fake);
    const error = await provider.listRecords({ name: ZONE, handle: ZONE_ID }).catch((caught) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.message).toContain(REDACTED);
    expect(`${error.message}\n${error.stack}`).not.toContain(TOKEN);
  });

  test("the provider object does not expose it to serialisation or inspection", () => {
    const { provider } = testProvider(cloudflareZone());
    expect(JSON.stringify(provider) ?? "").not.toContain(TOKEN);
    expect(Bun.inspect(provider, { depth: 10 })).not.toContain(TOKEN);
    expect(Object.values(provider).some((value) => value === TOKEN)).toBe(false);
  });

  test("the scrubber and the foreign-text filter", () => {
    const scrub = createScrubber(TOKEN);
    expect(scrub(`a ${TOKEN} b ${TOKEN}`)).toBe(`a ${REDACTED} b ${REDACTED}`);
    expect(createScrubber(undefined)("unchanged")).toBe("unchanged");
    expect(createScrubber("")("unchanged")).toBe("unchanged");
    // Some OTHER bearer value in a provider's message is masked by pattern.
    expect(safeForeignText("sent Bearer abcdefghijklmnop", scrub)).not.toContain("abcdefghijklmnop");
    expect(safeForeignText("x".repeat(1000), scrub).length).toBeLessThan(320);
    expect(safeForeignText("line one\nline two", scrub)).toBe("line one line two");
  });
});
