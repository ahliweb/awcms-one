import { removeTempTree } from "./support/temp-tree.mjs";
import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  TIMEOUT_EXIT_CODE,
  TIMEOUT_SCALE_ENV,
  describeFailure,
  run,
  runOrThrow,
  stepBudgetMs,
} from "../tools/ci/lib/exec.ts";

// The tests start real processes, which can take seconds on a busy machine.
setDefaultTimeout(60_000);

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitGone(pid, ms = 10_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (!alive(pid)) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return !alive(pid);
}

/**
 * A tiny orchestrator with one budgeted step, which writes the PID of its
 * child to a file. Resolves once that child runs.
 */
async function startOrchestrator(dir, prelude = "") {
  const pidFile = join(dir, "child.pid");
  const script = join(dir, "orchestrator.ts");
  const execPath = join(import.meta.dir, "..", "tools", "ci", "lib", "exec.ts");
  await Bun.write(
    script,
    `import { run } from ${JSON.stringify(execPath)};\n${prelude}\n` +
      `await run(["sh", "-c", "sleep 60 & echo $! > ${pidFile}; wait"], { timeoutMs: 60_000 });\n`,
  );
  const orchestrator = Bun.spawn(["bun", script], { stdout: "ignore", stderr: "ignore" });
  const end = Date.now() + 30_000;
  let written = "";
  // The shell creates the file before it writes the PID into it.
  while (!written && Date.now() < end) {
    await new Promise((r) => setTimeout(r, 25));
    if (existsSync(pidFile)) written = readFileSync(pidFile, "utf8").trim();
  }
  expect(written).toMatch(/^\d+$/);
  const childPid = Number(written);
  expect(alive(childPid)).toBe(true);
  return { orchestrator, childPid };
}

describe("tools/ci/lib/exec.ts wall-clock timeout (issue #532)", () => {
  test("terminates the whole process group, including a child that ignores SIGTERM", async () => {
    // The shell prints its background child's PID, then itself ignores SIGTERM
    // and sleeps; the child inherits the ignored SIGTERM too.
    const started = Date.now();
    const result = await run(
      ["sh", "-c", "trap '' TERM; sleep 60 & echo $!; wait"],
      {
        timeoutMs: 300,
        killGraceMs: 200,
      },
    );
    const childPid = Number(result.stdout.trim().split("\n")[0]);
    expect(Number.isInteger(childPid)).toBe(true);

    expect(result.timedOut).toBe(true);
    expect(result.exitCode).toBe(TIMEOUT_EXIT_CODE);
    expect(result.timeoutSeconds).toBe(0); // 300 ms rounds to 0 s; the message test below uses a whole second
    expect(Date.now() - started).toBeLessThan(30_000); // without the timeout: the 60 s of the sleep
    expect(await waitGone(childPid)).toBe(true);
  });

  test("a SIGTERM to the orchestrator is forwarded to a running budgeted step's group", async () => {
    // Killing the orchestrator must not orphan the step.
    const dir = mkdtempSync(join(tmpdir(), "local-ci-fwd-"));
    try {
      const { orchestrator, childPid } = await startOrchestrator(dir);
      orchestrator.kill("SIGTERM");
      await orchestrator.exited;
      expect(await waitGone(childPid)).toBe(true);
    } finally {
      removeTempTree(dir);
    }
  });

  test("a SIGTERM that arrives while the step is being started ends the step too", async () => {
    // The step can run before the orchestrator gets the processor back. The
    // wrapped spawn holds it there until the signal has been sent.
    const dir = mkdtempSync(join(tmpdir(), "local-ci-fwd-early-"));
    try {
      const sent = join(dir, "signal.sent");
      const { orchestrator, childPid } = await startOrchestrator(
        dir,
        `import { existsSync } from "node:fs";
const spawn = Bun.spawn;
Bun.spawn = (...args) => {
  const step = spawn(...args);
  while (!existsSync(${JSON.stringify(sent)})) Bun.sleepSync(5);
  return step;
};`,
      );
      orchestrator.kill("SIGTERM");
      writeFileSync(sent, "");
      await orchestrator.exited;
      expect(await waitGone(childPid)).toBe(true);
    } finally {
      removeTempTree(dir);
    }
  });

  test("a step that finishes within budget is unaffected", async () => {
    const result = await run(
      ["sh", "-c", "echo hello; echo oops >&2; exit 3"],
      { timeoutMs: 10_000 },
    );
    expect(result.timedOut).toBeUndefined();
    expect(result.exitCode).toBe(3);
    expect(result.stdout).toBe("hello\n");
    expect(result.stderr).toBe("oops\n");
  });

  test("a step with no budget behaves as before", async () => {
    const result = await run(["sh", "-c", "echo ok"]);
    expect(result).toEqual({ exitCode: 0, stdout: "ok\n", stderr: "" });
  });

  test("the log file records that the step timed out", async () => {
    const dir = mkdtempSync(join(tmpdir(), "local-ci-exec-"));
    try {
      const logFile = join(dir, "step.log");
      await run(["sleep", "60"], { timeoutMs: 200, killGraceMs: 100, logFile });
      expect(existsSync(logFile)).toBe(true);
      expect(readFileSync(logFile, "utf8")).toContain("timed out after");
    } finally {
      removeTempTree(dir);
    }
  });

  test("describeFailure names the step and the budget for a timeout, the exit code otherwise", () => {
    expect(
      describeFailure("apps/cms bun run check", {
        exitCode: 124,
        stdout: "",
        stderr: "",
        timedOut: true,
        timeoutSeconds: 3600,
      }),
    ).toBe("apps/cms bun run check timed out after 3600 s");
    expect(
      describeFailure("db:migrate", { exitCode: 2, stdout: "", stderr: "" }),
    ).toBe("db:migrate failed (exit 2)");
  });

  test("runOrThrow reports the timeout instead of an exit code", async () => {
    await expect(
      runOrThrow(["sleep", "60"], { timeoutMs: 200, killGraceMs: 100 }),
    ).rejects.toThrow(/timed out after/);
  });
});

describe("stepBudgetMs", () => {
  test("defaults to the given minutes", () => {
    expect(stepBudgetMs(2, {})).toBe(120_000);
  });

  test("LOCAL_CI_TIMEOUT_SCALE multiplies it", () => {
    expect(stepBudgetMs(2, { [TIMEOUT_SCALE_ENV]: "2.5" })).toBe(300_000);
  });

  test("an empty value means the default", () => {
    expect(stepBudgetMs(1, { [TIMEOUT_SCALE_ENV]: "" })).toBe(60_000);
  });

  test("an invalid value throws instead of disabling the limit", () => {
    for (const bad of ["0", "-1", "abc", "NaN", "Infinity"]) {
      expect(() => stepBudgetMs(1, { [TIMEOUT_SCALE_ENV]: bad })).toThrow(
        TIMEOUT_SCALE_ENV,
      );
    }
  });
});
