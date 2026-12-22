/**
 * The storefront's UI locale (issue #634, ADR-0064 D1) - one per build.
 *
 * `SITE_LOCALE` is read once, at build time, the way `config/profil.ts` reads
 * `SITE_PROFILE`: `id` (default) or `en`. Anything else fails the BUILD with a
 * message naming the variable. It is not a `PUBLIC_` variable and no browser
 * code reads it: a browser module gets its text and its `Intl` tag from the
 * catalogue (`@i18n/catalog`, `integrations/locale.mjs`).
 */
import { readEnv } from "../lib/env";

export const SITE_LOCALES = ["id", "en"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

/** The locale a build gets when `SITE_LOCALE` is unset. */
export const DEFAULT_SITE_LOCALE: SiteLocale = "id";

/** The environment variable this module reads. */
export const SITE_LOCALE_ENV = "SITE_LOCALE";

export function isSiteLocale(value: unknown): value is SiteLocale {
  return typeof value === "string" && (SITE_LOCALES as readonly string[]).includes(value);
}

/** `undefined`/empty is the default; a known locale is itself; anything else throws. */
export function resolveSiteLocale(raw: string | undefined): SiteLocale {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_SITE_LOCALE;
  if (isSiteLocale(trimmed)) return trimmed;
  throw new Error(
    `${SITE_LOCALE_ENV}="${raw}" is not a UI locale this storefront knows. ` +
      `Use one of: ${SITE_LOCALES.join(", ")} (unset means "${DEFAULT_SITE_LOCALE}").`
  );
}

/** The locale of THIS build. */
export const SITE_LOCALE: SiteLocale = resolveSiteLocale(readEnv(SITE_LOCALE_ENV));
