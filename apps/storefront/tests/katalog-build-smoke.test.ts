import { beforeAll, describe, expect, test } from "bun:test";
import { BUILD_TIMEOUT_MS } from "./stub-deadline";
import { startStub } from "./stub-lifecycle";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { Glob } from "bun";

/**
 * The build smoke test issue #27 asks for, as its OWN new file (never
 * editing #24's `tests/build-smoke.test.ts` — same rule #28's
 * `tests/berita-build-smoke.test.ts` already follows): start the stub CMS,
 * run `astro build` against it, assert every page this issue adds actually
 * lands in `dist/client/`, and assert the CSP invariant holds on them too —
 * no inline `<script>`/`<style>` anywhere, and the detail page's JSON-LD
 * block is present.
 *
 * Never a false pass: if `bun` cannot be spawned at all, every assertion is
 * SKIPPED with a clear message rather than silently reporting green.
 */

const STOREFRONT_ROOT = new URL("../", import.meta.url).pathname;

function canSpawnBun(): boolean {
  try {
    const proc = Bun.spawnSync(["bun", "--version"]);
    return proc.exitCode === 0;
  } catch {
    return false;
  }
}

/** Every element of a built page that matches `selector`, with its attributes and its text. */
function elements(html: string, selector: string) {
  const found: { attributes: Record<string, string>; text: string }[] = [];
  new HTMLRewriter()
    .on(selector, {
      element(element) {
        found.push({ attributes: Object.fromEntries(element.attributes), text: "" });
      },
      text(chunk) {
        found.at(-1)!.text += chunk.text;
      }
    })
    .transform(html);
  return found.map(({ attributes, text }) => ({ attributes, text: text.replace(/\s+/g, " ").trim() }));
}

