/**
 * How long a build-smoke test waits for `scripts/stub-awcms.mjs` to answer
 * its first request before declaring the run broken.
 *
 * It used to be a 5 s literal repeated in every smoke test. The stub now
 * loads a dozen fixtures and boots a dozen state machines (accounts,
 * conversations, gateway sessions, courier rates…), and the root `bun test`
 * runs sixteen of these builds concurrently on a two-core CI runner — so a
 * cold start regularly crossed 5 s and a genuinely green change failed CI on
 * a timing accident (PR #122 was the fourth such rerun). Twenty seconds is
 * still short enough that a stub that truly cannot start fails the test
 * within the test's own 55–60 s budget, and long enough that CPU contention
 * alone no longer decides the outcome. One constant, so the next adjustment
 * is one line.
 */
// Raised 20 s -> 60 s (PR #145): the increment-6 CI legs build three
// profiles and run a nested gate chain, and 20 s was again decided by CPU
// contention rather than by the stub. The budget of the tests that wait on
// it is raised alongside where they set an explicit timeout.
export const STUB_START_DEADLINE_MS = 60_000;

/**
 * How long a test may take that runs `astro build` against the stub.
 *
 * A build takes 3 to 10 s on a quiet machine. On the CI server, which runs the
 * suites of several repositories at once, eight of them passed the former
 * limits of 90 s and 120 s in one run (23 December 2026) although the
 * storefront had not changed. The step that runs the suite has a limit of its
 * own (`tools/ci`), so this one only has to end a build that hangs.
 */
export const BUILD_TIMEOUT_MS = 300_000;
