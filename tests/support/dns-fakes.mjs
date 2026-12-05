/**
 * Test doubles for `tools/dns-manifest.ts` (issue #537). Nothing here opens a
 * socket: no test of this tool ever reaches a real DNS provider.
 *
 * - {@link createFakeProvider}: an in-memory implementation of the provider
 *   interface (`tools/dns-manifest/provider.ts`), with a log of every write.
 * - {@link createFakeCloudflare}: an in-memory stand-in for the Cloudflare v4
 *   HTTP API, as a `fetch` function, so the real Cloudflare provider can be
 *   driven end to end. It models only what that provider uses.
 */

let sequence = 0;
function nextId() {
  sequence += 1;
  return `rec${String(sequence).padStart(6, "0")}`;
}

/**
 * @param {Record<string, Array<object>>} zones zone name -> seed records (ids are assigned)
 */
export function createFakeProvider(zones) {
  /** @type {Map<string, Array<any>>} */
  const store = new Map(
    Object.entries(zones).map(([name, records]) => [name, records.map((record) => ({ id: nextId(), ...record }))])
  );
  /** Every write, in order: `{ op, zone, id?, record? }`. */
  const writes = [];

  function recordsOf(zone) {
    const records = store.get(zone.handle);
    if (!records) throw new Error(`fake provider: no zone "${zone.handle}"`);
    return records;
  }

  const provider = {
    name: "fake",
    async resolveZone(zone) {
      if (!store.has(zone.name)) throw new Error(`fake provider: no zone "${zone.name}"`);
      return { name: zone.name, handle: zone.name };
    },
    async listRecords(zone) {
      return recordsOf(zone).map((record) => ({ ...record }));
    },
    async createRecord(zone, record) {
      writes.push({ op: "create", zone: zone.name, record: { ...record } });
      recordsOf(zone).push({ id: nextId(), ...record });
    },
    async updateRecord(zone, id, record) {
      writes.push({ op: "update", zone: zone.name, id, record: { ...record } });
      const records = recordsOf(zone);
      const index = records.findIndex((entry) => entry.id === id);
      if (index === -1) throw new Error(`fake provider: no record "${id}"`);
      records[index] = { id, ...record };
    },
    async deleteRecord(zone, id) {
      writes.push({ op: "delete", zone: zone.name, id });
      const records = recordsOf(zone);
      const index = records.findIndex((entry) => entry.id === id);
      if (index !== -1) records.splice(index, 1);
    }
  };

  return {
    provider,
    writes,
    /** A deep copy of a zone's records as they are now. */
    snapshot: (zone) => (store.get(zone) ?? []).map((record) => ({ ...record })),
    /** The records' own objects, to assert a record was not even replaced. */
    live: (zone) => store.get(zone) ?? []
  };
}

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

/**
 * @param {object} options
 * @param {string} options.token the only bearer token the fake accepts
 * @param {Record<string, { id: string, records: Array<object> }>} options.zones
 * @param {number} [options.pageSize] forces small pages, to exercise pagination
 */
export function createFakeCloudflare({ token, zones, pageSize }) {
  const byId = new Map(
    Object.entries(zones).map(([name, zone]) => [
      zone.id,
      { name, records: zone.records.map((record) => ({ id: nextId(), ttl: 1, proxied: false, comment: null, ...record })) }
    ])
  );
  /** Every request received: `{ method, path, authorization, body }`. */
  const requests = [];
  /** Responses to serve before the real handler, first in first out. */
  const scripted = [];

  async function fetch(url, init = {}) {
    const parsed = new URL(url);
    const method = init.method ?? "GET";
    const authorization = new Headers(init.headers).get("authorization");
    const body = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    requests.push({ method, host: parsed.host, path: parsed.pathname + parsed.search, authorization, body });

    if (scripted.length > 0) {
      const next = scripted.shift();
      if (typeof next === "function") return next({ method, url, authorization });
      return next;
    }

    if (authorization !== `Bearer ${token}`) {
      return json(403, { success: false, errors: [{ code: 9109, message: "Invalid access token" }], result: null });
    }

    const path = parsed.pathname.replace(/^\/client\/v4/, "");
    if (method === "GET" && path === "/zones") {
      const name = parsed.searchParams.get("name");
      const result = [...byId.entries()].filter(([, zone]) => zone.name === name).map(([id, zone]) => ({ id, name: zone.name }));
      return json(200, { success: true, errors: [], result, result_info: { page: 1, total_pages: 1 } });
    }

    const match = /^\/zones\/([^/]+)\/dns_records(?:\/([^/]+))?$/.exec(path);
    const zone = match ? byId.get(match[1]) : undefined;
    if (!match || !zone) return json(404, { success: false, errors: [{ code: 7003, message: "No route for that URI" }] });
    const recordId = match[2];

    if (method === "GET" && !recordId) {
      const size = pageSize ?? Number(parsed.searchParams.get("per_page") ?? 100);
      const page = Number(parsed.searchParams.get("page") ?? 1);
      const result = zone.records.slice((page - 1) * size, page * size).map((record) => ({ ...record }));
      const totalPages = Math.max(1, Math.ceil(zone.records.length / size));
      return json(200, { success: true, errors: [], result, result_info: { page, total_pages: totalPages } });
    }
    if (method === "POST" && !recordId) {
      const record = { id: nextId(), ...body };
      zone.records.push(record);
      return json(200, { success: true, errors: [], result: record });
    }
    const index = zone.records.findIndex((record) => record.id === recordId);
    if (index === -1) return json(404, { success: false, errors: [{ code: 81044, message: "Record does not exist." }] });
    if (method === "PATCH") {
      zone.records[index] = { ...zone.records[index], ...body };
      return json(200, { success: true, errors: [], result: zone.records[index] });
    }
    if (method === "DELETE") {
      zone.records.splice(index, 1);
      return json(200, { success: true, errors: [], result: { id: recordId } });
    }
    return json(405, { success: false, errors: [{ code: 10405, message: "Method not allowed" }] });
  }

  return {
    fetch,
    requests,
    /** Queue a canned Response (or a function returning one, or throwing) for the next request. */
    script: (...responses) => scripted.push(...responses),
    snapshot: (zoneName) => {
      const zone = [...byId.values()].find((entry) => entry.name === zoneName);
      return (zone?.records ?? []).map((record) => ({ ...record }));
    },
    json
  };
}

/** Runs the command with captured output. Returns `{ code, stdout, stderr, all }`. */
export async function runCaptured(runCli, deps) {
  const stdout = [];
  const stderr = [];
  const code = await runCli({
    readFile: () => {
      throw new Error("no manifest given to the test");
    },
    fetch: async () => {
      throw new Error("the test reached the network seam without a fake");
    },
    ...deps,
    stdout: (line) => stdout.push(line),
    stderr: (line) => stderr.push(line)
  });
  return { code, stdout: stdout.join("\n"), stderr: stderr.join("\n"), all: [...stdout, ...stderr].join("\n") };
}
