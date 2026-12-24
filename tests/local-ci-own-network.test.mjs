/**
 * A browser drops the requests that wait for a connection when an address appears on the host or goes away
 * (`net::ERR_NETWORK_CHANGED`), and every container that starts or stops on the CI server does that. The browser
 * legs therefore run in a network of their own (issue #756).
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../tools/ci/lib/exec.ts";
import { inOwnNetwork } from "../tools/ci/lib/net.ts";
import { runE2eLeg } from "../tools/ci/runners/e2e.ts";

/** Whether this host lets a user make a network at all: without `unshare` or `ip`, or behind a rule of the kernel, it does not. */
const allowed =
  Bun.which("unshare") !== null &&
  Bun.which("ip") !== null &&
  Bun.spawnSync(["unshare", "--user", "--map-root-user", "--net", "ip", "link", "add", "probe0", "type", "dummy"]).exitCode === 0;

/** The interfaces in the text of `/proc/net/dev`. */
const interfaces = (text) => [...text.matchAll(/^\s*([^\s:]+):/gm)].map((match) => match[1]).sort();

describe("a network of its own", () => {
  test.skipIf(!allowed)("holds a loopback and one more interface with an address, and nothing of the host", async () => {
    const seen = await run(await inOwnNetwork(["sh", "-c", "cat /proc/net/dev; ip -brief address"]));

    expect(seen.exitCode).toBe(0);
    expect(interfaces(seen.stdout)).toEqual(["ci0", "lo"]);
    // A browser with a loopback alone calls itself offline, and pages behave differently then.
    expect(seen.stdout).toMatch(/^ci0\s.*192\.0\.2\.\d+/m);
    expect(seen.stdout).toMatch(/^lo\s.*127\.0\.0\.1/m);
  });

  test.skipIf(!allowed)("keeps the arguments, the user and the exit code of the command", async () => {
    const result = await run(await inOwnNetwork(["sh", "-c", 'printf "%s|" "$(id -u)" "$@"; exit 7', "sh", "two words", "$HOME"]));

    expect(result.stdout).toBe(`${process.getuid()}|two words|$HOME|`);
    expect(result.exitCode).toBe(7);
  });

  test("is left out where the host does not offer one", async () => {
    expect(await inOwnNetwork(["bun", "run", "test:e2e"], { PATH: "/nonexistent" })).toEqual(["bun", "run", "test:e2e"]);
  });
});

/** Runs the leg in a process of its own, because Bun looks a program up in the `PATH` that it was started with. */
const RUN_LEG = `
import { runE2eLeg } from ${JSON.stringify(join(import.meta.dirname, "../tools/ci/runners/e2e.ts"))};
const [worktreeRoot, evidenceDir] = process.argv.slice(-2);
const outcome = await runE2eLeg("local-ci/e2e-toko", "toko", { worktreeRoot, evidenceDir });
console.log(outcome.summary);
`;

describe("a browser leg", () => {
  let root;

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "own-network-"));
    mkdirSync(join(root, "bin"));
    mkdirSync(join(root, "worktree/apps/storefront"), { recursive: true });
    // Stands for Bun: every step of the leg writes down the interfaces that it sees.
    writeFileSync(join(root, "bin/bun"), `#!/bin/sh\ncat /proc/net/dev > "${root}/$(echo "$*" | tr -c 'a-z0-9\\n' '-')"\n`);
    chmodSync(join(root, "bin/bun"), 0o755);
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  test.skipIf(!allowed)("runs its tests in it, and the downloads before them in the network of the host", async () => {
    const leg = await run([process.execPath, "-e", RUN_LEG, join(root, "worktree"), join(root, "evidence")], {
      env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }
    });
    const seen = (step) => interfaces(readFileSync(join(root, step), "utf8"));

    expect(`${leg.stdout}${leg.stderr}`).toBe("Playwright e2e green (SITE_PROFILE=toko)\n");
    expect(seen("install---frozen-lockfile")).not.toContain("ci0");
    expect(seen("--bun-playwright-install-chromium")).not.toContain("ci0");
    expect(seen("run-test-e2e")).toEqual(["ci0", "lo"]);
  });
});
