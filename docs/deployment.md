🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](deployment.id.md)

# Deployment

How `apps/storefront` is built and served, its environment variables, and — plainly, because it changes what "deploying this repository" even means today — that `apps/cms` cannot yet be deployed against a real database on borneojek's own infrastructure.

## Build, then serve — two separate steps, two separate trust levels

```bash
bun run build          # bun run check && astro build && build:build-id && build:penyaji
bun run serve          # bun dist/server/penyaji.mjs
```

`bun run build` (`apps/storefront/package.json`) runs `bun run check` (the type-check), then `astro build` (fetches the catalog, marketing surfaces, and news content from `apps/cms` using `AWCMS_API_TOKEN`, bakes every page to `dist/client/`, and writes the derived CSP artifact — see [`docs/arsitektur.md`](arsitektur.md)), then writes a build id, then `build:penyaji` (bundles `apps/storefront/server/penyaji.mjs` itself to `dist/server/penyaji.mjs` via `bun build --target=bun`). **Only the build step ever reads an `AWCMS_*` variable, and only the build step ever reads `AWCMS_API_TOKEN` at all.** `bun run serve` runs the already-built `dist/server/penyaji.mjs`, which reads `PORT`/`HOST` and, at startup only, its own built `csp.json` artifact — never a live `apps/cms` credential. This is the mechanical proof of [ADR-0002](adr/0002-static-output-with-build-time-fetch-for-the-storefront.md)'s claim that the _container_ never talks to `apps/cms`: the served process's own source contains no code path that reads a credential or a URL that could reach it. **What increment 2 adds is a second, browser-side relationship** — cart, checkout, and order tracking pages ship client-side JavaScript that calls `apps/cms`'s anonymous `/api/v1/commerce/storefront/*` endpoints directly, cross-origin, from the reader's own browser, never from the container — see [ADR-0007](adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md).

### Build profiles (`SITE_PROFILE`, issue #137)

`bun run build`/`check`/`dev`/`serve` all honour `SITE_PROFILE ∈ {toko, berita, landing}` (default `toko`), read once at build time by `apps/storefront/src/config/profil.ts` — see [`docs/routing.md`](routing.md)'s "Build profiles" section for the mechanism and [`docs/template.md`](template.md) for the full matrix. Deploying a `berita`-only or `landing`-only site is the same two-step build-then-serve process above, with `SITE_PROFILE` set in the build environment; nothing about serving the resulting `dist/` differs — `apps/storefront/server/penyaji.mjs` derives what it can serve from the build it was given, the same way it already does for the CSP artifact. Local CI proves all three build (`bun run ci`'s `local-ci/check-toko|berita|landing` legs, all three required status checks on `main` alongside `local-ci/check-cms`), and the four `local-ci/template-*` legs (formerly `.github/workflows/template-init-smoke.yml`) additionally build each profile after a real `bun run template:init` run — all required status checks too — see [`docs/alur-kerja-pengembangan.md`](alur-kerja-pengembangan.md).

## Environment variables

Two separate `.env.example` files, one per workspace, deliberately not merged — `apps/storefront`'s own file documents only what it reads; it does not duplicate `apps/cms`'s.

### `apps/storefront/.env.example`

| Variable                        | Read                                                                                            | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                      | Build time (also `astro.config.mjs` directly, before `apps/storefront/src/config/site.ts` runs) | The canonical absolute origin — canonical links, Open Graph URLs, and `Product` JSON-LD are all built from it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `SITE_NAME`, `SITE_DESCRIPTION` | Build time                                                                                      | Optional; sensible defaults so `bun run dev` works with no `.env` at all                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `AWCMS_API_URL`                 | Build time only                                                                                 | Origin of the `apps/cms` instance to fetch the catalog, marketing, and news content from                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `AWCMS_API_TOKEN`               | Build time only                                                                                 | A **read-only** Bearer credential, scoped to every `read` permission the build fetches with — the commerce reads (catalog, marketing, and — where applicable — order export; issue #25) plus the 9 news-surface reads (issues #57 and #47: `blog_content.{posts,taxonomies,institutions,pages,ad_placements}.read`, `seo_distribution.redirect.read`, `site_profile.profile.read`, `idn_admin_regions.region.read`, `media_library.media.read`); the seed issues one credential covering all of them — never emitted into the build output; not prefixed `PUBLIC_`, deliberately, since Vite only inlines `PUBLIC_`-prefixed variables into client-reachable code      |
| `AWCMS_API_TIMEOUT_MS`          | Build time only, optional                                                                       | How long one request to `apps/cms` may take before the build gives up (default 30000 ms) — a value that is not a positive number is refused outright, including `0`, which would otherwise mean "no limit" and restore the exact hang this deadline exists to prevent                                                                                                                                                                                                                                                                                                                                                                                                  |
| `PUBLIC_AWCMS_ORIGIN`           | Build time, and baked into the served CSP                                                       | **New in issue #30.** The `apps/cms` origin the _browser_ calls at runtime for cart/checkout/order-tracking — deliberately `PUBLIC_`-prefixed, since it is an origin, not a secret (the same value every media URL already reveals). Validated by `apps/storefront/src/lib/awcms/toko-origin.ts`; an unset or malformed value fails the build outright, naming the variable, because `apps/storefront/src/pages/csp.json.ts` — a page every build unconditionally prerenders — calls the validator unconditionally. See [ADR-0007](adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md) and [`docs/arsitektur.md`](arsitektur.md) |
| `PUBLIC_WILAYAH_PROVINSI`       | Build time, optional                                                                            | Which Indonesian provinces' address-region data (`idn_admin_regions`) to bake into `/index/wilayah-*.json` for the checkout address form — default every Kalimantan province, deliberately not the full ~90,000-village national dataset                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `PUBLIC_GA_ID`                  | Build time, and baked into the served CSP                                                       | **New in issue #56.** GA4's own Measurement ID (`G-…`). Unset, empty, or not shaped like one (`apps/storefront/src/lib/ga.ts`) and the build ships with no Google origin anywhere at all — see "The two switches" below                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `SITE_LOCALE` | Build time, optional | UI language of the build: `id` (default when unset) or `en`; any other value fails the build ([ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md)). Independent of `SITE_PROFILE`. Today only `/akun/notifikasi` has an English form. One image has one language: build it again to change it. The Dockerfile and `compose.production.yaml` pass it as a build argument |
| `PORT`, `HOST`                  | Runtime, by `apps/storefront/server/penyaji.mjs` only                                           | Defaults `8080`/`0.0.0.0` — `0.0.0.0` because this process normally runs inside a container behind a reverse proxy, where a `localhost`-only listener is unreachable from outside the container and shows up as a health check failing for no stated reason                                                                                                                                                                                                                                                                                                                                                                                                            |

### `apps/cms/.env.example`

A much larger file, owned entirely by `apps/cms` as embedded `ahliweb/awcms` code — this repository's root does not duplicate it (`AGENTS.md`'s "Configuration and toolchain": "every env variable a root-level script reads belongs in `.env.example`... `apps/cms` maintains its own `.env.example` for its own runtime configuration; this repo's root file does not duplicate it"). The variables that matter for understanding what a running `apps/cms` needs: `DATABASE_URL` (application role `awcms_app` — never the database owner role, which is a Postgres superuser that bypasses `FORCE ROW LEVEL SECURITY` outright, defeating the exact isolation [`docs/skema-basis-data.md`](skema-basis-data.md) documents), `APP_ENV`/`APP_URL`, and the HTTP listener variables (`PORT`, `HOST`, and optional in-process TLS certificate paths) its own standalone entrypoint reads.

