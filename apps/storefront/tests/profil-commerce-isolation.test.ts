/**
 * Issue #566 - the commerce half of the storefront must not leak into a
 * `berita` or `landing` build. No build is needed: both checks read source.
 *
 * `profil-build-smoke.test.ts` and `push-build-smoke.test.ts` prove the same
 * thing from a BUILT `dist/` (routes, links, files), and run on the CI server.
 * This file adds the two things a built-output test cannot say cheaply:
 *
 * 1. The import closure of what a non-`toko` profile builds. A page of the
 *    shared group, a `berita` page or the profile's home variant must not
 *    import, directly or through the layouts, a module that exists for the
 *    shop: the cart, the account, checkout, the courier and payment gateway
 *    clients, booking, customer push. A route that is absent but whose client
 *    script still ships is a leak the route checks cannot see.
 * 2. The flag-gated routes (`PUBLIC_CUSTOMER_PUSH`, `PUBLIC_INSTALL_HELP`)
 *    asked of the real integration hook, once per profile, with the flags ON:
 *    the shop's push settings page and service worker are injected for `toko`
 *    and for no other profile.
 *
 * ## The pinned exceptions (shrink-only)
 *
 * Two kinds, both listed edge by edge with a reason.
 *
 * `BUILD_TIME_GATED_EDGES` are shared build-time endpoints (the sitemap source
 * list, the CSP artifact) that import a catalogue module to answer for the
 * shop group; they run in the build, never reach a browser, and answer only
 * for the groups the profile composes (`profil-konfig.test.ts` and the build
 * smoke prove the gating).
 *
 * `KNOWN_SHARED_CHROME_EDGES` are the browser-side ones. The shared chrome currently mounts three shop scripts on EVERY page of EVERY
 * profile: `Header.astro` imports the cart badge, the wishlist button and the
 * account link updater, and `BaseLayout.astro` imports the referral capture
 * (`afiliasi-tangkap`, a documented decision: `docs/seo.md`, `docs/routing.md`).
 * Each is a no-op without its element, but it is shop code in a news or
 * landing bundle, and `afiliasi-tangkap` stores a `?ref=` code in the
 * visitor's `localStorage` on a site that sells nothing. They are recorded
 * here as `KNOWN_SHARED_CHROME_EDGES`, each with its reason, so the leak is a
 * visible, counted fact and the list can only shrink: an edge that stops
 * existing fails the test until its line is removed, and a NEW edge from
 * shared code to a shop module fails as a leak. Removing the edges (gate the
 * scripts on the profile) is a storefront change that belongs to its own
 * issue; this test is what will prove it.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import { SITE_PROFILES, type SiteProfile } from "../src/config/profil";

const ROOT = new URL("../", import.meta.url).pathname;

// ---------------------------------------------------------------------------
// The import graph (source only)
// ---------------------------------------------------------------------------

const SOURCE_EXTENSIONS = [".astro", ".ts", ".js", ".mjs"];

function walk(dir: string): string[] {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files.sort();
}

function rel(path: string): string {
  return relative(ROOT, path).split(sep).join("/");
}

/** Specifiers a file imports, with comments removed first (docblocks name modules in prose). */
export function importSpecifiers(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "");
  const found = new Set<string>();
  const patterns = [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s+["']([^"']+)["']/g,
    /\bimport\(\s*["']([^"']+)["']\s*\)/g,
    /<script[^>]*\bsrc=["']([^"']+)["']/g
  ];
  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) found.add(match[1] ?? "");
  }
  return [...found].filter((specifier) => specifier.startsWith("."));
}

