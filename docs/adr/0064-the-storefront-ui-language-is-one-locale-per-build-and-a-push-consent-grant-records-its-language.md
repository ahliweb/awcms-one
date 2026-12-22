🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.id.md)

# ADR-0064 — The storefront's UI language is one locale per build, and a customer-push consent grant records the language it was shown in

- **Status:** Accepted
- **Date:** 22 December 2026
- **Decision maker:** ahliweb. The owner chose D1 (one language per build) and D6 (a language column with a version per language) through the standard choice dialog on 22 December 2026; both choices are recorded on issue #634. D2 to D5, D7 and D8 are the design that follows from those two choices.
- **Related:** issue [#634](https://github.com/ahliweb/awcms-one/issues/634) (this decision and its first implementation); [ADR-0002](0002-static-output-with-build-time-fetch-for-the-storefront.md) and [ADR-0050](0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md) (the storefront stays static); [ADR-0018](0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (`SITE_PROFILE`, the build-time mechanism this ADR copies); [ADR-0048](0048-customer-web-push-identity-subscription-and-cross-origin-contract.md) (customer Web Push: the versioned consent text, Q8 and D8); [ADR-0055](0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.md) (the shopper's data export); [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (this repository is a template)

## Context

`apps/storefront` is Indonesian only, by design. `BaseLayout.astro` writes `<html lang="id">` and `og:locale` `id_ID` as literals, a dozen files pass `"id-ID"` to `Intl`, and the UI text sits inline in pages, components and scripts. A heuristic scan on 22 December 2026 found roughly 700 Indonesian UI strings in about 100 source files; that figure is an estimate, not a count.

Two things now need more than one language:

- **A derived application in a non-Indonesian market** cannot use the template without rewriting text in place, file by file, and every later template update then conflicts with those edits.
- **The customer-push consent text.** ADR-0048 Q8 promised the wording "Indonesian first, then English". Issue #431 shipped the Indonesian text and left the English one open, because an English paragraph on one page of an Indonesian site would be the only one of its kind and would drift.

The consent record is part of the problem. `awcms_commerce_push_preferences.consent_text_version` stores which wording a shopper agreed to, the server accepts exactly one version, and a grant under an older version stops being valid. Nothing stores the language, because only one existed.

One thing already exists and is not changed here: the text of a notification itself has an English and an Indonesian form on the server (`CUSTOMER_PUSH_TEXT_CATALOGUE`), chosen from the tenant's default locale.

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

A translated surface of an `en` build formats dates and numbers with `en-ID`: English words with Indonesia's regional conventions. The currency stays Rupiah and the time zone stays WIB, because the commerce module prices in one currency. A price therefore reads the same in both builds of one store.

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

### D8 — Profiles, `template:init` and CI

- `SITE_LOCALE` and `SITE_PROFILE` are independent. Any profile builds in any locale; today only `toko` has a translated surface.
- `template:init` does not write the locale. A derived repository starts in `id` and changes it by hand; the post-init checklist names it.
- The twelve `local-ci/*` legs keep building the default locale. The `en` catalogue is held by unit tests and by one build-smoke test inside the existing check legs. No required context is added.
- `apps/storefront/Dockerfile` and `compose.production.yaml` pass `SITE_LOCALE` to the build like `SITE_PROFILE`.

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

## Consequences

- A default build is unchanged: the same routes, the same text, the same language attributes. The proof is a comparison of the built HTML before and after, with hashed asset names set aside.
- An `en` build exists and is honest about being partial: one surface in English, the rest Indonesian and marked as such.
- The rule "every user-facing string is Indonesian" changes to "a string lives in the catalogue, and its `id` form is the default". [`docs/ui-ux.md`](../ui-ux.md) and the storefront skill carry the new rule. A surface that has not moved yet keeps its inline Indonesian text.
- The push contract grows by three fields, and a schema migration is added. Both are additive.
- The notification text is still chosen from the tenant's default locale, not from the language of the grant. An operator sets both for a deployment. Tying the two together is not decided here.
- Moving the remaining surfaces, translating the shared header and footer, an `en` end-to-end run in CI, the CMS admin, seed content and several languages in one build are all outside this ADR.
