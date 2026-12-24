/**
 * tests/template-init.test.mjs — issue #138.
 *
 * Coverage:
 *
 *  1. `--dry-run` plan, against THIS repo's own tree (read-only — never
 *     writes, so this needs no temp copy).
 *  2. A full run in a temp copy, for EACH profile — every tracked (and
 *     freshly-added, untracked) file copied, every workspace's own
 *     `node_modules` SYMLINKED rather than reinstalled. One profile
 *     (`toko`) additionally runs the copy's own FULL trailing gate chain
 *     for real (`docs:i18n:stamp`, `audit:dokumen`, `audit:translation`,
 *     `audit:rilis`, `bun test`) and must pass; the other two are checked
 *     at the plan/apply level, since a real `bun test` here spawns a real
 *     `astro build` per storefront build-smoke file — the per-profile
 *     version of that same proof is `template-init-smoke.yml`'s own CI job.
 *     Every run's rewrite targets are scanned for no BjekMart-specific
 *     string left in ADR-0018 D4's own named brand surface.
 *  3. Idempotency: a second run with identical flags is a no-op; a third
 *     run with one different flag rewrites only what changed.
 *  4. Dirty-tree refusal without `--yes`.
 *  5. Missing required flags exits `2` in non-interactive mode.
 *
 * Every full-run test is skipped, loudly, when `git`/`bun` cannot be
 * spawned in this environment — never a silent false pass.
 */
import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { gitRunOrThrow } from "../packages/gerbang/lib/git.mjs";
import { buildPlan, describePlan, isEmptyPlan } from "../tools/template-init/plan.mjs";
import * as dataPribadiConfig from "../packages/gerbang/lib/data-pribadi-config.mjs";
import { ALLOW_LIST_PATH, pruneAllowList } from "../tools/template-init/allow-list.mjs";
import { rewriteBunLock } from "../tools/template-init/rewriters.mjs";
import { describeChecklist, POST_INIT_CHECKLIST } from "../tools/template-init/checklist.mjs";
import { main } from "../tools/template-init/run.mjs";
import { rewriteSiteTs } from "../tools/template-init/rewriters.mjs";
import { removeTempTree } from "./support/temp-tree.mjs";

// Also for `afterEach`, which removes a copy of the whole repository. Measured on the busy CI server
// (24 December 2026): one copy with its first commit took more than a minute, a run that stops at the
// third gate three minutes, and the run with every gate more than ten.
const COPY_TIMEOUT_MS = 600_000;
const FULL_GATES_TIMEOUT_MS = 1_800_000;
setDefaultTimeout(COPY_TIMEOUT_MS);

const REPO_ROOT = new URL("..", import.meta.url).pathname;

/**
 * This file's own guard against re-running ITSELF, recursively, inside a
 * repository `template:init` has already initialised.
 *
 * `bun run template:init`'s own trailing gate chain (`docs/template.md`'s
 * "After it runs") ends with a bare `bun test` against whatever tree it
 * just rewrote — including, under local CI (`bun run ci:template`, `tools/
 * ci/runners/template.ts`), the checked-out `awcms-one` repository
 * itself. That `bun test` naturally discovers and runs THIS file, which
 * then tries to build its own temp copies from `git ls-files` — but by
 * then `template:init` has already `unlinkSync`'d files this run removed
 * (`.changesets/*.md` among them) WITHOUT a matching `git rm`, so `git
 * ls-files --cached` still lists paths that no longer exist on disk, and
 * `copyFileSync` throws `ENOENT` copying them. This is not a copying bug
 * to work around (see `makeTempCopy`'s own `existsSync` filter below for
 * that, kept as a second, independent layer of defence) — it is this file
 * testing `template:init` a SECOND time, on a repository that has already
 * been initialised and is therefore no longer the template `--yes`'s own
 * self-guard (`run.mjs`) exists to protect. A derived repository's `bun
 * test` should never re-run these tests at all.
 */
const PKG_NAME = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8")).name;
if (PKG_NAME !== "awcms-one") {
  console.log(
    `tests/template-init.test.mjs — SKIPPED: package.json name is ${JSON.stringify(PKG_NAME)}, not "awcms-one". ` +
      "This looks like a repository template:init has already initialised (or template:init's own trailing " +
      "`bun test` running inside one) — these tests exist to test the TEMPLATE, not a derived repo, and must " +
      "not re-run there."
  );
  test.skip("SKIPPED — not running inside the awcms-one template itself", () => {});
} else {
  runTemplateInitTests();
}

