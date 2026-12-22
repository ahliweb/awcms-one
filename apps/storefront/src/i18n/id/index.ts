/**
 * The Indonesian catalogue: the default, and the shape every locale satisfies
 * (ADR-0064 D2). Import the ACTIVE catalogue as `@i18n/catalog`, never this
 * path (`integrations/locale.mjs`).
 */
import type { SiteLocale } from "../../config/locale";
import { push } from "./push";

export const locale: SiteLocale = "id";

/** `html` for `<html lang>`, `intl` for `Intl`, `og` for `og:locale`. */
export const tags: { html: string; intl: string; og: string } = { html: "id", intl: "id-ID", og: "id_ID" };

/**
 * The language of the shared header, footer and accessibility panel. They are
 * still Indonesian in every build; this changes when those strings move into
 * the catalogue (ADR-0064 D3).
 */
export const shellLang: string = "id";

export { push };
