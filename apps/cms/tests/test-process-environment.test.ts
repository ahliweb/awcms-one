/**
 * `bun test` runs every file in one process, in the order of the directory, and
 * that order differs between file systems. What one file leaves behind in the
 * process breaks another file on one machine and nothing on the next.
 *
 * Two ways of putting the environment back do not put it back:
 *
 * - `process.env = { ...saved }`: from then on `process.env.TZ` no longer moves
 *   the clock, and a source that was handed the first object no longer sees what
 *   later tests set. `restoreProcessEnv(saved)` keeps the object.
 * - `process.env.TZ = before` when there was no `TZ` before: the name is empty
 *   again, but the process stays in the time zone the test chose.
 *   `process.env.TZ = before ?? "UTC"` names the zone `bun test` starts in.
 */
import { expect, test } from "bun:test";
import { Glob } from "bun";

import { stripComments } from "../scripts/lib/source-text";

const sources = await Promise.all(
  [...new Glob("{tests,tools}/**/*.ts").scanSync(".")]
    .sort()
    .map(async (file) => ({
      file,
      code: stripComments(await Bun.file(file).text())
    }))
);

function filesWhere(matches: (code: string) => boolean): string[] {
  return sources.filter(({ code }) => matches(code)).map(({ file }) => file);
}

test("no test replaces the environment of the process", () => {
  expect(sources.length).toBeGreaterThan(1000);

  expect(filesWhere((code) => /\bprocess\.env\s*=[^=]/.test(code))).toEqual([]);
});

test("a test that changes the time zone names the one it goes back to", () => {
  const changesZone = (code: string) => /\bprocess\.env\.TZ\s*=[^=]/.test(code);

  expect(filesWhere(changesZone)).not.toEqual([]);

  expect(
    filesWhere((code) => changesZone(code) && !code.includes('?? "UTC"'))
  ).toEqual([]);
});
