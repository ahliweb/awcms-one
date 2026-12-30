🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](template.id.md)

# Using awcms-one as a template

`awcms-one` is both the BjekMart product and a **template** other applications start from: a build-time `SITE_PROFILE` decides which pages a deployment ships, and an idempotent `bun run template:init` rewrites the brand surface for a repository created from GitHub's own *template repository* flag. This document is the working reference [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) commits to: how a new application starts from `awcms-one`, what `template:init` does to make a derived repository its own, the build-profile matrix that decides which pages a deployment ships, and where BjekMart itself fits now that this repository is also a template. Every mechanism this document describes is real, tested, running code — `SITE_PROFILE`'s page-filtering behaviour (`apps/storefront/src/config/profil.ts`, `src/profil/**`, issue #137), `bun run template:init` (`tools/template-init.ts` + `tools/template-init/**`, tested by `tests/template-init.test.mjs`, matrixed by `bun run ci:template`'s four `local-ci/template-*` legs — `tools/ci/runners/template.ts`, formerly `.github/workflows/template-init-smoke.yml`, issue #138/#225), and the neutral per-profile seed sets (`tools/seed-cms.ts`, issue #139). See "Status" at the bottom for the dated landing history and what increment 6 (issue #140) closed out.

## Ownership after creating a derived repository

Creating a repository from this template creates a **new product boundary**, not another tenant of the reference deployment. The derived repository owns and deploys its own `apps/cms`, database, migrations, secrets, domains, provider credentials and product-specific modules. Never configure a derived product to use the live `ahliweb/awcms-one` backend as its production system of record.

When the derived product discovers a missing capability:

1. implement product-specific semantics in the derived repository;
2. determine whether the missing foundation is genuinely reusable across products;
3. if reusable, propose a neutral capability back to `awcms-one` (or to `ahliweb/awcms` when that is the actual owner), with ADR, tests, migration and compatibility evidence;
4. adopt the released template improvement back into the product deliberately — never by creating a permanent runtime dependency on this repository.

This ownership rule is normative; see [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md).

## Persona apps (Lynx) are separate repositories

A derived product that wants customer, courier, driver, partner or warehouse apps builds them in **separate repositories** against its own backend's documented API; they are not added to this workspace, to `apps/storefront` or to `apps/cms` (ADR-0024). LynxJS/ReactLynx is the preferred candidate, gated by a consumer-side PoC; the admin and every public profile stay Astro. The direction is approved, **Lynx integration is not implemented** in this template. See [ADR-0050](adr/0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md).

## Memulai dari template (starting from the template)

1. **Use this template.** Click "Use this template" on `ahliweb/awcms-one` (the GitHub *template repository* flag is on) to create a new, historyless repository — not a fork. Clone it.
2. **`bun install`**, then **`bun run template:init`** (see the CLI reference below) — an idempotent, one-time rewrite of this repository's brand surface (name, domain, colours, contact, chosen profile) into your own. Answer the prompts, or pass every flag non-interactively (useful in a script or CI).
3. **`.env`** — `cp .env.example .env` at root, and `cp apps/cms/.env.example apps/cms/.env` for the backend; fill in what `template:init` did not already set for you (database credentials, any provider keys you intend to use — see [ADR-0017](adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md) for what each provider needs).
4. **`bun run db:up`** — a local PostgreSQL via `docker compose`.
5. **`bun run db:migrate:cms`** — runs `apps/cms`'s own migration chain against that database.
6. **`bun run db:seed:cms:profil <toko|berita|landing>`** — seeds the neutral sample content matching your chosen profile (D6, #139); `bun run db:seed:cms` (no argument) still seeds BjekMart's own full reference content (`contoh:borneojek-mart`, the unchanged default).
7. **`bun run dev`** — starts `apps/cms` and `apps/storefront` for local development, storefront built against `SITE_PROFILE` from step 2.
8. **Deploy** per [`docs/deployment.md`](deployment.md) — build, then serve, exactly as this repository's own reference deployment does; nothing about being "a derived repo" changes that mechanism.

## `template:init` — CLI reference

```
bun run template:init \
  --nama "Toko Contoh" \
  --slug toko-contoh \
  --domain toko-contoh.id \
  --profil toko|berita|landing \
  --warna-primer "#0ea5e9" \
  [--warna-sekunder "#0369a1"] \
  [--warna-aksen "#f59e0b"] \
  --kontak-email owner@toko-contoh.id \
  [--kontak-telepon "+62 812-0000-0000"] \
  [--alamat "Jl. Contoh No. 1, Kota Contoh"] \
  [--dry-run] \
  [--yes]
```

| Flag | Required | Meaning |
| --- | --- | --- |
| `--nama` | Yes | The deployment's display name — becomes `DEFAULT_IDENTITY.name`, root `package.json`'s `description`, and the `README*.md`/`SUPPORT*.md`/`SECURITY*.md` hero |
| `--slug` | Yes | A kebab-case identifier — becomes root `package.json`'s `name`, `compose.yaml`'s project name, and the default seed tenant code |
| `--domain` | Yes | The canonical production domain — becomes `SITE_URL`'s default in `.env.example` and `package.json`'s `homepage` |
| `--profil` | Yes | `toko`, `berita`, or `landing` — becomes `.env.example`'s `SITE_PROFILE` default and selects which neutral seed set `db:seed:cms` targets by default |
| `--warna-primer` | Yes | A hex colour — becomes `DEFAULT_THEME_COLORS.primary` |
| `--warna-sekunder` | No | Defaults to a darker shade of `--warna-primer` when omitted — `DEFAULT_THEME_COLORS.secondary` |
| `--warna-aksen` | No | Defaults to a contrasting accent when omitted — `DEFAULT_THEME_COLORS.accent` |
| `--kontak-email` | Yes | Becomes `DEFAULT_IDENTITY.contactEmail` and `SUPPORT*.md`/`SECURITY*.md`'s contact line |
| `--kontak-telepon` | No | Becomes `DEFAULT_IDENTITY.contactPhone` when given; omitted writes `null` (issue #233 — `DEFAULT_IDENTITY.contactPhone` is typed `string \| null` specifically for this) rather than leaving BjekMart's own real phone number as a live fallback. Every consumer already renders no phone block at all when it is `null` |
| `--alamat` | No | Becomes `DEFAULT_IDENTITY.address` when given; omitted writes `null` the same way, for the same reason — no street address block renders, rather than BjekMart's own |
| `--dry-run` | No | Prints the full rewrite/removal plan and touches nothing |
| `--yes` | No | Required to proceed on a dirty working tree; otherwise the tool refuses to run rather than mixing its own rewrite into uncommitted changes |

**Interactive vs. non-interactive:** a missing required flag prompts for it when stdin is a TTY; otherwise the tool exits **`2`**, naming every missing flag on one line, so a CI job or script gets a clear, machine-readable failure instead of hanging on a prompt nobody can answer.

**Idempotency:** running `template:init` a second time with the exact same flags is a no-op — exit **`0`**, printing "nothing to do." Running it again with one or more different flags rewrites again, touching only what actually changed. This is what makes it safe for [#138](https://github.com/ahliweb/awcms-one/issues/138)'s own `local-ci/template-*` legs (`bun run ci:template`) to run unattended, and safe for a human to re-run after fixing a typo in an earlier flag.

**Exit codes:** `0` success (including "nothing to do"); `1` an internal failure (a file the tool expected to rewrite is missing, a gate it runs at the end fails); `2` missing required flags in non-interactive mode; `3` refused on a dirty working tree without `--yes`.

### What it rewrites

Exactly the brand surface [ADR-0018 D4](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md#d4--brand-lives-in-env--sitets-plus-a-short-named-list-of-files-templateinit-rewrites) names:

- `apps/storefront/src/config/site.ts` — `DEFAULT_IDENTITY` (`name`, `description`, `contactEmail` always; `contactPhone`/`address` written verbatim when the matching flag is given, and written as the bare `null` literal — never left as BjekMart's own real phone number/street address — when it is omitted, per issue #233; `DEFAULT_IDENTITY`'s own type allows `null` for exactly those two fields), `DEFAULT_THEME_COLORS`, and the `SITE_NAME`/`SITE_DESCRIPTION` `readEnvOr` fallbacks. **A third correction to this section's wave-0 wording**: `DEFAULT_IDENTITY.description` was not in the original list (only `name`/`contactEmail`/`contactPhone`/`address` were named) — added here because leaving it untouched ships BjekMart's own catchphrase ("...di BjekMart") into every derived deployment forever, exactly the defect D4's own "Rejected (c)" paragraph describes.
- Root `package.json` — `name`, `description`, `homepage`, `repository.url`, and (once only, on the first run) a new `awcmsOne.templateVersion` field recording the awcms-one version this derived repo was created from
- `compose.yaml` — the Docker Compose project name, container name, and named volume
- `bun.lock` — ONLY the root workspace's own `name` field (`workspaces[""].name`), to match `package.json`'s rewritten `name`; nothing else in the lockfile is touched or regenerated (issue #227 — leaving this field as `"awcms-one"` failed `bun run check:lockfile` in every derived repo)
- `README.md`/`README.id.md` — the hero section
- `SUPPORT.md`/`SUPPORT.id.md` — the hero sentence
- `.env.example` — the seed-script tenant defaults (`SEED_TENANT_CODE`/`SEED_TENANT_NAME`/`SEED_OFFICE_CODE`/`SEED_OFFICE_NAME`/`SEED_OWNER_EMAIL`). `SEED_OWNER_EMAIL` becomes the placeholder `owner@<slug>.local`, never `--kontak-email`: it is the seeded owner's login and this file is committed. Set the real owner address at seed time, in your untracked environment, and do not commit it (issue [#651](https://github.com/ahliweb/awcms-one/issues/651))
- `packages/gerbang/data-pribadi-allowlist.json` — entries for a removed path, and entries a rewrite left with nothing to cover, are dropped; none is ever added (issue [#651](https://github.com/ahliweb/awcms-one/issues/651)). If a later run writes a real contact into a file whose entry was dropped, `audit:data-pribadi` reports it
- `apps/storefront/.env.example` — `SITE_URL`, `SITE_NAME`, `SITE_DESCRIPTION`, and #137's own `SITE_PROFILE` line (uncommented and set to the chosen profile)
- `tools/seed-cms.ts` (issue #139) — its `--profil` default, from `contoh:borneojek-mart` to the deployment's own chosen profile; `package.json`'s `db:seed:cms` script is rewritten the same way, from `bun tools/seed-cms.ts` to `bun tools/seed-cms.ts --profil <chosen profile>`
- `CHANGELOG.md` — reset to a single `## [0.1.0]` entry reading "Dibuat dari template awcms-one vX.Y.Z (\<sha\>)" (once only). Until issue #476 this reset was silently undone: the citation cleanup described under "What it removes" read the old file from disk and wrote it back over the reset, so a derived repository kept the template's whole release history beside a `package.json` at `0.1.0`. The cleanup now starts from the reset text, and the test checks that exactly one `## [` heading is left
- `.changesets/*.md` — cleared (the README is kept; once only)

**Two corrections to this section's original wording, made in the same change that implements the tool (issue #138), since the doc and the tree disagreed:**

- `SECURITY.md`/`SECURITY.id.md` carry **no** BjekMart-specific contact line as the tree actually stands — every address in those files is a GitHub URL to `ahliweb/awcms-one`, which `template:init` deliberately does **not** rewrite (see "What it does not know" below). `rewriteSecurity()` (`tools/template-init/rewriters.mjs`) is a documented no-op kept for symmetry with `SUPPORT.md`.
- `SITE_NAME`/`SITE_URL`/`SITE_DESCRIPTION`/`SITE_PROFILE` all live in `apps/storefront/.env.example`, not the root `.env.example` — the root file documents only root-owned-script variables (see that file's own header). `SITE_PROFILE` itself is [#137](https://github.com/ahliweb/awcms-one/issues/137)'s own addition to that file (a commented-out `# SITE_PROFILE=toko` default); `template:init` uncomments it and sets it to the deployment's own chosen profile.

### What "no BjekMart string left" actually means

`template:init`'s own test (`tests/template-init.test.mjs`) scans for BjekMart-specific strings only inside D4's own named brand surface (`package.json`, `compose.yaml`, `.env.example`, `apps/storefront/.env.example`, `apps/storefront/src/config/site.ts`, `README*.md`, `SUPPORT*.md`) plus confirming the removal targets are gone — **not** the whole tree. `docs/*`, `apps/storefront/**` (its tests and fixtures included), and this repository's own `AGENTS.md`/`CHANGELOG.md` history legitimately describe BjekMart as this repository's own, real, five-increment reference deployment (ADR-0018 D6) and are out of `template:init`'s scope by the same D4 paragraph that rejects "hunt the whole tree with no closed list to check against" as an option. A derived repo therefore still reads BjekMart's own name throughout its inherited documentation and test fixtures until it edits those itself — `template:init` only guarantees its own OWN named surface is clean. Since issue [#476](https://github.com/ahliweb/awcms-one/issues/476) the same test also reads the values `template:init` owns in `.env.example` and `apps/storefront/.env.example` (the `SEED_*` tenant defaults, `SITE_URL`, `SITE_NAME`, `SITE_DESCRIPTION`, `SITE_PROFILE`) and the reset `CHANGELOG.md`, for each of the three profiles, and fails if any carries a BjekMart string.

### What it does not know

`template:init` has no `--org`/`--repo` flag, so it cannot know a derived repository's own GitHub owner/name. `package.json`'s `repository.url` is rewritten to `git+https://github.com/GANTI-ORG/<slug>.git` — a loud, greppable placeholder, not a guess — and every GitHub URL inside `README*.md`/`SUPPORT*.md`/`SECURITY*.md` that still points at `ahliweb/awcms-one` (issue links, the Security Advisory link, ADR links) is left exactly as it is: those are functional links, not brand text, and a repository just created from the template has not necessarily even been renamed or moved yet. Completing `GANTI-ORG` and any GitHub links a derived repo's owner wants pointed at their own fork remains a manual step after `template:init` runs. The tool prints this and the other manual steps when it finishes — see "Post-init checklist" below.

### What it removes

BjekMart-only artefacts that a derived deployment does not need and should not carry as dead weight or misleading example content:

- `tools/seed-borneojek-mart.ts` (the deprecation shim [#139](https://github.com/ahliweb/awcms-one/issues/139) left behind) and `tools/seed-data/contoh/borneojek-mart/**` (the full BjekMart reference content #139 relocated there) — `template:init` also checks for the PRE-#139 flat layout (`tools/seed-data/*.json` + `tools/seed-assets/`) and removes it too, in case it ever runs against a tree from before #139 landed. `package.json`'s `db:seed:cms` script is rewritten, not removed: `bun tools/seed-cms.ts` (BjekMart's own default) becomes `bun tools/seed-cms.ts --profil <chosen profile>`, so the derived repo's own default seed target matches its own `--profil` choice instead of the reference example.
- `tools/import-seputarborneo.ts`, `tests/import-seputarborneo.test.mjs`, and the `import:seputarborneo` script entry
- `graphify-out/` and `knowledge/generated/` — removed entirely, not emptied. **This is the "documented empty state" `audit:graf` accepts**: that gate's own first check (`packages/gerbang/audit-graf.mjs`) is `!existsSync(outputDir)`, which passes with a note ("graphify-out/ absent — no root graph artefacts to check") rather than failing — an absent directory is a valid, gate-passing state by that gate's own design, so removing it is simpler and no less correct than writing an empty-but-schema-valid `graph.json`. A derived repo's own first `bun run knowledge:graph:update` recreates it.

**`tests/seed-profil.test.mjs` (#139) is deliberately kept, not removed**: it validates the neutral `tools/seed-data/profil/{toko,berita,landing}/**` seeds every derived repo keeps, not only the BjekMart reference example this run removes. Its own `contoh:borneojek-mart`/deprecation-shim-specific describe blocks guard themselves with an existence check (`HAS_CONTOH_SEED`/`HAS_DEPRECATION_SHIM`) and skip cleanly once `template:init` has removed what they describe, rather than the whole file being a removal target.

### What it never touches

**`apps/cms/**` is never rewritten, under any flag.** It is `ahliweb/awcms`, embedded via `git subtree` ([ADR-0001](adr/0001-git-subtree-with-full-history-for-apps-cms.md)) — upstream's own tree, carried here so fixes flow in both directions through `git subtree pull`. A brand-rewrite tool touching it would create exactly the kind of local divergence [`AGENTS.md`](../AGENTS.md#the-subtree-embed)'s subtree section already warns a future sync cannot safely absorb. A derived deployment's own tenant name, contact details, and theming live entirely in data `apps/cms` serves (its `site_profile`/`theming` modules) or in the `apps/storefront` build-time fallback `site.ts` provides — never in `apps/cms`'s own source.

### After it runs

`template:init` finishes by running, in order: `docs:i18n:stamp`, `bun install`, `audit:dokumen`, `audit:translation`, `audit:rilis`, `audit:data-pribadi`, and root `bun test` — so a derived repository's very first commit is already green, the same "gates pass before you touch anything" starting point this repository's own `AGENTS.md` expects of every change here.

**A derived repository inherits one root workflow, `.github/workflows/ci.yml` ([ADR-0063](adr/0063-ci-runs-on-standard-github-hosted-runners-and-the-local-gate-becomes-a-supplement.md); under ADR-0021 it started with none).** `template:init` never generates, edits or removes anything under `.github/workflows/`, under any flag. The workflow has no owner- or repository-specific value: it runs the twelve legs of `tools/ci/legs.ts` on standard GitHub-hosted runners. A product that disables leg groups in `tools/ci/derived-product.ts` removes the matching entries from the matrix in the same change, because a job for a disabled leg fails with "Unknown leg context" (`tests/github-actions-policy.test.mjs` compares the matrix with the effective leg table). In a public repository those runners are free; in a private one GitHub bills their minutes, so its maintainer decides whether to keep, trim or delete the workflow, and changes that test with it. The gate chain `tools/ci/` runs (`bun run ci`, `bun run ci:pr -- <pr-number>`, `bun run ci:watch`) works unmodified in a derived repository the same way it does here — nothing in it is `awcms-one`-specific beyond the GitHub owner/repo `tools/ci/lib/github.ts` resolves from `git remote get-url origin` (or `LOCAL_CI_GITHUB_OWNER`/`LOCAL_CI_GITHUB_REPO`) — so running `bun run ci` locally, or standing up the same polling/status-reporting setup on the derived repository's own infrastructure, stays available. Which of the two gates a derived repository requires is its own maintainers' governance decision, not something this template chooses for them.

**`tests/template-init.test.mjs` skips itself the moment it detects it is no longer running inside `awcms-one` itself** (`package.json.name !== "awcms-one"`, printed as one clear SKIPPED line). Without this, this trailing `bun test` would discover and re-run its own test file inside the very repository it just initialised — that file's own full-run tests then try to build ANOTHER temp copy from `git ls-files`, which still lists paths this run's own removal step already deleted (a real `unlinkSync`, never a `git rm`), throwing `ENOENT` on every one of them. The guard is not a workaround for that copy failure (`makeTempCopy` also filters `git ls-files` through `existsSync`, defensively, as a second and independent layer) — it is the actual fix: these tests exist to test the template, and must never run a second time against a repository that is no longer the template.

`TEMPLATE_INIT_TEST_SCOPE=root` (environment variable, local-CI-only) makes that trailing `bun test` run only the root gate tests (`bun test ./tests/` — the leading `./` matters, see below) instead of the whole workspace: `bun run ci:template`'s `local-ci/template-*` legs (formerly the `template-init-smoke` workflow) and `tests/template-init.test.mjs` both already run the full suite around the tool, and a nested full run doubled the stub-CMS build load enough to trip the storefront smoke tests' stub-start deadline. A real derived repository never sets it.

**Why `./tests/`, not `tests` (issue #147).** `bun test`'s positional argument is a path **filter** — a substring match against every test file's path — not a directory restriction. `bun test tests` therefore also matches `apps/storefront/tests/*.test.ts`, because that path contains the substring `tests` too; it matches every test file in this repository, since each one lives under a directory literally named `tests`. `TEMPLATE_INIT_TEST_SCOPE=root` silently never scoped anything until this fix — `tools/template-init/gates.mjs`'s own docblock on `runFollowUpGates` has the full repro, and `tests/gerbang-test-scope.test.mjs` keeps it a permanent regression test. A path starting with `./` or `/` is not treated as a filter; it resolves as an actual directory instead.

### Post-init checklist

`template:init` rewrites the closed list above and nothing else, so a repository it has just initialised still carries the template's identity everywhere outside that list. It therefore ends by printing this checklist, from `tools/template-init/checklist.mjs`, which is the single source of the table below. **Automatic** means the tool rewrites or resets it, and `tests/template-init.test.mjs` checks the claim against the real plan; **manual** means the tool does not touch it, and the same test checks that the checklist does not claim otherwise. The tool still does not rewrite any file this table lists as manual.

| Area | Automatic | Manual |
| --- | --- | --- |
| Repository URL | `package.json` `repository.url` becomes `git+https://github.com/GANTI-ORG/<slug>.git` | Replace `GANTI-ORG`. Issue, advisory and ADR links in `README*.md`, `SUPPORT*.md` and `SECURITY*.md` keep pointing at `ahliweb/awcms-one` |
| README, AGENTS, CONTRIBUTING and the other root documents | The `README` hero paragraph and the `SUPPORT` hero sentence, with their `.id` mirrors | The `README` title and its "This repo" table still read `awcms-one`. Rewrite them and `AGENTS.md`, and review `CONTRIBUTING*`, `GOVERNANCE*`, `SECURITY*`, `CODE_OF_CONDUCT*` and `docs/template*.md`, which still describe awcms-one and BjekMart. Keep historical attribution, then run `bun run docs:i18n:stamp` |
| Deploy image and Compose naming | `compose.yaml` (the local database): project name, container name, named volume | `compose.production.yaml` is not rewritten: its project, container, volume and image names and the `AWCMS_ONE_*` variables may name resources that already persist. Inventory them and change them only through a separate reviewed migration with a rollback; never search-and-replace |
| UI language | — | `template:init` does not write the locale: a derived repository builds in Indonesian (`id`). Set `SITE_LOCALE=en` for an English build; only the surfaces [`status.md`](status.md) names are translated ([ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md)) |
| UI/UX inheritance versus local adaptation | `DEFAULT_IDENTITY` and `DEFAULT_THEME_COLORS`, which feed the theme tokens, the manifest and the generated PNG icons | Fonts, layout, imagery and copy are inherited as they are. Adapt them locally and scope the change (for example to one `SITE_PROFILE`) so the other profiles keep inheriting the template; see [`ui-ux.md`](ui-ux.md) |
| Runtime pin and release metadata | `package.json` `version` becomes `0.1.0`; `awcmsOne.templateVersion` records the template version; `CHANGELOG.md` is reset to one entry; `.changesets/*.md` are cleared (once only) | The Bun pin (`packageManager`, `engines.bun`) is inherited as shipped; move it deliberately. The product's own changesets age from the day they are written (`audit:rilis` allows 20 files and 14 days), so plan the first release: [`.changesets/README.md`](../.changesets/README.md), [`rilis.md`](rilis.md). A version shown inside a subfolder built alone needs a declared mirror in [`tools/version-mirrors.json`](../tools/version-mirrors.json) (empty as shipped) so the release rewrites it |
| Status and branding links | `apps/storefront/.env.example`: `SITE_URL`, `SITE_NAME`, `SITE_DESCRIPTION`, `SITE_PROFILE` | [`status.md`](status.md) states awcms-one's own current state, not the product's: rewrite it. Check the contact, advisory and support links in `SECURITY*` and `SUPPORT*` |
| Upstream version drift | `awcmsOne.templateVersion` records which template version the repository started from | A repository made from the template has no `apps/cms` history. Record the ancestry once, keep the `awcms` remote main-only with `--no-tags`, merge each subtree sync with a merge commit, and set the repository to merge-commit-only before the first sync: "Compatibility and upgrade guidance" below |

### Turning off CI leg groups

A product that no longer needs a whole group of `local-ci/*` legs (for example the `template` group, which re-runs `template:init` against a disposable checkout and makes no sense once the repository is initialised) edits **one file**, `tools/ci/derived-product.ts`, and never the leg table in `tools/ci/legs.ts`. Set `DISABLED_LEG_GROUPS` to any of `"check"`, `"template"`, `"e2e"`, `"security"`; the template ships it empty, so every leg runs. `LEGS` and `LEG_CONTEXTS` then omit the disabled group, `bun run ci` and `ci:pr` run and post only the remaining contexts, and `--leg <context>` (or a `ci:*` shortcut) for a disabled leg stops with `Unknown leg context`. An unknown group name throws on import. Changing the product's branch-protection required checks to the remaining set stays a manual step; `tests/local-ci-legs.test.mjs` pins the template's contexts, so update its pinned list in the same change.

## Build profiles

`SITE_LOCALE` (`id` default, `en`) is a separate, independent build variable for the UI language; any profile builds in either. It is not set by `template:init`. See [ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md).

`SITE_PROFILE` (read at build time by `apps/storefront/src/config/profil.ts`, [#137](https://github.com/ahliweb/awcms-one/issues/137)) selects which page groups a build includes. Full reasoning: [ADR-0018 D2/D3](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md).

| Profile | Composition | What it is |
| --- | --- | --- |
| `toko` (default) | shared + toko + berita | Today's BjekMart shape — commerce and news together |
| `berita` | shared + berita | A news portal only, no commerce |
| `landing` | shared only | A company profile / landing site — pages, contact, SEO chrome; no commerce, no news |

### The profile matrix

Every file under `apps/storefront/src/pages/**` belongs to exactly one group. This table mirrors [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md#the-profile-matrix)'s own copy; that ADR's copy is the wave-0 contract, this one is kept current as pages actually move into `src/profil/<group>/pages/**`.

| Path | Group | Why |
| --- | --- | --- |
| `404.astro` | shared | Every profile needs a not-found page |
| `a11y-early.js.ts` | shared | Every profile carries the reading-preferences panel, whose early-apply script is served from here (source: `apps/storefront/src/lib/a11y-early.js`, never `public/`) |
| `akun/afiliasi.astro` | toko | Commerce affiliate dashboard |
| `akun/privasi.astro` | toko | The shopper's own data export and erasure (issue #529) |
| `akun/alamat.astro` | toko | Commerce address book |
| `akun/index.astro` | toko | Commerce account dashboard shell |
| `akun/pesanan.astro` | toko | Commerce order history |
| `akun/pesan.astro` | toko | Commerce customer-inbox thread |
| `akun/reservasi.astro` | toko | Signed-in shopper's own booking reservations (issue #386); with `?kode=` one reservation's deposit state and cancellation dialog (issue #387) |
| `akun/ulasan.astro` | toko | Commerce product reviews |
| `arsip/[yyyy]/[mm].astro` | berita | News monthly archive |
| `berita/feed.xml.ts` | berita | News RSS feed (posts) |
| `berita/index.astro` | berita | News front page |
| `berita/[slug].astro` | berita | News article |
| `booking/index.astro` | toko | Booking stay search, availability and server quote (issue #386) |
| `booking/pesan.astro` | toko | Booking hold, countdown and payment handoff (issue #386) |
| `buletin/index.astro` | berita | Newsletter subscribe page |
| `cari.astro` | toko | Product search (builds from `/index/produk.json`) |
| `cari-berita.astro` | berita | News search |
| `checkout.astro` | toko | Commerce checkout |
| `csp.json.ts` | shared | Every profile derives its own CSP artifact |
| `daerah/[slug].astro` | berita | News regional section |
| `daftar.astro` | toko | Commerce customer registration |
| `feed.xml.ts` | toko | Product RSS feed (not the news feed — `berita/feed.xml.ts` is that) |
| `flash-sale.astro` | toko | Commerce flash sales |
| `halaman/[slug].astro` | shared | Static CMS pages (privacy, terms, editorial, etc.) |
| `index.astro` | shared (per-profile variant) | Every profile has a home page; its content differs per profile |
| `index/berita.json.ts` | berita | Build-time news search index |
| `index/pengalihan-legacy.json.ts` | berita | Legacy news-URL redirect map |
| `index/produk.json.ts` | toko | Build-time product search index |
| `index/wilayah-kabupaten-[provinceCode].json.ts` | toko | Checkout address-region cascade (not a news region) |
| `index/wilayah-kecamatan-[cityCode].json.ts` | toko | Checkout address-region cascade |
| `index/wilayah-provinsi.json.ts` | toko | Checkout address-region cascade |
| `kategori/[slug].astro` | toko | Commerce category listing |
| `keranjang.astro` | toko | Commerce cart |
| `kontak.astro` | shared | Every profile needs a contact page |
| `manifest.webmanifest.ts` | shared | Every profile is an installable site |
| `apple-touch-icon.png.ts` | shared | Every profile has its own generated PNG app icons |
| `icons/[name].png.ts` | shared | Every profile has its own generated PNG app icons |
| `masuk.astro` | toko | Commerce customer sign-in |
| `mitra/[slug].astro` | berita | The institution/"Mitra" directory — a news partnership feature, not a commerce one (see ADR-0018's own edge-case note) |
| `newsletter/confirm.astro` | berita | Newsletter double opt-in confirm |
| `newsletter/unsubscribe.astro` | berita | Newsletter unsubscribe |
| `penulis/[slug].astro` | berita | News author page |
| `pesanan.astro` | toko | Commerce order tracking |
| `product-labels.css.ts` | toko | Commerce product badge styling |
| `product/[slug].astro` | toko | Commerce product detail |
| `produk.astro` | toko | Commerce product listing |
| `robots.txt.ts` | shared | Every profile needs its own robots rules |
| `rubrik/[slug]/feed.xml.ts` | berita | News rubric RSS feed |
| `rubrik/[slug]/halaman/[n].astro` | berita | News rubric pagination |
| `rubrik/[slug]/index.astro` | berita | News rubric front page |
| `sitemap-index.xml.ts` | shared | Every profile has its own sitemap |
| `sitemap-[n].xml.ts` | shared | Sitemap pagination |
| `tag/[slug].astro` | berita | News tag page |
| `theme-tokens.css.ts` | shared | Every profile has its own theme colours |
| `video/index.astro` | berita | News video listing |
| `video/[slug].astro` | berita | News video article |
| `wishlist.astro` | toko | Commerce wishlist |

**Totals:** shared 10, `toko` 26, `berita` 19 (55 total).

The shop's header scripts (cart count, wishlist, account link) are reached only through the `@profil/shop-header-scripts` and `@profil/shop-account-script` aliases of `apps/storefront/integrations/profil.mjs`, which are empty without the `toko` group, so `berita` and `landing` builds ship none of them ([#642](https://github.com/ahliweb/awcms-one/issues/642)). Referral capture (`?ref=`) stays on every profile by decision ([`docs/routing.md`](routing.md)).

### Navigation, sitemap, feeds, robots, CSP, and fixtures per profile

| | `toko` (default) | `berita` | `landing` |
| --- | --- | --- | --- |
| **Navigation** | Beranda, Produk, Flash Sale, Berita, Kontak, plus cart/wishlist/account icons | Beranda, Berita, Rubrik, Video, Buletin, Kontak | Beranda, static pages, Kontak only |
| **Footer legal links** | Shopping guide, privacy, terms, editorial, media guidelines, disclaimer | Editorial, media guidelines, disclaimer, privacy, terms | Privacy, terms only |
| **Sitemap sources** | All: `static-routes`, `static-pages`, `katalog-produk`, `katalog-kategori`, `katalog-product-detail`, `berita-front`, `berita-posts`, `berita-video`, `berita-rubrik`, `berita-daerah`, `berita-mitra`, `berita-tag` | `static-routes`, `static-pages`, and every `berita-*` source | `static-routes`, `static-pages` only |
| **Feeds** | Product feed + news posts feed + rubric feeds | News posts feed + rubric feeds | None |
| **Robots rules** | Disallows commerce per-visitor paths (`/keranjang`, `/checkout`, `/pesanan`, `/wishlist`, `/cari`, `/masuk`, `/daftar`, `/akun`, `/booking`) plus `/newsletter/*`, `/api/` | Disallows `/newsletter/*`, `/api/` | Disallows `/api/` only |
| **CSP `form-action`/`connect-src`** | `form-action 'self'`, `connect-src` widened to `PUBLIC_AWCMS_ORIGIN` (checkout/cart, and the booking pages, which add no further origin) | `form-action 'self'` only | `form-action 'self'` only |
| **Stub-CMS fixtures needed** | Every commerce fixture plus every news fixture (the hybrid build needs both) | `blog-posts.json`, `blog-terms.json`, `blog-institutions.json`, `blog-pages-public*.json`, `seo-redirects-legacy.json`, `regions-kalteng.json`, `ad-placements-active.json`, `analytics-pages.json` | `blog-pages-public*.json`, `store-settings-public.json`, `media-objects.json`/`media-public-origin.json`; no commerce or news-specific fixture |

### Install metadata (manifest, icons, iOS Home Screen)

Identical for all three profiles, and derived rather than rewritten ([ADR-0049](adr/0049-install-metadata-is-derived-at-build-time-and-the-ios-help-page-is-opt-in.md), issue [#428](https://github.com/ahliweb/awcms-one/issues/428)):

- **`/manifest.webmanifest`** has a stable `id` (`/`), `scope` and `start_url` (`/`), `display: standalone`, a `name` from the site identity, a `short_name` of at most 12 characters, and a `categories` hint per profile (`toko` shopping, `berita` news, `landing` business).
- **A `landing` build needs no CMS credentials** (issue [#535](https://github.com/ahliweb/awcms-one/issues/535)). With `SITE_PROFILE=landing` and `AWCMS_API_URL` unset, the build-time readers the profile reaches (`apps/storefront/src/lib/awcms/pages.ts`, `profil.ts`, `pemasaran.ts`, `media.ts`) return their empty values without a network call (`apps/storefront/src/lib/awcms/tanpa-cms.ts`): no CMS pages, the site identity from the build-time defaults and `SITE_NAME` / `SITE_DESCRIPTION`, empty store settings, no media host. `toko` and `berita` without `AWCMS_API_URL` still fail loudly, and `landing` with a URL reads the CMS as before. `PUBLIC_AWCMS_ORIGIN` stays required on every profile (it is also the CSP `connect-src`), and the Dockerfile keeps its `awcms_api_token` secret mount (pass an empty file for a credential-less image).
- **PNG icons** (`/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png`, `/apple-touch-icon.png`) are generated at build time from the first letter of `SITE_NAME` and the theme primary colour. Both are already on `template:init`'s "What it rewrites" list (`DEFAULT_IDENTITY`, `DEFAULT_THEME_COLORS`), so **init needs no new rewrite target and there is no BjekMart icon file to forget**. To use real artwork, replace the endpoints under `apps/storefront/src/pages/icons/` and `apple-touch-icon.png.ts`.
- **iOS metadata** (`apple-touch-icon`, `apple-mobile-web-app-*`, `mobile-web-app-capable`, `theme-color`) is static markup in `BaseLayout.astro`.
- **`/pasang-aplikasi`** is an optional "Add to Home Screen on iPhone" help page, **off by default**. Set `PUBLIC_INSTALL_HELP=1` (also `true`, `on`, `yes`) at build time to add the route, a footer link and one same-origin script that detects standalone mode. Off, none of it exists (no route, link, script or sitemap entry) and the CSP is the same either way. The page never asks for a notification permission and states that a browser tab cannot receive notifications once closed.
- **`/akun/notifikasi`, `/sw-notifikasi.js` and the "Notifikasi" card on `/akun`** are customer Web Push ([ADR-0048](adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md), issue [#431](https://github.com/ahliweb/awcms-one/issues/431)), **off by default** and `toko` only. Set `PUBLIC_CUSTOMER_PUSH=1` (also `true`, `on`, `yes`) at build time to add the opt-in settings page, a push-only service worker on the storefront origin and a card on `/akun` that stays hidden until the CMS reports the capability. Off, or in a `berita`/`landing` build (the flag is ignored there, with a warning), none of it exists: no route, no worker file, no card, no sitemap entry. Two switches decide whether a shopper ever sees anything: this build flag and the tenant's `customerPush` commerce feature in the CMS (off, the CMS answers the neutral `404` and the card and page stay hidden). They are not in `ROUTES` or the profile matrix above (a flag-gated page must not enter navigation or sitemaps), exactly like `/pasang-aplikasi`. See [`ui-ux.md`](ui-ux.md#customer-notifications-opt-in-settings-iphone-activation-and-safe-sign-out-issue-431) and [`deployment.md`](deployment.md#customer-web-push-storefront-build-flag-and-activation-checklist-issue-431).
- The manifest and icons live on the **storefront** origin. The default build registers **no service worker**; the CMS keeps its own admin PWA and `/push-sw.js` on its own origin. The only service worker the storefront can ever contain is the push-only `/sw-notifikasi.js` above, and `tests/storefront-tanpa-service-worker.test.mjs` pins that it is the only one and that it can do nothing but show a notification and handle its click.

## Sample seeds

`bun run db:seed:cms:profil <toko|berita|landing|contoh:borneojek-mart>` (equivalently, `bun run db:seed:cms -- --profil <name>`; [#139](https://github.com/ahliweb/awcms-one/issues/139), `tools/seed-cms.ts`) seeds one of:

- **`toko`, `berita`, `landing`** — small, neutral, fictional sample content under `tools/seed-data/profil/<profile>/*`: no real people, phone numbers, e-mails, or brand names — placeholder contacts use `example.com`/`example.id` and `+62 800 0000 0000`-style numbers. `toko` ships ≤ 20 products across ≤ 6 categories plus marketing/pages/terms; `berita` ships ≤ 15 posts across ≤ 5 rubrics, ≤ 3 informational author bylines, ≤ 4 pages, and the region/institution rows a `/daerah/{slug}` archive needs; `landing` ships a site profile, ≤ 4 pages, and contact details only. Placeholder images are generated SVGs under `tools/seed-assets/profil/<profile>/`. Every seed is idempotent (upsert by slug, safe to re-run) and validates against the shapes `apps/cms/openapi/awcms-public-api.openapi.yaml` already documents for the endpoints the seeder calls.
- **`contoh:borneojek-mart`** — the full BjekMart reference content, moved from its original location to `tools/seed-data/contoh/borneojek-mart/**`. `bun run db:seed:cms` with no `--profil` flag still targets this by default, so the live reference deployment's own workflow does not change; `tools/seed-borneojek-mart.ts` (the file that used to BE the seeder) is now a one-release deprecation shim that prints a notice and delegates to `tools/seed-cms.ts --profil contoh:borneojek-mart`.

`--dry-run` validates the chosen profile's seed JSON and prints an inventory summary without making any network call at all — safe to run against a database that already holds real content (see `docs/alur-kerja-pengembangan.md`'s "Seeding a profile locally" for the full runbook and why the shared local dev database is never seeded with a neutral profile).

## Formal documents (user guide and SOP PDFs)

`tools/dokumen-formal/` ([#538](https://github.com/ahliweb/awcms-one/issues/538)) renders a user guide and SOPs as PDFs from content files and an organisation profile, with versions, a draft/approved status and a `check` that fails when the committed manifest is stale. The template ships neutral sample content under `tools/dokumen-formal/contoh/`; `template:init` does not touch it, so a derived repository replaces that sample with its own content and profile. See [`dokumen-formal.md`](dokumen-formal.md).

## BjekMart as the reference example

BjekMart is not deleted when this repository becomes a template — it is **kept, explicitly labelled as the reference example**: a real, continuously-maintained, full deployment of the `toko` profile, five increments deep, that anyone starting from this template can look at to see what a completed build looks like. `bun run dev` with no `template:init` run at all still gives you BjekMart's own site, exactly as it has since increment 1; `template:init` is what turns this same tree into something else, once you choose to run it.

## Case study: OMES-Web, a derived product

[`ahliweb/omes-web`](https://github.com/ahliweb/omes-web) is the first product built from this template other than the reference deployment. Everything below was read from that repository, its releases and its issues on 25 October 2026; what it has not finished is marked open. It is a case study, not a dependency: nothing in this repository names OMES-Web in code, seeds, defaults or profiles, and nothing may ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)). Product-specific corrections stay in OMES-Web's own issues.

### Who owns what

| Surface | Owner |
| --- | --- |
| OMES-Web's `apps/cms` deployment, its PostgreSQL database and its `landing` public site | `ahliweb/omes-web`, created from this template (`awcmsOne.templateVersion` `0.12.0`) |
| Generic backend capabilities, including the OMES Control Center screens and the worker `enroll`/`poll`/`result`/`heartbeat` API that its `apps/cms` carries | `ahliweb/awcms`, arriving through the subtree sync |
| The native OMES host: installer, host jobs, release version, worker | `ahliweb/omes`, a separate repository with its own version (`0.6.0` when OMES-Web's issues were written, against OMES-Web's `0.1.0`) |
| The generic starting point | `ahliweb/awcms-one`: a bootstrap, never a runtime dependency |

OMES-Web's own [ADR-0021](https://github.com/ahliweb/omes-web/blob/main/docs/adr/0021-separate-omes-product-site-from-native-host-runtime.md) (status **Proposed** on the date read) chooses "Option A": two repositories joined by versioned contracts, over moving the website into native OMES (B) or merging both (C). The architecture is tracked in [OMES #350](https://github.com/ahliweb/omes/issues/350) and the native manifest in [OMES #352](https://github.com/ahliweb/omes/issues/352) (open). The product-side compatibility manifest is [OMES-Web #20](https://github.com/ahliweb/omes-web/issues/20), also open: **no such manifest exists yet**, and nothing here depends on one.

### What the product ran into

| Evidence (OMES-Web) | What it shows |
| --- | --- |
| [#19](https://github.com/ahliweb/omes-web/issues/19) (open): the root `AGENTS.md` still said "awcms-one re-platforms the borneojek-mart commerce store", `README.md` was titled `# awcms-one`, `docs/template.md` was the unadapted template text, `compose.production.yaml` used `awcms-one-production`, and `repository.url` read `git+https://github.com/GANTI-ORG/omes.git` | `template:init` leaves these alone by design; the checklist above now names each one. #19 forbids renaming the production Compose project, volumes, image tags, env keys, database roles or migration ranges as part of a documentation cleanup |
| The `v0.2.0` release notes: `DEFAULT_IDENTITY` still carried the template's BjekMart phone number and street address after `template:init` run without `--kontak-telepon`/`--alamat` | Fixed in this template as issue #233; the test above keeps it fixed |
| [#16](https://github.com/ahliweb/omes-web/issues/16) (open): the landing page hardcodes `Pre-alpha · v0.4.0` and a `v0.4.0` bootstrap URL, while the native repository's `VERSION` is `0.6.0` and a stable `v0.6.0` release was published on 2026-09-28 | A product page must not hardcode another product's version; the proposed fix reads a verified, pinned published release, never `main` or a floating `latest` |
| [#22](https://github.com/ahliweb/omes-web/issues/22) (closed): 8 waiting changesets, the oldest 28 days old against the 14-day bound, failed all four `template-init-smoke` legs | The release lifecycle is a gate in a derived repository too; #22 required fixing it through the release lifecycle, not by relaxing `audit:rilis`, and `v0.2.0` (2026-10-24) folded the waiting changesets into `CHANGELOG.md` |
| The commit "docs(changelog): relabel inherited awcms-one history": the inherited `0.1.0`–`0.12.0` entries now sit under one heading, "Inherited awcms-one template history (pre-fork, not OMES-Web releases)" | Without it the release tooling read them as the product's own releases. See "Changesets and CHANGELOG after a fork" below |
| [#23](https://github.com/ahliweb/omes-web/issues/23) (open): on 2026-10-24 `main` was unprotected and merge, squash and rebase were all enabled | A squash or rebase of a subtree-sync PR destroys the merge base the next sync needs. Read afterwards: `main` is protected and only merge commits are allowed (below) |
| [#17](https://github.com/ahliweb/omes-web/issues/17) (open): the last sync was upstream `8e9bce0c` ([PR #14](https://github.com/ahliweb/omes-web/pull/14), 2026-09-28) and 155 upstream commits were waiting | Syncs are audited and staged, not assumed safe; the plan is a dedicated branch with a merge commit |

### Anti-duplication rules

What a derived product must not copy, fork or restate, and where it goes instead:

- **The reference backend.** Never point production at this repository's live `apps/cms` ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) D1). The product owns its database, migrations, secrets and domains.
- **Generic capabilities into the product tree.** A capability other products would reuse is proposed to `ahliweb/awcms` (or here, with neutral naming and an ADR) and adopted back by release or subtree sync, never forked locally. Product-specific semantics stay in the product.
- **The product into the template.** No product name, copy, seed, default or profile of a derived product goes into this repository. Its neutral seeds (`toko`, `berita`, `landing`) stay neutral.
- **Another product's runtime.** OMES-Web's ADR-0021 rules out a second agent runtime and a shadow `omes_control` module in the product: the host stays in `ahliweb/omes` and the Control Center data and screens stay in the `apps/cms` the sync delivers.
- **Another product's release facts.** A version, installer URL or compatibility claim shown on a product page comes from that product's published release, not from a literal in the page (OMES-Web #16).
- **The template's identity prose.** `AGENTS.md`, `README`, `docs/template.md` and the rest of the checklist's manual column describe awcms-one until the product rewrites them. A derived repository that keeps them states the wrong owner, repository and purpose to every reader and agent.
- **Persisted names.** Compose project and volume names, image names, env keys, database roles and applied migrations are never renamed by search-and-replace; they are inventoried and migrated separately (OMES-Web #19, ADR-0021).
- **Upstream internals outside a sync.** A product changes `apps/cms` only through a dedicated subtree-sync PR or inside its own modules, listing each divergence in its `AGENTS.md` (OMES-Web #20 states the same rule as an acceptance criterion).

### Compatibility and upgrade guidance

**Subtree sync.**

- A repository created from the template has the files of `apps/cms` but not its history, so the first `git subtree pull` has no merge base. OMES-Web recorded the ancestry once with a no-change merge of the `awcms` commit its `apps/cms` matched (`git merge -s ours --allow-unrelated-histories <that commit>`, after confirming `git rev-parse HEAD:apps/cms` equals the template's own `apps/cms` tree, whose last sync is named in the template's `AGENTS.md`); every later sync was an ordinary three-way merge. Its `AGENTS.md` documents the step.
- Add the remote main-only and without tags, exactly as `AGENTS.md`'s "The subtree embed" section says. A plain fetch imports upstream's release tags, and `tools/rilis.mjs` then derives the next version from the wrong base; this template hit it on the clone that cut its own `v0.2.0`, and OMES-Web's `AGENTS.md` carries the same rule.
- Merge a sync PR with a **merge commit**, never squash or rebase, and never combine it with an unrelated change. Never renumber or re-touch a migration the sync delivered or one already applied.
- Audit the delta before pulling, as OMES-Web #17 plans for its 155 commits: read the upstream changelog and migrations, list the product's own divergences, regenerate (never hand-edit) `bun.lock` and the code inventories, and run the root and `apps/cms` gates. Where the client asset budget moved on both sides, carry both lineages, as OMES-Web's `v0.2.0` notes record.

**Repository settings.** GitHub's template flow copies files, not settings. OMES-Web's #23 recorded a new repository with all three merge methods on and an unprotected `main`. Observed on 2026-10-25, after the fix: only merge commits are allowed, squash and rebase are disabled, branch deletion after merge is on, and `main` is protected with twelve required status checks (up to date before merging), one approving review, no bypass for administrators, no force pushes or deletions, and conversation resolution required; linear history is deliberately off, because it forbids the merge commits a subtree sync needs. Issue #23 itself was still open when this was read. This repository's own settings are described in `AGENTS.md`; read them from GitHub before copying them, since the required check names depend on the CI a product actually runs.

**Changesets and CHANGELOG after a fork.**

- `template:init` clears the template's changesets and resets `CHANGELOG.md` to a single entry (once only). The product's own changesets then follow [`.changesets/README.md`](../.changesets/README.md): at most 20 waiting and none older than 14 days, which is what stopped OMES-Web's four `template-init-smoke` legs until it released.
- A repository initialised before the #476 fix kept the template's whole history in `CHANGELOG.md`. If it has, do what OMES-Web did: move those entries under one level-1 heading that says they are pre-fork, demote their version headings, and and have the release script write the product's first release above that block. OMES-Web changed its own `tools/rilis.mjs` and `packages/gerbang/lib/changelog.mjs` to make that work (a section stops at the heading; a first release is inserted before it). This template's release tooling has no such support, so a product that relabels must make the same change and test it.
- The product's version is its own. OMES-Web's `package.json` version (`0.1.0`, then `0.2.0`) is independent of the native OMES version, and the compatibility between them belongs in a manifest the product tests, not in the version number.

**Taking template improvements.** Adopt a later template release on purpose ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) D5): diff the release, apply it with the product's own migration and regression plan, and keep `awcmsOne.templateVersion` honest. It is a source-evolution relationship; the template being offline must never affect the product's availability.

## Status

Increment 6 (epic [#135](https://github.com/ahliweb/awcms-one/issues/135)) is complete; every mechanism in this document is real, tested, running code, not a plan.

| Date | Issue | What landed |
| --- | --- | --- |
| 20 September 2026 | [#136](https://github.com/ahliweb/awcms-one/issues/136) | [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (D1–D8), this document's skeleton, and the profile matrix (all 52 files under `apps/storefront/src/pages/**` assigned) |
| 20 September 2026 | [#137](https://github.com/ahliweb/awcms-one/issues/137) | `SITE_PROFILE` itself — `apps/storefront/src/config/profil.ts`, the `injectRoute` integration (`integrations/profil.mjs`), pages moved into `src/profil/<group>/pages/**`, `apps/storefront/.env.example`'s commented-out `# SITE_PROFILE=toko` default, and `ci.yml`'s 3-leg `Check (toko|berita|landing)` build matrix. `SITE_PROFILE` genuinely decides which pages a build includes, exactly as the profile matrix above describes |
| 20 September 2026 | [#139](https://github.com/ahliweb/awcms-one/issues/139) | `tools/seed-cms.ts`, with `--profil toko|berita|landing|contoh:borneojek-mart` and `--dry-run`, plus the neutral seed sets under `tools/seed-data/profil/{toko,berita,landing}/*` and placeholder SVGs under `tools/seed-assets/profil/**`; the BjekMart seed moved to `tools/seed-data/contoh/borneojek-mart/**`, unchanged in shape; `tools/seed-borneojek-mart.ts` became a one-release deprecation shim |
| 20 September 2026 | [#138](https://github.com/ahliweb/awcms-one/issues/138) | `bun run template:init` (`tools/template-init.ts` + `tools/template-init/**`), tested by `tests/template-init.test.mjs`, matrixed in CI by `.github/workflows/template-init-smoke.yml` (since issue #225, `bun run ci:template`'s `local-ci/template-*` legs). Its removal step and its `apps/storefront/.env.example` rewrite target #137's and #139's own landed layouts directly: `template:init --profil <p>` uncomments and sets the real `SITE_PROFILE` line #137 added, so a derived repository's build genuinely filters pages by the chosen profile from its very first build |
| 20 September 2026 | [#140](https://github.com/ahliweb/awcms-one/issues/140) | The docs sweep to this actual state (this page, `README.md`, `AGENTS.md`, the CI/routing/SEO/testing/deployment/workflow docs, `apps/storefront/README.md`, the `.claude/skills/` how-tos including the new `awcms-one-template` skill), the GitHub *template repository* flag, `packages/gerbang/audit-dokumen.mjs`'s `EXCLUDED_PATHS` cleanup, the knowledge-graph rebuild, and the v0.8.0 release that closed epic #135 |
| 25 October 2026 | [#476](https://github.com/ahliweb/awcms-one/issues/476) | The OMES-Web case study, anti-duplication rules and compatibility guidance (above); the post-init checklist, printed by `template:init` from `tools/template-init/checklist.mjs` and pinned by `tests/template-init.test.mjs`; the `CHANGELOG.md` reset no longer overwritten by the citation cleanup; the env-key and `CHANGELOG.md` additions to the no-BjekMart scan |

The three-legged `Check` matrix, `check-cms`, and all four `template-init-smoke` legs are required status checks on `main` (the latter promoted in issue #182 — see [`docs/alur-kerja-pengembangan.md`](alur-kerja-pengembangan.md) for the settings as verified).
