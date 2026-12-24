/**
 * Work that a shared test helper leaves for the end of a whole test run
 * (`tests/support/after-all-files.ts`), in a real `bun test` process with the
 * preload files of `bunfig.toml`.
 */
import { expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CMS_DIR = resolve(import.meta.dir, "..");
const HELPER = join(CMS_DIR, "tests/support/after-all-files.ts");

async function run(args: string[]): Promise<string[]> {
  const child = Bun.spawn([process.execPath, ...args], {
    cwd: CMS_DIR,
    env: { ...process.env, DATABASE_URL: "" },
    stdout: "pipe",
    stderr: "ignore"
  });
  const output = await new Response(child.stdout).text();
  await child.exited;
  return output.split("\n").filter((line) => line.startsWith("> "));
}

test("runs once, after the last test file, also when a test failed", async () => {
  const dir = await mkdtemp(join(tmpdir(), "after-all-files-"));
  try {
    const file = (name: string, body: string) =>
      writeFile(
        join(dir, `${name}.test.ts`),
        `import { afterAll, test } from "bun:test";
         import { afterAllFiles } from ${JSON.stringify(HELPER)};
         afterAll(() => console.log("> end of ${name}"));
         test("${name}", () => { ${body} });`
      );
    await file(
      "first",
      `console.log("> accepted: " + afterAllFiles(async () => console.log("> end of the run")));
       throw new Error("a test that fails");`
    );
    await file("second", "");

    const lines = await run([
      "test",
      join(dir, "first.test.ts"),
      join(dir, "second.test.ts")
    ]);

    expect(lines).toHaveLength(4);
    expect(lines.slice(0, 3).sort()).toEqual([
      "> accepted: true",
      "> end of first",
      "> end of second"
    ]);
    expect(lines[3]).toBe("> end of the run");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("is refused in a process that is no test run", async () => {
  expect(
    await run([
      "-e",
      `import { afterAllFiles } from ${JSON.stringify(HELPER)};
       console.log("> accepted: " + afterAllFiles(async () => {}));`
    ])
  ).toEqual(["> accepted: false"]);
});