/** Everything below only ever runs against the actual `awcms-one` template. */
function runTemplateInitTests() {

const BASE_FLAGS = [
  "--nama",
  "Toko Contoh",
  "--slug",
  "toko-contoh",
  "--domain",
  "toko-contoh.id",
  "--profil",
  "toko",
  "--warna-primer",
  "#0ea5e9",
  "--kontak-email",
  "owner@toko-contoh.id"
];

function canSpawn(cmd) {
  try {
    return Bun.spawnSync([cmd, "--version"]).exitCode === 0;
  } catch {
    return false;
  }
}

const HAS_GIT = canSpawn("git");
const HAS_BUN = canSpawn("bun");

/**
 * Every file that WOULD be tracked once committed — cached + untracked
 * (minus anything `.gitignore`'d), the same `git ls-files` shape
 * `tools/docs-i18n-stamp.mjs`'s own `listMirrors()` uses and for the same
 * reason: a file created in the SAME change as this test run (this tool's
 * own new files, on this very branch) must be in the copy, not only what
 * has already been committed.
 */
function listTrackedFiles() {
  // `gitRunOrThrow` (`Bun.spawnSync`), not `execSync`: node's `execSync`
  // caps captured stdout at 1 MiB (`maxBuffer`) and dies with `ENOBUFS`
  // past it. The path list crossed that line when the BPS population
  // datasets (#497) landed: `main` sat at ~1.03 MB and one more province
  // pushed every full-run test here into `ENOBUFS`. ADR-0053 removed those
  // datasets again; the cap did not move, so neither does this call.
  return gitRunOrThrow(REPO_ROOT, "ls-files", "--cached", "--others", "--exclude-standard")
    .split("\n")
    .filter(Boolean)
    // NOTE: this test file is NOT excluded from the copy any more. It used to
    // be (to stop the copy's own `bun test` from re-running this suite), but
    // the module-top self-skip (`PKG_NAME !== "awcms-one"`) now makes the
    // inner run a no-op, and keeping the file in the copy is what lets
    // `audit:dokumen` there resolve every doc that cites it.
    .filter((file) => {
      // A second, independent layer of defence, kept even with the guard
      // above: `git ls-files --cached` answers from the INDEX, not the
      // working tree, so a path a prior step `unlinkSync`'d without a
      // matching `git rm` (exactly what `template:init`'s own removal
      // step does — see `tools/template-init/apply.mjs`) is still listed
      // here even though `copyFileSync` would throw `ENOENT` on it. Any
      // such path is simply not copied, the same as if it had never been
      // tracked — there is nothing to copy.
      return existsSync(join(REPO_ROOT, file));
    });
}

const tempDirs = [];

/**
 * A throwaway copy of every tracked file, a symlinked `node_modules`, and
 * its own tiny git repo (so `git status --porcelain`/`rev-parse HEAD` — both
 * of which `run.mjs` itself calls — have something real to answer).
 */
function makeTempCopy() {
  const dir = mkdtempSync(join(tmpdir(), "template-init-test-"));
  tempDirs.push(dir);

  for (const file of listTrackedFiles()) {
    const dest = join(dir, file);
    mkdirSync(dirname(dest), { recursive: true });
    // `copyFileSync`, not `cpSync`: the latter stats the DESTINATION first
    // (to decide whether it may overwrite), and hitting that stat on a path
    // whose parent directory was itself just created a moment ago has been
    // observed to throw ENOENT instead of the "does not exist yet" it
    // means — a plain byte copy has no such check to race.
    copyFileSync(join(REPO_ROOT, file), dest);
  }

  // Bun's isolated installs give several workspace members their OWN
  // `node_modules` alongside the root one — every one that exists in this
  // repo's real install is symlinked in, not only the root, or `astro`
  // (apps/storefront's own binary) resolves to nothing in the copy.
  for (const rel of ["node_modules", "apps/storefront/node_modules", "apps/cms/node_modules", "packages/kontrak/node_modules"]) {
    const src = join(REPO_ROOT, rel);
    if (existsSync(src)) {
      mkdirSync(dirname(join(dir, rel)), { recursive: true });
      symlinkSync(src, join(dir, rel), "dir");
    }
  }

  execSync("git init -q", { cwd: dir });
  execSync('git config user.email "test@example.com"', { cwd: dir });
  execSync('git config user.name "template-init test"', { cwd: dir });
  execSync("git add -A", { cwd: dir });
  execSync('git commit -q -m "initial"', { cwd: dir });

  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    removeTempTree(tempDirs.pop());
  }
});

