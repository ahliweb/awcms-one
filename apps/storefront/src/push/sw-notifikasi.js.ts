/**
 * `/sw-notifikasi.js` - the storefront-origin push service worker (issue #431,
 * ADR-0048 section 7). Injected as a route by `integrations/profil.mjs` ONLY
 * when `PUBLIC_CUSTOMER_PUSH` is on and the profile carries customer accounts;
 * with the flag off this file is never routed, so the build has no worker at
 * all. It lives under `src/push/` (not `src/pages/`) so Astro's own file-based
 * routing cannot pick it up.
 *
 * The worker itself is plain JavaScript in `pekerja/sw-notifikasi.js` - served
 * verbatim, unbundled and unhashed, because a registration is keyed by script
 * URL (see that file's header). `?raw` inlines its text at build time; no
 * environment value and no tenant data is ever interpolated into it, so the
 * file is byte-identical on every deployment of one locale. A build in another
 * locale than the source's replaces its two fallback literals with the
 * catalogue's (ADR-0064 D4, `localize-worker.ts`).
 */
import { locale, push } from "@i18n/catalog";
import { push as sourceCatalog } from "../i18n/id/push";
import { localizeWorkerFallback } from "./localize-worker";
import worker from "./pekerja/sw-notifikasi.js?raw";

export const prerender = true;

export function GET(): Response {
  const script =
    locale === "id" ? worker : localizeWorkerFallback(worker, sourceCatalog.workerFallback, push.workerFallback);
  return new Response(script, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      // The server (`server/penyaji.mjs`) already sends `public, max-age=0,
      // must-revalidate` for everything outside `/_astro/`; named here too so
      // a reader of this file sees the requirement and a dev server honours it.
      "Cache-Control": "public, max-age=0, must-revalidate"
    }
  });
}
