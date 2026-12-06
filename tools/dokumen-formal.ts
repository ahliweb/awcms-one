/**
 * dokumen-formal.ts — `bun run docs:formal:guide|sop|check|all` (issue #538).
 *
 * Builds a user guide and SOPs as PDFs from structured content files plus an
 * organisation profile. See `docs/dokumen-formal.md`. This file is only the
 * wiring to the real process; the logic is in `tools/dokumen-formal/`.
 */
import { runCli } from "./dokumen-formal/cli.ts";

const exitCode = await runCli({
  argv: process.argv.slice(2),
  generatorDir: new URL("./dokumen-formal/", import.meta.url).pathname,
  out: (line) => console.log(line),
  err: (line) => console.error(line),
});
process.exit(exitCode);
