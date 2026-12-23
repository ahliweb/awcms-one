/**
 * Puts `process.env` back to `saved`, name by name.
 *
 * Never write `process.env = { ...saved }` in a test. A source that is installed
 * once per process keeps the object it was given (the recipient-hash ring in
 * `tests/preload-extension-point-source.ts`), so after a replacement it no
 * longer sees what a later test file sets or deletes.
 */
export function restoreProcessEnv(saved: NodeJS.ProcessEnv): void {
  for (const name of Object.keys(process.env)) {
    if (!(name in saved)) delete process.env[name];
  }

  Object.assign(process.env, saved);
}