function resolveImport(importer: string, specifier: string): string | null {
  const base = resolve(dirname(importer), specifier);
  const candidates = [
    base,
    ...SOURCE_EXTENSIONS.map((extension) => base + extension),
    ...SOURCE_EXTENSIONS.map((extension) => join(base, `index${extension}`)),
    base.replace(/\.js$/, ".ts")
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

// ---------------------------------------------------------------------------
// What counts as shop-only
// ---------------------------------------------------------------------------

/** Name rules, by directory, for modules that exist for the shop. Every rule must match something (non-vacuity test below). */
const SHOP_ONLY_RULES: { dir: string; pattern: RegExp }[] = [
  {
    dir: "src/scripts/",
    pattern:
      /^(akun|afiliasi|checkout|daftar|masuk|keranjang|pesanan|produk|booking|flash-sale|wishlist|voucher)/
  },
  {
    dir: "src/lib/",
    pattern:
      /^(akun|afiliasi|keranjang|toko|pesanan|booking|gateway|kurir|push|poin|privasi|wishlist|wilayah|catalog|harga|jsonld-produk|sitemap-katalog)/
  },
  { dir: "src/components/katalog/", pattern: /./ },
  { dir: "src/profil/toko/", pattern: /./ },
  { dir: "src/push/", pattern: /./ }
];

export function isShopOnly(path: string): boolean {
  const file = rel(path);
  return SHOP_ONLY_RULES.some(
    ({ dir, pattern }) =>
      file.startsWith(dir) &&
      pattern.test(file.slice(dir.length).replace(/\.[^/.]+$/, ""))
  );
}

/**
 * Edges from shared code to a shop module that exist today, pinned. The key is
 * `<importer> -> <imported>`; the value is why it exists. Remove a line when
 * the edge goes; never add one without a decision that the shop module belongs
 * in every profile.
 */
export const KNOWN_SHARED_CHROME_EDGES: Record<string, string> = {
  "src/components/Header.astro -> src/scripts/keranjang-hitung.ts":
    "cart badge; the element renders only when the shop group is active, the script is mounted regardless",
  "src/components/Header.astro -> src/scripts/wishlist-tombol.ts":
    "wishlist button; same: mounted regardless of the group",
  "src/components/Header.astro -> src/scripts/akun-header.ts":
    "account link updater; the news layout also mounts it for the news utility bar (BeritaLayout.astro)",
  "src/layouts/BaseLayout.astro -> src/scripts/afiliasi-tangkap.ts":
    "referral capture on every page by decision (docs/seo.md, docs/routing.md); stores ?ref= in localStorage even where nothing is sold",
  "src/layouts/BeritaLayout.astro -> src/scripts/akun-header.ts":
    "the news utility bar shows the signed-in account when the shop group is present; a no-op otherwise"
};

/**
 * Build-time edges from shared endpoints to a catalogue module. Not shipped to
 * a browser; each answers only when the shop group is composed.
 */
export const BUILD_TIME_GATED_EDGES: Record<string, string> = {
  "src/lib/sitemap-sources.ts -> src/lib/sitemap-katalog.ts":
    "the shop group's sitemap source; listed only when the toko group is active (profil-konfig: sitemap sources)",
  "src/pages/csp.json.ts -> src/lib/catalog.ts":
    "media origins for the CSP; the shop's are added only when the toko group is active (profil-konfig: CSP)"
};

const ALL_PINNED_EDGES: Record<string, string> = {
  ...BUILD_TIME_GATED_EDGES,
  ...KNOWN_SHARED_CHROME_EDGES
};

// ---------------------------------------------------------------------------
// Roots per profile
// ---------------------------------------------------------------------------

function pagesOf(group: "shared" | "toko" | "berita"): string[] {
  const dir = group === "shared" ? "src/pages" : `src/profil/${group}/pages`;
  return walk(join(ROOT, dir)).filter((file) => !/[\\/]_/.test(file));
}

function rootsFor(profile: SiteProfile): string[] {
  const roots = [...pagesOf("shared"), join(ROOT, `src/profil/${profile}/Beranda.astro`)];
  if (profile === "berita") roots.push(...pagesOf("berita"));
  if (profile === "toko") roots.push(...pagesOf("toko"), ...pagesOf("berita"));
  return roots;
}

type Closure = {
  reached: Set<string>;
  /** Edges into a shop module that the pinned list excuses. */
  excused: Set<string>;
  /** Edges into a shop module that nothing excuses: the leaks. */
  leaks: Set<string>;
};

function closureFor(profile: SiteProfile, options: { stopAtExcused: boolean }): Closure {
  const reached = new Set<string>();
  const excused = new Set<string>();
  const leaks = new Set<string>();
  const queue = [...rootsFor(profile)];

  while (queue.length > 0) {
    const file = queue.pop()!;
    if (reached.has(file)) continue;
    reached.add(file);

    for (const specifier of importSpecifiers(readFileSync(file, "utf8"))) {
      const target = resolveImport(file, specifier);
      if (target === null) continue;

      if (isShopOnly(target) && !isShopOnly(file)) {
        const edge = `${rel(file)} -> ${rel(target)}`;
        if (edge in ALL_PINNED_EDGES) {
          excused.add(edge);
          if (options.stopAtExcused) continue;
        } else {
          leaks.add(edge);
          continue;
        }
      }
      queue.push(target);
    }
  }

  return { reached, excused, leaks };
}

describe("the source scanner finds what it is supposed to guard (non-vacuity)", () => {
  test("every shop-only rule matches at least one real file", () => {
    for (const { dir, pattern } of SHOP_ONLY_RULES) {
      const matches = walk(join(ROOT, dir)).filter((file) =>
        pattern.test(rel(file).slice(dir.length).replace(/\.[^/.]+$/, ""))
      );
      expect({ dir, matches: matches.length > 0 }).toEqual({ dir, matches: true });
    }
  });

  test("comments are not imports, real imports are", () => {
    const source = [
      "/* import '../scripts/checkout'; */",
      "<!-- import '../scripts/masuk'; -->",
      "import '../scripts/keranjang';",
      "import { a } from '../lib/akun-klien';",
      "const m = await import('../lib/toko-klien');",
      "import bare from 'astro:content';"
    ].join("\n");

    expect(importSpecifiers(source).sort()).toEqual([
      "../lib/akun-klien",
      "../lib/toko-klien",
      "../scripts/keranjang"
    ]);
  });

  test("from the shop's own pages the closure reaches many shop modules, so the walk does follow imports", () => {
    const toko = closureFor("toko", { stopAtExcused: false });
    const shopModules = [...toko.reached].filter(isShopOnly);

    expect(shopModules.length).toBeGreaterThan(40);
    expect(shopModules.map(rel)).toContain("src/scripts/checkout.ts");
    expect(shopModules.map(rel)).toContain("src/lib/toko-klien.ts");
  });
});

describe.each(["berita", "landing"] as const)(
  "SITE_PROFILE=%s builds no shop module beyond the pinned shared-chrome edges (Issue #566)",
  (profile) => {
    test("no page, layout or component of the profile imports a shop module that is not pinned", () => {
      const { leaks } = closureFor(profile, { stopAtExcused: true });

      expect([...leaks].sort()).toEqual([]);
    });

    test("the shop's routes, checkout, courier, gateway, account and push modules are not in the closure at all", () => {
      const { reached } = closureFor(profile, { stopAtExcused: true });
      const reachedShop = [...reached].filter(isShopOnly).map(rel);
      const pinnedTargets = new Set(
        Object.keys(ALL_PINNED_EDGES).map((edge) => edge.split(" -> ")[1]!)
      );

      // Only the pinned scripts may be in the closure, and none of what they pull in is
      // followed: those scripts are leaves of this check, listed in the pin with their reason.
      expect(reachedShop.filter((file) => !pinnedTargets.has(file))).toEqual([]);
      for (const forbidden of [
        "src/scripts/checkout.ts",
        "src/scripts/keranjang.ts",
        "src/lib/toko-klien.ts",
        "src/lib/gateway-redirect.ts",
        "src/lib/kurir-opsi.ts",
        "src/lib/push-pelanggan.ts",
        "src/push/akun-notifikasi.astro",
        "src/push/sw-notifikasi.js.ts"
      ]) {
        expect(reachedShop).not.toContain(forbidden);
      }
    });
  }
);

describe("the pinned shared-chrome edges are real and only shrink (Issue #566)", () => {
  test("every pinned edge is observed in a berita or landing closure; a stale line fails here", () => {
    const observed = new Set<string>();
    for (const profile of ["berita", "landing"] as const) {
      for (const edge of closureFor(profile, { stopAtExcused: true }).excused) {
        observed.add(edge);
      }
    }
    expect([...observed].sort()).toEqual(Object.keys(ALL_PINNED_EDGES).sort());
  });

  test("the counts are five browser-side and two build-time: they may go down, and going up needs a decision, not a line", () => {
    expect(Object.keys(KNOWN_SHARED_CHROME_EDGES)).toHaveLength(5);
    expect(Object.keys(BUILD_TIME_GATED_EDGES)).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// The flag-gated routes, asked of the real integration hook
// ---------------------------------------------------------------------------

/**
 * Runs `integrations/profil.mjs`'s `astro:config:setup` hook in a fresh Bun
 * process (the profile is read once at import), with both opt-in flags ON, and
 * returns the route patterns it injected.
 */
function injectedRoutes(profile: SiteProfile): string[] {
  const script = `
    const { default: profil } = await import(${JSON.stringify(join(ROOT, "integrations/profil.mjs"))});
    const routes = [];
    profil().hooks["astro:config:setup"]({
      config: { root: new URL(${JSON.stringify("file://" + ROOT)}) },
      injectRoute: (route) => routes.push(route.pattern),
      updateConfig() {},
      logger: { info() {}, warn() {} }
    });
    console.log(JSON.stringify(routes));
  `;
  const result = Bun.spawnSync(["bun", "-e", script], {
    cwd: ROOT,
    env: {
      ...process.env,
      SITE_PROFILE: profile,
      PUBLIC_CUSTOMER_PUSH: "true",
      PUBLIC_INSTALL_HELP: "true"
    }
  });
  if (result.exitCode !== 0) {
    throw new Error(`hook run failed for ${profile}: ${result.stderr.toString()}`);
  }
  return JSON.parse(result.stdout.toString().trim()) as string[];
}

describe("flag-gated shop routes are injected for toko and for no other profile (Issue #566)", () => {
  const PUSH_ROUTES = ["/akun/notifikasi", "/sw-notifikasi.js"];

  test("toko with PUBLIC_CUSTOMER_PUSH on injects the push settings page and the service worker", () => {
    const routes = injectedRoutes("toko");

    for (const route of PUSH_ROUTES) expect(routes).toContain(route);
  });

  test.each(["berita", "landing"] as const)(
    "%s with PUBLIC_CUSTOMER_PUSH on injects neither, and no other account, cart, checkout or booking route",
    (profile) => {
      const routes = injectedRoutes(profile);

      for (const route of PUSH_ROUTES) expect(routes).not.toContain(route);
      const shop = routes.filter((route) =>
        /^\/(akun|keranjang|checkout|booking|produk|pesanan|masuk|daftar|kategori|flash-sale|poin|wishlist|afiliasi)(\/|$|\.)/.test(
          route
        )
      );
      expect(shop).toEqual([]);
    }
  );

  test("every profile is covered by this file", () => {
    expect([...SITE_PROFILES].sort()).toEqual(["berita", "landing", "toko"]);
  });
});
