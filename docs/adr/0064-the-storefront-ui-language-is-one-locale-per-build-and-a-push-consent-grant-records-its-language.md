🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.id.md)

# ADR-0064 — The storefront's UI language is one locale per build, and a customer-push consent grant records the language it was shown in

- **Status:** Accepted
- **Date:** 22 December 2026
- **Decision maker:** ahliweb. The owner chose D1 (one language per build), D6 (a language column with a version per language) and D9 (a notification is written in the language of the grant) through the standard choice dialog on 22 December 2026; the three choices are recorded on issue #634. D2 to D5, D7 and D8 are the design that follows from the first two.
- **Related:** issue [#634](https://github.com/ahliweb/awcms-one/issues/634) (this decision and its first implementation); [ADR-0002](0002-static-output-with-build-time-fetch-for-the-storefront.md) and [ADR-0050](0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md) (the storefront stays static); [ADR-0018](0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (`SITE_PROFILE`, the build-time mechanism this ADR copies); [ADR-0048](0048-customer-web-push-identity-subscription-and-cross-origin-contract.md) (customer Web Push: the versioned consent text, Q8 and D8; D9 amends step 7 of its section 5.4); [ADR-0055](0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.md) (the shopper's data export); [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (this repository is a template)

## Context

`apps/storefront` is Indonesian only, by design. `BaseLayout.astro` writes `<html lang="id">` and `og:locale` `id_ID` as literals, a dozen files pass `"id-ID"` to `Intl`, and the UI text sits inline in pages, components and scripts. A heuristic scan on 22 December 2026 found roughly 700 Indonesian UI strings in about 100 source files; that figure is an estimate, not a count.

Two things now need more than one language:

- **A derived application in a non-Indonesian market** cannot use the template without rewriting text in place, file by file, and every later template update then conflicts with those edits.
- **The customer-push consent text.** ADR-0048 Q8 promised the wording "Indonesian first, then English". Issue #431 shipped the Indonesian text and left the English one open, because an English paragraph on one page of an Indonesian site would be the only one of its kind and would drift.

The consent record is part of the problem. `awcms_commerce_push_preferences.consent_text_version` stores which wording a shopper agreed to, the server accepts exactly one version, and a grant under an older version stops being valid. Nothing stores the language, because only one existed.

One thing already existed: the text of a notification itself has an English and an Indonesian form on the server (`CUSTOMER_PUSH_TEXT_CATALOGUE`). It was chosen from the tenant's default locale, which D9 changes.

## Decision

### D1 — One UI locale per build

`SITE_LOCALE` selects the storefront's UI language at build time. Its values are `id` (the default) and `en`. `apps/storefront/src/config/locale.ts` reads it the way `apps/storefront/src/config/profil.ts` reads `SITE_PROFILE`, and an unknown value fails the build. It is not a `PUBLIC_` variable and no browser code reads it.

A build has one language. There is no `/en/` tree, no language picker, no `hreflang` and no second sitemap. An operator who wants two languages runs two builds on two origins; this ADR does not link them.

### D2 — A typed catalogue, resolved by a build-time alias

UI text moves into `apps/storefront/src/i18n/<locale>/`, one module per surface. The `id` catalogue is the source: its shape is the type every other locale must satisfy, and its values are the strings as they are today.

Code imports the active catalogue through the alias `@i18n/catalog`, which an Astro integration points at the active locale's directory. This is the technique `@profil/beranda` already uses, for the same reason: only one language is in the module graph, so no page and no script ships text it does not show. A client script gets its strings and its `Intl` locale tag from the catalogue, never from the environment.

`astro check` types the alias against the `id` catalogue. A test holds every locale to the same keys as `id`, with no empty value.

### D3 — Language attributes stay true while coverage is partial

Text moves into the catalogue one surface at a time, so an `en` build is a mixed-language site until every surface has moved. The language attributes say what is actually on the page:

- A page declares itself translated when all of its own UI text comes from the catalogue. `BaseLayout` writes `<html lang>` and `og:locale` from the site locale for a translated page, and `id` for every other page.
- A region whose language differs from its page carries its own `lang`. Today that is the shared header, footer and accessibility panel on a translated page of an `en` build, which are still Indonesian.
- In a default build nothing differs, so no attribute is added.

Text that comes from the CMS (a store name, a product, a page body) is the operator's content. The template does not translate it, and an operator who builds with `SITE_LOCALE=en` is expected to keep that content in English.

### D4 — The first translated surface is the customer notification settings

The page `/akun/notifikasi`, its script, the push flows it calls and the fallback text of the push worker move into the catalogue and gain an English form. Every other surface stays Indonesian in every build, and [`docs/status.md`](../status.md) says so.

### D5 — Formats

A translated surface of an `en` build formats dates and numbers with `en-ID`: English words with Indonesia's regional conventions. The currency stays Rupiah, because the commerce module prices in one currency, so a price reads the same in both builds of one store. The build locale never changes a time zone: each surface keeps the one it uses in an `id` build, which for the times in the device list is the shopper's own.

### D6 — A grant records its language, and each language has its own version

- **Storage.** Migration `1071` adds `consent_text_locale` to `awcms_commerce_push_preferences`: `text NOT NULL DEFAULT 'id'`, with a CHECK that allows `id` and `en`. The default is a true statement about every existing row and about any caller that names no language, because only the Indonesian text existed before this column.
- **Versions.** Each language has its own current version: Indonesian stays `draft-2026-10`, unchanged to the byte, and English is `draft-2026-12`. A correction to one language therefore does not end the grants made under the other.
- **Validity.** A grant is valid when its version is the current version of its own language. Turning a purpose on again under a different language or version is a new grant, with a new time and a new audit event.
- **API, additive only.** The capability gains `consentTextVersions` (the current version of each language) and keeps `consentTextVersion` (the Indonesian one). The subscribe and preferences requests accept an optional `textLocale`; without it the language is `id`. A preference gains `consentTextLocale`, which is also written to the audit event and to the shopper's data export.
- **Refusals.** An unknown `textLocale`, or a `textVersion` that is not the current version of the stated language, is a validation error and nothing is stored.

Both texts remain drafts. Counsel's review, for each language a deployment builds, stays a production gate of the `customerPush` flag (ADR-0048 D8), in the derived product's own repository (ADR-0024).

### D7 — Old and new builds keep working together

- A storefront build made before this ADR sends no `textLocale` and reads `consentTextVersion`. A new backend treats it as Indonesian, which is what it showed.
- A new `id` build that meets a backend without `consentTextVersions` falls back to `consentTextVersion` and sends no `textLocale`.
- A new `en` build that meets such a backend has no English version to show. It does not enrol and tells the shopper that notifications are not available.
- A backend rolled back to a release before this ADR ignores the language column. It treats an English grant as not given and stops sending to it. A shopper who then turns the purpose on again, which only an Indonesian page allows, gets the Indonesian version stored beside the old `en`. After the roll-forward that pair is not valid, so sending stays off for that shopper until the row is corrected or the shopper turns the purpose on once more. The [deployment guide](../deployment.md) has the statement that corrects such rows.

### D8 — Profiles, `template:init` and CI

- `SITE_LOCALE` and `SITE_PROFILE` are independent. Any profile builds in any locale; today only `toko` has a translated surface.
- `template:init` does not write the locale. A derived repository starts in `id` and changes it by hand; the post-init checklist names it.
- The twelve `local-ci/*` legs keep building the default locale. The `en` catalogue is held by unit tests and by one build-smoke test inside the existing check legs. No required context is added.
- `apps/storefront/Dockerfile` and `compose.production.yaml` pass `SITE_LOCALE` to the build like `SITE_PROFILE`.

### D9 — A notification is written in the language of the grant

The fan-out consumer chooses the form of the notification text from `consent_text_locale` of the purpose's preference row, which it already reads to check the grant. It no longer reads the tenant's default locale. This amends step 7 of ADR-0048 section 5.4.

- A shopper is written to in the language of the consent text they agreed to. Each consent text shows an example of the lock-screen title in its own language ("Pesanan Anda ada pembaruan", "Your order has an update"), and that example is the title that arrives.
- Two builds of one store, one per language, each get their own language. A preference belongs to the account and not to a device, so a shopper who grants again on the other build is written to in the language of the latest grant on every device.
- Every grant made before migration `1071` is recorded as `id`. A tenant whose default locale is Indonesian, which is the column's default, sees no change. A tenant with another default locale sent English text to shoppers who had agreed to the Indonesian consent text; it now sends them Indonesian text.
- The text is written into the outbox row when the row is queued. A row queued before a deployment keeps the text it has.

## What was weighed

### The mechanism (D1)

Three shapes: **(a)** one locale per build (chosen); **(b)** several locales in one build, with an `/en/` tree, `hreflang` and a sitemap per language; **(c)** one build that ships every catalogue and swaps text in the browser.

- **Strengths and weaknesses.** (a) is the smallest change and leaves a bilingual operator with two unlinked sites. (b) gives one bilingual site and doubles every page. (c) needs no rebuild, and leaves the HTML Indonesian for a crawler or a reader without JavaScript.
- **Security.** (a) adds no runtime input: the locale is a build constant, and the CSP is unchanged. (b) doubles the routes whose `noindex` and robots rules must stay right. (c) has to read a stored choice before first paint, which the CSP (`script-src 'self'`, no inline script) does not allow, so the swap comes late.
- **Performance.** (a) ships one catalogue. (b) roughly doubles build time and output. (c) ships every catalogue to every visitor.
- **Maintainability.** (a) is a catalogue per locale, typed against `id`. (b) adds route duplication, `hreflang` and a sitemap per locale on top of the same catalogue. (c) adds text-swapping code for every string.
- **Scalability.** In (a) a new locale is one directory and one entry in the config. In (b) every locale multiplies the pages. In (c) every locale adds bytes for everyone.
- **Accessibility.** In (a) the language of a page is known at build time, so `lang` is correct in the HTML; partial coverage needs the per-region rule of D3. (b) is the same, per tree. (c) changes `lang` after load, so a screen reader can start in the wrong voice.
- **SEO.** (a) is one language at one origin: canonical links, sitemap and robots are unchanged. (b) is the right answer for a bilingual site, and the only one with `hreflang`. (c) is indexed in Indonesian only.
- **UI/UX.** (a) has no language picker; a visitor gets the deployment's language. (b) and (c) need one.
- **Compatibility.** (a) changes no URL (ADR-0005) and keeps the output static (ADR-0002). (b) adds URL shapes that the legacy redirects and the static server would have to learn. (c) changes no URL.
- **Operational complexity.** (a) is one more build argument; two languages mean two storefront containers. (b) is one deployment that needs CMS content in two languages, which the content model does not have. (c) adds nothing.
- **Long term.** (a) does not close the door on (b): the catalogue is what (b) would need first, and a later ADR can add the routing on top. (c) leads nowhere.

Rejected: (b) for now, because it needs bilingual CMS content that does not exist and new URL shapes, for a need no derived product has stated; (c), because it cannot be made correct for a reader without JavaScript or under this app's CSP.

### The consent record (D6)

Three shapes: **(a)** a language column and a version per language (chosen); **(b)** the language inside the version string, with no migration; **(c)** a language column and one version shared by both languages.

- **Evidence.** (a) and (c) state the language in the row, the audit event and the export. (b) leaves it implied by a naming rule, and the list of past versions must then stay in the code for as long as a row names one.
- **Re-consent.** In (a) a correction to one language ends only that language's grants. In (c) it ends everyone's. (b) behaves like (a).
- **Cost.** (a) and (c) need one additive migration and three additive API fields. (b) needs neither.
- **Compatibility.** All three keep an old storefront build working; (a) and (c) do it through the column's default.

Rejected: (b), because consent evidence should be readable from the record alone; (c), because it makes a spelling fix in one language a privacy event for readers of the other.

### The language of the notification text (D9)

Two sources: **(a)** the language of the grant (chosen); **(b)** the tenant's default locale, as before, with a documented duty for the operator to keep it equal to the locale of the build.

- **Truth of the consent text.** Under (a) the example a consent text shows is the title that arrives. Under (b) that holds only while the operator keeps two settings in step, and `awcms_tenants.default_locale` defaults to `id`, so an English build would send Indonesian notifications until someone changed the second setting.
- **Two builds of one store.** (a) serves both languages. (b) serves one language per tenant.
- **Cost.** (a) is one changed line in a consumer that already holds the row. (b) costs nothing.
- **Existing deployments.** (a) changes the language for a tenant whose default locale is not Indonesian. (b) changes nothing.

Rejected: (b), because the page a shopper agrees on would describe a text the server does not send by default.

## Implementation record: issue #634

Three slices built this ADR: the consent language in `apps/cms`, the locale mechanism and the first translated surface in `apps/storefront`, and the integration of the two. Where the work made a choice the decisions left open, found something, or stops short, it is recorded here.

**Choices the decisions left open**

- **The Indonesian catalogue defines the shape.** `apps/storefront/src/i18n/id/` holds the keys and the type, and `apps/storefront/src/i18n/en/` must satisfy it. `i18n-catalog.test.ts` compares the keys and the function parameters of every language with the Indonesian ones, so a key that exists in one language only fails a test and the type check.
- **An alias, not a runtime switch.** `apps/storefront/integrations/locale.mjs` points `@i18n/catalog` at the catalogue of the build, and `apps/storefront/tsconfig.json` maps it to `id` for the type checker. Three places import the Indonesian catalogue by path, each on purpose: `apps/storefront/src/lib/push-pelanggan.ts` takes the type of the error messages from it, the sign-out on `/akun` is not translated yet and shows the Indonesian error messages, and the route that emits the push worker needs the Indonesian literals it replaces.
- **The worker source is not edited per language.** `sw-notifikasi.js` stays one reviewed file. The route that emits it replaces its two fallback literals with the catalogue's, and the build fails unless each literal occurs exactly once.
- **`textLocale` is sent only to a backend that publishes `consentTextVersions`.** A new `id` build therefore sends an older backend exactly what the build before it sent (D7).
- **A page whose language has no version on the backend hides the opt-in and keeps the device list,** so a shopper can still remove a device.

**What the work found**

- **A withdrawal could fail on its version.** A request that only turned purposes off had its `textVersion` checked for type alone. An empty or over-long value broke the column CHECK and answered with a server error, and any other string was stored and written to the audit event. A version sent with a withdrawal must now be well formed, and a stale one is still accepted. The defect is older than this ADR.
- **The notification language did not follow the consent text.** That finding led to D9.
- **Each version is written in three places:** the storefront catalogue, the push stub and the CMS constant. Tests now hold them equal, and hold the lock-screen example of each consent text equal to the server's title in that language.
- **An import can change the order of a page's stylesheets.** Astro orders a page's stylesheet links by the position of each import inside its importer. The catalogue import was the first import of `apps/storefront/src/layouts/BaseLayout.astro`, which linked the base stylesheet after `toko.css` on 121 pages of the default build (60 of 108 in `toko`, 61 of 69 in `berita`) while every CSS file stayed byte-identical. The import now sits last, where it shifts no other import.
- **The footer note named the wrong document language.** The footer ends with the note `Bahasa Indonesia · html lang="id"`. On a translated page of an `en` build the document is `<html lang="en">`, so there the note now reads `Bahasa Indonesia · lang="id"`, the attribute the footer itself carries on that page.

**What this does not close**

- In the "enabled" view the page shows the consent text and the version of its own language, also when the stored grant was made under the other language. That needs one account used on two builds. The server record keeps the true language.
- A browser run of an `en` build is evidence recorded on the pull request, not a CI leg (D8).
- Every link on the translated page leads to a page that is still Indonesian: orders, inbox, sign-in, registration, the account page and the install guide. The links carry no language hint.
- Counsel's review of either text and physical-device UAT stay with the derived product (ADR-0048 D8, ADR-0024).

**Requirement identities**

- `CAP-634-01`: a storefront build has one UI language, chosen at build time.
- `REQ-634-01`: `SITE_LOCALE` accepts `id` and `en`, defaults to `id` and fails the build on another value (`TST-634-01`: `locale-config.test.ts`).
- `REQ-634-02`: a default build is unchanged (`TST-634-02`: `locale-build-smoke.test.ts` and the three profile legs).
- `REQ-634-03`: every language has every catalogue key, with the same parameters and no empty text (`TST-634-03`: `i18n-catalog.test.ts`).
- `REQ-634-04`: an `en` build renders `/akun/notifikasi` in English with truthful language attributes (`TST-634-04`: `locale-build-smoke.test.ts`, `push-localize-worker.test.ts`).
- `REQ-634-05`: a grant records the language and the version of the text shown, and each language has its own current version (`TST-634-05`: `commerce-customer-push.test.ts`, the three `commerce-customer-push*` integration files, `push-locale.test.ts`).
- `REQ-634-06`: old and new builds and backends keep working together (`TST-634-06`: `push-locale.test.ts`, the routes integration file).
- `REQ-634-07`: a notification is written in the language of the grant (`TST-634-07`: `commerce-customer-push-fanout.test.ts` and its integration file).
- `REQ-634-08`: a version sent with a withdrawal may be stale but not malformed (`TST-634-08`: `commerce-customer-push.test.ts`, the routes integration file).

## Consequences

- A default build is unchanged: the same routes, the same text, the same language attributes. The proof is a comparison of the built HTML before and after, with hashed asset names set aside.
- An `en` build exists and is honest about being partial: one surface in English, the rest Indonesian and marked as such.
- The rule "every user-facing string is Indonesian" changes to "a string lives in the catalogue, and its `id` form is the default". [`docs/ui-ux.md`](../ui-ux.md) and the storefront skill carry the new rule. A surface that has not moved yet keeps its inline Indonesian text.
- The push contract grows by three fields, and a schema migration is added. Both are additive.
- A notification is written in the language of the grant (D9), and the tenant's default locale no longer chooses it. A tenant whose default locale is not Indonesian now sends Indonesian text to the shoppers who agreed to the Indonesian consent text.
- Moving the remaining surfaces, translating the shared header and footer, an `en` end-to-end run in CI, the CMS admin, seed content and several languages in one build are all outside this ADR.
