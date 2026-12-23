/**
 * Starts a server that a test run needs for itself, and answers only when that
 * very process says that it is listening.
 *
 * Asking the address over HTTP instead cannot tell our server from another
 * program on the same port: when ours had died because the port was taken, the
 * other one answered, and the run went on against somebody else's site.
 */
import { STUB_START_DEADLINE_MS } from "./stub-deadline";

const STOREFRONT_ROOT = new URL("../", import.meta.url).pathname;

export type ServerOptions = {
  /** How messages call this server. */
  name: string;
  command: string[];
  env: Record<string, string | undefined>;
  /** What the server prints once it has its port. */
  readyLine: RegExp;
  /** Copies what the server writes to stderr into the log of the run. */
  showErrors?: boolean;
};

export type RunningServer = {
  /** The match of `readyLine`, with its groups. */
  ready: RegExpExecArray;
  proc: ReturnType<typeof Bun.spawn>;
  /** Kills the server and waits for it to actually exit. */
  stop: () => Promise<void>;
};

/**
 * Reads `stream` line by line, calling `onLine` for each complete line,
 * until the stream ends. Never throws — a pipe closing mid-read (the
 * process was killed) is not this function's problem to report, the
 * caller already knows the process is gone.
 */
async function pump(stream: ReadableStream<Uint8Array>, onLine: (line: string) => void): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        onLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
    if (buffer) onLine(buffer);
  } catch {
    // See docblock above: a closed pipe from a killed process is expected,
    // not an error worth surfacing.
  }
}

/**
 * Rejects at once, with everything the server printed, when it exits before its
 * ready line (a taken port, a missing file). Both streams are read for as long
 * as the server lives, because a full pipe would block it.
 */
export function startServer(options: ServerOptions): Promise<RunningServer> {
  const { name, readyLine } = options;
  const proc = Bun.spawn(options.command, {
    cwd: STOREFRONT_ROOT,
    env: options.env,
    stdout: "pipe",
    stderr: "pipe"
  });

  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];
  const diagnostics = () => `--- stdout ---\n${stdoutLines.join("\n")}\n--- stderr ---\n${stderrLines.join("\n")}`;

  return new Promise<RunningServer>((resolve, reject) => {
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      proc.kill();
      reject(new Error(`${name} did not print its ready line within ${STUB_START_DEADLINE_MS}ms.\n${diagnostics()}`));
    }, STUB_START_DEADLINE_MS);

    const errorsRead = pump(proc.stderr as ReadableStream<Uint8Array>, (line) => {
      if (options.showErrors) console.error(line);
      if (!settled) stderrLines.push(line);
    });

    // `Bun.Subprocess.exited` resolves with the exit code, it never rejects.
    proc.exited.then(async (code) => {
      if (settled) return;
      await errorsRead;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`${name} exited (code ${code}) before it was ready.\n${diagnostics()}`));
    });

    pump(proc.stdout as ReadableStream<Uint8Array>, (line) => {
      if (settled) return;
      stdoutLines.push(line);
      const ready = readyLine.exec(line);
      if (!ready) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ready,
        proc,
        stop: async () => {
          proc.kill();
          await proc.exited;
        }
      });
    });
  });
}
