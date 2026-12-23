/**
 * The two ports this e2e run wires together — a plain constant, not
 * randomised: `global-setup.ts` needs the STUB's port before it runs the
 * BUILD (`PUBLIC_AWCMS_ORIGIN`/`AWCMS_API_URL` must point at it), and the
 * PREVIEW server's port before the stub starts (`STUB_ALLOWED_ORIGIN` — the
 * one `Origin` the stub's CORS check answers — must equal wherever the
 * built site is about to be served from). Known ports keep that ordering
 * simple. The defaults suit one run on a host; the local-CI runner gives every
 * leg two free ports of its own (`tools/ci/runners/e2e.ts`), and a run whose
 * port is taken stops (`server-lifecycle.ts`).
 */
export const STUB_PORT = Number(process.env.E2E_STUB_PORT ?? 4310);
export const PREVIEW_PORT = Number(process.env.E2E_PREVIEW_PORT ?? 4321);
