/**
 * Build smoke for the build locale (issue #634, ADR-0064): two REAL `astro
 * build`s of `toko` with customer push on, one in the default locale and one
 * with `SITE_LOCALE=en`.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isSiteProfile } from "../src/config/profil";
import { push as en } from "../src/i18n/en";
import { push as id } from "../src/i18n/id";
import {
  BUILD_TIMEOUT_MS,
  DIST_CLIENT,
  STOREFRONT_ROOT,
  buildProfile,
  canSpawnBun,
  listFiles,
  readDistText
} from "./profil-uji-bersama";

const WORKER_SOURCE = readFileSync(join(STOREFRONT_ROOT, "src/push/pekerja/sw-notifikasi.js"), "utf8");

/** Words that only an Indonesian sentence of this page would contain. */
const INDONESIAN_MARKERS = [
  "Anda", "Notifikasi", "notifikasi", "Perangkat", "perangkat", "Masuk", "Aktifkan", "halaman", "Pesanan",
  "belum", "tidak", "Muat", "Coba", "Kembali", "Pengaturan", "Izin", "Kotak"
];

async function buildWith(env: Record<string, string | undefined>): Promise<void> {
  const original = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  const apply = (values: Record<string, string | undefined>) => {
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
  apply(env);
  try {
    await buildProfile("toko");
  } finally {
    apply(original);
  }
}

/** The opening tags that carry a `lang` attribute. */
function languageTags(html: string): string[] {
  return [...html.matchAll(/<[a-z][^<>]*\slang="[^"]*"[^<>]*>/g)].map((match) => match[0]);
}

function openingTag(html: string, start: RegExp): string {
  const found = start.exec(html)?.[0];
  if (!found) throw new Error(`No tag matches ${start}`);
  return found;
}

const SHARED_REGIONS = [
  /<a class="skip-link"[^>]*>/,
  /<div[^>]*data-proses-status[^>]*>/,
  /<div class="utility-bar band-inverse"[^>]*>/,
  /<header class="site-header"[^>]*>/,
  /<footer class="site-footer band-inverse"[^>]*>/,
  /<div class="a11y"[^>]*>/
];

/** Text a reader or a screen reader gets from `<main>`: text nodes and `aria-label`s. */
function mainText(html: string): string {
  const main = /<main id="konten">[\s\S]*<\/main>/.exec(html)?.[0] ?? "";
  const labels = [...main.matchAll(/\saria-label="([^"]*)"/g)].map((match) => match[1]);
  return `${main.replace(/<[^>]*>/g, " ")} ${labels.join(" ")}`;
}

function scripts(): string {
  return listFiles(join(DIST_CLIENT, "_astro"))
    .filter((file) => file.endsWith(".js"))
    .map((file) => readFileSync(join(DIST_CLIENT, "_astro", file), "utf8"))
    .join("\n");
}

describe("build locale smoke", () => {
  if (!canSpawnBun()) {
    test.skip("SKIPPED - this environment cannot spawn `bun`", () => {});
    return;
  }
  if (isSiteProfile(process.env.SITE_PROFILE) && process.env.SITE_PROFILE !== "toko") {
    test.skip("SKIPPED - only toko has a translated surface", () => {});
    return;
  }

  test(
    "default locale: Indonesian attributes, nothing added to the shared regions",
    async () => {
      await buildWith({ SITE_LOCALE: undefined, PUBLIC_CUSTOMER_PUSH: "1" });
      const page = readDistText("akun/notifikasi.html");

      expect(languageTags(page)).toEqual(['<html lang="id">']);
      expect(page).toContain('property="og:locale" content="id_ID"');
      for (const region of SHARED_REGIONS) expect(openingTag(page, region)).not.toContain(" lang=");
      // The footer note states the document language, which is Indonesian here.
      expect(page).toContain('Bahasa Indonesia · html lang="id"');
      expect(readDistText("sw-notifikasi.js")).toBe(WORKER_SOURCE);
      expect(scripts()).not.toContain(en.script.enabling);
    },
    BUILD_TIMEOUT_MS
  );

  test(
    "SITE_LOCALE=en: the settings page is English, the rest stays Indonesian and says so",
    async () => {
      await buildWith({ SITE_LOCALE: "en", PUBLIC_CUSTOMER_PUSH: "1" });
      const page = readDistText("akun/notifikasi.html");

      expect(page).toContain('<html lang="en">');
      expect(page).toContain('property="og:locale" content="en_US"');
      for (const region of SHARED_REGIONS) expect(openingTag(page, region)).toContain('lang="id"');
      expect(languageTags(page)).toHaveLength(SHARED_REGIONS.length + 1);
      // The document is English, so nothing on the page may say `html lang="id"`:
      // the footer note claims Indonesian for its own region only.
      expect(page).not.toContain('html lang="id"');
      expect(page).toContain('Bahasa Indonesia · lang="id"');

      const text = mainText(page);
      expect(text).toContain(en.page.enable.heading);
      for (const word of INDONESIAN_MARKERS) {
        expect(`${word}:${new RegExp(`\\b${word}\\b`).test(text)}`).toBe(`${word}:false`);
      }

      expect(readDistText("sw-notifikasi.js")).toBe(
        WORKER_SOURCE.replace(JSON.stringify(id.workerFallback.title), JSON.stringify(en.workerFallback.title)).replace(
          JSON.stringify(id.workerFallback.body),
          JSON.stringify(en.workerFallback.body)
        )
      );

      // Only one language of the settings page's own script is in the bundle.
      const built = scripts();
      expect(built).toContain(en.script.enabling);
      expect(built).not.toContain(id.script.enabling);
      expect(built).not.toContain(id.consent.tujuan.order_updates.deskripsi);
      // The sign-out on `/akun` is not translated and keeps its Indonesian errors.
      expect(built).toContain(id.errors.network);

      expect(readDistText("keranjang.html")).toContain('<html lang="id">');
      expect(readDistText("keranjang.html")).toContain('property="og:locale" content="id_ID"');
    },
    BUILD_TIMEOUT_MS
  );
});
