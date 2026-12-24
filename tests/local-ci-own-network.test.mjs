/**
 * A browser drops the requests that wait for a connection when an address appears on the host or goes away
 * (`net::ERR_NETWORK_CHANGED`), and every container that starts or stops on the CI server does that. The browser
 * legs therefore run in a network of their own (issue #756).
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../tools/ci/lib/exec.ts";
import { inOwnNetwork } from "../tools/ci/lib/net.ts";

/** Whether this host lets a user make a network at all: without `unshare` or `ip`, or behind a rule of the kernel, it does not. */
const allowed =
  Bun.which("unshare") !== null &&
  Bun.which("ip") !== null &&
  Bun.spawnSync(["unshare", "--user", "--map-root-user", "--net", "ip", "link", "add", "probe0", "type", "dummy"]).exitCode === 0;

/** The interfaces in the text of `/proc/net/dev`. */
const interfaces = (text) => [...text.matchAll(/^\s*([^\s:]+):/gm)].map((match) => match[1]).sort();

describe("a network of its own", () => {
  test.skipIf(!allowed)("holds a loopback and one more interface with an address, and nothing of the host", async () => {
    const { command, network } = await inOwnNetwork(["sh", "-c", "cat /proc/net/dev; ip -brief address"]);
    const seen = await run(command);

    expect(network).toBe("own network");
    expect(seen.exitCode).toBe(0);
    expect(interfaces(seen.stdout)).toEqual(["ci0", "lo"]);
    // A browser with a loopback alone calls itself offline, and pages behave differently then.
    expect(seen.stdout).toMatch(/^ci0\s.*192\.0\.2\.\d+/m);
    expect(seen.stdout).toMatch(/^lo\s.*127\.0\.0\.1/m);
  });

  test.skipIf(!allowed)("keeps the arguments, the user and the exit code of the command", async () => {
    const { command } = await inOwnNetwork(["sh", "-c", 'printf "%s|" "$(id -u)" "$@"; exit 7', "sh", "two words", "$HOME"]);
    const result = await run(command);

    expect(result.stdout).toBe(`${process.getuid()}|two words|$HOME|`);
    expect(result.exitCode).toBe(7);
  });

  test("is left out where the host does not offer one, and the reason is named", async () => {
    const { command, network } = await inOwnNetwork(["bun", "run", "test:e2e"], { env: { PATH: "/nonexistent" } });

    expect(command).toEqual(["bun", "run", "test:e2e"]);
    expect(network).toMatch(/^host network: .*unshare/);
  });
});

/** Runs the leg in a process of its own, because Bun looks a program up in the `PATH` that it was started with. */
const RUN_LEG = `
import { runE2eLeg } from ${JSON.stringify(join(import.meta.dirname, "../tools/ci/runners/e2e.ts"))};
const [worktreeRoot, evidenceDir] = process.argv.slice(-2);
const outcome = await runE2eLeg("local-ci/e2e-toko", "toko", { worktreeRoot, evidenceDir });
console.log(outcome.summary);
`;

/** What a kernel answers that does not let a user make a network. */
const REFUSAL = "unshare: unshare failed: Operation not permitted";

describe("a browser leg", () => {
  let root;

  /** A program that the leg finds before the real one. */
  const program = (name, script) => writeFileSync(join(root, "bin", name), `#!/bin/sh\n${script}\n`, { mode: 0o755 });

  /** Everything that the leg says. */
  const leg = async () => {
    const { stdout, stderr } = await run([process.execPath, "-e", RUN_LEG, join(root, "worktree"), join(root, "evidence")], {
      env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }
    });
    return stdout + stderr;
  };

  /** The interfaces that a step of the leg had. */
  const seen = (step) => interfaces(readFileSync(join(root, step), "utf8"));

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "own-network-"));
    mkdirSync(join(root, "bin"));
    mkdirSync(join(root, "worktree/apps/storefront"), { recursive: true });
    // Every step of the leg writes down the interfaces that it sees.
    program("bun", `cat /proc/net/dev > "${root}/$(echo "$*" | tr -c 'a-z0-9\\n' '-')"`);
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test.skipIf(!allowed)("runs its tests in it, and the downloads before them in the network of the host", async () => {
    expect(await leg()).toBe("Playwright e2e green (SITE_PROFILE=toko, own network)\n");
    expect(seen("install---frozen-lockfile")).not.toContain("ci0");
    expect(seen("--bun-playwright-install-chromium")).not.toContain("ci0");
    expect(seen("run-test-e2e")).toEqual(["ci0", "lo"]);
  });

  test("says when its tests ran in the network of the host, and why", async () => {
    program("unshare", `echo "${REFUSAL}" >&2; exit 1`);

    expect(await leg()).toBe(`Playwright e2e green (SITE_PROFILE=toko, host network: ${REFUSAL})\n`);
    expect(seen("run-test-e2e")).not.toContain("ci0");
    expect(readFileSync(join(root, "evidence/own-network.log"), "utf8")).toContain(REFUSAL);
  });

  test("names the network of tests that failed", async () => {
    program("unshare", `echo "${REFUSAL}" >&2; exit 1`);
    program("bun", '[ "$2" != "test:e2e" ] || exit 3');

    expect(await leg()).toBe(`Playwright e2e failed (exit 3) — host network: ${REFUSAL} — report in ${join(root, "evidence")}\n`);
  });
});
