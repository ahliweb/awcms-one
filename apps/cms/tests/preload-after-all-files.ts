/**
 * `bun test` preload (see `bunfig.toml`): one hook after the last test file of
 * the process. A shared test helper reaches it through `afterAllFiles()` of
 * `tests/support/after-all-files.ts`.
 */
import { afterAll } from "bun:test";

import { installAfterAllFiles } from "./support/after-all-files";

afterAll(installAfterAllFiles(), 120_000);
