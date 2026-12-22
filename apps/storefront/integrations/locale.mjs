/**
 * The build-locale integration (issue #634, ADR-0064 D2). Points the alias
 * `@i18n/catalog` at the catalogue of `SITE_LOCALE`, so only that language is
 * in the module graph - the technique `integrations/profil.mjs` uses for
 * `@profil/beranda`. `tsconfig.json` maps the alias to the `id` catalogue for
 * `astro check` and for `bun test`.
 */
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { SITE_LOCALE } from "../src/config/locale";

export const CATALOG_ALIAS = "@i18n/catalog";

/** The alias of `locale`, mapped to a project-root-relative file. */
export function localeAliases(locale) {
  return { [CATALOG_ALIAS]: `src/i18n/${locale}/index.ts` };
}

/**
 * @returns {import("astro").AstroIntegration}
 */
export default function localeIntegration() {
  return {
    name: "awcms-one:locale",
    hooks: {
      "astro:config:setup": ({ config, updateConfig, logger }) => {
        const root = fileURLToPath(config.root);
        updateConfig({
          vite: {
            resolve: {
              alias: Object.fromEntries(
                Object.entries(localeAliases(SITE_LOCALE)).map(([alias, path]) => [alias, join(root, path)])
              )
            }
          }
        });
        logger.info(`SITE_LOCALE=${SITE_LOCALE}`);
      }
    }
  };
}