describe("build smoke: astro build against the stub CMS (issue #27's own pages)", () => {
  if (!canSpawnBun()) {
    test.skip("SKIPPED — this environment cannot spawn `bun` (Bun.spawnSync failed)", () => {});
    return;
  }

  const distClient = join(STOREFRONT_ROOT, "dist", "client");
  const page = (file: string) => readFileSync(join(distClient, file), "utf8");

  beforeAll(
    async () => {
      rmSync(join(STOREFRONT_ROOT, "dist"), { recursive: true, force: true });

      const stub = await startStub();
      const stubPort = stub.port;

      try {
        const build = Bun.spawnSync(["bun", "--bun", "astro", "build"], {
          cwd: STOREFRONT_ROOT,
          env: {
            ...process.env,
            AWCMS_API_URL: `http://localhost:${stubPort}`,
            AWCMS_API_TOKEN: "stub-token",
            SITE_URL: "http://localhost:4321",
            PUBLIC_AWCMS_ORIGIN: "https://cms.example.com",
            // Issue #137: this test asserts the hybrid (toko) site; pin the profile so a
            // `SITE_PROFILE` in the caller's shell cannot change what it builds.
            SITE_PROFILE: "toko"
          },
          stdout: "pipe",
          stderr: "pipe"
        });

        if (build.exitCode !== 0) {
          throw new Error(
            `astro build exited ${build.exitCode}\n--- stdout ---\n${build.stdout.toString()}\n--- stderr ---\n${build.stderr.toString()}`
          );
        }
      } finally {
        await stub.stop();
      }
    },
    BUILD_TIMEOUT_MS
  );

  test("produces every page issue #27 adds, with no inline <script>/<style> anywhere", () => {
    const expectedFiles = [
      "produk.html",
      join("kategori", "kebutuhan-pokok.html"),
      "flash-sale.html",
      join("product", "mie-gacoan.html"),
      join("index", "produk.json")
    ];

    for (const file of expectedFiles) {
      expect(existsSync(join(distClient, file))).toBe(true);
    }

    const index = JSON.parse(readFileSync(join(distClient, "index", "produk.json"), "utf8"));
    expect(Array.isArray(index)).toBe(true);
    expect(index.length).toBeGreaterThan(0);

    const htmlFiles = [
      "index.html",
      "produk.html",
      "cari.html",
      "flash-sale.html",
      "kontak.html",
      join("kategori", "kebutuhan-pokok.html"),
      join("product", "mie-gacoan.html")
    ];

    for (const file of htmlFiles) {
      const html = readFileSync(join(distClient, file), "utf8");

      for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
        const attrs = match[1] ?? "";
        const isExternal = /\ssrc=/.test(attrs);
        const isJsonLd = /type=["']application\/ld\+json["']/.test(attrs);
        expect(isExternal || isJsonLd).toBe(true);
      }

      expect(html).not.toMatch(/<style[\s>]/i);
      expect(html).not.toMatch(/\sstyle="/i);
    }

    const productHtml = readFileSync(join(distClient, "product", "mie-gacoan.html"), "utf8");
    expect(productHtml).toContain('"@type":"Product"');
    expect(productHtml).toContain('"@type":"BreadcrumbList"');

    const categoryHtml = readFileSync(join(distClient, "kategori", "kebutuhan-pokok.html"), "utf8");
    expect(categoryHtml).toContain('"@type":"CollectionPage"');
  });

  test("every picture on every page has an address and an alternative text", () => {
    const broken: string[] = [];
    let pictures = 0;

    for (const file of new Glob("**/*.html").scanSync(distClient)) {
      for (const { attributes } of elements(page(file), "img")) {
        pictures += 1;
        if (!attributes.src || attributes.alt === undefined) broken.push(`${file}: ${JSON.stringify(attributes)}`);
      }
    }

    expect(broken).toEqual([]);
    expect(pictures).toBeGreaterThan(10);
  });

  test("a flash sale picture without a text of its own is described by the product's name", () => {
    for (const file of ["index.html", "flash-sale.html"]) {
      expect(elements(page(file), "li[data-flash-sale-item] img")[0]?.attributes.alt).toBe("Mie Gacoan");
    }
  });

  test("a slide shows what staff entered: its picture, its link and the words on its button", () => {
    const home = page("index.html");

    expect(elements(home, ".slider-slide")).toHaveLength(3);
    // The third slide's picture is gone from the media library: its words stay.
    expect(elements(home, ".slider-slide img").map(({ attributes }) => attributes.alt)).toEqual([
      "Banner promo kemerdekaan",
      ""
    ]);
    // A link without words on its button gets words that are true for any link; a slide without a link has no such button.
    expect(
      elements(home, ".slider-slide .btn--primary").map(({ attributes, text }) => [attributes.href, text])
    ).toEqual([
      ["/flash-sale", "Lihat promo: Promo Kemerdekaan"],
      ["/kategori/kebutuhan-pokok", "Belanja Sekarang"]
    ]);
    expect(home).not.toContain("dikelola CMS");
  });

  test("a popup without a text has no empty paragraph", () => {
    const home = page("index.html");

    expect(elements(home, "dialog[data-promo-popup] h2").map(({ text }) => text)).toEqual([
      "Promo Spesial Minggu Ini"
    ]);
    expect(elements(home, "dialog[data-promo-popup] p")).toEqual([]);
  });

  // Without an address of its own a form sends itself to the page it stands on, with every field in the address,
  // when the shopper presses Enter before the script is there. Outside a <dialog> this method sends nothing.
  test("a form that a script handles never sends itself (issue #754)", () => {
    const wrong = new Set<string>();
    for (const file of new Glob("**/*.html").scanSync(distClient)) {
      for (const { attributes } of elements(page(file), "form")) {
        const { action, method, ...rest } = attributes;
        if (!action && method !== "dialog") wrong.add(Object.keys(rest).find((name) => name.startsWith("data-")) ?? file);
      }
    }
    expect([...wrong].sort()).toEqual([]);
  });
});