describe("template:init — dry-run plan", () => {
  test("prints a plan and touches nothing in this repo's own tree", async () => {
    const before = readFileSync(join(REPO_ROOT, "package.json"), "utf8");
    const exitCode = await main([...BASE_FLAGS, "--dry-run"], { root: REPO_ROOT, isTTY: false });
    const after = readFileSync(join(REPO_ROOT, "package.json"), "utf8");

    expect(exitCode).toBe(0);
    expect(after).toBe(before);
  });

  test("the plan names every flag-driven rewrite target", () => {
    const plan = buildPlan({
      root: REPO_ROOT,
      flags: {
        nama: "Toko Contoh",
        slug: "toko-contoh",
        domain: "toko-contoh.id",
        profil: "toko",
        warnaPrimer: "#0ea5e9",
        warnaSekunder: "#096892",
        warnaAksen: "#f59e0b",
        kontakEmail: "owner@toko-contoh.id"
      },
      today: "2026-09-20",
      originSha: "deadbeef"
    });
    const text = describePlan(plan);
    expect(text).toContain("apps/storefront/src/config/site.ts");
    expect(text).toContain("compose.yaml");
    expect(text).toContain("bun.lock");
    expect(text).toContain("README.md");
  });

  test("missing required flags exits 2 in non-interactive mode", async () => {
    const exitCode = await main(["--nama", "Toko Contoh"], { root: REPO_ROOT, isTTY: false });
    expect(exitCode).toBe(2);
  });

  test("refuses package.json.name === \"awcms-one\" without --yes", async () => {
    const exitCode = await main(BASE_FLAGS, { root: REPO_ROOT, isTTY: false });
    expect(exitCode).toBe(3);
  });
});

describe("template:init — post-init checklist (issue #476)", () => {
  const PLAN_FLAGS = {
    nama: "Toko Contoh",
    slug: "toko-contoh",
    domain: "toko-contoh.id",
    profil: "landing",
    warnaPrimer: "#0ea5e9",
    warnaSekunder: "#096892",
    warnaAksen: "#f59e0b",
    kontakEmail: "owner@toko-contoh.id"
  };

  /** Every path this run would really write: flag rewrites, package.json, CHANGELOG.md. */
  function plannedWrites() {
    const plan = buildPlan({ root: REPO_ROOT, flags: PLAN_FLAGS, today: "2026-10-25", originSha: "deadbeef" });
    const written = new Set(plan.rewrites.filter((r) => r.changed).map((r) => r.path));
    if (plan.packageJson.changed) written.add("package.json");
    if (plan.changelog) written.add("CHANGELOG.md");
    return written;
  }

  test("every path the checklist names exists in the tree, with its Indonesian mirror where it is a document", () => {
    for (const item of POST_INIT_CHECKLIST) {
      for (const path of [...item.automaticPaths, ...item.manualPaths]) {
        expect(existsSync(join(REPO_ROOT, path))).toBe(true);
        // CHANGELOG.md is the one root document with no Indonesian mirror.
        if (path !== "CHANGELOG.md" && /^(?:docs\/)?[^/]*\.md$/.test(path)) {
          expect(existsSync(join(REPO_ROOT, path.replace(/\.md$/, ".id.md")))).toBe(true);
        }
      }
    }
  });

  test("everything the checklist calls automatic is in the real rewrite plan", () => {
    const written = plannedWrites();
    for (const item of POST_INIT_CHECKLIST) {
      for (const path of item.automaticPaths) expect(written.has(path)).toBe(true);
    }
  });

  test("nothing the checklist leaves to a person is rewritten by the tool", () => {
    const written = plannedWrites();
    const automatic = new Set(POST_INIT_CHECKLIST.flatMap((item) => item.automaticPaths));
    for (const item of POST_INIT_CHECKLIST) {
      for (const path of item.manualPaths) {
        if (!automatic.has(path)) expect(written.has(path)).toBe(false);
      }
    }
    // The documents and files OMES-Web found still naming awcms-one/BjekMart
    // (ahliweb/omes-web#19) are all on the manual side.
    const manual = new Set(POST_INIT_CHECKLIST.flatMap((item) => item.manualPaths));
    for (const path of ["AGENTS.md", "CONTRIBUTING.md", "docs/template.md", "compose.production.yaml"]) {
      expect(manual.has(path)).toBe(true);
      expect(written.has(path)).toBe(false);
    }
  });

  test("the printed checklist lists every area and says which parts are manual", () => {
    const text = describeChecklist();
    for (const item of POST_INIT_CHECKLIST) expect(text).toContain(item.area);
    expect(text).toContain("GANTI-ORG");
    expect(text).toContain("compose.production.yaml");
    expect(text).toContain("merge commit");
  });

  test("a finished run prints the checklist after the plan", async () => {
    if (!HAS_GIT || !HAS_BUN) return;
    const dir = makeTempCopy();
    const lines = [];
    const original = console.log;
    console.log = (...args) => {
      lines.push(args.join(" "));
    };
    let exitCode;
    try {
      exitCode = await main([...BASE_FLAGS.map((flag) => (flag === "toko" ? "landing" : flag)), "--yes"], {
        root: dir,
        isTTY: false,
        skipInstall: true,
        skipGates: true
      });
    } finally {
      console.log = original;
    }
    expect(exitCode).toBe(0);
    const out = lines.join("\n");
    expect(out.indexOf("Rewrite:")).toBeGreaterThanOrEqual(0);
    expect(out.indexOf("Post-init checklist")).toBeGreaterThan(out.indexOf("Rewrite:"));
  });
});

