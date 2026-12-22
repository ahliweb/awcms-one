---
bump: minor
type: structure
impact: public
---

# The storefront builds in one UI language, and a customer push consent records its language

`apps/storefront` was Indonesian only, with its text inline in about a hundred files, so a derived application in another market had to rewrite it in place and then conflicted with every template update. The English consent text that ADR-0048 promised for customer notifications also had nowhere to live. Issue #634 and [ADR-0064](../docs/adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md) add the mechanism and move one surface.

- **`SITE_LOCALE`** (`id`, the default, or `en`) selects the UI language of a build, the way `SITE_PROFILE` selects its profile. Another value fails the build. `apps/storefront/Dockerfile` and `compose.production.yaml` pass it as a build argument, and `template:init` does not write it.
- **A typed text catalogue** under `apps/storefront/src/i18n/<locale>/`, imported as `@i18n/catalog`. Only the language of the build is in a page or a script.
- **One translated surface:** the notification settings page `/akun/notifikasi`, its script, the push flows it calls and the fallback text of the push worker. Every other surface is still Indonesian in every build. On the translated page of an `en` build the shared header, footer and accessibility panel carry `lang="id"`, because they are.
- **A default build is unchanged**: same routes, same text, same language attributes.
- **Migration `sql/1071`** adds `consent_text_locale` (`id` or `en`, default `id`) to `awcms_commerce_push_preferences`. Each language has its own current consent version: Indonesian stays `draft-2026-10`, English is `draft-2026-12`. A correction to one language does not end the grants made under the other.
- **The push API grows by three fields, all additive:** `consentTextVersions` on the capability, an optional `textLocale` on the subscribe and preferences requests, and `consentTextLocale` on a preference, in the audit event and in the shopper's data export. A storefront build made before this change keeps working and is treated as Indonesian.
- **A notification is written in the language of the grant** (ADR-0064 D9), not in the tenant's default locale. Existing grants are recorded as `id`, so a tenant whose default locale is Indonesian sees no change; a tenant with another default locale now sends Indonesian text to the shoppers who agreed to the Indonesian consent text.

Both consent texts are still drafts. Counsel's review, for each language a deployment builds, stays a production gate of the `customerPush` flag in the derived product's own repository. After a rollback to a release older than this one, the older code treats a grant made under the English text as not given and stops sending to it. Grants renewed during that time need one correcting statement before the next roll-forward; it is in [`docs/deployment.md`](../docs/deployment.md), under "Rolling back past migration `1071`".