**`EMAIL_ENABLED`/`EMAIL_PROVIDER` are load-bearing for customer login, not merely for outbound mail generally, since increment 4.** `POST account/otp/request` (issue #89) enqueues its 6-digit code through the same `email` module outbox every other transactional e-mail uses. With `EMAIL_ENABLED=false` (the default) or `EMAIL_PROVIDER=log`, the code goes to a `log` adapter instead of an inbox — a deployment left at these defaults can still exercise the whole OTP flow in development/CI, but a real, "production" customer cannot actually receive their login code until both are set (`EMAIL_ENABLED=true` and a real `EMAIL_PROVIDER`, e.g. `mailketing`). This is a deployment gate, not merely a feature flag: turning it on late is the difference between the account surface working end to end and every login silently only reaching the server log.

| Variable                                                                        | Default                                                                                | Purpose                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EMAIL_ENABLED`                                                                 | `false`                                                                                | Whether the `email` module actually sends — `false` routes every message, including the OTP, to the `log` adapter                                                                                                                                                    |
| `EMAIL_PROVIDER`                                                                | unset (`log` when `EMAIL_ENABLED=false`)                                               | `mailketing` (real adapter) or `log` (safe local/dev, no network)                                                                                                                                                                                                    |
| `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP` / `_WINDOW_SEC` / `_MAX_PER_EMAIL` | 10 / 3600 / 5                                                                          | `account/otp/request`'s two-axis limit (issue #89) — an IP-only limit cannot protect the mailbox an OTP is sent to                                                                                                                                                   |
| `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP` / `_WINDOW_SEC`             | 20 / 3600                                                                              | `account/otp/verify`'s own, looser per-IP budget — no per-e-mail axis, since the hashed code with 5 attempts already limits guessing one address                                                                                                                     |
| `COMMERCE_STOREFRONT_PUBLIC_URL`                                                | unset                                                                                  | This deployment's public storefront origin, used only to build an enrolled affiliate's referral link (issue #92, `"${COMMERCE_STOREFRONT_PUBLIC_URL}/?ref=CODE"`); unset falls back to a relative `/?ref=CODE` rather than fabricating an origin                     |
| `COMMERCE_SHIPPING_RATE_PROVIDER`                                               | unset                                                                                  | Issue #107 (contract #106 D4) — `rajaongkir` (real adapter) or `log` (safe local/dev, no network); unset means no live courier rates at all, regardless of `shipping.courier.enabled` on a tenant's own settings                                                     |
| `COMMERCE_RAJAONGKIR_API_KEY`                                                   | unset                                                                                  | Required when `COMMERCE_SHIPPING_RATE_PROVIDER=rajaongkir` — the Komerce API v2 `key` header value                                                                                                                                                                   |
| `COMMERCE_RAJAONGKIR_BASE_URL`                                                  | `https://rajaongkir.komerce.id/api/v1`                                                 | Override for tests/dev only — never request input                                                                                                                                                                                                                    |
| `COMMERCE_RAJAONGKIR_TIMEOUT_MS`                                                | `10000`                                                                                | Per-call timeout (`withTimeout`) for both the destination-search and calculate-cost RajaOngkir calls                                                                                                                                                                 |
| `COMMERCE_PAYMENT_GATEWAY`                                                      | unset                                                                                  | Issue #110 (contract #106 D3) — `midtrans` (real adapter) or `log` (deterministic, no network; refused when `APP_ENV=production`); unset means `payment.method: "gateway"` is never `available`, regardless of `payment.gateway.enabled` on a tenant's own settings  |
| `COMMERCE_MIDTRANS_SERVER_KEY`                                                  | unset                                                                                  | Required when `COMMERCE_PAYMENT_GATEWAY=midtrans` — the Basic-auth server key sent as `Authorization: Basic base64(ServerKey + ":")`                                                                                                                                 |
| `COMMERCE_MIDTRANS_IS_PRODUCTION`                                               | `false`                                                                                | Selects the Snap/status API base URL (sandbox vs production) when the override below is unset                                                                                                                                                                        |
| `COMMERCE_MIDTRANS_SNAP_BASE_URL`                                               | `https://app.sandbox.midtrans.com` (sandbox) / `https://app.midtrans.com` (production) | Override for tests/dev only — never request input                                                                                                                                                                                                                    |
| `COMMERCE_MIDTRANS_STATUS_BASE_URL`                                             | `https://api.sandbox.midtrans.com` (sandbox) / `https://api.midtrans.com` (production) | Override for tests/dev only — never request input                                                                                                                                                                                                                    |
| `COMMERCE_MIDTRANS_TIMEOUT_MS`                                                  | `15000`                                                                                | Per-call timeout (`withTimeout`) for both `createSession` and `fetchStatus`                                                                                                                                                                                          |
| `COMMERCE_WEBHOOK_RATE_LIMIT_MAX` / `_WINDOW_SEC`                               | 120 / 60                                                                               | Issue #113 — per-IP rate limit on `POST /api/v1/commerce/webhooks/{provider}/{endpointToken}`, the same shared-limiter shape every storefront route uses                                                                                                             |

**`COMMERCE_STOREFRONT_PUBLIC_URL` (already documented above for affiliate referral links) also builds the `log` payment-gateway provider's own `redirectUrl` (`"${COMMERCE_STOREFRONT_PUBLIC_URL}/pesanan?kode=...&gateway=log"`) and, when set, the Midtrans adapter's `callbacks.finish` URL.**

**Scheduled job — `commerce:payments:reconcile` (issue #113).** Run `bun run commerce:payments:reconcile` every 1-2 minutes via cron/systemd timer, the same way `commerce:orders:expire`/`commerce:whatsapp:dispatch` already are (`commerce/module.ts`'s own `jobs` descriptor names the recommended schedule for every job in this module, including this one). It reads the same `COMMERCE_PAYMENT_GATEWAY`/`COMMERCE_MIDTRANS_*` variables above and is a clean no-op when no provider is configured. It logs in as `awcms_app`, not as `awcms_worker` ([ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.md)). `ops/run-job-compose.sh` and `run-job.sh` see to that; a timer of your own has to give this job the web application's `DATABASE_URL`.

**`COMMERCE_WHATSAPP_ENABLED`/`COMMERCE_WHATSAPP_PROVIDER` are the same kind of deployment gate for WhatsApp login (issue #108, contract #106 D5).** `POST account/otp/request` with `via: "whatsapp"` answers `409 CHANNEL_UNAVAILABLE` until `COMMERCE_WHATSAPP_ENABLED=true`; the code then goes to a `log` adapter (dev/CI) unless `COMMERCE_WHATSAPP_PROVIDER` also names a real provider (`fonnte` or `meta`, each with its own credential variables below). WhatsApp is a login-only channel for an account that already exists — registration is unaffected and stays e-mail OTP only.

| Variable                                                                                                                          | Default                                              | Purpose                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COMMERCE_WHATSAPP_ENABLED`                                                                                                       | `false`                                              | Gates BOTH claiming in `commerce:whatsapp:dispatch` and whether `via: "whatsapp"` is available on `otp/request` at all                            |
| `COMMERCE_WHATSAPP_PROVIDER`                                                                                                      | unset (`log` when `COMMERCE_WHATSAPP_ENABLED=false`) | `fonnte`, `meta`, or `log` (safe local/dev, no network)                                                                                           |
| `COMMERCE_FONNTE_TOKEN` / `COMMERCE_FONNTE_API_BASE_URL`                                                                          | unset / `https://api.fonnte.com`                     | Fonnte adapter credential/base URL                                                                                                                |
| `COMMERCE_META_WA_TOKEN` / `COMMERCE_META_WA_PHONE_NUMBER_ID` / `COMMERCE_META_WA_OTP_TEMPLATE` / `COMMERCE_META_WA_API_BASE_URL` | all unset / `https://graph.facebook.com/v20.0`       | Meta WhatsApp Cloud API adapter — `COMMERCE_META_WA_OTP_TEMPLATE` names the operator-approved template Meta requires for a template (OTP) message |

**Calls to Midtrans, RajaOngkir, Fonnte and Meta go through the core's guard for outgoing requests ([issue #719](https://github.com/ahliweb/awcms-one/issues/719)).** The address must be `https` and public, so a `COMMERCE_…_BASE_URL` setting cannot point at a service on your own network: such a call fails before anything is sent. A stand-in service for tests needs its host in `AUTH_SSO_ALLOW_INSECURE_HOSTS`, which `config:validate` refuses in production. A redirect is not followed, and an answer that is not complete within the time limit of the call counts as a failure. The connection goes to the IP address that the guard has checked, so an outgoing proxy (`HTTPS_PROXY`) sees that address and not the host name. A proxy that only lets named hosts through therefore refuses these calls.

`PUBLIC_*` storefront variables are unchanged by increment 4 — the bearer session lives entirely in the browser's own `localStorage`, so no new build-time or runtime env var was needed on the `apps/storefront` side for accounts or affiliates.

## Web Push and the installable admin: CMS origin only (issue #427)

The subtree sync at `3c7fc29` ([issue #427](https://github.com/ahliweb/awcms-one/issues/427)) brings the installable iOS Home Screen admin ([ahliweb/awcms#1105](https://github.com/ahliweb/awcms/issues/1105)), the declarative Web Push payload ([#1106](https://github.com/ahliweb/awcms/issues/1106)) and the operator test matrix ([#1107](https://github.com/ahliweb/awcms/issues/1107)). Nothing here is a second push foundation: it is the `push_delivery` module, VAPID and the `push:dispatch` job that were already embedded, and every variable below lives in the `.env` file created from `apps/cms/.env.example` (the compose file reads it through `env_file:`), never in the root `.env.example` and never in the repository.

| Variable                                                                           | Default                | What a deployment must get right                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUSH_ENABLED`                                                                     | `false`                | Off means the dispatcher claims nothing. Turn it on per deployment, after the rows below are set.                                                                                                                             |
| `PUSH_PROVIDER`                                                                    | `log`                  | `web_push` for real delivery (`fcm` and `log` also exist). `config:validate` refuses an invalid VAPID configuration for `web_push`.                                                                                           |
| `PUSH_VAPID_PUBLIC_KEY` / `PUSH_VAPID_PRIVATE_KEY` / `PUSH_VAPID_SUBJECT`          | unset                  | One key pair per deployment, generated once with `bun run push:vapid:generate`. **Never rotate it casually**: a subscription is bound to the public key, so a new pair orphans every enrolled device.                         |
| `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`                                                 | unset                  | The key ring that encrypts each subscription's `auth_secret` at rest. Rotation is add a new FIRST key, `bun run push:auth-secret:rekey` until `security:readiness` reports no row under an old key id, then drop the old key. |
| `PUSH_PAYLOAD_FORMAT`                                                              | `legacy`               | `declarative` emits WebKit Declarative Web Push and needs `APP_URL` to be an `https` URL (`config:validate` refuses it otherwise). Flip only after the new `/push-sw.js` has propagated; flip back to `legacy` to roll back.  |
| `PWA_APP_NAME` / `PWA_APP_SHORT_NAME` / `PWA_THEME_COLOR` / `PWA_BACKGROUND_COLOR` | built-in defaults      | Optional branding of the one `/manifest.webmanifest`. Deployment config, never the request `Host` and never a tenant row.                                                                                                     |
| `PUSH_SEND_MAX_RETRIES` / `PUSH_SEND_TIMEOUT_MS`                                   | `3` / provider default | Retry ceiling and timeout. A `404`/`410` from the push service retires the subscription and is never retried.                                                                                                                 |

`PUSH_SERVICE_WORKER_PATH` is not an environment variable: it is the fixed constant `/push-sw.js` in `apps/cms/src/lib/ui/push-subscription-client.ts`, served from `apps/cms/public/` with its default scope and registered only from the enrolment gesture on `/admin/push-notifications`. The jobs sidecar is configured by upstream's generated files, which this repository does not edit: `apps/cms/ops/awcms-jobs.crontab` schedules `push:dispatch` and `push:queue:purge`, `apps/cms/ops/awcms-jobs.env-global` and `apps/cms/ops/awcms-jobs.env-scoped` list the variables upstream's own `ops/run-job.sh` copies into the job container (since the #452 sync the global file carries `PUSH_ENABLED`, `PUSH_PROVIDER`, `PUSH_PAYLOAD_FORMAT`, `PUSH_VAPID_PUBLIC_KEY` and `PUSH_VAPID_SUBJECT` for every job, while the scoped file grants `PUSH_VAPID_PRIVATE_KEY` to `push:dispatch` alone and `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` to `push:dispatch` and the two operator runs `push:auth-secret:backfill` and `push:auth-secret:rekey`; this closes the gap earlier syncs reported upstream, [ahliweb/awcms#1119](https://github.com/ahliweb/awcms/issues/1119) to [#1121](https://github.com/ahliweb/awcms/issues/1121). The two files replace the single `awcms-jobs.env-allowlist`, and `run-job.sh` refuses to run without both, or when their fingerprints differ). **Operator action, by deployment shape:** this repository's `jobs` service (`compose.yaml`, `compose.production.yaml`) reads the whole `.env` file (created from `apps/cms/.env.example`) through `env_file:` and is started by `ops/run-job-compose.sh`, which never uses upstream's `run-job.sh`, so it needs no change and receives every variable, scoped or not; a host that instead runs upstream's `run-job.sh` from cron must deploy BOTH generated files beside the script on every release (`run-job.sh` refuses to run, rather than run a job without its secret, when either file is missing or the two disagree). The secret scoping is therefore a property of `run-job.sh` only; on the compose path every job container holds the same secrets as before (`COMMERCE_FONNTE_TOKEN`, `COMMERCE_META_WA_TOKEN`, the Midtrans and RajaOngkir keys and `WHATSAPP_RECIPIENT_HASH_KEYS` included), and `push:auth-secret:rekey` and `telegram:chat:rekey` are operator actions that deliberately have no timer. Since the aa047da retarget of the #452 sync (ahliweb/awcms#1131 part L5) the jobs image also ships `ops/run-job.sh`, `ops/awcms-jobs.env-global` and `ops/awcms-jobs.env-scoped` at `/home/bun/app/ops/` (names and grants only, never values), and `run-job.sh` compares the hashes of its own host copies with the image's before starting any job, refusing with exit 1 on any difference: on such a host, after pulling a new jobs image, install its copies of all three files beside the script (`docker run --rm --entrypoint cat <image> /home/bun/app/ops/<file>`, written to a temporary file and moved into place) before cron uses it, and pin a rollback image together with its own host files. The compose path never runs that script and needs nothing. Secrets belong in the deployment's secret store, not in the repository or an image layer.

**Origin separation.** The admin manifest (`/manifest.webmanifest`, scope `/admin/`) and `/push-sw.js` are served by `apps/cms` and exist only on the CMS origin. `apps/storefront` is a separate static origin for shoppers and links no admin manifest. Its default build registers no service worker and never touches the Push API; a build with `PUBLIC_CUSTOMER_PUSH=1` (see [Customer Web Push: storefront build flag](#customer-web-push-storefront-build-flag-and-activation-checklist-issue-431)) adds exactly one push-only worker of its own at `/sw-notifikasi.js`, and `tests/storefront-tanpa-service-worker.test.mjs` fails the root suite if the storefront gains any other. Enrolment of an operator is a gesture inside the authenticated admin, so a shopper device cannot be subscribed from the CMS origin, and a shopper is subscribed only from the storefront origin. A deployment that puts both behind ONE hostname would give the admin worker's default scope (`/`) reach over shopper pages on any device an operator enrolled, and customer push would be refused (`origin_not_supported`); keep them on two origins.

**Closed-app test cases (real devices, evidence per row).** The full matrix, evidence template, the `PUSH_PAYLOAD_FORMAT` flip gate and the operator runbook are upstream's [`apps/cms/docs/awcms/push-notifications-test-matrix.md`](../apps/cms/docs/awcms/push-notifications-test-matrix.md); the cases this deployment must run before enabling push for a tenant are:

1. **Chrome, desktop and Android.** Enrol from `/admin/push-notifications`, send a test, then quit every Chrome window (Android: swipe the app away): the notification must still arrive, and a click must open the validated admin URL in a new or reused tab.
2. **Safari on macOS.** Same sequence with Safari quit; the notification arrives from the system.
3. **Safari on iPhone and iPad (iOS or iPadOS 16.4 or later).** Web Push works only from the installed Home Screen web app: open `/admin/` in Safari, Share, Add to Home Screen, open the installed app, enrol there, send a test, then close the app from the switcher: the notification must still arrive and a tap must open the app at the target page. In a plain Safari tab the screen explains that the device cannot receive push yet.
4. **Both payload shapes.** Repeat 1 to 3 with `PUSH_PAYLOAD_FORMAT=legacy` and then `declarative`; exactly one notification per event, never two.
5. **Failure handling.** Unenrol or revoke the permission on a device and send again: the push service answers `404` or `410`, the subscription is retired and not retried.

**Rollback.** Application roll-forward is preferred. The sync adds one migration (`sql/315`, a nullable recipient column on the push message table) and no destructive change, so a rollback of the image does not need a database step; if a defect appears, set `PUSH_PAYLOAD_FORMAT=legacy` (the service worker reads both shapes) or `PUSH_ENABLED=false`, and roll forward with a fix rather than restoring an older database.

## Customer Web Push: operator settings, activation gates and runbook (issue #430, [ADR-0048](adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md))

Shoppers' browsers can be enrolled for order, payment and support notifications through the `push_delivery` provider, VAPID pair and key ring above. It is **off in every deployment**: the per-tenant commerce feature `customerPush` defaults to off, and every customer push route then answers the neutral `404`. #430 ships the devices, consent, routes and housekeeping; #432 ships the sending side (the event consumer and the dispatch job, below); the storefront UI and service worker (#431) are separate.

| Setting                                                                                           | Default  | What a deployment must get right                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUSH_ENABLED=true`, `PUSH_PROVIDER=web_push`, the VAPID pair, `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` | unset    | All four, or the capability answer is `enabled: false` (`push_not_configured`) and registration is `409 PUSH_UNAVAILABLE`. There is no plaintext fallback: without the ring a device cannot be stored.                                                                                                                                                                                                                          |
| `COMMERCE_CUSTOMER_PUSH_EXTRA_ENDPOINT_HOSTS`                                                     | unset    | **Operator-only.** Comma-separated exact hostnames or `*.suffix.example` wildcards added to the built-in push-service allowlist (`fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, `*.notify.windows.com`). Add only a push service you have verified; never a tenant or request value. `config:validate` reports entries it ignores (an IP literal, a single label, `localhost`, more than 32). |
| `APP_URL`                                                                                         | required | The CMS origin. A storefront served from this origin is unsupported in v1 and a request from it is refused (`origin_not_supported` / `ORIGIN_NOT_ALLOWED`); serve the storefront from its own origin and map its host in the tenant's domains.                                                                                                                                                                                  |
| `APP_ENV=development`                                                                             | unset    | Only then is an `http://localhost` storefront origin accepted. Never set in production.                                                                                                                                                                                                                                                                                                                                         |

**Production activation gates (ADR-0048 D8), per deployment, all required before the feature flag is turned on for a tenant:** counsel's review of the consent and privacy wording (the wording ships as a versioned draft, `draft-2026-10`); the VAPID pair and the key ring configured; the operator test matrix ([`apps/cms/docs/awcms/push-notifications-test-matrix.md`](../apps/cms/docs/awcms/push-notifications-test-matrix.md)) green; device UAT on an installed iPhone app, Chrome Android and Chrome desktop. The application enforces only the flag. Document the review in the deployment's own records.

**Jobs.** `commerce:customer-push:maintenance` runs every 15 minutes from the generated crontab (no key, no network; it also runs while the feature is off, and since #432 it expires waiting messages past their lifetime). `commerce:customer-push:rekey` is manual. **`commerce:customer-push:dispatch` (issue #432) runs every minute** (`* * * * *`, `flock`-guarded and single-flight through the job runner): it drains the due outbox for every active tenant that turned `customerPush` on, in passes of 25 claimed messages (at most 20 passes per tenant per run). It needs outbound HTTPS to the browser vendors' push services, so it is not for the offline LAN profile, and it receives two job-scoped secrets through `ops/awcms-jobs.env-scoped`: `PUSH_VAPID_PRIVATE_KEY` and `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` (the same values `push:dispatch` uses; the generator derives the grant from the import graph, never edit the generated files). It reads the same non-secret settings as the staff dispatcher: `PUSH_ENABLED`, `PUSH_PROVIDER=web_push`, `PUSH_VAPID_PUBLIC_KEY`, `PUSH_VAPID_SUBJECT`, `PUSH_SEND_TIMEOUT_MS`, `PUSH_SEND_MAX_RETRIES` (default 3 retries after the first attempt, backoff 1, 2, 4, 8 then 15 minutes) and `PUSH_PAYLOAD_FORMAT` (`legacy` or `declarative`; for customers the declarative `navigate` is the device's storefront origin). Both domain events and the job must run: the consumer runs inside `domain-events:dispatch`, which therefore needs `PUSH_ENABLED` visible too (it is in the global list).

**Monitoring.** The job prints `claimed`, `sent`, `retried`, `failed`, `gone`, `cancelled`, `expired`, `deferred`, `released` and `leaseLost` and writes the same as JSON telemetry. Watch for a rising `failed` share (a permanent rejection: VAPID, payload), a spike of `gone` (a push service or a browser release dropping subscriptions), `breakerOpen` and a growing `retry_wait` with `provider_unavailable` (a push service outage), `deferred` (accounts at their cap) and, in `GET /api/v1/commerce/customer-push/diagnostics`, `messages.byReason`. There is no "delivered" figure: `sent` means only that the push service accepted the request.

**Key rotation.** Prepend a new key to `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`, deploy, run `bun run commerce:customer-push:rekey` (and upstream's `push:auth-secret:backfill --rekey` for staff devices) until it reports nothing left, then retire the old key. It exits `2` when a tenant did not finish and `3` when rows could not be decrypted under the ring (counted, untouched). Rotating the VAPID pair invalidates every subscription: set the affected devices to `disabled` (reason `vapid_rotated`) and let customers enable again.

```sql
-- Run as a superuser/BYPASSRLS role (the table is FORCE RLS), or first `SET app.current_tenant_id = '<tenant uuid>'` in the session as the app role.
-- The credentials-iff-active CHECK requires all three credential columns to be cleared in the same statement.
UPDATE awcms_commerce_push_devices
   SET status = 'disabled', status_reason = 'vapid_rotated', revoked_at = now(),
       endpoint_ciphertext = NULL, p256dh_key = NULL, auth_secret_ciphertext = NULL
 WHERE status = 'active' AND tenant_id = '<tenant uuid>';
```

Use `status_reason = 'kill_switch'` for the same statement when abandoning the feature.

**Kill switch and rollback.** Three independent switches, any of which stops sending at once: `PUSH_ENABLED` not `true` on the deployment (the consumer enqueues nothing and the dispatcher claims nothing), a missing VAPID pair or key ring (the dispatcher claims nothing), and the tenant's `customerPush` feature off (routes answer the neutral `404`, the consumer enqueues nothing, the dispatcher claims nothing for that tenant, existing devices stay inert, and the maintenance job keeps cleaning and expires what was already queued). Messages queued before the switch stay queued until they expire (at most 12 hours) or the switch is turned back on, when they are re-checked for eligibility and sent. To abandon the feature, revoke devices through `DELETE .../account/push/subscriptions` per customer or by the SQL above (`status = 'revoked'` with the credentials cleared). The schema is additive and has no down migration; roll the application forward. Logout, blocking a customer and session expiry already revoke devices without the flag.

**Rolling back past migration `1071` (issue #634, [ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md) D7).** The older release ignores `consent_text_locale`. It stops sending to shoppers who agreed to the English text, and a shopper who turns a purpose on again gets the Indonesian version stored beside `en`. Correct those rows before you roll forward again, or sending stays off for them. The correction is true because only a page that showed the Indonesian text could store that version:

```sql
-- Same session rule as the statement above: a superuser/BYPASSRLS role, or the app role with `app.current_tenant_id` set.
UPDATE awcms_commerce_push_preferences
   SET consent_text_locale = 'id'
 WHERE consent_text_locale = 'en' AND consent_text_version = 'draft-2026-10';
```

**Backup and restore.** Restore devices and customer sessions together and deploy the same ring keys that wrote the backup, or the ciphertext cannot be read. After a point-in-time restore to an earlier moment, a logout that happened later is lost for both tables: treat every device as suspect and revoke them all.

## Customer Web Push: storefront build flag and activation checklist (issue #431)

Issue #431 builds the storefront side of [ADR-0048](adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md): the opt-in settings page, a push-only service worker and the sign-out wiring. Two independent switches must both be on before a shopper sees anything, and both default to off.

| Switch                                              | Where                                                                                                                                                                                                                        | Off means                                                                                                                                                |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_CUSTOMER_PUSH=1` (also `true`, `on`, `yes`) | **Build time** of the storefront (`apps/storefront/.env.example`; a Docker build arg, passed by `compose.production.yaml`). `toko` profile only; ignored with a warning in `berita` and `landing`. A change needs a rebuild. | The build has no `/sw-notifikasi.js`, no `/akun/notifikasi`, no card on `/akun`.                                                                         |
| The tenant's commerce feature `customerPush`        | CMS, `/admin/commerce-settings`, per tenant, at request time                                                                                                                                                                 | Every customer push route answers the neutral `404` before the bearer is checked; the card and the page stay hidden and say "Notifikasi belum tersedia". |

**What the build flag adds, and nothing else.** One worker file, served verbatim from the storefront origin at the fixed URL `/sw-notifikasi.js` (scope `/`, `Cache-Control: public, max-age=0, must-revalidate` from `apps/storefront/server/penyaji.mjs`, never under the immutable `/_astro/` path); the page `/akun/notifikasi`; the hidden card. The worker handles `push` and `notificationclick` only: no `fetch` handler, no cache, no network call, no token, no storage; it shows the generic title and body of the payload (length-capped), never an icon or image from the payload, and opens only `/akun`, `/akun/pesanan` or `/akun/pesan` on its own origin. **No CSP change**: the policy is derived and `worker-src` falls back to `'self'`; `connect-src` already names the CMS origin the page calls. **No Firebase or third-party script.** A storefront must be served from its **own origin**, mapped as an active domain of the tenant, and not the CMS origin.

**Checklist, in order (ADR-0048 section 9 and D8).**

1. CMS side from [the operator settings above](#customer-web-push-operator-settings-activation-gates-and-runbook-issue-430-adr-0048): `PUSH_ENABLED=true`, `PUSH_PROVIDER=web_push`, the VAPID pair, `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`; a verified `GET .../account/push/subscriptions` returns `capability.enabled: true` from the storefront origin (not `push_not_configured` or `origin_not_supported`).
2. Build the storefront with `PUBLIC_CUSTOMER_PUSH=1`. Optional but recommended with it: `PUBLIC_INSTALL_HELP=1`, so the iPhone guide can link the full Add to Home Screen page ([#428](https://github.com/ahliweb/awcms-one/issues/428)).
3. Check the deployed worker: `curl -sI https://<storefront>/sw-notifikasi.js` answers `200`, a JavaScript content type and `max-age=0`; its body contains no `fetch` listener.
4. **Counsel's review of the consent wording** (`TEKS_PERSETUJUAN`, version `draft-2026-10`, [`ui-ux.md`](ui-ux.md#customer-notifications-opt-in-settings-iphone-activation-and-safe-sign-out-issue-431)), recorded by the operator. If the review changes a word, ship a new version key together with the CMS constant.
5. The operator test matrix, then **device UAT** on a physical installed iPhone (iOS 16.4 or later), Chrome on Android and Chrome on desktop ([`pengujian.md`](pengujian.md#customer-web-push-test-evidence-and-the-device-uat-gate-issue-431)); evidence per row. Until all of 1 to 5 hold, the tenant flag stays off.
6. Turn `customerPush` on for a pilot tenant, then others. Sending is a separate gate (#432).

**Rollback and kill switch.** Turn the tenant's `customerPush` off (routes answer `404`, the page and card hide themselves on the next load, devices become inert). To remove the feature from the storefront, rebuild without `PUBLIC_CUSTOMER_PUSH`: the worker file, page and card disappear. A browser that had enrolled keeps a dormant, lazily loaded cleanup chunk, so its next sign-out or session end still unsubscribes it; its old worker registration fails its update check against the missing file and the browser drops it.

## What may reach `apps/cms`: the build process, and — since issue #30 — the reader's browser

|                                                   | May reach                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build process (`astro build`)                     | `apps/cms`'s public owner API, over HTTPS, with the read-only build token                                                                                                                                                                                                                                                                              |
| Running container (`bun dist/server/penyaji.mjs`) | Nothing outside itself — no `apps/cms`, no database, no external network call of any kind. This is unchanged since increment 1                                                                                                                                                                                                                         |
| The reader's own browser                          | `apps/cms`'s anonymous `/api/v1/commerce/storefront/*` API, at `PUBLIC_AWCMS_ORIGIN`, `mode: "cors"` / `credentials: "omit"` — no cookie, no bearer token, ever; and, since issue #56, `POST /api/v1/analytics/collect` on the same origin, `credentials: "include"` this time (the module's own anonymous, `httpOnly` visitor-key cookie — see below) |

`apps/storefront/server/penyaji.mjs`'s own CSP is now derived rather than hand-configured — `img-src` and `connect-src` carry exactly the origins a given build actually referenced (product/media images, and `PUBLIC_AWCMS_ORIGIN`), re-validated at server startup and falling back to `'self'`-only on any missing/malformed artifact; see [`docs/arsitektur.md`](arsitektur.md) for the full mechanism. Every other CSP directive stays `'self'`/`'none'` — there is no third-party script or embed this app allows, except (issue #56) GA4's own two origins, and only when `PUBLIC_GA_ID` is configured — see "The two switches" immediately below.

## Visitor analytics: the two switches (issue #56)

`apps/storefront` always mounts its first-party visitor beacon
(`apps/storefront/src/scripts/analitik.ts`, `apps/storefront/README.md`'s "Visitor analytics
and the optional GA4 switch") on every page. Whether that beacon does
anything observable is two independent switches, on two different sides of
this repository, and a deployer who sets only one gets a real but
easy-to-miss half-state:

1. **`apps/cms`'s `VISITOR_ANALYTICS_ENABLED`** (`apps/cms/.env.example`,
   `apps/cms/src/modules/visitor-analytics/README.md`) — off by default. The
   storefront's beacon fires either way (`POST /api/v1/analytics/collect`
   always answers `202`, by design — see that route's own docblock), but
   with this switch off, nothing is recorded: no session, no event, no
   rollup for A3's "Terpopuler" to read. Turning the software switch on is
   not itself the lawful-basis/consent decision UU PDP requires — see that
   module's own "Privacy posture" section.
2. **`apps/storefront`'s `PUBLIC_GA_ID`** (`apps/storefront/.env.example`) —
   unset by default. Purely additive and independent of switch 1: GA4 is
   Google's own, separate analytics product, so a deployment can run the
   first-party beacon alone, GA4 alone (by setting only this variable — the
   beacon still fires either way, it just records nothing without switch 1),
   or both together.

Neither switch is required for a build to succeed; both default to "off",
which is what a fresh deployment of this repository ships with.

## The seeded tenant's storefront origins must be registered in `awcms_tenant_domains`

The anonymous storefront API resolves its tenant from the calling browser's `Origin` header against `apps/cms`'s `awcms_tenant_domains` table — an origin not registered there gets the same neutral refusal an unknown order code gets (see [`docs/api.md`](api.md)). `tools/seed-borneojek-mart.ts` registers `mart.borneojek.com` and `http://localhost:4321` (this repo's own dev default) as `active`, manually attested domains for the seeded tenant. A deployment that serves the storefront from a different origin must register that origin the same way before checkout will work at all — this is a real, easy-to-miss step, not an implementation detail.

## Local database (issue #25)

`compose.yaml` at the repo root provisions a disposable `postgres:18.7` for local development and CI — not production (see "Production PostgreSQL provisioning is not done" below). It creates ONLY what `apps/cms`'s own SQL migrations do not: the server itself, and the `LOGIN` half of the three roles the migrations create `NOLOGIN` and passwordless on purpose (`apps/cms/sql/019_awcms_db_role_separation.sql` creates `awcms_app`, `apps/cms/sql/022_awcms_db_worker_setup_roles.sql` creates `awcms_worker`/`awcms_setup` — a password is a secret and never belongs in a committed migration; see each file's own header). Every table, index, RLS policy and `GRANT` stays the migrations' job. `docker/postgres-init/01-create-least-privilege-roles.sh` does the one thing the migrations deliberately leave out, and nothing else — its own header explains why duplicating a `GRANT` here would drift the moment a migration narrows or widens one.

The full sequence, in order, with real values (`cp .env.example .env` at the root, `cp apps/cms/.env.example apps/cms/.env` first — see each file for what to edit):

```bash
cp .env.example .env                    # root — POSTGRES_*, AWCMS_*_PASSWORD, SEED_*
bun run db:up                           # postgres:18.7, project "awcms-one", host port 5433

# apps/cms/.env's own DATABASE_URL defaults to the OWNER/superuser shape on
# port 5432 — override it for THIS one command to point at the compose
# superuser on port 5433 instead. Never point apps/cms's own persisted
# DATABASE_URL at the owner: that role is a Postgres superuser and bypasses
# `FORCE ROW LEVEL SECURITY` outright.
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run db:migrate:cms

# One-off, only for a database that ran `db:migrate` against the `commerce`
# module's OLD sql/153-sql/168 file names (issue #72, ADR-0015): before its
# NEXT db:migrate, run
#   cd apps/cms && DATABASE_URL=<url> bun run db:commerce:renumber
# once. It updates the sixteen already-applied rows' recorded names/checksums
# to the new sql/901-sql/916 names; a fresh database (this one) needs it not
# at all, since it applies the new file names directly.

# db:migrate:cms now also applies sql/917-sql/923 (increment 4, epic #32):
# the customer account/OTP/session schema (917) plus its worker purge grants
# (918), the derived OTP e-mail template seed for existing tenants (919), the
# address default-per-customer partial unique index (920), and the affiliate
# program's schema — including orders.affiliate_id and
# store_settings.affiliate_commission_rate (921), its permission seed (922),
# and its worker purge grants (923). Nothing beyond the ordinary
# `db:migrate:cms` step above is needed to pick these up.

# Issue #57 — the news taxonomy's "Daerah" institutions and /daerah/{slug}
# archive resolve their region codes/names against `idn_admin_regions`
# (ADR-0046), which migrations only SCHEMA — the actual region rows are a
# separate, explicit import + activate step, apps/cms's own commands (still
# the OWNER connection above; `awcms_worker`'s grants are enough, but the
# owner connection this sequence already has open works too):
cd apps/cms
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run idn-regions:import --commit          # lands `validated`, prints a dataset code
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run idn-regions:activate -- --dataset <code printed above> --commit
cd ..

# Edit apps/cms/.env's DATABASE_URL to the LEAST-PRIVILEGE runtime role
# instead, matching root .env.example's documented defaults:
#   DATABASE_URL=postgres://awcms_app:awcms_app_dev_password@localhost:5433/awcms
# then, in a SECOND terminal, start the server this repo's seed script drives
# as an HTTP client — the same two-process pattern this document already
# uses for apps/storefront's own build verification below:
cd apps/cms && bun run dev              # or: bun run build && bun run start

# a THIRD terminal, from the repo root — idempotent, safe to re-run
bun run db:seed:cms
```

`tools/seed-borneojek-mart.ts` (`bun run db:seed:cms`) drives the running `apps/cms` from step above as an HTTP client of its own public `/api/v1/*` surface — the same interface `apps/storefront`'s build uses, and the only one issues #23/#26/#29 commit to keeping stable. Every step is idempotent (checks for the row before creating it); re-running it against the same tenant creates nothing new and exits 0. As of issue #29, it seeds:

- The `borneojek-mart` tenant and owner (`POST /api/v1/setup/initialize`), and its storefront origins in `awcms_tenant_domains` (see above).
- The 8-category catalog and one product per commerce `type` (physical/service/subscription/digital, the last a clearly-marked synthetic placeholder), with full BjekMart parity fields (images, variants, size charts, service forms) from `tools/seed-data/contoh/borneojek-mart/*.json`.
- The marketing surface: one flash sale with a product, two vouchers, three testimonials, a popup, and store settings.
- A handful of blog terms/pages/posts and the site profile, including six social links and a WhatsApp number.
- One customer with two orders in different states (`pending_payment`, `paid`), created through the anonymous order-creation path itself — not a backdoor — so the seed doubles as a proof that path works.
- A read-only machine credential — `storefront-build (baca-saja)` — scoped to every `read` permission `apps/storefront`'s build fetches with: the commerce reads (catalog, marketing, and order/customer/review reads) plus, since issue #57, the news-surface reads (blog posts/taxonomies/institutions/pages/ad placements, SEO redirects, the site profile, `idn-regions`, and media objects — each key copied from the `authorize` block of the route file the storefront actually calls; the exact list is `MACHINE_CREDENTIAL_PERMISSION_KEYS` in the script). It is the credential `AWCMS_API_TOKEN` above must carry. **Scope is reconciled on re-run, not just checked by name:** the machine-credential surface has no "widen scope" verb (`apps/cms/src/pages/api/v1/access/machine-credentials/` exposes only create and `{id}/revoke`), so when a tenant seeded before this scope grew still holds a same-named credential whose `allowedPermissionKeys` differ from the script's list, the script revokes it and issues a fresh one — printing the new token once with an `ACTION REQUIRED` line, because the old token fails on its very next request and every place that reads `AWCMS_API_TOKEN` must be updated before the next build. A credential whose scope already matches is left alone.
- **Issue #57** — the news IA's own reference taxonomy, modelled on seputarborneo's real structure (`include/nav_menu.php`'s `seputarborneo_taksonomi()`, verified 2026-09-18): an 8-rubrik `category` tree (politik, hukum, nasional, olahraga, wisata, daerah, mitra-borneo, umum) with umum's 5 topical children plus a `wisata-travel` child (seputarborneo's own `Wisata`/`WISATA` slug collision resolved this way — `awcms_blog_terms_slug_dedup`, `apps/cms/sql/035_awcms_blog_content_schema.sql`, is unique on `(tenant_id, taxonomy_type, slug)` with no `parent_id` component, so one tree cannot hold two `wisata` slugs); the 27-institution legislative/executive directory (`POST /api/v1/blog/institutions`) — seputarborneo's own 24-channel Mitra Borneo list (`seputarborneo_nav_mitra()`) plus a bare `Pemkab` for each of the 3 regencies that list leaves out (Kotawaringin Barat, Sukamara, Barito Selatan), added so all 14 Kalteng regencies/cities — not just the 11 the reference site's own list happens to name — have at least one institution to carry their `regionCode`, since region membership is institution-only (see the finding below); each `regionCode` resolved by NAME against `GET /api/v1/idn-regions/regions` at seed time (never hard-coded — this is why the `idn-regions:import`/`idn-regions:activate` step above is now part of this sequence); 44 sample news posts — at least two per rubrik (the 8 top-level ones AND umum's 6 children, so no `/rubrik/*` archive renders empty), and every one of the 27 institutions has at least one post filed to it through `institutionIds`, which (region membership being institution-only, see the finding below) is what makes all 14 `/daerah/*` and all 27 `/mitra/*` archives render with content instead of an empty state; the bodies are generic, clearly-marked placeholders (no real people or events), three carrying a Portable Text `videoNews` node with a clearly-marked placeholder YouTube id, since no real seputarborneo channel id was available to verify; three additional legal pages (`redaksi` — generic placeholders, deliberately NOT seputarborneo's own company/personnel data; `pedoman-media-siber` — Dewan Pers's public text, ported; `disclaimer` — genericized to this tenant); and 5 sample `legacy_blog`-origin redirects (`/news/{id}-{slug}.html` → this CMS's own `/blog/borneojek-mart/{slug}`) exercising `docs/routing.md`'s row-based legacy-redirect path. **Ad placements are the one part of this step that does not create anything in this local/CI deployment** — see "What this script still does not seed, and why" below.

**A finding that turned out to affect every page/post this script has ever seeded, not only issue #57's own** — `createBlogPage`/`createBlogPost` always write `status: 'draft'`, and until issue #57 nothing in this script ever transitioned either one past it, so `kebijakan-privasi`/`tos` and BjekMart's own 3 posts were, and would have stayed, invisible to `apps/storefront`'s build (`blog/pages/public.ts`'s predicate and `blog.ts`'s `getAllPosts()` both require `published`). Found while verifying issue #57's own "renders `/halaman/redaksi`"/"renders `/berita`" acceptance criteria against a REAL seeded local CMS instead of the stub (whose fixtures are canned, already-published data and never exercised this path). Fixed for every page/post this script creates, going forward and on re-run against an already-seeded tenant.

It prints the owner password and the machine credential token exactly once, on the run that creates them (or, for the token, on the run that rotates it — see the credential bullet above) — neither is stored anywhere by the script.

### A known gap: `SETUP_DATABASE_URL` / `awcms_setup` lacks a grant it needs

Found during issue #26's development: the `awcms_setup` role (the one `SETUP_DATABASE_URL` is meant to scope the one-time setup wizard to) lacks a grant on `awcms_principals` — `sql/112` grants that table to `awcms_app` only. Configuring `SETUP_DATABASE_URL` as documented upstream therefore 500s the setup wizard. The sequence above works around it by leaving `SETUP_DATABASE_URL` unset entirely (the wizard then runs under `apps/cms`'s own configured `DATABASE_URL`) — this is the documented local flow, not a fix. Raised as an upstream `ahliweb/awcms` issue; not something this repository's own migrations can correct, since `sql/112` is upstream, subtree-embedded code.

Proving the seeded catalog is servable:

```bash
curl -H "Authorization: Bearer <AWCMS_API_TOKEN printed above>" \
     -H "x-awcms-tenant-id: <tenantId printed above>" \
     http://localhost:4321/api/v1/commerce/products

cd apps/storefront && AWCMS_API_URL=http://localhost:4321 \
  AWCMS_API_TOKEN=<token> SITE_URL=http://localhost:4321 bun run build
```

`bun run build` prerenders one page per seeded product plus the catalog index, the marketing surfaces, and the seeded news content.

```bash
bun run db:down                         # stop the container, keep the volume
bun run db:reset                        # drop the volume too — a clean slate
```

### A Postgres 18 gotcha, recorded so the next person does not lose an hour to it

`postgres:18`'s official image refuses a volume mounted directly at `/var/lib/postgresql/data` — a pre-18 layout it no longer uses. `compose.yaml` mounts the named volume at `/var/lib/postgresql` instead. If a future edit to `compose.yaml` moves that mount point back, `bun run db:up` fails outright rather than starting a broken server.

### What this script still does not seed, and why

Product images, slider media, and payment-confirmation proof images are resolved through `media_library`'s existing reference mechanism (see [`docs/cms.md`](cms.md)) but not uploaded through a real R2 session here — `tools/seed-assets/` carries small, self-generated placeholder SVGs instead of real photos, and the anonymous payment-proof upload endpoints always answer `503 MEDIA_UNAVAILABLE`. RajaOngkir courier rates and a payment gateway have no field on any endpoint `apps/cms` exposes today, by design — see [ADR-0010](adr/0010-manual-payment-and-alternative-courier-first-gateways-via-outbox.md) and [issue #33](https://github.com/ahliweb/awcms-one/issues/33). Customer accounts are not seeded — the seeded customer has no password, matching [ADR-0009](adr/0009-guest-checkout-by-order-code-and-phone.md) and [issue #32](https://github.com/ahliweb/awcms-one/issues/32).

**Ad placements (issue #57) are the one resource this script cannot create locally, at all**, and this is a harder gap than the placeholder-SVG one above: unlike a product image, `POST /api/v1/news-portal/ad-placements`'s `mediaObjectId` is REQUIRED and existence/status-checked against `awcms_news_media_objects` (`ad-placement-reference-validation.ts`) — only a `verified`/`attached` media object satisfies it, and reaching `verified` needs `finalizeNewsMediaUploadSession` to perform a real R2 `GET` + checksum, which needs `NEWS_MEDIA_R2_*` configured. This repo's local/CI compose stack provisions PostgreSQL only, no R2/S3-compatible object storage. `tools/seed-data/contoh/borneojek-mart/ad-placements.json` and the four correctly-sized placeholder PNGs under `tools/seed-assets/` (`ad-728x90.png`/`ad-970x250.png`/`ad-300x250.png`/`ad-300x600.png`) exist so the seed script's `ensureAdPlacements` step genuinely creates all 12 the moment a deployment DOES have `NEWS_MEDIA_R2_*` configured (`sidebar_middle` takes the 300x600 creative — seputarborneo's `kiri-tengah` slot is a half-page unit — the other two sidebar slots 300x250). Locally it prints one explanatory skip line, counting the placements actually left unapplied, instead of 12 failures, and creates nothing. **That degradation is reserved for exactly one refusal:** the create-session route's `502 PROVIDER_ERROR` ("News media R2 storage is not configured for this deployment", `apps/cms/src/pages/api/v1/media/news-images/upload-sessions/index.ts`), the only signal that the deployment has no R2 at all. Any other media failure — a `400` mime/size refusal, a `403` on the presigned PUT, a `422` or transient `502` from finalize, a network error, a rejected `POST .../ad-placements` — is a real failure of that run or its assets, is reported per placement, and makes the seed exit non-zero; it is never swallowed as "no R2 here".

## Importing seputarborneo (issue #58)

`tools/import-seputarborneo.ts` (`bun run import:seputarborneo`) is an EXPORTER: it reads seputarborneo.com's legacy MariaDB archive and writes the input files `apps/cms`'s own operator pipeline for exactly this job expects — `bun run blog:legacy:import` (`apps/cms/scripts/blog-legacy-import.ts`, Issue #599/ADR-0114 in upstream awcms). It makes no network call and needs no `apps/cms` running at all; the actual import runs from INSIDE `apps/cms`, against the SAME `borneojek-mart` tenant [`tools/seed-borneojek-mart.ts`](#local-database-issue-25) bootstraps.

**The dump is never copied into this repository, never committed, and never printed to the console.** `tools/lib/mysql-dump-reader.ts` streams it — `Bun.file(...).stream()` through a `DecompressionStream("gzip")` — a row at a time; the 228 MB decompressed archive is never held whole in memory, and this script's own console output prints only counts. The files it writes under `tools/out/seputarborneo/` (git-ignored) DO carry row content — that is their entire purpose, being `blog:legacy:import`'s own input format — but they stay on the machine that ran the export.

### Why an exporter, not a direct API client

An earlier version of this tool called `POST /api/v1/blog/posts` directly. `blog:legacy:import` gets two things right that no public route can: it accepts a caller-supplied `publishedAt` for an ALREADY-PAST date (checked directly — no `blog/posts/*` route does), and it writes `legacy_source_id`/`legacy_source_system` (`sql/138`) so a re-run is idempotent by provenance rather than by guessing from a slug. It also converts `bodyHtml` to Portable Text itself; this exporter does not duplicate that converter — every `bodyHtml` value it writes is the legacy HTML verbatim, so what the pipeline refuses is exactly what the archive contained.

### The runbook

```bash
# .env: set SEPUTARBORNEO_DUMP to the gzip-compressed dump's absolute path.
bun run import:seputarborneo                     # writes tools/out/seputarborneo/*, no network call
bun run import:seputarborneo -- --limit=200       # cap berita_red rows, for a first pass
```

Then, from `apps/cms` (against an ALREADY-SEEDED, ALREADY-RUNNING tenant — `bun run db:seed:cms` and the seputarborneo taxonomy seed, [issue #57](https://github.com/ahliweb/awcms-one/issues/57), first):

```bash
cd apps/cms

# 1. Preview (the default — nothing written without --commit):
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo

# 2. The upload set — every foto_berita lead photograph AND any inline <img>
#    the converter refused (this is the CANONICAL list, from the converter's
#    own refusals; this exporter does not re-scan the HTML itself, to avoid a
#    second scanner drifting from the one whose refusals actually matter):
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo \
  --images=upload-set.json
# Upload every file through /admin/media, then build media-map.json:
# { "<src>": "<media object uuid>" }

# 3. Terms — build term-map.json from tools/out/seputarborneo/term-map-hints.json
#    (this exporter's OWN guidance: which of B1's 8 top-level terms, or which
#    UMUM child, each of the 45 legacy category names belongs to) plus a live
#    GET /api/v1/blog/terms — { "<legacy category name>": "<term uuid>" }.

# 4. Commit:
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo \
  --media-map=media-map.json --term-map=term-map.json --commit

# 5. Repeat 1-4 for videos.ndjson (no featuredImageSrc, so step 2 only
#    matters if a video's description body itself has an <img>; no
#    categories are exported for videos — see "What is NOT carried
#    through" below).

# 6. Redirects — this exporter's OWN tools/out/seputarborneo/redirects.json,
#    NOT blog:legacy:redirects:import (see "Why this exporter builds its own
#    redirects" below). ~51,000 entries against a route that takes 200 per
#    all-or-nothing call is a ~256-call loop, so the exporter runs it
#    (`tools/lib/redirect-push.ts`); it reuses AWCMS_BASE_URL/SEED_OWNER_*:
cd ..   # back to the repo root
bun run import:seputarborneo -- --push-redirects            # DRY RUN of the whole file: every chunk
                                                            # is posted with dryRun: true, nothing written;
                                                            # per-entry refusals are printed, exit 1 on any
bun run import:seputarborneo -- --push-redirects --commit   # the real import, chunk by chunk, each under an
                                                            # Idempotency-Key derived from the chunk's content
#    A crash or a failed chunk mid-run is safe to rerun with the same command:
#    the CMS replays every already-committed chunk from its idempotency record
#    (same key + same body -> the stored 200) and imports only the rest. The
#    commit run does NOT dry-run first for exactly that reason — a fresh dry run
#    of a committed chunk would report every row as a CONFLICT with itself.
#    Do NOT re-export between the dry run and the commit: a changed file means
#    changed chunk keys, and the first chunk that overlaps an earlier import
#    fails loudly on CONFLICT instead of replaying.

# 7. Institutions — blog:legacy:import has no mechanism to set institutionIds
#    (see below). This exporter's OWN follow-up pass closes that gap, over
#    the public API, from the repo root:
bun run import:seputarborneo -- --assign-institutions

# 8. Verify (from apps/cms, against a sitemap or URL list):
cd apps/cms && bun run blog:legacy:cutover:verify --tenant=<uuid> --urls=<path>
```

### What `blog:legacy:import` still cannot do — and the follow-ups this repo keeps

0. **The redirect rows themselves.** No upstream script writes `awcms_seo_redirects`; the only way in is `POST /api/v1/seo/redirects/import`, capped at `MAX_REDIRECT_IMPORT_ITEMS` (200) per all-or-nothing call and requiring an `Idempotency-Key` on every call. `--push-redirects` (step 6) is that loop — verified against the route's own file (`apps/cms/src/pages/api/v1/seo/redirects/import.ts`): body `{ redirects, dryRun }`, header `idempotency-key`, per-item `results[].{index, ok, code, normalizedSourcePath, errors}` on both the 200 and the 400 `IMPORT_VALIDATION_FAILED` envelope. Before any call it also runs the route's own query-stripping source normalization over the WHOLE file and refuses on the first duplicate, because the route detects duplicates only within one chunk — a file-wide duplicate would otherwise surface as a `CONFLICT` on a later chunk, after an earlier one had already been written.
1. **`institutionIds`.** `blog:legacy:import`'s own `main()` calls `syncPostTermAssignments` after each insert — never `syncPostInstitutionAssignments`, checked directly against `apps/cms/scripts/blog-legacy-import.ts` and `legacy-import-directory.ts`. A `DAERAH`/`MITRA BORNEO` article therefore imports with NO institution, and a post only reaches `/daerah/{slug}`/`/mitra/{slug}` through one (`apps/storefront/src/pages/daerah/[slug].astro`'s own header) — both are issue #58's own acceptance criterion. `bun run import:seputarborneo -- --assign-institutions` (step 7 above) closes this: it re-reads the dump, resolves each `DAERAH`/`MITRA BORNEO` article's institution by name, and `PATCH`es `institutionIds` on the already-imported post (found by its own exported `slug` — there is no slug-lookup route on the public API, so it pages the full post list once).
2. **A legacy byline.** `--author=<uuid>` is ONE value for the whole run; `legacy-import-record.ts` has no per-row author/sidecar field at all. The legacy `user`/`admin` column is dropped entirely by this pipeline — a real, unavoidable gap of using the operator tool as intended, not something this exporter can invent a field for.

### Why this exporter builds its own `redirects.json`, not `blog:legacy:redirects:import`

That sibling script derives its source path by templating `{legacyId}`/`{slug}` — where `{slug}` is the STORED post slug (`listLegacyRedirectMappings`, checked directly). For the ~84 collision groups / ~171 rows `blog-legacy-import.ts`'s own comment names (two legacy articles sharing a title), the stored slug carries a `-{legacyId}` suffix this exporter's own `newPostSlug` adds — but the REAL legacy current-style URL was built from the plain, un-suffixed title, so the sibling script's templated redirect would be wrong for exactly those rows. `redirects.json` here is built straight from the raw `title` for both legacy URL forms (today's `/news/{id}-{slug}.html` and the pre-2.0 `/news/{id}_{title_with_underscores}.html`, the latter of which `blog:legacy:redirects:import` cannot produce AT ALL — its template has no `{title}` placeholder), targeting `/blog/{tenantCode}/{slug}` with the SAME final stored slug `blog:legacy:import` writes. `blog:legacy:redirects:import`, `blog:legacy:rubrik-redirects` (which replays the ALREADY-COMMITTED `apps/cms/data/legacy-news-example/rubrik-redirects.json` category-level map — a separate, pre-existing upstream asset this exporter does not touch, and NOT a step of this runbook: `docs/routing.md`'s "Which mechanism is authoritative for category-level legacy URLs" explains why the storefront's rule-based module covers those URLs with no rows at all), and `blog:legacy:article-paths` (built for `ahliweb/awcms-astro`'s edge-served cutover, and explicitly inert for `awcms_seo_redirects` — this repo's own mechanism, per `docs/routing.md`) remain available upstream tools; this exporter simply does not need them.

Two shape decisions in `redirects.json` exist only because of how the CMS and the storefront consume the rows (found in review of PR #67):

- **`origin` is `legacy_blog`, not `import`.** `apps/storefront/src/lib/awcms/blog.ts`'s `getLegacyRedirectRows()` keeps ONLY `origin === "legacy_blog"` rows when it builds `/index/pengalihan-legacy.json` (`docs/routing.md`, "Legacy redirects"); an `import`-origin row is a valid CMS rule this storefront would silently never serve. The import route's `defaultOrigin: "import"` only applies to a body that omits `origin`.
- **A video row's source is the synthetic, query-free `/video/{id}-{slug}.html`, not the real `/video/?video={id}-{slug}.html`.** The CMS strips the query string from every redirect source at write time (`validateRedirectInput` → `normalizeRedirectPath` without `keepQuery`), so the real URL of all 35 video rows would be stored as one bare `/video` — the chunk fails on `DUPLICATE_IN_BATCH`, or one surviving row redirects the storefront's `/video` list page to a single post. The storefront answers the real inbound `?video={id}` URL by id from that synthetic key (`docs/routing.md`, same section). One key per video is enough: the request-time rule matches by id only, so an underscore-separated second key would be dead weight.

### What is NOT carried through, at all

- **A legacy byline** (see above).
- **An embedded video player.** `berita_vid` has no content-block field in `legacy-import-record.ts` — only `bodyHtml`. `videos.ndjson` appends a plain `<a href="https://youtu.be/{id}">` link after the video's description text instead of an embedded `videoNews` block; the converter accepts a link (unlike an `<iframe>`, which it refuses outright), so the video imports as an article with a link to watch it, not a player.
- **Ad placements** (`ikl_online`) and **institution logos** (`logo`, for [issue #59](https://github.com/ahliweb/awcms-one/issues/59)'s `logo_media_id`) — this exporter reads their row counts for the summary only; creating a placement needs a verified `mediaObjectId` (`POST /api/v1/news-portal/ad-placements`), and `awcms_blog_institutions.logo_media_id` does not exist in this repository's `apps/cms` yet.
- **The full production run** (all ~25,490 `berita_red` rows, every video) is deliberately deferred past this issue's own PR — the manager runs it after issue #57 merges.

### `newsletter_subscribers`, and everything else this exporter never reads

`newsletter_subscribers` is counted and reported, never imported — no consent record survives the legacy signup form. `users`, `counter`, `renungan_rmd`, `tanya_jawab`, and `foto_berita` (the gallery table) are never read at all — see `docs/kamus-data.md`'s mapping table for why each one is excluded.

## Moving a tenant's commerce stock onto the inventory ledger (issue #282, [ADR-0038](adr/0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md))

A tenant starts on the `counter` (today's single stock count per product/variant). Moving it to the upstream `inventory` ledger is one operator command per tenant; nothing about the deployment changes and no downtime is needed.

1. **Deploy** the release (it applies `sql/947`; the mode defaults to `counter`, so nothing changes yet). For tenants older than the permission, run `bun run identity-access:permissions:backfill` so their owner gets `commerce.inventory.{read,configure}` (and the upstream `inventory.*` keys, `sql/170`).
2. **Enable the `inventory` module** for the tenant (the cut-over refuses otherwise; `commerce` now depends on it) and create the **sales location** in `/admin/inventory` (active). One location, the one commerce sells from.
3. **Dry-run.** `cd apps/cms && bun run commerce:inventory:cutover --tenant <tenant-uuid> --location <location-uuid>`. It executes the whole path — the exclusive mode lock, one `opening` per stock unit, the flip, the verification — and **rolls it back**, printing the unit/opening/zero counts. Zero-stock units get no opening (the ledger refuses a zero movement and a never-moved balance reads `0`); a product that has variants is not a unit, its variants are.
4. **Commit.** Re-run with `--commit`. In one transaction it posts the openings (source `{commerce_inventory_opening, <tenantId>, <itemRef>}`), sets `inventory_mode = 'ledger'` and the location, and verifies every unit's `stock` against the ledger; any difference aborts and rolls back. In-flight orders finish first and new ones wait for the lock; no quiescing is needed. A second run answers "already in ledger mode".
5. **Dispatcher.** Make sure `bun run domain-events:dispatch` runs (it already must for loyalty and entitlements): it carries the `commerce.inventory_stock_cache_projector` that keeps the storefront count true when a receipt, adjustment or transfer is posted outside commerce. Until it runs the cache lags such a movement; the ledger still refuses an oversell.
6. **Watch.** `GET /api/v1/commerce/inventory/reconciliation` should report an empty `drift`; `POST …/inventory/resync` repairs a drifted page from the ledger. From now on a stock change is a receipt, adjustment or transfer under `/admin/inventory`; a product/variant edit or CSV that changes `stock` answers `409 STOCK_MANAGED_BY_INVENTORY`.

**Rollback.** `POST /api/v1/commerce/inventory/rollback` (`commerce.inventory.configure`) sets the mode back to `counter`; the cache already holds the last ledger-derived counts and the counter paths resume from them. Do not deactivate the sales location while the tenant is on the ledger: every sale and restock would answer `409 INVENTORY_UNAVAILABLE` and the expiry job would leave orders pending.

### Receiving goods into the sales location (issue #283)

Purchasing and receiving are upstream's `procurement` module (suppliers, `receive` / `supplier_return` / `requisition` / `transfer` documents). To make a receipt move the **storefront** count: (1) **cut over to `ledger` mode first** (above) - on a `counter` tenant a receipt is recorded in the ledger but never reaches commerce stock; (2) enable the `procurement` module and run `bun run identity-access:permissions:backfill` so existing owners receive the `procurement.*` permissions; (3) post receipts **at the sales location**, or at a warehouse and then a `transfer` document into the sales location (a receipt at another location does not change the storefront); (4) each line uses `itemType` `commerce.variant` (the variant's uuid) or `commerce.product` (the uuid of a product with no variants), unit `unit` - find the uuid with `GET /api/v1/commerce/inventory/items?q=<sku or name>` (`commerce.inventory.read`); (5) keep `bun run domain-events:dispatch` running, which carries the receipt to the cache. A wrong reference does not fail: the ledger accepts it. `GET /api/v1/commerce/inventory/reconciliation` lists such balances under `orphans` (`not_found`, `product_has_variants`, `wrong_unit`, `unknown_item_type`); reverse the document and re-post it with the right reference.

## Moving a tenant's commerce WhatsApp onto the upstream queue (issue #393, [ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) "Cutover")

A tenant starts in `legacy` mode: its OTPs, receipts and campaigns go to commerce's own outbox (`awcms_commerce_whatsapp_messages`, drained by `commerce:whatsapp:dispatch`). Moving it to the upstream `whatsapp_delivery` queue is one operator command per tenant, with no downtime and no row copied: the old dispatcher drains what is already queued, only new messages enter the new queue, and the command refuses until the old queue holds nothing in flight. A tenant is in exactly one mode at a time.

**Before the first tenant (once per deployment).**

1. **Deploy** the release (`sql/1028` seeds `commerce.whatsapp_mode.{read,manage}`; every tenant stays `legacy`). For tenants older than the permission run `bun run identity-access:permissions:backfill`.
2. **Configure the upstream channel** in the environment of BOTH the CMS and the jobs sidecar: `WHATSAPP_ENABLED=true`, `WHATSAPP_PROVIDER` (`fonnte`, `meta` or `log`) with its credentials, and `WHATSAPP_RECIPIENT_HASH_KEYS` (`openssl rand -base64 32`, see `apps/cms/.env.example`). Make sure `whatsapp:dispatch` runs (every 2 minutes, `whatsapp:queue:purge` beside it). **Keep `COMMERCE_WHATSAPP_ENABLED=true` and `commerce:whatsapp:dispatch` running**: they drain the legacy rows of every tenant, flipped or not.
3. **Enable the `whatsapp_delivery` module** for the tenant.
4. **Decide the known gaps** ([ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md)): campaigns need each recipient's opt-in in the upstream consent store (`/admin/whatsapp`), so import the tenant's opted-in numbers first or accept that no WhatsApp campaign is sent; `WHATSAPP_PROVIDER=meta` fails every commerce message until the templates carry a provider template identity, so use `fonnte` or wait for that; long multi-line receipts are flattened and cut at 1,000 characters; the rate limits differ (10 per recipient per hour, 5 for OTPs, 2,000 per tenant).

**Per tenant.** Run the command from `apps/cms` **with the same environment file as the `whatsapp:dispatch` job** (the channel checks read the environment of the process that runs them), as the web role (`DATABASE_URL` = `awcms_app`).

```bash
# 1. Where is the tenant, and what would a flip face right now?
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status

# 2. Rehearse. Writes nothing (no mode change, no audit event). Read the warnings, then add --ack-warnings.
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --to upstream --reason "Cutover wave 1" --ack-warnings --dry-run

# 3. Apply. --wait polls (dry runs, every 5 s) until the legacy queue is empty, then makes the one real attempt.
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --to upstream --reason "Cutover wave 1" --ack-warnings --wait 600 \
  --operator "<your name>" | tee evidence-<tenant-uuid>.json
```

Output is ONE JSON document on stdout (keep it with the change record) and a sentence on stderr. Exit code 0 = flipped, would flip, or already in that mode; 1 = refused; 2 = bad usage or unknown tenant. The same decision is `POST /api/v1/commerce/whatsapp/mode` (`{ "to", "reason", "from"?, "acknowledgeWarnings"?, "dryRun"? }`, `Idempotency-Key`, a recent step-up for a real flip) and `GET` for the status; both are audited under `commerce.whatsapp_mode.{read,manage}`.

**What a refusal means.** The flip is refused, and only the refused attempt is audited, when:

| `refusal.code`               | Cause                                                                                                                                                                                                                                                               | What to do                                                                                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DRAIN_PENDING`              | The queue being left holds a non-terminal row. The record gives the counts per status and the age of the oldest row. For a rollback only commerce's own rows in the upstream queue count (other modules' rows are shown in `queues.upstreamScope` and never block). | Wait for the old dispatcher (`commerce:whatsapp:dispatch` is every 2 minutes), or use `--wait`. A row stuck `queued` with a late `next_attempt_at` is a provider outage: fix the provider, do not flip around it. To roll back anyway during an outage, see **Rollback** below. |
| `TARGET_CHANNEL_UNAVAILABLE` | The queue being entered cannot send: its enable flag is off, the module is off for the tenant, the recipient-hash key ring or the provider is missing. `blockers` lists every cause.                                                                                | Fix the environment or enable the module, then re-run.                                                                                                                                                                                                                          |
| `WARNINGS_NOT_ACKNOWLEDGED`  | A flip into `upstream` always carries warnings (`warnings` lists them).                                                                                                                                                                                             | Read them, then repeat with `--ack-warnings`.                                                                                                                                                                                                                                   |
| `MODE_CHANGED`               | `--from <mode>` did not match the tenant's current mode.                                                                                                                                                                                                            | Read the mode again.                                                                                                                                                                                                                                                            |

**Evidence record** (`awcms.commerce.whatsapp_mode_flip/v1`): `tenantId`, `from`, `to`, `outcome` (`flipped`, `would_flip`, `unchanged`, `refused`), `dryRun`, `reason`, `at`, `surface` (`cli`/`api`) and `operator`, `queues.legacy` and `queues.upstream` (`countsByStatus`, `nonTerminal`, `oldestNonTerminalAgeSeconds`; upstream counts commerce's non-terminal rows only) and `queues.upstreamScope` (`unrelatedNonTerminal`, `commerceCountExact`), `channel` (the flags, the provider NAME, never a credential), `channelEnvironmentNotice`, `force` (`requested`, `applied`, `bypassedNonTerminal`), `consent` (`commerceMarketingOptIns`, `upstreamGrantedConsents`), `blockers`, `warnings`, `warningsAcknowledged`, `refusal`, `auditEventId` (the `awcms_audit_events` row, `whatsapp_mode.flip`, `whatsapp_mode.flip_forced` or `whatsapp_mode.flip_refused`) and `correlationId`.

**After the flip.** (1) Send one real OTP to a number you control and confirm it arrives; credentials are not verified by the flip. (2) `GET /api/v1/commerce/whatsapp/mode` (or `--status`) should show `mode: upstream` and `queues.legacy.nonTerminal: 0`; the legacy rows stay as history until `commerce:whatsapp:purge` removes them after the retention window. (3) Watch `/admin/whatsapp` for the tenant's first messages. The commerce WhatsApp screen keeps showing only legacy rows.

**Where the environment checks are read (CLI and API).** `WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_ENABLED`, `WHATSAPP_PROVIDER` and `WHATSAPP_RECIPIENT_HASH_KEYS` are read from the environment of the process that runs the flip: your shell for the CLI, the **web (CMS) server process** for `POST` / `GET /api/v1/commerce/whatsapp/mode`. The dispatchers that actually send (`whatsapp:dispatch`, `commerce:whatsapp:dispatch`) are separate processes, usually separate containers. A passing check does not prove their environment, and a refusal may be about a variable only the process you asked lacks. Run the CLI with the dispatchers' environment file; the API answers for the web process. Both surfaces say so in `channelEnvironmentNotice` (the CLI also prints it on stderr). Always finish with a real test message.

**Rollback.** `bun run commerce:whatsapp:cutover --tenant <uuid> --to legacy --reason "<why>" --wait 600` (or `POST` with `"to": "legacy"`). It is symmetric: refused until the **upstream** queue holds no non-terminal row **of commerce** for the tenant, and refused while `COMMERCE_WHATSAPP_ENABLED` is off in the process. Rows of other modules in that shared queue (booking reminders) are reported in `queues.upstreamScope.unrelatedNonTerminal` and do not block. Messages already in the upstream queue are never copied back.

**Rolling back during a provider outage (the override).** If commerce's own messages are stuck in the upstream queue (typically `retry_wait` behind the failing provider) and will not drain, a rollback can be forced: `--to legacy --force --operator "<your name>"` (the CLI demands an operator name), or `POST` with `"to": "legacy", "force": true` (the same `manage` permission, a recent step-up and an `Idempotency-Key` as any real flip; `400` with `"to": "upstream"`). It bypasses the drain check and nothing else: a dead legacy channel still refuses. It is audited as `whatsapp_mode.flip_forced` with the number of messages bypassed, and `force.applied` in the evidence says whether it actually bypassed anything. Those messages are **not** touched: the upstream dispatcher keeps working them, so they are late, not lost and not duplicated; an OTP carries its own expiry and is never sent late, but a document or an order notice may arrive after the shopper has been messaged through legacy. Use `--dry-run --force` first to see the count. If the provider is only slow, waiting remains the better answer.

## Staging runbook: a tenant-configurable default WhatsApp provider (StarSender or Meta) for commerce (issue #466)

This is the commerce-side acceptance runbook for a product whose tenant chooses **StarSender or the official Meta Cloud API as its default WhatsApp sender**. It adds nothing to the code: sender selection, the StarSender adapter and the Meta per-number binding are upstream `whatsapp_delivery` and `channel_accounts` (ahliweb/awcms#1139 to #1143), and commerce reaches them only through the per-tenant `upstream` mode of [ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md). The provider default is **deployment and product configuration**: this template ships no `WHATSAPP_PROVIDER=starsender`, no `WHATSAPP_STARSENDER_ENABLED=true` and no provider key, in any build profile (`tests/template-tanpa-starsender.test.mjs`). For the upstream operations see [`apps/cms/docs/awcms/starsender-adapter-runbook.md`](../apps/cms/docs/awcms/starsender-adapter-runbook.md) and [`apps/cms/docs/awcms/whatsapp-meta-enable-runbook.md`](../apps/cms/docs/awcms/whatsapp-meta-enable-runbook.md); this section only adds what commerce changes about them.

**What StarSender is, in the words operators must repeat.** StarSender is an **unofficial** WhatsApp gateway. It is not Meta-certified, a number can be restricted or banned, and a `success` answer means only that StarSender accepted the request. AWCMS never reports such a message as delivered or read. Do not describe it to a tenant as official, safe or ban-free. Meta Cloud API is the official channel, with stricter rules: a tenant-owned Meta number sends only templates approved on its own WABA, and free text only inside the 24 hour customer-service window.

**Known commerce limits.** Commerce's four templates (`commerce.customer_otp`, `commerce.order_paid`, `commerce.campaign`, `commerce.document`) carry no Meta provider template yet, so a tenant whose default is a **tenant-owned Meta number** gets this split from upstream's `decideMetaSend`: `commerce.campaign` (marketing) is refused with `TEMPLATE_NOT_APPROVED`, while `commerce.customer_otp`, `commerce.order_paid` and `commerce.document` are refused with `OUTSIDE_SERVICE_WINDOW` unless the shopper wrote to that number in the last 24 hours, in which case they are **sent as free-text session messages** (so OTPs and order notices can go out through the Meta number). Operators who do not want that should not make a Meta number the tenant default (use a StarSender device or the deployment sender). Commerce passes **no** `senderAccountId`: every commerce message uses the tenant's default-sender policy. Choosing a sender per campaign is issue #458 and is **pending**: the multi-sender campaign rows below are not testable yet.

### 1. Preconditions (staging, never the reference deployment)

1. A staging tenant in `upstream` mode (the cutover above), with a staging database. Never enrol a product's real device, token or customer data in this repository's reference deployment ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).
2. `WHATSAPP_ENABLED=true`, `WHATSAPP_RECIPIENT_HASH_KEYS`, `CHANNEL_ACCOUNTS_ENABLED=true` and `CHANNEL_SECRETS_ENCRYPTION_KEYS` in the environment of **both** the CMS and the jobs sidecar (`whatsapp:dispatch`). The CMS web process needs the key ring to write credentials, and upstream job-scopes it to four jobs (`channel-accounts:secrets:rekey`, `telegram-engagement:dispatch`, `social-publishing:dispatch`, `whatsapp:dispatch`); see `apps/cms/.env.example`.
3. For StarSender only: `WHATSAPP_STARSENDER_ENABLED=true` in the same two environments. Off is the default and the safe state.

### 2. Risk acknowledgement (StarSender)

1. The wording is a **business-owner decision**. Upstream ships it unapproved, so until a reviewed change approves it `POST /api/v1/channel-accounts/risk-acknowledgements` answers `409 RISK_TEXT_NOT_APPROVED` and no device can be connected. That is correct staging behaviour; do not work around it.
2. When approved, each operator reads the text (`GET .../risk-acknowledgements?provider=starsender`) and records **their own** acknowledgement with the `textVersion` they read (a fresh step-up is needed). Nobody acknowledges for someone else.
3. Record the text version and its SHA-256 (returned with the acknowledgement) in the change record. A new text version invalidates every earlier acknowledgement.
4. Revoking the tenant's last acknowledgement degrades every connected StarSender device at once and denies every send.

### 3. Enrolling devices and the default

1. Register each device (`provider: starsender`, `accountKind: device`, `authMode: device_key`) and write its key with `PUT .../accounts/{id}/credential` (write-only). Then record `dm` capability evidence, and the operator **attests** the device (`POST .../attest-device`, operator-attested, not verified: StarSender has no status call).
2. Set the tenant default with `PUT /api/v1/whatsapp/sender-policy` (or "make default" on the account screen). It changes **later** messages only: a message already queued keeps the sender and the policy version it was queued with. Staging check: queue one message, change the default, queue another, and confirm the two rows carry two senders (`GET /api/v1/whatsapp/senders`, or `sender_account_id` on the rows).
3. A second tenant keeps its own default; one tenant's account id sent by another tenant is refused as an unknown sender.

### 4. Canary sends

1. Only to **internal testers who have consented** for the purpose and the brand, with numbers you control. Never a customer list, never an imported CSV (an import is not consent).
2. Send one security message (the customer OTP), one transactional message and, for a consenting tester only, one marketing message. Confirm each arrives through the **intended** device and that the queue row shows `sent`. For StarSender, `sent` means accepted by the gateway; confirm arrival on the handset, because no delivery report exists.
3. Confirm the audit trail and events carry the **masked** recipient only (no number, device key or device id). The integration test `commerce-whatsapp-sender-matrix.integration.test.ts` asserts the same on every release.

### 5. Token (device key) rotation

Write the credential again (`PUT .../accounts/{id}/credential`). The device moves back to `pending` (`CREDENTIAL_REPLACED`) in the same transaction and **sends nothing until it is attested again**: schedule the rotation when queued rows can wait, or accept that they fail terminally. For the encryption key ring itself (`CHANNEL_SECRETS_ENCRYPTION_KEYS`): prepend a key, deploy, run `bun run channel-accounts:secrets:rekey`, verify nothing is left under the old key id, and only then remove it. A key used by two devices is a misconfiguration.

### 6. Disable and rollback

| Scope                       | Action                                                                                              | Effect                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| One device                  | `PATCH .../accounts/{id}` with `status: disabled`, or `POST .../disconnect` (erases the stored key) | Queued rows to it fail terminally. Nothing is rerouted to another device or provider.                  |
| The tenant's StarSender use | Revoke the acknowledgements                                                                         | Every connected device degrades and every send is denied at once.                                      |
| The deployment              | Unset `WHATSAPP_STARSENDER_ENABLED` in the CMS and the jobs environment, restart both               | Enqueue refuses with `SENDER_UNAVAILABLE`, queued rows fail at dispatch, the provider is never called. |
| Commerce's channel          | Flip the tenant back to `legacy` (`commerce:whatsapp:cutover --to legacy`, see above)               | New messages go to commerce's own outbox and its provider. It waits for the upstream queue to drain.   |

A banned or restricted device: disable it, move the default to a verified device (a new default affects only new messages), and only then re-enrol. Never rotate between devices to get past a limit; the platform has no such feature and sender rotation to bypass a provider's policy is a non-goal.

### 7. Manual selection of Meta

Meta is chosen by an operator, never by fallback. Preconditions: the number is registered under its WABA container, `bun run whatsapp:meta:preflight` exits `0`, and every commerce template that must go through it has an approved provider template recorded with evidence (see the known limit above). Then set the default to the Meta number with `PUT /api/v1/whatsapp/sender-policy`; new messages follow, queued ones keep their sender. To go back, set the default to a device or to `null` (the deployment sender).

### 8. Fail closed when StarSender is not ready

A default pointing at a StarSender device while the adapter is off, the device is not `connected`, the acknowledgement is revoked or the `dm` evidence is missing is **refused at enqueue** with `SENDER_UNAVAILABLE`: commerce returns `enqueued: false`, nothing is queued, and a customer OTP request still answers as if the address could not be reached. There is no fallback to the deployment provider, to Meta or to another device. Distinguish what each layer proves: **approval** (the risk text, the Meta template) is a precondition recorded by a person; **delivery capability** (the device attested, the number verified, the breaker closed) is the current operational state; **delivery** is never proved for StarSender and is reported by Meta's webhooks only for a tenant-owned Meta number.

### 9. Acceptance matrix, and what is pending

| Row                                                                                                                                                                | Evidence                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Template ships no StarSender default or key, in all three profiles and the neutral seeds                                                                           | `tests/template-tanpa-starsender.test.mjs`                                                              |
| Sender pinned on queued commerce rows across a default switch                                                                                                      | `apps/cms/tests/integration/commerce-whatsapp-sender-matrix.integration.test.ts` (needs `DATABASE_URL`) |
| A refused sender is not rerouted; adapter off fails closed; another tenant's sender id refused                                                                     | the same file                                                                                           |
| Masked audit, no number, key or device id in events                                                                                                                | the same file                                                                                           |
| A refusal reaches the caller as `enqueued: false`; commerce names no provider and passes no sender                                                                 | `apps/cms/tests/commerce-whatsapp-sender-matrix.test.ts`                                                |
| Per-device secrets, breaker, quota, 429/timeout/5xx, crash between accept and finalize, spoofed webhook                                                            | upstream: `starsender-adapter.integration.test.ts`, `whatsapp-sender-routing.integration.test.ts`       |
| **Pending, blocked on #458:** campaign multi-sender selection, per-campaign sender pinning, campaign approval gates per sender, multi-sender campaign consent rows | Not built here; add the rows when #458 lands.                                                           |
| **Pending, owner decision:** the approved StarSender risk wording; live-API verification with a test device                                                        | Upstream runbook sections 1 and 6.                                                                      |

## Upgrading to the release that brings AWCMS v12.0.0 and Bun 1.5.0

The release after v0.25.0 brings AWCMS from v11.0.0 to v12.0.0, 43 migrations, and Bun 1.5.0. There is no `down` migration. The rules of the next section still hold: rehearse first, upgrade one release at a time, back up, and run `db:migrate` before the new containers start.

### Before the upgrade

1. **Install Bun 1.5.0** on every machine that runs this repository's own commands: the release host, the CI server and work machines. `tools/ci` and the build scripts refuse another version. The containers bring their own.
2. **Check the values that `config:validate` now refuses.** `EDGE_CACHE_PURGE_TOKEN` needs at least 32 random characters, on the application and on the cache. `AWCMS_SYNC_MAX_SKEW_SEC` may be 600 at most.
3. **Only with `AWCMS_SYNC_ENABLED=true`: move every sync node to signature version 2.** The server refuses version 1 now. A node that cannot follow in time needs `SYNC_HMAC_ALLOW_LEGACY=true` on the server, and `security:readiness` fails while that is set.
4. **Only for WhatsApp through Meta: look at `WHATSAPP_META_API_VERSION`.** A value of `v21.0` stops working on 21 January 2027. Without the variable the queue of the core uses `v27.0`. Commerce messages that still use the store's own queue have a version of their own, `v20.0`.
5. **Look at overdue articles** in `/admin/blog?status=scheduled`. Where scheduled publishing was blocked by missing database rights, the first run publishes everything that is overdue.
6. **Stop the job `data-lifecycle:archive-purge`** until the new release runs. The old one still deletes by age alone.

A new production deployment, one that has never run the first setup, also needs `SETUP_BOOTSTRAP_TOKEN` in the env file of `cms`: at least 32 characters, for example from `openssl rand -hex 32`. The setup request sends it in the header `X-Setup-Bootstrap-Token`, and `bun run db:seed:cms` does so when the same variable is set for it. Remove it once the setup has run.

### The upgrade

1. **Back up, migrate, then start the containers,** as `tools/deploy/deploy-production.sh` does. No row of the ledger has to be renamed this time.
2. **Install both crontabs again.** `apps/cms/ops/awcms-jobs.crontab` has one new line, `whatsapp:media:fetch`, which does nothing until `WHATSAPP_MEDIA_FETCH_ENABLED=true`. `ops/awcms-one-backup.crontab` has one too, `export-erasures`: without it the weekly restore drill fails (see "Backup assurance" below).
3. **Give existing tenants the new permissions:** `bun run identity-access:permissions:backfill`, first without and then with `--commit`.

### After the upgrade

1. **Tell integrations that a wrong value is refused now.** An optional field with a value of the wrong type used to be replaced by its default, and the answer was a success. It is `400 VALIDATION_ERROR` with the name of the field now, in the core and in the store: for example `"isActive": "no"` on a popup, `"insurance": 1` on an order, or a text where a section of the store settings belongs. A field that is left out, or `null`, keeps its default. The storefront and the admin screens of this repository send no such value. A field that a public store route does not know is refused the same way (issue #760); it used to be ignored. So a client of your own must send only the fields of the contract. A storefront built from v0.23.1 or later does.
2. **Expect financial records to stay longer.** Store credit, refunds, returns, loyalty points, invoices, payments and tax calculations are kept for 4,018 days now, where it was 3,650. The point value of a store and the link of a product to its private file are no longer deleted by age at all.
3. **A long WhatsApp text is refused, not cut.** A WhatsApp campaign may have at most 1,000 characters now, on every store; an e-mail campaign keeps its 4,000. A longer text is refused when the campaign is saved. A draft that is already longer can be read, but not sent until somebody shortens it. A campaign that was sent before the upgrade and has not gone out yet is not checked again: on a store that uses the queue of the core a longer one reaches nobody and ends as sent. `{{name}}` and `{{storeName}}` count as they are written, so leave some room: a recipient whose text is over the limit with the names filled in is skipped.
4. **Rotating the keys of channel secrets needs a login of its own.** `channel-accounts:secrets:rekey` reads `CHANNEL_SECRETS_REKEY_DATABASE_URL` from a file on the host (see "Scheduled jobs" below). It is run by hand, so nothing is due until you rotate.
5. **The CMS takes up to 40 seconds to stop.** It finishes the requests in flight first.

**Rolling back.** As before: the image can go back only as long as `db:migrate` has not run. After it, going back means restoring the backup, and then the erasures since that backup have to be repeated (`apps/cms/deploy/backup/README.md`, "The list of executed erasures").

## Upgrading to the release that brings AWCMS v11.0.0 ([ADR-0066](adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.md))

Release v0.25.0 of this repository brings AWCMS from v10.12.0 to v11.0.0. It needs new keys before it starts, one command before the migration, and new logins for scheduled jobs after it. There is no `down` migration, so take the steps in order.

**Upgrade one release of this repository at a time.** A database that skips a release applies the files of two syncs in one run, an order that no test builds.

### Before the upgrade

1. **Rehearse on a host that is not production.** The CMS image has changed base: it holds Bun and the application and no shell. Upstream asks for one rehearsal before the first production deploy (`apps/cms/docs/awcms/deploy-coolify.md`, "Distroless runtime image"). It covers the start, the health check, one scheduled job and the way back to the previous image.
2. **Create the new keys.** Each variable holds `keyId:base64` pairs with 32 random bytes per key (`openssl rand -base64 32`). No key may appear in two variables: `config:validate` refuses that. Store the keys outside the database and its backups, because without the key the values are lost.

   | Variable | Needed when | Without it |
   | --- | --- | --- |
   | `PROFILE_IDENTIFIER_ENCRYPTION_KEYS`, `PROFILE_IDENTIFIER_HASH_KEYS` | always in production | adding a NIK or NPWP to a profile answers `503`; `security:readiness` fails |
   | `PROCUREMENT_IDENTIFIER_ENCRYPTION_KEYS`, `PROCUREMENT_IDENTIFIER_HASH_KEYS` | always in production | adding or showing a supplier identifier answers `503`; `security:readiness` fails |
   | `EMAIL_RECIPIENT_HASH_KEYS` | `EMAIL_ENABLED=true` | `config:validate` fails in production; no mail is queued, security mail included |
   | `AUTH_MFA_RECOVERY_PEPPER_KEYS` | `AUTH_MFA_ENABLED=true` | `config:validate` fails; nobody can finish an MFA enrollment |
   | `COMMENTS_EMAIL_HASH_KEYS` | readers may subscribe to replies | new subscriptions are not recorded |

   MFA recovery codes that exist today stay valid.

3. **Check the values that `config:validate` now refuses:**
   - `AUTH_SESSION_TTL_MIN` above `10080` (seven days);
   - `VISITOR_ANALYTICS_EVENT_RETENTION_DAYS` or `VISITOR_ANALYTICS_RAW_DETAIL_RETENTION_DAYS` above `90`, unless `VISITOR_ANALYTICS_SESSION_ANONYMIZE_AFTER_DAYS` is raised too;
   - an `APP_URL` that is not `https:` while `CHANNEL_ACCOUNTS_ENABLED=true`;
   - a scheduled job that reaches PostgreSQL through PgBouncer. `WORKER_DATABASE_URL` must be a direct connection, and with `DATABASE_PGBOUNCER=true` so must `APP_DIRECT_DATABASE_URL`, the login of `DATABASE_URL` without the pooler. A PgBouncer is recognized by port `6432` or a host called `pgbouncer*`. At any other address the job itself refuses to run, if it is one that takes a lock. It cannot recognize a PgBouncer that is told to accept `statement_timeout`; `bun run database:pgbouncer:verify` checks for that.
4. **Take the social media secrets out of the env file.** The CMS refuses to start when it finds a name that begins with `SOCIAL_META_APP_SECRET`, or `SOCIAL_TOKEN_DATABASE_URL`. They belong in the host files described under "Scheduled jobs" below.
5. **Look for private files that are marked as attached.** As a superuser, because row-level security can hide rows:

   ```sql
   SELECT count(*) FROM awcms_news_media_objects
   WHERE visibility = 'private' AND status = 'attached';
   ```

   It must answer `0`, or `sql/892` stops the migration and changes nothing. No code in this repository writes such a row, so a hit was made by hand and is yours to correct.
6. **Look for store rows that name another tenant's record.** Until this release 49 references of the store's tables did not compare the tenant (issue #722). The database now refuses such a row, and `sql/1081` stops the migration when an old one exists. In `psql`, as a superuser; the last line runs the query that the statement above it writes:

   ```sql
   SELECT string_agg(format(
     'SELECT %L AS reference, r.id, r.tenant_id, p.tenant_id AS belongs_to
      FROM %s r JOIN %s p ON %s WHERE p.tenant_id <> r.tenant_id',
     child || '.' || columns, child, parent, pairs), ' UNION ALL ')
   FROM (
     SELECT c.conrelid::regclass::text AS child, c.confrelid::regclass::text AS parent,
       string_agg(a.attname, ', ' ORDER BY k.n) AS columns,
       string_agg(format('p.%I = r.%I', b.attname, a.attname), ' AND ' ORDER BY k.n) AS pairs
     FROM pg_constraint c
     CROSS JOIN LATERAL unnest(c.conkey, c.confkey) WITH ORDINALITY AS k (child_column, parent_column, n)
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.child_column
     JOIN pg_attribute b ON b.attrelid = c.confrelid AND b.attnum = k.parent_column
     WHERE c.contype = 'f' AND c.conrelid::regclass::text LIKE 'awcms\_commerce\_%'
       AND EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.conrelid AND t.attname = 'tenant_id')
       AND EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.confrelid AND t.attname = 'tenant_id')
     GROUP BY c.oid, c.conrelid, c.confrelid
     HAVING bool_and(a.attname <> 'tenant_id')
   ) refs
   \gexec
   ```

   No row is the normal answer. In five places the application did not check it either; for a hit there, run the line of its table. Customers never saw such an image or got such a file, so this takes nothing away from them; staff can choose an image of their own afterwards.

   ```sql
   UPDATE awcms_commerce_popups SET media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_testimonials SET avatar_media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_product_variants SET image_media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_products
   SET size_chart_type = 'none', size_chart_media_id = NULL, size_chart_details = NULL
   WHERE id = '<id>';
   DELETE FROM awcms_commerce_protected_media_links WHERE id = '<id>';
   ```

   Everywhere else the application looks the record up inside the tenant, so a hit there was probably made by hand: find out which record it should name before you change it. If the migration has already stopped, its error names the key and the same query finds the rows. Repair them and run it again.
7. **Prepare the bucket for private files** if the deployment stores expense receipts or sells protected downloads: see "Private files" below.
8. **Check the integrations that write `commerce` data with a machine credential.** After the upgrade such a credential may only create and change products, variants, attribute values, images and categories. Everything else answers `403 ACCESS_DENIED`: orders, vouchers, flash sales, settings, the file behind a paid product. Until now the credential's permissions and address range decided alone. As a superuser, list the credentials that can write:

   ```sql
   SELECT tenant_id, name, allowed_permission_keys
   FROM awcms_machine_credentials
   WHERE cardinality(allowed_write_actions) > 0
     AND revoked_at IS NULL AND expires_at > now();
   ```

   One that holds another `commerce.*` permission than those of products and categories stops working in that part.

### The upgrade

1. **Back up, then rename two rows of the migration ledger.** `tools/deploy/deploy-production.sh` does both. By hand, as the owner role of the tables:

   ```bash
   bun run db:adopted-migrations:rename -- --dry-run
   bun run db:adopted-migrations:rename
   ```

   Upstream adopted two migrations of this repository under other numbers (`880` became `890`, `881` became `891`). Without this step `db:migrate` stops at `890`, because what it creates exists. The command can be run again and touches nothing but the ledger. A fresh database does not need it. If the migration stops after this step, the previous release keeps running, but on a schema that already has some of the new migrations, and no test covers that. Correct the cause and run the upgrade again soon, or restore the backup. Do not run `db:migrate` of the previous release in between, because it would try to apply its `880` a second time.
2. **Migrate before the new containers start,** in a quiet hour: some of the new indexes, keys and triggers block writes to their table while they are made. On a large store the indexes of `sql/1079` can be built ahead; its header says how.
3. **Give the new job roles a login.** The migration creates them without one:

   ```sql
   ALTER ROLE awcms_email_senders_verify LOGIN PASSWORD '<secret>';
   ```

   Set `EMAIL_SENDERS_VERIFY_DATABASE_URL` to that login. `email:senders:verify` has no other connection, and once its last result is too old, mail from tenants' own senders is held. On a deployment without such senders, take the job out of the crontab instead. `awcms_social_token` and `awcms_workflow_purge` work the same way and are needed only for the jobs that use them.
4. **Install the new crontab** (`apps/cms/ops/awcms-jobs.crontab`). `domain-events:dispatch-email` must run beside `domain-events:dispatch`: it alone handles the events that put mail in the queue.
5. **Give existing tenants the new permissions:** `bun run identity-access:permissions:backfill`, first without and then with `--commit`. Until then the `owner` role of an older tenant does not hold them, and the new screens and endpoints refuse.

### Private files

Expense receipts and protected downloads move to a bucket of their own. Until now they were in the media bucket, where anyone who learns a file's key can read it through the public address.

1. **Create the bucket,** without a public domain, an r2.dev address or a cache rule. Copy the CORS rule of the media bucket to it: the browser uploads straight to the bucket. Create an access key for this bucket alone, with permission to list, read, write and delete, and set `NEWS_MEDIA_R2_PRIVATE_BUCKET`, `NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID` and `NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY` for the CMS and for the jobs. Without them private files can be neither uploaded nor opened; there is no fallback to the public bucket.
2. **Check the existing files** after the migration: `bun run commerce:private-media:relocate`, with `compose.production.yaml` as `ops/run-job-compose.sh commerce:private-media:relocate`. It only reads. It compares each file with the size and checksum recorded at upload and counts what it would move, uploads that were never finished (`discarded`), files that are in neither bucket (`missing`) and files that differ from their record (`mismatched`).
3. **Move them:** the same command with `--commit`. For each file it writes a copy, reads it back and compares it, removes the public original and then updates the record. It can be stopped and run again. A file that could not be moved stays as it is; the command names it and ends with exit code 1. Until a file is moved, its receipt or download is refused (`409`).
4. **Decide about each file that the command names.** After `failed`, read the reason beside it and run the command again. For the other two, look up the key as a superuser:

   ```sql
   SELECT bucket_name, object_key, size_bytes, checksum_sha256
   FROM awcms_news_media_objects
   WHERE id = '<object>';
   ```

   - `mismatched`: the file in the media bucket is not the one that was checked at upload, **and it can still be read at its public address**. Put the original back under the same key and run the command again. Without an original, delete the file from the media bucket; the next run then reports it as `missing`.
   - `missing`: put the file back into the media bucket under the same key, from a backup, and run the command again. Without a backup it has to be uploaded again. A new file behind a paid product goes on that product (`PUT /api/v1/commerce/products/{id}/protected-media`), and buyers keep their access. A receipt can be replaced while its expense is a draft. The receipt of a posted expense cannot: it stays refused, and the command keeps naming it.
5. **Clear the cache** of the media domain, if a CDN serves it.
6. **Check who may open private files.** `media_library.media.download` opens every one of them, receipts and paid downloads alike, without the permission for receipts (`commerce.expense_receipts.read`). Give it only to staff who may see them all.

### After the upgrade

1. **Tell staff what changed.** A session now ends after 12 hours without activity, or 60 minutes for someone signed in with MFA (`AUTH_SESSION_IDLE_TIMEOUT_AAL1_MIN`, `AUTH_SESSION_IDLE_TIMEOUT_AAL2_MIN`). A new password needs 12 characters, or 8 on an account with MFA; existing passwords keep working. Someone confined to a brand or an office sees only the leads and follow-ups of that scope.
2. **Review four jobs before you enable them.** `crm-leads:retention:sweep`, `data-lifecycle:retained-profile-anonymization:run`, `sync:retention:purge` and `workflow:purge` ship commented out, because their first run removes or anonymizes everything that is already past its period, for good. Run each with `--dry-run` and read the counts first.
3. **Know what the new daily jobs remove.** `domain-events:events:purge` deletes domain events older than 120 days, `reporting:exports:purge` deletes expired export files and must run on the host that holds them, and `news-media:reconcile` now also deletes a media record 180 days after it was put in the trash, if nothing refers to it. `commerce` registers its own references, so a product image, a receipt or a proof of payment in use stays.
4. **Read two logs before you tighten.** `ROUTE_RATE_LIMIT_MODE` and `IDENTITY_ACCESS_GRANTER_BOUND_MODE` start as `report`: they log what they would refuse and refuse nothing. Switch either to `enforce` only after its log is clean. For the first, set `ROUTE_RATE_LIMIT_REPORT_UNTIL` to the date by which you will decide (upstream: 60 days after the deployment). On a production deployment `bun run security:readiness` warns while that date is missing, and again once it has passed.
5. **Move API clients** of these endpoints under `/api/v1/`:
   - `GET channel-accounts/connections` and `GET channel-accounts/accounts/{id}/assignments` answer in pages (`items`, `nextCursor`);
   - the `POST` endpoints of `hr-commission/accruals` no longer return the amount, the employee or the references: read them with `GET hr-commission/accruals/{id}`;
   - `media/objects/{id}/download-url` is a `POST`;
   - `GET logs/audit` and `GET domain-events/events` refuse a search text (`q`) without a start date (`from`);
   - a request that fails on the server answers `500`, or `503` while the database refuses new work, where it used to answer `404`;
   - a date or time that does not exist, such as `2027-02-30`, answers `400`;
   - `access/policies`, `seo/redirects/import`, `identity/business-scope/assignments`, `identity/business-scope/exceptions` and `data-lifecycle/legal-holds` answer `400` to a field of the wrong type or one they do not know. A client that reads an access policy with `GET` and sends it back with `PUT` must leave out `id`, `isDslManaged`, `createdAt` and `updatedAt`.
6. **Check the schedules of ads and homepage sections once.** Until this release every save moved the start and the end by the offset of the reader's time zone, from Jakarta seven hours earlier each time. Schedules that were moved are not corrected.
7. **Look into the CMS container without a shell.** `docker exec <container> sh` and `printenv` no longer exist. Upstream's guide shows how to start a second container beside it.

**Rolling back.** The image can go back to the previous release only as long as `db:migrate` has not run. After it, going back means restoring the backup made before the migration, which loses every write since then. Private files that were moved must then be copied back from the private bucket to the media bucket, under the same key. The restored database lists them: the rows of `awcms_news_media_objects` with `visibility = 'private'`, as far as the media bucket lacks their file. No test covers the older release on the new schema.

## Production topology (issue #150, ADR-0019)

`apps/cms` is PostgreSQL-only, and until this section was written, borneojek's own production infrastructure ran MySQL with no PostgreSQL provisioned anywhere on it — the delivery gap [issue #150](https://github.com/ahliweb/awcms-one/issues/150) named directly. What follows is the real, tested production path this repository now ships; [ADR-0019](adr/0019-production-topology-two-images-a-jobs-sidecar-and-a-fail-closed-preflight.md) records the decisions behind it. `compose.yaml`'s own `postgres:18.7` container remains a LOCAL/CI convenience — `compose.production.yaml` (below) is the production shape, and the two are never meant to share a database.

### The two-role database model

Three distinct identities, never conflated (ADR-0019 D2):

- **`awcms_setup`** (or the Postgres superuser) — the migration-owner connection. Used only to run migrations, never left running.
- **`awcms_app`** — `apps/cms`'s own least-privilege runtime role (`sql/019`). The `cms` service's `DATABASE_URL` must resolve to this role.
- **`awcms_worker`** — the background-job role (`sql/022`). The `jobs` service's `DATABASE_URL` must resolve to this role.

`docker/postgres-init/01-create-least-privilege-roles.sh` (already used by the local/CI `compose.yaml`) activates `LOGIN` and a real password for all three the first time the `postgres` volume is empty.

### Images

- **`apps/cms`** — `apps/cms/Dockerfile.production` (already existed, upstream, unmodified) builds a `runtime` target (only `dist/`, the least-privilege role, no scripts) and a `jobs` target (the full source, so its 30+ registered job targets can actually run).
- **`apps/storefront`** — `apps/storefront/Dockerfile` (new). Multi-stage: a build stage that runs `bun run build` from the REPO ROOT context (this app's build needs `packages/kontrak`'s type-only contract, which itself imports from `apps/cms`'s own source) with `SITE_PROFILE`/`SITE_URL`/`AWCMS_API_URL`/`PUBLIC_AWCMS_ORIGIN`/`PUBLIC_GA_ID`/`PUBLIC_INSTALL_HELP`/`SITE_LOCALE` as build ARGs, and `AWCMS_API_TOKEN` ONLY via a BuildKit `--mount=type=secret,id=awcms_api_token` — never an ARG/ENV, so it never enters an image layer (ADR-0019 D4); a runtime stage that runs `apt-get upgrade` against Debian's own security repo before dropping to the image's non-root `bun` user (27 Sep 2026 finding — the `oven/bun:*-slim` base tag otherwise carries whatever Debian package versions it was cut with, and a trivy scan of `oven/bun:1.4.2-slim` found three fixable CRITICAL CVEs in `perl-base`), then carries only `dist/` and runs `bun dist/server/penyaji.mjs` as that same `bun` user. **Each `SITE_PROFILE` is its own image** — build `toko`, `berita`, and `landing` separately if more than one deployment shares this repository.

```bash
DOCKER_BUILDKIT=1 docker build \
  -f apps/storefront/Dockerfile \
  --build-arg SITE_PROFILE=toko \
  --build-arg SITE_LOCALE=id \
  --build-arg SITE_URL=https://shop.example.test \
  --build-arg AWCMS_API_URL=https://cms.example.test \
  --build-arg PUBLIC_AWCMS_ORIGIN=https://cms.example.test \
  --secret id=awcms_api_token,env=AWCMS_API_TOKEN \
  -t awcms-one-storefront:toko .
```

`apps/cms`'s own `runtime`/`jobs` images above are, since issue #187, additionally built and published to GHCR — since issue #225 (ADR-0023), from a trusted release host rather than CI, see "Published images" immediately below. `apps/storefront`'s image is deliberately not: it stays a manual `docker build` on the deploy host, for the reason given there.

### Published images (issue #187, ADR-0020; issue #225/ADR-0023 moved this off GitHub Actions)

`bun run release:images -- --publish --tag vX.Y.Z` (`tools/release/images.ts`, run by hand from a trusted release host — formerly `.github/workflows/images.yml`, triggered by a `v*` tag push or `workflow_dispatch`) builds `apps/cms/Dockerfile.production`'s `runtime` and `jobs` targets — the same, unmodified file the "Images" heading above describes — and publishes them to:

- `ghcr.io/<owner>/<repo>-cms` — the `runtime` target, i.e. the `cms` service.
- `ghcr.io/<owner>/<repo>-cms-jobs` — the `jobs` target, i.e. the `jobs`/`migrate` services.

(`<owner>/<repo>` is this repository's own GitHub path, lower-cased, parsed from `git remote get-url origin` unless `--owner`/`--repo` are given — so a template-derived repository publishes to its own namespace with nothing to edit — for `ahliweb/awcms-one` that is `ghcr.io/ahliweb/awcms-one-cms` and `ghcr.io/ahliweb/awcms-one-cms-jobs`.) Each push carries three tags — the released semver (`vX.Y.Z` → `X.Y.Z`), the `X.Y` line, and the building commit's `sha` — plus an SBOM (exported to the run's evidence directory and, with `release:publish`'s `--evidence` flag, attached to the GitHub Release), signs each pushed digest with `cosign` (`COSIGN_KEY`), verifies the signature, and scans for vulnerabilities with trivy. See [ADR-0023](adr/0023-release-images-are-built-signed-and-published-from-a-trusted-release-host.md) for the replacement trust model and [`docs/rilis.md`](rilis.md) for the full command sequence and required environment. Without `--publish`, the same command only builds — never logs in, never pushes, never signs — which is the PR/verification mode this repository's `bun run ci`/`ci:pr` never needs to run itself, since it builds no image of its own.

**Pulling a published image instead of building locally** — set the two env vars `compose.production.yaml`'s `cms`/`jobs`/`migrate` services now read (ADR-0020 D4; both default to today's local-build names, so leaving them unset changes nothing about this file's existing behaviour):

```bash
export AWCMS_ONE_CMS_IMAGE=ghcr.io/ahliweb/awcms-one-cms:0.11.0
export AWCMS_ONE_CMS_JOBS_IMAGE=ghcr.io/ahliweb/awcms-one-cms-jobs:0.11.0
docker compose -f compose.production.yaml pull cms
docker compose -f compose.production.yaml --profile jobs pull jobs
docker compose -f compose.production.yaml --profile migrate pull migrate
docker compose -f compose.production.yaml up -d cms
```

**Verifying a pulled image's signature/attestation** — see [`docs/rilis.md`](rilis.md)'s "Verifying a published image": `cosign verify --key <published-cosign-public-key>` for anything published after ADR-0023, and the old `gh attestation verify oci://ghcr.io/<owner>/<repo>-cms:<tag> --owner <owner>` for an image published before it (that GitHub-issued attestation is still real and still verifiable — it is only how a NEW image gets its attestation that changed). A `PASS` either way names the exact commit/digest the image was built from — the same guarantee this document's own "Rollback/cutover" note already assumes ("every image is tagged by the commit/release it was built from"), now independently checkable rather than only asserted. The **SBOM** is exported to `tools/release/images.ts`'s own evidence directory and, with `release:publish --evidence`, attached to the GitHub Release as an asset.

**GHCR package visibility** — the first push to a new package (`ahliweb/awcms-one-cms`, `ahliweb/awcms-one-cms-jobs`) may create it as **private**, GHCR's own default for a package with no prior visibility setting. A private package needs its own pull credential (`docker login ghcr.io` with a token carrying `read:packages`) even for a deploy host this repository's own files name no secret for; the repository owner makes a package public from that package's own GitHub settings (its "Package settings" → "Change visibility") once, after which an anonymous `docker pull` works. Nothing in `tools/release/images.ts` sets visibility itself — GHCR ties it to manual owner action, not to anything a release-host run can request on its own behalf.

**Why `apps/storefront` is not published** — see [ADR-0020](adr/0020-publish-only-the-cms-images-to-ghcr-with-sbom-and-provenance.md) D2: its build bakes a tenant's live catalog/news content using the CMS owner token as a BuildKit secret, so publishing it would mean that production credential living somewhere CI/release automation reaches, and a published tag silently going stale the moment content changes with no corresponding new image. It stays built on the deploy host, exactly as the "Images" section above describes. `bun run release:images -- --storefront-smoke` (formerly `.github/workflows/images.yml`'s `storefront-smoke` job) only proves `apps/storefront/Dockerfile` still builds — matrixed over all three `SITE_PROFILE` values, against this repository's own stub CMS (`apps/storefront/scripts/stub-awcms.mjs`) — and never publishes the result.

### `compose.production.yaml`

A reproducible topology for a self-hosted deployment: `postgres` (no host port published by default — see the file's own comment for using a managed/external instance instead), `migrate` (one-shot, `--profile migrate`, the ONLY service using the owner/setup DSN), `cms` (the runtime image, `awcms_app` DSN), `jobs` (the jobs image, `awcms_worker` DSN, gated behind `--profile jobs`, invoked on a schedule rather than left running — see "Scheduled jobs" below), and `storefront` (built with the BuildKit secret above). No service publishes a host port for `cms`/`storefront` by default — put a reverse proxy in front and let it terminate TLS. Every credential is read from `apps/cms/.env.example`-derived and root `.env.example`-derived files that are never committed; `tests/compose-produksi.test.mjs` mechanically checks the file for a hardcoded-looking secret, the `awcms_app`/`awcms_worker` role split, and the absent host ports.

### Scheduled jobs

`bun run jobs:crontab:generate` (inside `apps/cms`) already generates `apps/cms/ops/awcms-jobs.crontab` from the module job registry — the single source of truth for which jobs exist and when they run; `jobs:crontab:check` (part of `bun run check`) fails if it drifts. That file's `AWCMS_RUN_JOB` variable is designed for a bare `docker run` against a published image (`apps/cms/ops/run-job.sh`); a docker-compose deployment points it at `ops/run-job-compose.sh` instead (this repository's own new script, ADR-0019 D3) — same `<target> [args...]` signature, calling `docker compose -f compose.production.yaml --profile <service> run --rm <service> bun run <target>`, where `<service>` is `jobs`, `jobs-app` or `jobs-dedicated` (below). Install the SAME generated crontab either way; only which container runs each job changes.

**Which job runs under which database role on compose.** Two services share the one jobs image and differ only in the database login: `jobs` holds the `awcms_worker` DSN (`WORKER_DATABASE_URL`) as `DATABASE_URL`, and `jobs-app` holds the `awcms_app` DSN (the same `DATABASE_URL` `cms` uses; no new variable). `ops/run-job-compose.sh` chooses per target by reading the block `targets that need DATABASE_URL` that upstream generates into `apps/cms/ops/run-job.sh` (derived from each target's import closure; the compose equivalent of that runner withholding `DATABASE_URL` from worker-client jobs): a listed target runs in `jobs-app`, every other target in `jobs`, so a worker-client job never receives the app DSN and an app-client job never runs as the worker. A third class, the dedicated-role jobs of the next paragraph, is routed before either of these to a service that holds no shared login at all. The wrapper fails closed: a missing or unparsable block, an operator-only target (upstream's refusal list, e.g. `config:validate` or `security:readiness`) or a target that is not a plain package-script name exits 1 without starting a container. Today the scheduled app-role jobs are `hr-commission:intents:post` (`awcms` ADR-0147), `omnichannel-inbox:sla` (`awcms` ADR-0160), `channel-accounts:oauth-state:sweep` (`awcms` ADR-0148, hourly) and this repository's own `commerce:payments:reconcile` ([ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.md)), the four named in `APP_ROLE_SCHEDULED_EXCEPTIONS` in `apps/cms/scripts/jobs-env-allowlist.ts`, each with its reason; every other scheduled job in the generated crontab runs as `awcms_worker` or under a role of its own. The SLA job reads role grants and enqueues the breach e-mail, and does nothing until `OMNICHANNEL_INBOX_ENABLED` is on. The sweep deletes expired OAuth state in every tenant, whether or not `CHANNEL_ACCOUNTS_ENABLED` is on; no worker role may touch those tables. `AWCMS_RUN_JOB_PRINT_SERVICE=1 ops/run-job-compose.sh <target>` prints the chosen service without calling Docker. `tests/compose-produksi.test.mjs` pins the routing for every target in the generated crontab and the set of scheduled app-role targets, so an upstream sync that schedules another app-client job fails the test until the wiring is reviewed. The wrapper reads the checkout's copy of `run-job.sh`, so keep the checkout and the pulled jobs image on the same release (the same skew rule as the host-cron runner); the two services share one image tag, so `docker compose build jobs` is enough.

**A dedicated-role job runs under its own role on compose too ([issue #609](https://github.com/ahliweb/awcms-one/issues/609)).** Upstream's `apps/cms/ops/run-job.sh` carries a second generated block, `dedicated-role jobs`: targets that connect as a database role of their own, through their own DSN variable with no fallback, and from which that runner withholds `DATABASE_URL`, `WORKER_DATABASE_URL` and `SETUP_DATABASE_URL`. `ops/run-job-compose.sh` now reads that block too and routes a listed target to a third service, **`jobs-dedicated`** (profile `jobs-dedicated`, the same jobs image again), which sets all three shared DSNs to the empty string — the compose equivalent of that withholding. Blank is a real withholding and not a trick: a compose service cannot remove a variable its `env_file` defines, and upstream's own guard trims before it compares (`assertNoSharedLogins`), as the shared connection seams do, so a blank value is read as unset. Each job's own DSN arrives from the env file the service reads (the `.env` an operator creates from `apps/cms/.env.example`), exactly as it does under upstream's runner. The generated crontab has seven such targets today: `payroll:catalog-boundary:job` (daily, `PAYROLL_CATALOG_AUDIT_DATABASE_URL`, role `awcms_catalog_boundary_audit` of `sql/420`, shipped NOLOGIN; ahliweb/awcms#1439), `social-publishing:dispatch` (every 2 minutes, `SOCIAL_PUBLISHING_DATABASE_URL`), `telegram-engagement:dispatch` (every minute, `TELEGRAM_ENGAGEMENT_DATABASE_URL`), and since the v11.0.0 sync `email:senders:verify` (hourly, `EMAIL_SENDERS_VERIFY_DATABASE_URL`; it ran as `awcms_app` before), `social-publishing:token-exchange` (every minute) and `social-publishing:token-refresh` (hourly), which share `SOCIAL_TOKEN_DATABASE_URL`, and `workflow:purge` (daily, `WORKFLOW_PURGE_DATABASE_URL`, commented out). Membership is derived from the generated block at run time, never hand-copied, so a dedicated-role target a future sync adds is routed correctly with no change to the wrapper; `tests/compose-produksi.test.mjs` pins the SET so the wiring is still reviewed deliberately, and a target that appears in BOTH generated blocks refuses to run rather than have a role guessed for it. Four of them do nothing and exit 0 until an operator switches them on: the two dispatchers while `SOCIAL_PUBLISHING_ENABLED` and `TELEGRAM_ENGAGEMENT_ENABLED` are not `true`, the sender verifier while `EMAIL_SENDER_ROUTING_ENABLED` is not `true`, and the payroll check, which prints `SKIPPED (not activated)`, while its DSN is unset. The two token jobs need a host file, described below.

**Four jobs ship with their crontab line commented out.** `crm-leads:retention:sweep`, `data-lifecycle:retained-profile-anonymization:run`, `sync:retention:purge` and `workflow:purge` delete or anonymize old rows for good, and their first run reaches everything that is already past its period. Read the `FIRST RUN` comment above each line in `apps/cms/ops/awcms-jobs.crontab`, look at a dry run per environment, and enable the line only after that.

**Which secrets a job sees on compose.** All three services read the whole env file, so `ops/run-job-compose.sh` blanks the secrets in it that a job may not read. For each target these are the names that upstream's generated `apps/cms/ops/awcms-jobs.env-scoped` grants to other jobs only, and the names that look like a secret and that no job may read, such as `SETUP_DATABASE_URL` and `AUTH_MFA_SECRET_ENCRYPTION_KEY`. A job keeps its own login and does not see the login of its neighbor. The two token jobs depend on this: they refuse to start beside the login of the publish or the Telegram dispatcher. For an app-role job that never opens the worker connection the wrapper blanks `WORKER_DATABASE_URL` too. What a job may read comes from the generated files of the checkout; the wrapper keeps no list of its own, and it refuses to run a job when one of those files or blocks is missing or incomplete, or when it cannot read the env file. Whether a name looks like a secret is decided by upstream's own rule: it contains `SECRET` or `TOKEN`, or ends in `_KEY` or `_URL`, and so on. The rule also covers a variable that you added yourself, and a job reads a hidden name as one that is not set: the line `not shown to this job:` in its log lists them. Ordinary settings, such as the time zone or a proxy, stay visible. If your own compose file gives the jobs another env file, name that file in `AWCMS_JOB_ENV_FILE`. The wrapper uses the names in the file only; no value reaches a command line or a log.

**Three jobs read a file on the host.** `social-publishing:token-exchange` and `social-publishing:token-refresh` take `SOCIAL_TOKEN_DATABASE_URL`, and the exchange also the Meta app secrets, from `${AWCMS_JOB_SECRET_DIR:-/etc/awcms/job-secrets}/<target>.env`. `channel-accounts:secrets:rekey`, which an operator runs by hand to rotate the keys of channel secrets, takes `CHANNEL_SECRETS_REKEY_DATABASE_URL` from its file in the same directory; the role `awcms_channel_secret_rekey` needs a login for the time of the rotation only. Do not put those names in the env file that `cms` reads: the web application refuses to start when it finds one. The rules are those of upstream's `apps/cms/docs/awcms/deploy-coolify.md`: `NAME=value` lines, mode 0600 or stricter, owned by the user whose crontab runs the wrapper, no other name. The values reach the container through the wrapper's environment and appear in no command line and no log. Without the file the job stops with exit 1, so on a host that does not publish to social media leave both token lines out of the crontab.

**When a store job fails for one tenant.** A scheduled `commerce:*` job serves every tenant in one run. If the work for one tenant fails, the run goes on with the next one, prints `<job>: the pass for tenant <id> FAILED` with the reason, and ends with exit code 1, so the scheduler reports it although the other tenants were served. `failedTenants` in the summary is the number of such tenants. Fix the cause and leave the rest to the next run, which takes up what the tenant missed. Up to and including v0.24.0 the run stopped at the first such tenant, and the tenants after it waited for as long as that one kept failing.

Two jobs belong to the loyalty ledger (issue #289, [ADR-0026](adr/0026-loyalty-points-are-an-append-only-ledger.md)), both already in the generated crontab: `commerce:loyalty:expire` (hourly; appends an `expire` row per lapsed earn lot, idempotent, 200 accounts per tenant per run) and `commerce:loyalty:reconcile` (daily, off-peak; **read-only**, exits non-zero when it finds a balance that disagrees with the ledger so the scheduler surfaces it — repair is the authenticated `POST /api/v1/commerce/loyalty/reconcile {"repair": true}`). Neither calls an external provider and both are safe in any profile. Both, and the `domain-events:dispatch` consumers that earn and reverse points, run as `awcms_worker` when `WORKER_DATABASE_URL` is configured; `sql/951` grants that role exactly what they need (including `SELECT` on `awcms_module_settings`, for the `features.loyalty` flag) and never `UPDATE` on the ledger.

**Download access after an upgrade across migration `1075`** ([issue #683](https://github.com/ahliweb/awcms-one/issues/683)). `domain-events:dispatch` runs the consumer `commerce.order_paid_entitlement_grantor`, which gives a customer access to the products of a paid order. In earlier releases `awcms_worker` had no right to add that row. Where the job runs with the worker login, as it does with `compose.production.yaml`, each delivery failed, was tried eight times and ended as a dead letter. On every deployment, an order that was already processing, shipped or completed when the consumer reached it was skipped without an error. Orders paid after the upgrade are right. For earlier ones, once:

1. Count them: `bun run commerce:entitlements:backfill`, with `compose.production.yaml` as `ops/run-job-compose.sh commerce:entitlements:backfill`. It changes nothing. For each tenant it prints the number of orders, the number of missing entitlements and the date of the oldest order.
2. Add them: the same command with `--commit`. `--tenant <uuid>` limits it to one tenant, and `--since YYYY-MM-DD` to orders placed on or after that day. Entitlements exist since v0.15.0; paid orders from before that release are counted too unless `--since` leaves them out.

The command connects as `awcms_worker` and can be stopped and run again. Every entitlement it adds is audited. It leaves out cancelled orders, orders whose whole payment was returned, orders that still owe money after the deposit, and entitlements that an administrator revoked. Like the consumer, it covers every product of an order, and an order that was refunded in part counts as paid. Where a customer should not have access, revoke the entitlement with `POST /api/v1/commerce/entitlements/{id}/revoke`. The dead letters stay in the list of deliveries. They need no replay: that list shows the newest 100 only, and a skipped order never left one.

**Download access follows the order's money** ([ADR-0069](adr/0069-access-to-a-purchased-download-follows-the-orders-money.md)). A customer can download a product while an order of theirs for it is paid in full and is neither cancelled nor refunded in full. Earlier releases opened the download at the deposit and closed it only when an administrator revoked the entitlement. The upgrade therefore changes access for existing orders at once, without a migration.

Update `cms` before the jobs image, or both together. The process that records the last payment of a deposit order also decides which consumers hear about it, and an earlier `cms` does not tell the one that adds the entitlements. If the jobs ran the new release first, a deposit order that was paid in full in the meantime can be without access: run `commerce:entitlements:backfill` as described above. Without `--commit` it only counts.

- Access ends for orders that are cancelled and for orders whose whole payment was returned. What counts is the payment record in this system. A refund or a chargeback that was made at the payment provider, or a payment that was cancelled there, only puts a mark on the order ([ADR-0071](adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md)): access stays until you cancel the order or book the reversal with `POST /api/v1/commerce/orders/{id}/payments/{paymentId}/reversals`.
- Access ends for orders of which only the deposit is paid, and opens again by itself when the rest is paid. `GET /api/v1/commerce/orders?paymentStatus=dp_paid` lists them, and `paymentStatus=partially_paid` the ones from which a part of the deposit went back. Both lists also hold cancelled orders, and orders that were paid in full and refunded in part; the latter keep their access.
- After a partial refund, or a return that gives no money back, access stays. If it should end, revoke the entitlement with `POST /api/v1/commerce/entitlements/{id}/revoke`. The revoke holds for that order whatever happens to its money later. The retention job deletes a revoked entitlement ten years later by default, and after one year at the earliest.

A link that was issued before access ended works until it expires (`NEWS_MEDIA_R2_PRESIGNED_DOWNLOAD_TTL_SECONDS`, five minutes unless you set it, fifteen at most). If a customer has paid in full and still has no access, run `commerce:entitlements:backfill` as described above.

**Bookings after an upgrade across migration `1077`** ([issue #684](https://github.com/ahliweb/awcms-one/issues/684)). `domain-events:dispatch` runs seven consumers named `commerce.booking_*`. They confirm a reservation when its order is paid, close or flag an order when its reservation ends, and record a reschedule and a no-show. In earlier releases they failed where the job uses the worker login, as it does with `compose.production.yaml`: each delivery about a booking was tried eight times and ended as a dead letter. The loyalty consumer failed in the same way for a program restricted to a booking segment. Bookings after the upgrade are right. For the upgrade itself:

- Migrate before the new `cms` image serves. The public booking, the till, the cancellation, the reschedule, the no-show and the order page read a reservation through the function that `1077` creates. `tools/deploy/deploy-production.sh` works in that order.
- Cancel the campaigns that are out of date. A campaign aimed at a booking segment stayed in the status `sending` without a recipient, and it **goes out on the first run after the upgrade**.
- If you ran `domain-events:dispatch` with the application login as a workaround, return it to the worker login after the migration.

For earlier bookings, in each tenant that uses the `booking` feature:

1. List the failed deliveries with the owner login. The query only reads, and it leaves out what was replayed already:

   ```sql
   SET app.current_tenant_id = '<tenant uuid>';
   SELECT d.id, d.consumer_name, d.order_key, d.created_at
   FROM awcms_domain_event_deliveries d
   WHERE d.tenant_id = '<tenant uuid>'
     AND d.status = 'dead_letter'
     AND (d.consumer_name LIKE 'commerce.booking_%'
          OR d.consumer_name = 'commerce.order_paid_loyalty_earner')
     AND NOT EXISTS (
       SELECT 1 FROM awcms_domain_event_deliveries r
       WHERE r.tenant_id = d.tenant_id AND r.replay_of_delivery_id = d.id
     )
   ORDER BY d.consumer_name <> 'commerce.booking_rescheduled_link_reconciler',
            d.event_sequence;
   ```

2. Replay them from the top down, on `/admin/domain-events` or with `POST /api/v1/domain-events/deliveries/{id}/replay`. The page shows only the newest 100 deliveries of a filter, and a replayed one keeps its place there. The reschedules come first, because the other consumers look for the reservation that the order has now. If a reservation was moved more than once, replay one move, wait until it is `delivered`, and then replay the next. A delivery that is replayed too early ends as `delivered` without its effect and cannot be replayed again.
3. Run the query again until it returns no row.
4. Look at what needs a person. The audit trail, filtered by the resource type `commerce_booking_reservation_link`, has an entry "Booking attention raised" for each order that a replay flagged. One case is a paid order whose hold has ended: its reservation is not confirmed any more. `GET /api/v1/commerce/booking/reconciliation` (permission `commerce.booking_reservation_links.read`, at most 200 rows) compares money and reservations as they are now. `bun run commerce:booking:reconcile` is the wider check; "Booking adapter restore drill" below says how to run it.

A replay judges a no-show by the moment it was marked. A segment rule that counts no-shows within a number of days counts a replayed one from the day of the replay.

**Payments that were never recorded** ([issue #683](https://github.com/ahliweb/awcms-one/issues/683), [ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.md)). Where the jobs use the worker login, `commerce:payments:reconcile` failed on every run in earlier releases, so a payment whose webhook was lost stayed unknown. The first runs of the new release ask the provider about these sessions too, up to about 90 days back. A payment for an order that still waits settles it. An order that has expired or was cancelled in the meantime stays closed, and the payment is recorded on it. After the first runs, in each tenant:

1. Find the closed orders that received money: `GET /api/v1/commerce/orders?status=expired&paymentStatus=paid`, then the same with `paymentStatus=dp_paid` and `paymentStatus=partially_paid` (a deposit or a balance), and all three again with `status=cancelled`. In the admin, filter the order list by that status and read the payment status.
2. Find the orders that now hold two payments, because somebody recorded one by hand while this one was unknown. They stay `paid`, and their page shows the amount as "Overpaid (to refund)". The audit trail, filtered by the resource type `payment_allocation`, lists the newest 100 recorded payments with their order codes. Check with the provider whether the customer really paid twice. If the entry made by hand stands for this same payment, reverse that entry on the order page ("Record a reversal"), and refund nothing.
3. Find payments whose amount does not match the order. They are not credited. The audit trail has them under the resource type `order`, with the word REJECTED in the message.
4. Refund each customer who is still owed money, or agree on a new order with them. The job does neither.

If the provider is unavailable during these runs, two counts in the job's output tell what happened:

- `expiryDeferred`: sessions the job did not ask about. The next run does, and there is nothing to do.
- `expiryProbeFailures`: sessions the job asked about without getting an answer. It closes them, leaves their orders as they were and does not ask again. For each one the job's log has a line `commerce.payments.reconcile.expiry_unconfirmed` with the `orderId`. Once the provider is back, ask again: "Cek status" in the payment panel of that order in the order list, or `POST /api/v1/commerce/orders/{id}/payment-gateway/reconcile`.

**Upstream's commission intake queue and channel-accounts registry arrived with the ab313273 sync (ahliweb/awcms ADR-0147 and ADR-0148); both are inert until an operator switches them on.** (1) `hr-commission:intents:post` is in the generated crontab, every minute, and is database-only. Unlike every other scheduled job it must run with the **`awcms_app`** login (`DATABASE_URL`), never the worker: it posts accruals, and the payroll boundary (ahliweb/awcms#1015) forbids `awcms_worker` any privilege on them. It claims nothing for a tenant until that tenant sets `commission_intake_enabled` through `PUT /api/v1/hr-commission/intake/settings` (default off, `hr_commission.intake.configure`), so on a fresh deployment each run is an empty pass. On the compose path `ops/run-job-compose.sh` routes this target to the `jobs-app` service (the `awcms_app` DSN) and every other job to `jobs` (the worker DSN), see "Which job runs under which database role on compose" above; the host-cron path through upstream's `ops/run-job.sh` was always correct (the generated `run-job.sh` withholds `DATABASE_URL` only from targets whose import closure never reaches the app client, and this target is not among them). Before the commerce commission adapter (issue #391) is switched on, enable `commission_intake_enabled` and an intake actor for each tenant first; that rule is owned by #391 and is not repeated here. (2) `channel-accounts:secrets:rekey` has no timer: an operator runs it after prepending a key to `CHANNEL_SECRETS_ENCRYPTION_KEYS`, and `CHANNEL_ACCOUNTS_ENABLED` (default off) plus that key ring are documented in `apps/cms/.env.example`, which this repository does not duplicate. The key ring must differ from every other ring and live outside the database and its backups. The module sends nothing and calls no provider; the jobs scoping files (`awcms-jobs.env-scoped`) grant the ring to that one target.

### Moving a tenant from the flat tax percentage to the `tax` module (issue #293, [ADR-0039](adr/0039-commerce-tax-is-computed-by-the-tax-module-behind-a-per-tenant-mode.md))

Nothing changes on deploy: migration `sql/948` adds the columns with `tax_mode = 'flat'` (the default) and every tenant keeps its percentage. Moving a tenant is a deliberate, per-tenant, reversible operator step:

1. **Apply the migrations** (`bun run db:migrate`), including `sql/171`–`173` (the `tax` module) and `sql/948`.
2. **Backfill the tax permissions once per deployment**, so each existing tenant's `owner` role holds the `tax.*` permissions and the `/admin/tax` screens work (a tenant created before `sql/173` ran otherwise answers `403 ACCESS_DENIED` there): `bun run identity-access:permissions:backfill` (a dry run), then again with `--commit`. The commerce paths themselves call the module in process and are not gated by these permissions.
3. **Tag the products that are not at the standard rate** (the product form's Tax category field). Leave it blank for the standard rate.
4. **Dry run for one tenant**: `bun run commerce:tax:cutover --tenant <code>` (run with the application's `DATABASE_URL`). It prints the percentage in force, the `store-default` version it would publish (or the one already in force it would reuse) and the **parity result** over the tenant's most recent flat-mode orders (`--sample`, default 200; `--since YYYY-MM-DD` to skip orders from before a rate change). Any mismatch is listed by order code and the tenant is **refused** — fix the configuration (percentage, a product category, a changed rate) rather than the check.
5. **Commit**: `bun run commerce:tax:cutover --tenant <code> --commit`. In one transaction it publishes the version (effective from the server's date), writes the audit events and sets `tax_mode = engine`. `/admin/commerce-settings` then shows the mode badge. From now on a rate change is a new effective-dated version authored in `/admin/tax`, not an edit; the `payment.tax` percentage is ignored.
6. **Verify**: place one test order and check `GET /api/v1/tax/snapshots?documentType=order&documentId=<order id>` and `/admin/tax`'s reconciliation report. The order's `tax` equals the snapshot's.
7. **Rollback**: `bun run commerce:tax:cutover --tenant <code> --rollback --commit` sets the mode back to `flat` (audited as `tax_mode.update`). Orders already placed in engine mode keep their snapshots and stay reversible from them.

The expiry job (`commerce:orders:expire`, `awcms_worker`) reverses an expired engine-mode order's tax; `sql/948` and `sql/1084` give the worker the narrow ledger privileges that this needs. Historical orders are never recomputed or imported.

### Fail-closed production preflight

Two layered commands, neither replacing `apps/cms`'s own `bun run config:validate`/`bun run security:readiness` (unmodified):

```bash
# Inside apps/cms — commerce-module-specific production checks:
cd apps/cms && bun run commerce:deploy:preflight --live --production

# From the repo root — storefront build-env shape, then delegates to the above:
bun run deploy:preflight --live --production
```

Every check prints one `PASS|FAIL|SKIP` line and a reason, never a secret value. This is enforced structurally, not just by convention (issue #205): a single `redact()` helper masks a `postgres://user:pass@host` DSN's password, a bearer/API-token-shaped value, and the whole value of any env variable whose NAME matches `/(PASSWORD|SECRET|TOKEN|KEY|DSN|DATABASE_URL)/i`, and every printed line — the startup banner, each `PASS|FAIL|SKIP` line, and the tail of a delegated script's captured stderr/stdout (e.g. `jobs:crontab:check`, `apps/cms/scripts/validate-env.ts`) — passes through it before reaching the terminal. A benign value (a provider name, a role name, a plain URL) is printed byte-for-byte unchanged; `apps/cms/tests/commerce-deploy-preflight.test.ts` pins both the redaction and that non-regression down. `--live` additionally connects to `DATABASE_URL` and verifies the runtime role is not a superuser/owner, does not own any `awcms_commerce_*` table, every such table has `relrowsecurity AND relforcerowsecurity`, and the migration ledger has nothing pending. Without `--production`, the production-only rules (OTP delivery, payment/shipping providers not `log`, https canonical URLs) are skipped rather than failed — pass `--production` (or set `APP_ENV=production`) to apply them against a file being reviewed before it is copied into place (`--file <path>`).

### Three distinct concerns: CI checks, artifact publication, production deployment (issue #224, ADR-0022)

It matters, precisely, which of three things is happening at any point in this platform's delivery path — conflating them under a single "Registry/CI-push" description is exactly the ambiguity ADR-0022 exists to close:

1. **CI checks** — the twelve legs of `tools/ci/` (run as the jobs of `.github/workflows/ci.yml` on standard GitHub-hosted runners under ADR-0063, and as `bun run ci`'s `local-ci/*` legs; they replaced the four workflows that issue #225/ADR-0021 removed) lint, type-check, test, and run security analysis. They never touch a production credential and never mutate anything running.
2. **Artifact publication** — `bun run release:images -- --publish`/`release:publish` (`tools/release/`, ADR-0023, formerly `.github/workflows/images.yml`/`release.yml`, "Published images" above) builds and publishes signed, attested `apps/cms` images to GHCR and the matching GitHub Release, run by hand from a trusted release host. This is release engineering: producing an immutable, independently verifiable artifact. It still never deploys anything — nothing consumes a published image until a human or agent explicitly tells a production host to.
3. **Production deployment** — `tools/deploy/deploy-production.sh`, described immediately below. This is the ONLY step in this list that mutates a running production system, and it never runs inside GitHub Actions: the one workflow of this repository runs the CI legs only (ADR-0063), with no secret (issue #225, ADR-0021): **no GitHub-hosted or self-hosted Actions runner is part of the production control plane, and no production host is ever registered as a GitHub self-hosted runner** — this repository is public, and GitHub's own guidance is explicit that a public repository's self-hosted runners are exposed to fork-PR code execution with the runner's own credentials and network reach.

### Production deployment (server-side, explicit) — `tools/deploy/deploy-production.sh` (issue #224, ADR-0022)

The canonical, sole deployment entrypoint, run ONLY on the production host (or a host with this repository and `compose.production.yaml` checked out) — never by GitHub Actions, never triggered automatically by a push or merge:

```bash
tools/deploy/deploy-production.sh <exact-tag|40-char-sha|image@sha256:digest>
# or, from a laptop, over SSH to the production host, with no logic duplicated locally:
tools/deploy/deploy-remote.sh <ssh-host> <exact-tag|40-char-sha|image@sha256:digest>
```

Accepted targets are exactly three shapes, and nothing else: an exact release tag (`vX.Y.Z`), a 40-character commit SHA, or a GHCR image reference pinned by digest (`ghcr.io/<owner>/<repo>-cms@sha256:<64 hex>`) — a branch name, a short SHA, or a floating tag is rejected before anything runs. **The published GHCR image (ADR-0020) is the preferred target once one exists for a release** — it is independently attested, needs no rebuild on the production host, and a rollback to a previous digest is instant; a tag/SHA source build remains fully supported and is the only option before a release's images are published, or for a deployment that never publishes images at all.

The script runs the full transaction under `set -Eeuo pipefail` and a non-blocking `flock` (a concurrent invocation is refused immediately, not queued):

```text
acquire lock -> resolve target -> record current release
  -> fetch/verify (git status --porcelain must be empty; fails closed on a dirty checkout)
  -> preflight (bun run deploy:preflight --live --production)
  -> pre-migration backup (docker compose --profile backup run --rm backup)
  -> build (source target) or pull+optional cosign verify (image target)
  -> rename adopted migrations in the ledger (bun run db:adopted-migrations:rename, same service and identity;
     changes nothing on a fresh or already renamed ledger, skipped for an image without the command)
  -> migrate (docker compose --profile migrate run --rm migrate — the privileged setup identity)
  -> verify the runtime role is rolsuper=false AND rolbypassrls=false
  -> activate (docker compose up -d cms storefront)
  -> health (tools/deploy/healthcheck-production.sh)
  -> smoke (GET /api/v1/health, GET /healthz)
  -> append-only audit record (timestamp, target, previous release, operator, per-step result)
  -> success
```

A target already deployed and healthy is a no-op success. On a failure after activation, the script rolls the runtime back to the previous recorded release automatically ONLY when no migration was applied during that same attempt — decided by reading `apps/cms`'s migration ledger (`awcms_schema_migrations`) before and after the migrate step, where an unreadable count counts as "applied" (`tools/deploy/rollback-production.sh [<previous-release>]`, also runnable by hand); when a migration did run, it stops and prints the path to "A known gap" and the backup-assurance runbook below instead of guessing that a code rollback is safe against a schema that may have changed. Every line this tooling prints — and the append-only audit log at `${DEPLOY_STATE_DIR:-/var/lib/awcms-one-deploy}/audit.jsonl` — is redacted through `packages/gerbang/lib/redact.mjs` (via `tools/deploy/redact-log.mjs`) before it reaches a terminal or disk, the same discipline issue #205 established for `apps/cms`'s own preflight. `tests/deploy-production.test.mjs` is a hermetic scenario suite over every failure path named above — docker/git/curl/ssh/cosign are all stubs on `PATH` (also bindable via `DOCKER=`/`GIT=`/`CURL=`/`SSH=`/`COSIGN=`, which every script reads instead of a hardcoded command); no test ever touches a real container, git remote, or network endpoint.

Every environment variable these scripts read (`DEPLOY_STATE_DIR`, `DEPLOY_SKIP_BACKUP`, `DEPLOY_COSIGN_VERIFY_COMMAND`, the command overrides, the smoke-check URLs, `DEPLOY_REMOTE_SCRIPT_PATH`) is documented in root `.env.example`'s "Server-side production deployment" section.

**First-time host setup** (once, before the first deploy):

1. Create a dedicated `deploy` system user rather than deploying as root or a shared developer account; give it membership in the `docker` group (or equivalent least-privilege Docker/Coolify access) and nothing wider.
2. Generate a key-based SSH credential for that user. Optionally restrict `~deploy/.ssh/authorized_keys` with a forced command, so a key that leaks can only ever run this repository's own deploy entrypoint:
   ```
   command="/home/deploy/awcms-one/tools/deploy/deploy-production.sh $SSH_ORIGINAL_COMMAND",no-port-forwarding,no-X11-forwarding,no-agent-forwarding ssh-ed25519 AAAA... operator@laptop
   ```
3. `mkdir -p /var/lib/awcms-one-deploy && chmod 700 /var/lib/awcms-one-deploy` (or point `DEPLOY_STATE_DIR` elsewhere) — the lock, audit log, and current-release state live here.
4. Create `.secrets/` (already `.gitignore`d) with the BuildKit/backup secret files "Secrets" and "Backup assurance" above describe, with restrictive permissions (`chmod 600`).
5. Provision PostgreSQL — either the `postgres` service in `compose.production.yaml`, or a managed instance with the same three roles created by hand (see that file's own comment).
6. Run the FIRST deploy against a genuinely fresh database with `DEPLOY_SKIP_BACKUP=true` (nothing yet to back up), e.g. `DEPLOY_SKIP_BACKUP=true tools/deploy/deploy-production.sh v1.0.0` — every subsequent deploy runs with the default (backup enforced).
7. Install `apps/cms/ops/awcms-jobs.crontab` on the host, with `AWCMS_RUN_JOB` pointed at `ops/run-job-compose.sh` (see "Scheduled jobs" above) — the deploy script does not install this for you.
8. **Register the storefront's real origin** in `awcms_tenant_domains` — the anonymous storefront API resolves its tenant from the calling browser's `Origin` header (see "The seeded tenant's storefront origins must be registered" above); a deployment that skips this step gets a working build and a checkout that never resolves a tenant.

**An ordinary deploy**, once the host is set up: `tools/deploy/deploy-production.sh v1.4.0` (or the equivalent GHCR digest). **A rollback**: `tools/deploy/rollback-production.sh` with no argument rolls back to whatever `deploy-production.sh` last recorded as the previous release; pass an explicit release to roll back to something else.

**DB recovery when a rollback is not schema-compatible** — this is the one path `deploy-production.sh`/`rollback-production.sh` deliberately refuse to automate, because guessing wrong here can corrupt data. When a deploy attempt ran a migration and then failed (health/activation failure), the script's own audit line names the target and the pre-migration backup that step already took: restore that backup with the manual, confirmed `restore-postgres.sh --target=<db> --yes` command "Restore drills default to isolated/disposable" below documents, into a scratch/staging database first to confirm it, then follow your organization's own change-management process to decide whether to restore into the real production database or to forward-fix with a new migration instead (`apps/cms/scripts/db-migrate.ts`'s own rule: never hand-edit an applied migration).

**Coolify** — if Coolify is the chosen orchestrator instead of (or alongside) bare `docker compose`, disable its GitHub-push-to-production auto-deploy webhook for this path; Coolify's own API token/credentials live only on the deployment host, never in a GitHub Actions secret. A script that calls the Coolify API does so with an explicit, already-resolved release identity, and still runs this repository's own `healthcheck-production.sh`/smoke checks itself afterward rather than trusting Coolify's own "deployment succeeded" signal as the final word.

### Health/readiness and rollback mechanics

`cms` exposes `GET /api/v1/health` (liveness — answers 200 even with the database unreachable, by design; see `apps/cms/Dockerfile.production`'s own comment on why a probe that restarts containers must not depend on the database) and `GET /api/v1/database/pool/health` (the real dependency-health question, read by `apps/cms/ops/synthetic-check.sh` rather than a container orchestrator). `storefront` exposes `GET /healthz`, reporting the build id `apps/storefront/scripts/write-build-id.mjs` wrote at build time. Every image is tagged by the commit/release it was built from; a rollback is redeploying the previous tag/digest, never editing a running container. Migrations are forward-only with immutable checksums (`apps/cms/scripts/db-migrate.ts`'s `validateAppliedChecksums` refuses to re-apply an already-applied migration whose file content changed) — a bad migration is corrected by a NEW migration, never a hand-edit of an applied one.

**Backup/restore:** see "Backup assurance" immediately below — the encrypted, authenticated, off-site-copied, drill-tested path this repository's own production topology now uses, reusing upstream `apps/cms/deploy/backup/*.sh` through `compose.production.yaml`'s own `backup`/`restore-drill`/`offsite-copy` services — the SAME `backup` step `deploy-production.sh` runs automatically before every migration. (`apps/cms/ops/backup-awcms.sh`/`restore-drill-awcms.sh` are a different, older, host-specific pair of scripts upstream still carries for a different deployment's own cron — not what this repository's own production topology installs; do not confuse the two.)

## DNS records from a manifest (issue #537)

The DNS records of a deployment's domains (the application origin, the storefront origin, mail records) can be declared in a checked-in file and compared with what the DNS provider holds, instead of being created by hand in a dashboard. `tools/dns-manifest.ts` does this for one provider, Cloudflare, behind a small provider interface (`tools/dns-manifest/provider.ts`); the tool is optional and no other flow depends on it.

**What has and has not been exercised.** The tool is tested against an in-memory provider and an in-memory stand-in for Cloudflare's HTTP API (`tests/dns-manifest-diff.test.mjs`, `tests/dns-manifest-cli.test.mjs`). It has **not** been run against the real Cloudflare API from this repository, which holds no DNS credential and no real zone. Run `dns:plan` and read its output before the first `dns:apply` on a real zone.

### The manifest

`tools/dns-manifest/manifest.example.json` shows the format with reserved example domains (RFC 2606) and documentation addresses only. A deployment copies it to a path of its own, replaces every value and commits the copy; this template never carries a real zone name.

| Field | Meaning |
| ----- | ------- |
| `version` | Always `1`. |
| `provider` | `cloudflare`. |
| `zones[].name` | The zone's domain name. |
| `zones[].zoneId` | Optional. The provider's zone identifier. With it the tool needs no zone lookup, and the token needs no permission beyond editing DNS. |
| `records[].type` | `A`, `AAAA`, `CNAME`, `MX` or `TXT`. Any other type is refused. |
| `records[].name` | `@` for the zone apex, a label relative to the zone (`www`), or a full name inside the zone. A name that does not end in the zone is relative to it. |
| `records[].content` | The address, target host or text. |
| `records[].ttl` | `"auto"` (the default) or seconds from 60 to 86400. A proxied record must use `"auto"`. |
| `records[].proxied` | `true` or `false` (the default). Only `A`, `AAAA` and `CNAME`. |
| `records[].priority` | Required on `MX`, refused elsewhere. |
| `records[].comment` | Optional single-line note. With the managed marker in front it must fit in 100 characters. |

A manifest with an unknown field, a duplicate record or a CNAME that shares its name is refused before anything is read from the provider, and every problem is listed, not only the first.

### The commands

```
export DNS_MANIFEST_API_TOKEN=...                               # never commit it
bun run dns:plan  -- --manifest <file>                          # print the diff, change nothing
bun run dns:check -- --manifest <file>                          # the same, exit 1 on drift
bun run dns:apply -- --manifest <file>                          # create and update, after confirmation
bun run dns:apply -- --manifest <file> --allow-delete           # ...and delete
```

- **`dns:plan`** reads the zone and prints one line per record: `+ create`, `~ update` (with the fields that differ), `- delete`, `= unchanged`, `! conflict`. It sends only read requests.
- **`dns:check`** is `plan --check`: exit code 1 when anything is to be created, updated or deleted or is in conflict, 0 when the zone matches. Suitable for a scheduled drift check on a trusted host.
- **`dns:apply`** prints the same plan, then asks the operator to type `apply`. Without a terminal it refuses unless `--yes` is passed. **Deleting is a separate opt-in:** without `--allow-delete` the deletions of the plan are reported as withheld and nothing is deleted, whatever the confirmation was. Changes are made one at a time, deletions first; the first failed request stops the run, and running it again is safe, because every run starts from a fresh read and a zone that already matches produces no request other than reads.

| Exit code | Meaning |
| --------- | ------- |
| 0 | `plan`: printed (with `--check`: no drift). `apply`: every permitted change was made and no record is in conflict. |
| 1 | `plan --check`: drift. `apply`: a request failed, or a record is in conflict. |
| 2 | The command did not run: bad arguments, an invalid manifest, no token, no confirmation. |

### Which records the tool owns

A record the tool created carries `managed-by:dns-manifest` at the **start** of its provider-side comment, followed by the manifest's own `comment`. That prefix is the only claim of ownership:

- A record whose comment does not start with it is **unmanaged**. It is never updated and never deleted, including under `--allow-delete` and including when the manifest lists a record with the same type, name and content.
- The tool never adopts a record. A manifest record that an unmanaged record stands in the way of (the same type, name and content, or a CNAME meeting another record at its name) is reported as a **conflict**: it counts as drift and is not written. To hand an existing record over, add the marker to its comment in the provider's dashboard, then run `dns:plan` again; to keep it out, remove it from the manifest.
- Removing the marker from a record's comment in the dashboard takes it out of the tool's hands again.

### The token

`DNS_MANIFEST_API_TOKEN` is read from the environment (see the root `.env.example`). **Unset or empty, the tool refuses to run**, for `plan` as well as `apply`. Create a Cloudflare API token restricted to the zones of the manifest with the Zone / DNS / Edit permission; that is sufficient when the manifest gives each zone's `zoneId`, and finding a zone by name additionally needs Zone / Zone / Read. The token is sent only in the `Authorization` header of requests to Cloudflare's API host (redirects are refused) and is removed from every line the command prints, including provider error messages that echo it; `tests/dns-manifest-cli.test.mjs` holds that with hostile responses.

Requests are sequential and at least 300 ms apart. A `429` is retried after the provider's `Retry-After`; a failed read is retried; a failed write is never sent a second time by the same run.

### Not covered

Registrar operations, certificates, DNS providers other than Cloudflare, and record types other than the five above. Records of other types in a zone are simply unmanaged.

## Backup assurance (issue #213)

`apps/cms/deploy/backup/*.sh` (synced in by issue #210, upstream's own tooling — see [ADR-0123](https://github.com/ahliweb/awcms/blob/main/docs/adr/0123-backup-encryption-manifest-authentication.md) and that directory's own `README.md` for what each script does and why) are used here through THIS repository's own production topology, not reimplemented. `compose.production.yaml` adds four profile-gated services — `backup`, `export-erasures`, `restore-drill`, `offsite-copy` — each a thin wrapper: a container built from `docker/backup/Dockerfile` (the SAME `postgres:18.7` the `postgres` service runs, plus `age`/`rsync`/`openssh-client` — exactly what `apps/cms/deploy/backup/README.md`'s own "Base images ship neither `age` nor a database client by default" note asks for) with `apps/cms/deploy/backup/` bind-mounted read-only at `/scripts` and the actual script invoked unmodified.

### Database identity (scope item 1)

`backup`, `export-erasures` and `restore-drill` all connect with `SETUP_DATABASE_URL` — the SAME migration-owner DSN `migrate` already uses in this file, never `awcms_app` (`cms`) or `awcms_worker` (`jobs`). The list of erasures has to cover every tenant, and its script refuses a role that row-level security filters. For the other two there are two structural reasons: `pg_dump` has to read every table, which the least-privilege runtime roles are deliberately denied (sql/019/021); and `restore-postgres.sh`'s drill mode creates and drops its own scratch database, which needs `CREATEDB`. `offsite-copy` needs no database connection at all — it only moves already-written files.

### Secrets (scope item 2)

Four new file-backed compose secrets, the SAME mechanism `storefront`'s own `awcms_api_token` already uses (mounted read-only at `/run/secrets/<name>`, never an `environment:` value, never an image layer, never `docker inspect`'s own output):

| Secret                  | Env var pointing at its host file | Holds                                                                        |
| ----------------------- | --------------------------------- | ---------------------------------------------------------------------------- |
| `backup_age_recipients` | `BACKUP_AGE_RECIPIENTS_FILE`      | `age` public recipient(s) — safe on the backup host                          |
| `backup_hmac_key`       | `BACKUP_HMAC_KEY_FILE`            | the HMAC-SHA256 key — needed on BOTH backup and restore hosts                |
| `restore_age_identity`  | `RESTORE_AGE_IDENTITY_FILE`       | the `age` PRIVATE identity — restore/drill hosts ONLY, never the backup host |
| `offsite_ssh_key`       | `OFFSITE_SSH_KEY_FILE`            | the off-site SSH private key                                                 |

Generate them exactly as `apps/cms/deploy/backup/README.md`'s own step 1 documents (`age-keygen`, `openssl rand`), on a workstation, not the backup host itself; then, e.g.:

```bash
mkdir -p .secrets
age-keygen -o .secrets/restore-age-identity.key
grep '^# public key:' .secrets/restore-age-identity.key | sed 's/# public key: //' > .secrets/backup-age-recipients.txt
openssl rand -out .secrets/backup-hmac.key 32
cp <your off-site ssh private key> .secrets/offsite-ssh-key
```

`.secrets/` is already `.gitignore`d (the same rule `AWCMS_API_TOKEN_FILE` relies on). None of these four files, nor any value derived from them, is ever printed by any script in `apps/cms/deploy/backup/` — see that directory's own README "Secrets — what goes where, and what never appears in a log" table.

### Where artifacts live, and off-site copy (scope items 3-4)

Encrypted artifacts, sidecars, manifests, and the restore-drill evidence log live in the named volume `awcms-one-production-backups`, mounted at `/backup` in all four services. `offsite-copy` needs `OFFSITE_SSH_TARGET` (`user@host:/absolute/path`) and reads the SAME artifact-selection algorithm `restore-drill.sh` already uses (via `docker/backup/select-and-offsite-copy.sh`, this repository's own small glue script — not a fork of `offsite-copy.sh` itself, which it calls unmodified) to pick the newest eligible backup plus its sidecars, and the newest list of executed erasures with its own. A transfer that fails after `offsite-copy.sh`'s own retries exits non-zero and never deletes the local copy — a local-only backup is never reported as a successful off-site copy (`offsite-copy.sh`'s own header; verified in this issue's own validation run by stopping the off-site target mid-schedule).

### Retention/rotation (scope item 5)

Local retention is `BACKUP_RETENTION_DAYS` (default 14, `0` disables), read by `backup-postgres.sh` itself. Off-site retention is whatever policy the destination in `OFFSITE_SSH_TARGET` applies — `offsite-copy.sh` only copies, never prunes the destination (its own header). **The destination has to delete the lists of erasures after 400 days,** because they hold record ids. Both are operator-owned host/destination policy, not something this repository's tooling manages.

### Scheduled invocation (scope item 6)

`ops/run-backup-compose.sh <backup|export-erasures|restore-drill|offsite-copy>` is the `ops/run-job-compose.sh` shape (issue #150) applied to these four profiles — `docker compose -f compose.production.yaml --profile <task> run --rm <task>`. `ops/awcms-one-backup.crontab` is the install-by-hand manifest (same convention as `apps/cms/deploy/cron/awcms.crontab`): the list of executed erasures hourly, backup nightly, off-site copy right after, restore drill weekly. A restore brings back what was erased after the backup; the list says what to erase again, and the drill fails when the newest list is older than three hours (`apps/cms/deploy/backup/README.md`).

### Observability (scope item 7)

Every script prints exactly what it did to stdout/stderr — nothing is swallowed — so a host crontab redirecting to a log file (as `ops/awcms-one-backup.crontab` does) makes success/failure visible in the log, and a non-zero exit from `ops/run-backup-compose.sh` is what a cron mailer or external log-shipping/alerting setup keys off. `restore-drill.sh` additionally appends one JSON line per run to `${BACKUP_DIR}/restore-drill-evidence.jsonl` — timestamp, artifact name, pass/fail, measured RTO/RPO, no secrets or database contents — safe to ship to log aggregation or attach to a change-management ticket.

### Restore drills default to isolated/disposable, structurally (scope item 8, safety requirement)

`restore-drill` has a hard-coded `command: ["bash", "/scripts/restore-drill.sh"]` in `compose.production.yaml` — never `restore-postgres.sh` directly, and never with `--target`. `restore-drill.sh` itself has no `--target` code path anywhere in it (its own header states this), and `restore-postgres.sh`'s own drill mode (no `--target` given) creates its OWN scratch database (`RESTORE_SCRATCH_DB`, default `awcms_restore_drill`), refuses if that name equals the connected database, restores into it, verifies it, and drops it — the connected/production database is never mutated. There is no environment variable, compose profile, or cron argument that turns this service destructive; a real disaster-recovery restore is deliberately NOT a compose service — it is the manual, confirmed `docker run ... restore-postgres.sh <dump> --target=<db> --yes` step below, one step further from an accidental `docker compose up` or copy-pasted cron line than a service definition would be:

```bash
docker run --rm --network container:<the postgres container> \
  -v awcms-one-production-backups:/backup \
  -v ./apps/cms/deploy/backup:/scripts:ro \
  -e DATABASE_URL="<owner/setup DSN>" \
  -e RESTORE_AGE_IDENTITY_FILE=/secrets/restore-age-identity.key \
  -e BACKUP_HMAC_KEY_FILE=/secrets/backup-hmac.key \
  postgres:18.7 \
  bash /scripts/restore-postgres.sh /backup/<artifact>.dump.age --target=<db> --yes
```

### RTO/RPO evidence (scope item 9)

`restore-drill.sh` measures both directly, with no production data ever leaving the drill: `restoreRtoSeconds` is the real wall-clock verify→decrypt→restore→check duration; `restoreRpoSeconds` is the age of the backup it drilled, at drill time. Validating this issue against a disposable PostgreSQL with synthetic data (one fictional tenant row, no real customer/business data), a full drill measured **RTO 2-3 seconds, RPO 1-615 seconds** depending on how long since the last synthetic backup — evidence of the mechanism, not a production SLA; a real deployment's own numbers depend on database size and its own `backup`/`restore-drill` cron cadence.

### Booking adapter restore drill (issue #396, [ADR-0045](adr/0045-booking-commerce-adapter.md))

`restore-postgres.sh` answers "did the schema and the row counts come back". It cannot answer the question the booking-commerce adapter adds: **do an order and its reservation still point at each other exactly once, and do the adapter's guarantees still exist?** Foreign keys cannot see it (Booking holds the reverse reference as the opaque `external_ref_type = 'commerce_order'` / `external_ref` pair), a single dropped index or a lost `FORCE ROW LEVEL SECURITY` leaves every row readable, and the upstream drill only asserts that SOME table has FORCE RLS. `bun run commerce:booking:reconcile` (`apps/cms/scripts/commerce-booking-reconcile.ts`) is the adapter half of the drill. It is **read-only** (every tenant pass runs in a `READ ONLY` transaction, so even a role that could write cannot), it repairs nothing, and it writes at most one JSON line of evidence.

**What it checks**, and what makes a drill fail (exit code 1):

| Class       | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Fails the drill                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `structure` | Once per database: the six adapter tables exist with RLS enabled **and forced**, their `_tenant_isolation` policy and `_guard` trigger (enabled), and the unique indexes the invariants stand on (Booking's `awcms_booking_reservations_external_ref_key`, the reservation-link active keys and client key, the offering-link active keys, the refund decision's link and source keys)                                                                        | yes                                                                                                                                                                                 |
| `reference` | Control C-38, per tenant: every active link's reservation names the link's order back (`back_reference_missing`, `back_reference_mismatch`), no active link sits on a rescheduled reservation (`link_on_rescheduled_reservation`), no LIVE reservation names an order without an active link (`orphan_back_reference`, also reporting whether the order exists), and no order is named by two live reservations or active links (`order_multiple_references`) | yes                                                                                                                                                                                 |
| `ledger`    | Control C-09, per tenant: a link whose order has settled its release threshold but whose reservation is `held`/`expired`/`cancelled`, or whose reservation is confirmed or beyond with less than the threshold settled (the same statement as `GET /api/v1/commerce/booking/reconciliation`)                                                                                                                                                                  | only when no attention flag is open on the link; one that already has an open flag was in the operator queue before the backup, so it is reported as `acknowledged` and never fails |
| `decision`  | Booking refund decisions versus refund legs, per tenant: a decision belongs to its link's order (`decision_order_mismatch`), its return to that order (`decision_return_order_mismatch`), the live legs of its return never add up to more than the decision (`legs_exceed_decision`), and a `completed` return has settled at least the decision (`legs_short_of_decision`)                                                                                  | yes                                                                                                                                                                                 |
| extension   | `BOOKING_RESTORE_EXTENSION_CHECKS` in `apps/cms/src/modules/commerce/application/booking-restore-reconciliation.ts` is **empty**. The cancellation issue ([#381](https://github.com/ahliweb/awcms-one/issues/381)) writes the first refund decisions and registers any further check that depends on what it adds (for example a decision's return total against the planner's tax split) there; none is invented ahead of the code that writes the rows      | yes, once registered                                                                                                                                                                |

A decision that has money to refund and no return yet is a normal in-flight state: it is counted (`decisionsAwaitingLegs`) and never fails. Until the cancellation issue lands no decision row exists, so the `decision` class returns nothing on today's data; that is the check being in place, not being skipped.

**Running it** between the restore and the drop. `restore-drill.sh` (and so the `restore-drill` compose service) restores into a scratch database and **drops it before anyone can query it**, and this repository does not edit that upstream script. So the adapter half is a manual step, run after the weekly drill or after any real restore, using only the non-destructive `--keep` flag of `restore-postgres.sh` (never `--target`):

```bash
# 1. Restore into a scratch database and keep it (the same docker run as the real-restore step above,
#    WITHOUT --target/--yes, WITH --keep, and a scratch name that is not the live database).
docker run --rm --network container:<the postgres container> \
  -v awcms-one-production-backups:/backup \
  -v ./apps/cms/deploy/backup:/scripts:ro \
  -e DATABASE_URL="<owner/setup DSN>" -e RESTORE_SCRATCH_DB=awcms_restore_drill \
  -e RESTORE_AGE_IDENTITY_FILE=/secrets/restore-age-identity.key \
  -e BACKUP_HMAC_KEY_FILE=/secrets/backup-hmac.key \
  postgres:18.7 \
  bash /scripts/restore-postgres.sh /backup/<artifact>.dump.age --keep

# 2. Run the adapter half against that database as the owner role (the `migrate` service is the jobs image with
#    the owner DSN). --require-links makes a database with no reservation link fail as `empty`, because a
#    drill that checked zero rows proves nothing; leave it off for a tenant that never enabled `booking`.
SETUP_DATABASE_URL="postgres://<owner>:<password>@postgres:5432/awcms_restore_drill" \
docker compose -f compose.production.yaml --profile migrate run --rm \
  -v awcms-one-production-backups:/backup \
  -e DATABASE_URL="postgres://<owner>:<password>@postgres:5432/awcms_restore_drill" \
  migrate bun run commerce:booking:reconcile --require-links \
  --evidence-log /backup/restore-drill-evidence.jsonl

# 3. Drop the scratch database (restore-postgres.sh left it for you).
docker compose -f compose.production.yaml exec postgres \
  psql -U <owner> -d postgres -c 'DROP DATABASE awcms_restore_drill WITH (FORCE)'
```

**`SETUP_DATABASE_URL` must be set even though `-e DATABASE_URL` overrides it** (Issue #448, found in the #440 review). The `migrate` service declares `DATABASE_URL: ${SETUP_DATABASE_URL:?...}`, and Compose resolves that required variable when it reads `compose.production.yaml`, before `-e` is applied at run time. Without `SETUP_DATABASE_URL` in the environment the command stops with "SETUP_DATABASE_URL (the migration-owner DSN) is required to run migrate" and never reaches the container. Export it (a `.env` next to the compose file works too) or prefix the command as above, pointing it at the same scratch DSN you pass to `-e DATABASE_URL`, so a stale production owner DSN in your shell cannot be what the run uses by accident. The `-e` stays in the command so the intent is explicit in the log.

Use the owner DSN or `awcms_app`; **not** `awcms_worker` (the `jobs` service), which Booking deliberately gives no read of its reservations. `--tenant <uuid>` limits the run to one tenant, `--json` prints the full report with the ids (the text summary prints counts and kinds only) and `--evidence-log <path>` appends one JSON line (`startedAt`, `status`, `detail`, `durationMs`, counts and drift kinds; no identifier, amount or name) to the same `restore-drill-evidence.jsonl` the upstream drill writes, so one file carries both halves. If the image's user cannot write to the backups volume, give `--evidence-log` a path it can, or paste the text output into the change ticket. A run that cannot connect or query throws and exits non-zero as well; it never reports a pass it did not earn.

**Reading the result.** A restore is a point-in-time image, so a database that was consistent when `pg_dump` took its snapshot is consistent after `pg_restore`: any `structure`, `reference` or `decision` finding is a defect of the backup or the restore, or one that was already live in the source. Before concluding the restore broke something, run the same command against the live database and compare: a finding present in both predates the backup. **Nothing is auto-repaired**; an operator decides (the C-09 attention flag is the work queue, this is its audit). After a real restore (`--target=<db>`), run it against the restored database **before** pointing traffic at it.

Example drill log, from a synthetic database with two bookings (PostgreSQL 16.15, not the 18.6 production image; evidence of the mechanism, not a production figure). The first line is a backup taken while consistent, the second the same database after a reservation lost its reference to its order:

```text
{"startedAt":"2026-10-19T01:47:35.923Z","check":"commerce:booking:reconcile","status":"pass","outcome":"pass","detail":"booking adapter reconciliation found zero drift","durationMs":72,"tenantsChecked":1,"counts":{"offeringLinks":1,"reservationLinks":2,"activeReservationLinks":2,"openAttention":0,"refundDecisions":0,"decisionsAwaitingLegs":0},"drift":{},"acknowledgedLedger":0,"truncated":false}
{"startedAt":"2026-10-19T01:47:43.700Z","check":"commerce:booking:reconcile","status":"fail","outcome":"drift","detail":"booking adapter reconciliation found 1 drifted item(s)","durationMs":70,"tenantsChecked":1,"counts":{"offeringLinks":1,"reservationLinks":2,"activeReservationLinks":2,"openAttention":0,"refundDecisions":0,"decisionsAwaitingLegs":0},"drift":{"reference:back_reference_missing":1},"acknowledgedLedger":0,"truncated":false}
```

`apps/cms/tests/integration/commerce-booking-restore-drill.integration.test.ts` produces each kind of drift against a real migrated database and pins that the query finds exactly it, under RLS, with the runtime role.

### How this relates to the current production topology (scope item 10)

`backup`/`restore-drill`/`offsite-copy` are additive services in the SAME `compose.production.yaml` this document's "Production runbook" already describes — no change to `postgres`/`migrate`/`cms`/`jobs`/`storefront`, and no new host-accessible database port (the safety rule above: production stays reachable only from the compose project's own network; `backup`/`restore-drill` join that same network the way `migrate` already does).

### Failure paths verified

Exercised directly against a disposable PostgreSQL (`bun run db:up`) with synthetic data, using both the raw scripts and the actual `compose.production.yaml` services/image:

- **Wrong/missing encryption key material** — `restore-postgres.sh` refuses before touching any database when `RESTORE_AGE_IDENTITY_FILE` is unset, or when `BACKUP_HMAC_KEY_FILE` points at the wrong key (HMAC mismatch).
- **Tampered manifest** — a single field edited in the manifest JSON is caught by the HMAC check before decryption is attempted.
- **Corrupted backup** — a single flipped byte in the ciphertext is caught by the manifest's `artifact_sha256` check before decryption is attempted.
- **Unavailable off-site destination** — `offsite-copy.sh` retries, then exits non-zero, and the local copy is untouched; nothing reports a local-only backup as off-site.
- **Unsafe/non-isolated restore target** — `restore-postgres.sh --target=<db>` refuses when `<db>` equals the database named in the connection DSN, before any mutation; `restore-drill`'s own compose service cannot reach this code path at all (see above).

### Not exercised

A wrong/malformed `age` recipients file at BACKUP time (as opposed to wrong identity at RESTORE time) was observed once, incidentally, during this issue's own validation (a synthetic non-bech32 recipients file made `backup-postgres.sh` fail closed with the plaintext dump left in place and no `.age` artifact written) but was not driven as a deliberate, repeatable test case the way the five paths above were. A genuinely unreachable off-site SSH host (DNS failure, not just connection-refused) and a `restore-postgres.sh --target` confirmation prompt under a real TTY were not separately exercised — the underlying code paths are the same ones `apps/cms`'s own upstream test suite for these scripts already covers.

### What remains not built (ADR-0019 D7, narrowed by ADR-0020)

`apps/cms`'s own `runtime`/`jobs` images are, as of issue #187, published by `bun run release:images -- --publish` (`tools/release/images.ts`, since issue #225/ADR-0023; formerly `.github/workflows/images.yml`) — see "Published images" above; that part of ADR-0019 D7's own list is now closed. What remains, deliberately: a CI pipeline that publishes `apps/storefront`'s per-profile images to a registry — [ADR-0020](adr/0020-publish-only-the-cms-images-to-ghcr-with-sbom-and-provenance.md) D2 rejects this outright, not merely postpones it (the build-time content-fetch and the BuildKit-secret owner token — see "Published images" above — make a published storefront image a production-credential and staleness risk, not only an unbuilt convenience). A reverse-proxy/TLS-termination configuration beyond the example above — an operator's own ingress terminates TLS. A Xendit payment adapter and courier tracking (both named as explicit ADR-0017 follow-ups). A production PostgreSQL this repository itself operates — `compose.production.yaml`'s `postgres` service is provided for a self-hosted deployment; a managed instance is documented as an alternative, not shipped.
