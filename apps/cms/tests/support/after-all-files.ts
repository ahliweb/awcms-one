/**
 * Work for the end of a whole `bun test` process.
 *
 * An `afterAll` in a test file runs at the end of that file, and `bun test`
 * fires neither `exit` nor `beforeExit`. An `afterAll` in a preload file runs
 * once, after the last test file: `tests/preload-after-all-files.ts` puts
 * `installAfterAllFiles()` there. This module stays free of `bun:test`, because
 * the benchmarks import the integration harness outside a test run.
 */
type Task = () => Promise<void>;

const tasks: Task[] = [];
let installed = false;

/**
 * Runs `task` after the last test file and answers `true`. In a process that
 * has no such end (a script, or a test run without the preload) it answers
 * `false` and never runs the task: the caller then cleans up itself.
 */
export function afterAllFiles(task: Task): boolean {
  if (installed) {
    tasks.push(task);
  }

  return installed;
}

/** For the preload file: the hook that runs the tasks. */
export function installAfterAllFiles(): Task {
  installed = true;

  return async () => {
    for (const task of tasks.splice(0)) {
      await task();
    }
  };
}