describe("template:init — rewriteSiteTs contact fallbacks (issue #233)", () => {
  const REAL_SITE_TS = readFileSync(join(REPO_ROOT, "apps/storefront/src/config/site.ts"), "utf8");
  const BASE = {
    nama: "Toko Contoh",
    profil: "toko",
    kontakEmail: "owner@toko-contoh.id",
    warnaPrimer: "#0ea5e9",
    warnaSekunder: "#096892",
    warnaAksen: "#f59e0b"
  };

  test("omitted --kontak-telepon/--alamat write the bare null literal, not BjekMart's own values", () => {
    const out = rewriteSiteTs(REAL_SITE_TS, BASE);
    expect(out).toContain("contactPhone: null,");
    expect(out).toContain("address: null");
    expect(out).not.toContain("0851-2868-8885");
    expect(out).not.toContain("Ahmad Wongso");

    // Idempotent: a second run with the same (still-omitted) flags is a no-op on these two fields.
    expect(rewriteSiteTs(out, BASE)).toBe(out);
  });

  test("--kontak-telepon/--alamat, when given, are written verbatim — unchanged behaviour", () => {
    const withFlags = { ...BASE, kontakTelepon: "+62 812-0000-0000", alamat: "Jl. Contoh No. 1, Kota Contoh" };
    const out = rewriteSiteTs(REAL_SITE_TS, withFlags);
    expect(out).toContain('contactPhone: "+62 812-0000-0000"');
    expect(out).toContain('address: "Jl. Contoh No. 1, Kota Contoh"');

    // A later run that OMITS the flags again must still be able to null them out —
    // proves the field is matched by its structural shape, not only by BjekMart's
    // original literal (see `text.mjs`'s `setStringOrNullField` docblock).
    const nulledAfter = rewriteSiteTs(out, BASE);
    expect(nulledAfter).toContain("contactPhone: null,");
    expect(nulledAfter).toContain("address: null");
  });
});

