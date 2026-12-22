/**
 * Two browser legs can run on one host at the same time (two pull requests, two
 * sessions). With the harness's fixed default ports the second one talks to the
 * servers of the first, so the runner hands every leg two free ports.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { freePorts } from "../tools/ci/lib/net.ts";
import { e2eEnvironment } from "../tools/ci/runners/e2e.ts";

const HARNESS_PORTS = readFileSync(join(import.meta.dirname, "../apps/storefront/tests/e2e/ports.ts"), "utf8");

describe("the ports of a browser leg", () => {
  test("are free, different, and not the harness's defaults", async () => {
    const env = await e2eEnvironment("toko");
    const ports = [env.E2E_STUB_PORT, env.E2E_PREVIEW_PORT].map(Number);

    expect(new Set([...ports, 4310, 4321]).size).toBe(4);
    for (const port of ports) {
      const server = Bun.serve({ port, hostname: "127.0.0.1", fetch: () => new Response("") });
      await server.stop(true);
    }
    expect(env.SITE_PROFILE).toBe("toko");
  });

  test("reach the harness under the names it reads", () => {
    expect(HARNESS_PORTS).toContain("process.env.E2E_STUB_PORT ?? 4310");
    expect(HARNESS_PORTS).toContain("process.env.E2E_PREVIEW_PORT ?? 4321");
  });

  test("are never the same port twice", async () => {
    const ports = await freePorts(50);

    expect(new Set(ports).size).toBe(50);
  });
});
