/** The English catalogue (ADR-0064). Partial: one surface has moved. */
import type * as Source from "../id";
import { push } from "./push";

export const locale: typeof Source.locale = "en";

export const tags: typeof Source.tags = { html: "en", intl: "en-ID", og: "en_US" };

/**
 * The language of the shared header, footer and accessibility panel: still
 * Indonesian here too. This changes when those strings move into the catalogue
 * (ADR-0064 D3).
 */
export const shellLang: typeof Source.shellLang = "id";

export { push };