describe("template:init — full run in a temp copy", () => {
  if (!HAS_GIT || !HAS_BUN) {
    test.skip("SKIPPED — this environment cannot spawn git/bun", () => {});
  } else {
    // Only ONE profile runs the FULL trailing gate chain here (including a
    // real `bun test`, which spawns a real `astro build` per storefront
    // build-smoke file — genuinely slow, minutes rather than seconds). The
    // other two profiles are checked at the plan/apply level (every
    // rewrite/removal this run makes, still for real, still against a real
    // temp copy) without paying that cost three times over in this unit
    // suite — the per-PROFILE full gate-chain proof (SITE_PROFILE=<p> bun
    // run build, then root bun test) is `bun run ci:template`'s own
    // per-profile leg (`tools/ci/runners/template.ts`, matrixed the same
    // way `template-init-smoke.yml` used to be), which is the more
    // appropriate place to pay this cost three times over.
    const FULL_GATE_PROFILE = "toko";
    for (const profil of ["toko", "berita", "landing"]) {
      const runGates = profil === FULL_GATE_PROFILE;
      test(
        `--profil ${profil}: rewrites, removes, and resets` + (runGates ? " — and the copy's own gates pass" : ""),
        async () => {
          const dir = makeTempCopy();
          const flags = [
            "--nama",
            "Toko Contoh",
            "--slug",
            "toko-contoh",
            "--domain",
            "toko-contoh.id",
            "--profil",
            profil,
            "--warna-primer",
            "#0ea5e9",
            "--kontak-email",
            "owner@toko-contoh.id",
            "--yes"
          ];

          // `testScope: "root"`: the copy's gate chain runs the root gate tests
          // for real; the storefront smoke builds are already exercised by
          // THIS outer suite, and a nested full run doubled the load enough
          // to trip the stub-start deadline on CI (PR #145).
          const exitCode = await main(flags, { root: dir, isTTY: false, skipInstall: true, skipGates: !runGates, testScope: "root" });
          expect(exitCode).toBe(0);

          const originPkg = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8"));
          const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
          expect(pkg.name).toBe("toko-contoh");
          expect(pkg.version).toBe("0.1.0");
          expect(pkg.awcmsOne.templateVersion).toBe(originPkg.version);

          // Only the actual VALUES this tool rewrites are asserted clean —
          // historical code COMMENTS in this file ("BjekMart's own emerald
          // brand colors", from issue #24) are prose, not data, and are out
          // of `template:init`'s scope by the same reasoning
          // `docs/template.md`'s "What 'no BjekMart string left' actually
          // means" section states for the whole tree.
          const siteTs = readFileSync(join(dir, "apps/storefront/src/config/site.ts"), "utf8");
          const identityDescription = {
            toko: "Belanja online hemat, mudah, dan terpercaya di Toko Contoh",
            berita: "Berita terpercaya dari Toko Contoh",
            landing: "Solusi tepercaya dari Toko Contoh"
          }[profil];
          expect(siteTs).toContain('name: "Toko Contoh"');
          expect(siteTs).toContain(`description: "${identityDescription}"`);
          expect(siteTs).toContain('contactEmail: "owner@toko-contoh.id"');
          expect(siteTs).toContain('primary: "#0ea5e9"');

          // issue #233 — this run passes neither `--kontak-telepon` nor
          // `--alamat` (see the flags array above), so DEFAULT_IDENTITY's
          // `contactPhone`/`address` must be written as the bare `null`
          // literal, not left as BjekMart's own real phone number and
          // street address — the exact strings that leaked in production
          // (ahliweb/omes-web#8), checked here directly rather than only
          // through the "no BjekMart string left" scan below (which is
          // scoped to a different, narrower file list — see that scan's
          // own comment).
          expect(siteTs).toContain("contactPhone: null,");
          expect(siteTs).toContain("address: null");
          expect(siteTs).not.toContain("0851-2868-8885");
          expect(siteTs).not.toContain("Ahmad Wongso");
          expect(siteTs).not.toContain("borneojekpangkalanbun@gmail.com");

          // Grep-style scan, scoped to the files where `template:init`
          // rewrites the ENTIRE brand-bearing surface with no legitimate
          // historical prose left beside it — NOT the whole tree, and not
          // even every D4-named file.
          //
          // **Deviation from the issue's own informal restatement, decided
          // here and stated plainly**: issue #138's description asks this
          // scan to cover the WHOLE tree, finding no BjekMart-specific
          // string anywhere outside `CHANGELOG.md`/`docs/adr/**`. ADR-0018
          // D4 — the actual, reviewed contract this branch was told to
          // implement "exactly" — instead names a SHORT, closed list of
          // files `template:init` rewrites, explicitly rejecting (D4's own
          // "Rejected" paragraph) the alternative of hunting the whole tree
          // for brand text with no closed list to check against. Within
          // that closed list itself, `apps/storefront/src/config/site.ts`,
          // `.env.example`, and `README*.md` all carry genuine HISTORICAL
          // prose alongside the values this tool rewrites (a code comment
          // explaining why `DEFAULT_THEME_COLORS` was originally BjekMart's
          // emerald palette, an env-var docblock for the seputarborneo
          // importer this run also removes, an increment-by-increment
          // narrative elsewhere in the README) — checked directly with
          // `toContain` assertions above instead, on the exact VALUES this
          // tool controls. `package.json`, `compose.yaml`, and
          // `SUPPORT*.md` have no such prose: every word in them is either
          // this tool's own rewritten output or was never BjekMart-specific
          // to begin with, so a full-file scan is the right check there.
          const scanTargets = ["package.json", "compose.yaml", "SUPPORT.md", "SUPPORT.id.md"];
          let scan = "";
          try {
            scan = execSync(
              `grep -lIE 'borneojek|BjekMart|seputarborneo|mart\\.borneojek' ${scanTargets.join(" ")}`,
              { cwd: dir, encoding: "utf8" }
            ).trim();
          } catch (error) {
            // grep exits 1 when it finds nothing at all — that IS the pass.
            if (error.status !== 1) throw error;
          }
          expect(scan).toBe("");

          for (const removed of [
            "tools/seed-borneojek-mart.ts",
            "tools/seed-data/contoh/borneojek-mart",
            "tools/import-seputarborneo.ts",
            "tests/import-seputarborneo.test.mjs",
            "graphify-out",
            "knowledge/generated"
          ]) {
            expect(existsSync(join(dir, removed))).toBe(false);
          }

          // #139's own neutral per-profile placeholder art must survive —
          // only the pre-existing BjekMart-specific files directly under
          // tools/seed-assets/ are removal targets (see removals.mjs).
          expect(existsSync(join(dir, "tools/seed-assets/profil"))).toBe(true);
          expect(existsSync(join(dir, "tools/seed-assets/product-bjekmikro.svg"))).toBe(false);

          // db:seed:cms now seeds the deployment's OWN chosen profile by
          // default, not BjekMart's reference example.
          const pkgAfter = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
          expect(pkgAfter.scripts["db:seed:cms"]).toBe(`bun tools/seed-cms.ts --profil ${profil}`);
          expect(pkgAfter.scripts["import:seputarborneo"]).toBeUndefined();

          // issue #476 — the one-time CHANGELOG reset must survive the doc
          // citation cleanup that runs after it. The inherited history cites
          // the removed seed/import paths in backticks, so before the fix the
          // cleanup rewrote the PRE-reset file over the reset and a derived
          // repository kept every template release under a 0.1.0 package.json
          // (the shape ahliweb/omes-web had to relabel by hand in its v0.2.0).
          const changelogAfter = readFileSync(join(dir, "CHANGELOG.md"), "utf8");
          expect(changelogAfter.match(/^## \[/gm)).toHaveLength(1);
          expect(changelogAfter).toContain("## [0.1.0]");
          expect(changelogAfter).toContain(`Dibuat dari template awcms-one v${originPkg.version}`);
          expect(changelogAfter).not.toMatch(/borneojek|bjekmart/i);

          // issue #476 — no reference identity in the values the tool owns in
          // the two env templates (their prose and comments are historical and
          // are deliberately not scanned, see the scan comment above). Only
          // the rewritten KEYS are read, so a docblock cannot hide or fake a
          // leak.
          const ownedEnvKeys = /^(SEED_TENANT_CODE|SEED_TENANT_NAME|SEED_OFFICE_CODE|SEED_OFFICE_NAME|SEED_OWNER_EMAIL|SITE_URL|SITE_NAME|SITE_DESCRIPTION|SITE_PROFILE)=/;
          for (const envFile of [".env.example", "apps/storefront/.env.example"]) {
            const owned = readFileSync(join(dir, envFile), "utf8")
              .split("\n")
              .filter((line) => ownedEnvKeys.test(line));
            expect(owned.length).toBeGreaterThan(0);
            for (const line of owned) expect(line).not.toMatch(/borneojek|bjekmart|seputarborneo/i);
          }
          expect(readFileSync(join(dir, "apps/storefront/.env.example"), "utf8")).toContain(`SITE_PROFILE=${profil}`);

          // issue #651 - the committed env template carries a placeholder
          // login, the allow-list only shrank and names no removed path, and
          // the audit passes on the initialised tree for every profile.
          expect(readFileSync(join(dir, ".env.example"), "utf8")).toContain("\nSEED_OWNER_EMAIL=owner@toko-contoh.local\n");
          const entriesBefore = JSON.parse(readFileSync(join(REPO_ROOT, ALLOW_LIST_PATH), "utf8")).entries;
          const entriesAfter = JSON.parse(readFileSync(join(dir, ALLOW_LIST_PATH), "utf8")).entries;
          expect(entriesAfter.length).toBeLessThan(entriesBefore.length);
          for (const entry of entriesAfter) {
            expect(entriesBefore).toContainEqual(entry);
            expect(existsSync(join(dir, entry.path))).toBe(true);
          }
          execSync("bun run audit:data-pribadi", { cwd: dir, stdio: "pipe" });

          // issue #227 — `bun.lock`'s root workspace name must follow
          // `package.json`'s rewritten `name`, and ONLY the root workspace
          // entry: every other workspace's own name (`apps/cms`'s "awcms",
          // `apps/storefront`'s "@awcms-one/storefront", etc.) must survive
          // untouched, and `bun run check:lockfile` must actually pass
          // against the rewritten pair — this is the real regression the
          // issue reports, not just a string match on `bun.lock`'s content.
          const lockAfter = readFileSync(join(dir, "bun.lock"), "utf8");
          expect(lockAfter).toContain(`"": {\n      "name": "${pkgAfter.name}",\n`);
          expect(lockAfter).toContain('"name": "awcms",');
          expect(lockAfter).toContain('"name": "@awcms-one/storefront",');
          execSync("bun run tools/cek-lockfile.mjs", { cwd: dir, stdio: "pipe" });

          const seedCmsTs = readFileSync(join(dir, "tools/seed-cms.ts"), "utf8");
          expect(seedCmsTs).toContain(`let profil = ${JSON.stringify(profil)};`);

          // tests/seed-profil.test.mjs (#139) is KEPT, not removed — it
          // validates the neutral profile seeds a derived repo still has;
          // only its own contoh:borneojek-mart/shim-specific coverage
          // guards itself and skips (see that file's own HAS_CONTOH_SEED/
          // HAS_DEPRECATION_SHIM).
          expect(existsSync(join(dir, "tests/seed-profil.test.mjs"))).toBe(true);
        },
        runGates ? FULL_GATES_TIMEOUT_MS : COPY_TIMEOUT_MS
      );
    }
  }
});

describe("template:init — allow-list pruning (issue #651)", () => {
  // Reserved domains count as findings here, so the test needs no
  // real-looking address.
  const config = { ...dataPribadiConfig, PLACEHOLDER_EMAIL_DOMAINS: [] };
  const entry = (path) => ({ path, category: "email", reason: "fixture" });
  const before = JSON.stringify({
    entries: [
      entry("gone/file.json"),
      entry("gone-dir/nested/file.json"),
      entry("gone-dir/"),
      entry("gone-dir-sibling.json"),
      entry("still-covered.ts"),
      entry("now-clean.ts"),
      entry("untouched.ts")
    ]
  });
  const args = {
    removals: [
      { path: "gone/file.json", kind: "file" },
      { path: "gone-dir", kind: "dir" }
    ],
    rewrites: [
      { path: "still-covered.ts", after: 'const contact = "owner@example.com";' },
      { path: "now-clean.ts", after: "const contact = null;" }
    ],
    config
  };

  test("drops entries for removed paths and for rewritten files with nothing left to cover", () => {
    const kept = JSON.parse(pruneAllowList(before, args)).entries.map((e) => e.path);
    expect(kept).toEqual(["gone-dir-sibling.json", "still-covered.ts", "untouched.ts"]);
  });

  test("returns the input unchanged when there is nothing to drop", () => {
    expect(pruneAllowList(before, { removals: [], rewrites: [], config })).toBe(before);
  });
});

describe("template:init — gates", () => {
  if (!HAS_GIT || !HAS_BUN) {
    test.skip("SKIPPED — this environment cannot spawn git/bun", () => {});
  } else {
    test("a data-pribadi violation fails the run", async () => {
      const dir = makeTempCopy();
      // Built at run time so this file holds no finding of its own. Reserved
      // number shape: national-ID-like, outside the `99` fake prefix.
      const planted = ["110101", "010190", "0042"].join("");
      writeFileSync(join(dir, "planted-fixture.txt"), `${planted}\n`);
      execSync("git add planted-fixture.txt", { cwd: dir });
      const errors = [];
      const original = console.error;
      console.error = (...args) => errors.push(args.join(" "));
      let exitCode;
      try {
        exitCode = await main([...BASE_FLAGS, "--yes"], { root: dir, isTTY: false, skipInstall: true, testScope: "root" });
      } finally {
        console.error = original;
      }
      expect(exitCode).toBe(1);
      expect(errors.join("\n")).toContain("audit:data-pribadi failed");
    });
  }
});

describe("template:init — idempotency", () => {
  if (!HAS_GIT || !HAS_BUN) {
    test.skip("SKIPPED — this environment cannot spawn git/bun", () => {});
  } else {
    test(
      "a second run with identical flags is a no-op; a third with a different flag rewrites only that",
      async () => {
        const dir = makeTempCopy();
        const flags = [...BASE_FLAGS, "--yes"];

        const first = await main(flags, { root: dir, isTTY: false, skipInstall: true, skipGates: true });
        expect(first).toBe(0);

        // issue #227 — the rewrite must have actually happened, and only to
        // the root workspace entry.
        const lockAfterFirst = readFileSync(join(dir, "bun.lock"), "utf8");
        expect(lockAfterFirst).toContain('"": {\n      "name": "toko-contoh",\n');
        expect(lockAfterFirst).toContain('"name": "awcms",');

        execSync("git add -A && git commit -q -m first --allow-empty", { cwd: dir });

        const planSecond = buildPlan({
          root: dir,
          flags: {
            nama: "Toko Contoh",
            slug: "toko-contoh",
            domain: "toko-contoh.id",
            profil: "toko",
            warnaPrimer: "#0ea5e9",
            warnaSekunder: "#096892",
            warnaAksen: "#f59e0b",
            kontakEmail: "owner@toko-contoh.id"
          },
          today: "2026-09-20",
          originSha: "deadbeef"
        });
        expect(isEmptyPlan(planSecond)).toBe(true);

        const second = await main(flags, { root: dir, isTTY: false, skipInstall: true, skipGates: true });
        expect(second).toBe(0);

        const third = await main(
          [
            "--nama",
            "Toko Baru",
            "--slug",
            "toko-contoh",
            "--domain",
            "toko-contoh.id",
            "--profil",
            "toko",
            "--warna-primer",
            "#0ea5e9",
            "--kontak-email",
            "owner@toko-contoh.id",
            "--yes"
          ],
          { root: dir, isTTY: false, skipInstall: true, skipGates: true }
        );
        expect(third).toBe(0);
        const siteTs = readFileSync(join(dir, "apps/storefront/src/config/site.ts"), "utf8");
        expect(siteTs).toContain('name: "Toko Baru"');

        // The one-time reset must NOT have run again: package.json's
        // version stays 0.1.0, not re-derived from a "current" version that
        // no longer exists once already 0.1.0.
        const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
        expect(pkg.version).toBe("0.1.0");

        // The second run (identical flags) was a documented no-op above
        // (`isEmptyPlan(planSecond)`); the third run's slug did NOT change,
        // so bun.lock's root workspace name is still "toko-contoh" — this is
        // the idempotency guarantee this rewrite must not break.
        const lockAfterThird = readFileSync(join(dir, "bun.lock"), "utf8");
        expect(lockAfterThird).toContain('"": {\n      "name": "toko-contoh",\n');
      }
    );
  }
});

describe("template:init — dirty working tree", () => {
  if (!HAS_GIT || !HAS_BUN) {
    test.skip("SKIPPED — this environment cannot spawn git/bun", () => {});
  } else {
    test("refuses without --yes, proceeds with --yes", async () => {
      const dir = makeTempCopy();
      writeFileSync(join(dir, "README.md"), `${readFileSync(join(dir, "README.md"), "utf8")}\n`);

      const refused = await main(BASE_FLAGS, { root: dir, isTTY: false, skipInstall: true, skipGates: true });
      expect(refused).toBe(3);

      const proceeded = await main([...BASE_FLAGS, "--yes"], { root: dir, isTTY: false, skipInstall: true, skipGates: true });
      expect(proceeded).toBe(0);
    });
  }
});
} // end runTemplateInitTests

describe("rewriteBunLock (issue #227)", () => {
  test("rewrites only the root name even when the root entry has more fields and a name+version workspace follows", () => {
    const lock = [
      "{",
      '  "workspaces": {',
      '    "": {',
      '      "name": "awcms-one",',
      '      "devDependencies": {',
      '        "x": "^1.0.0",',
      "      },",
      "    },",
      '    "packages/kontrak": {',
      '      "name": "@awcms-one/kontrak",',
      '      "version": "0.1.0",',
      "    },",
      "  },",
      "}",
    ].join("\n");
    const out = rewriteBunLock(lock, { slug: "toko-contoh" });
    expect(out).toBe(lock.replace('"name": "awcms-one"', '"name": "toko-contoh"'));
  });
});
