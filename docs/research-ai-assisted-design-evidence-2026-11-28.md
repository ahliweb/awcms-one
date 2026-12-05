🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-ai-assisted-design-evidence-2026-11-28.id.md)

# AI-assisted design and specification evidence — reusable multi-profile template

- Version: 0.3.0
- Date: 2026-12-02 (first written 2026-11-28)
- Status: research complete, not a normative change or implementation. Every design item, control and mapping below is **proposed**; the rows marked "exists" in the evidence table are observations of the tree, not approvals.
- Related issue: #596. This version carries the evidence table, the per-artefact verdicts, the synthetic slice and the cost review that the issue asks for; the pull request that carries it closes the issue.
- Evidence snapshot: the default branch at commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` (`73da2a40e`), where `AGENTS.md` is blob `e74915e2d65554eb9d3f3ba3e57f2af12f207f26` and `docs/template.md` is blob `0336fe0d69bfdadde60264de5727a7b5b26ca679` (blob SHAs, not commit SHAs). Every count in "Evidence table" was measured on that tree on 2026-12-02. The takeover snapshot of v0.2.0 (`b95d76d54cbb482587ffb2b7ef6e409c48771838`) is superseded.

## Research method and evidence

A rapid review of primary public sources, not a systematic review and not a product trial. The research was prompted by public descriptions of commercial AI planning and design tools; those descriptions are vendor feature claims, not effectiveness evidence, so no product is named or assessed here. Only general functional concepts and open standards are used.

- Cui et al., a field-experiment study of developer productivity ([publisher page](https://doi.org/10.1287/mnsc.2025.00535)): **not verified at takeover** (the publisher page refused access). Its year, sample size and effect figures are not stated here and must not be quoted until checked.
- [METR 2025](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/): a randomized study of 16 experienced developers over 246 issues, reporting 19% longer completion time; the page marks the result as not current. The [2026 update](https://metr.org/blog/2026-02-24-uplift-update/) describes a changed study design and selection effects. Outcomes differ between studies: do not pool them or promise savings.
- [Perry et al.](https://arxiv.org/abs/2211.03622): in a bounded study, participants were more inclined to believe their code was secure; read as a security and overconfidence risk signal, not a rate.
- DORA 2025 report: its page summary was consistent with the use made here; the full PDF was not opened (no link is added here). A DORA ROI report exists, but its page gives only an update date (22 April 2026), not a publication year.
- ISO/IEC/IEEE 12207 (software life cycle processes) and ISO 9241-210 (human-centred design): **not verified at takeover** (the catalogue pages refused access); edition years are therefore not stated.
- [Design Tokens Community Group format 2025.10](https://www.designtokens.org/tr/2025.10/format/) is a final Community Group report dated 28 October 2025, not a W3C Recommendation. The [DESIGN.md draft specification](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) is dated 21 April 2026. Both are interoperability references, not mandatory tools.
- [NIST SSDF](https://csrc.nist.gov/projects/ssdf/publications): version 1.1 is final (February 2022); version 1.2 is a draft released 17 December 2025.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) is a W3C Recommendation published 12 December 2024.

## Boundary and proposed validation

This is a Bun/Astro/PostgreSQL template with its own reference deployment; a consumer repository owns its backend, data, domains and operations ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)). `SITE_PROFILE` is `toko`, `berita` or `landing`.

Proposed: review reuse of the canonical theme and tokens; the repository has no `DESIGN.md` at takeover, and existing design material lives under `design/`, so a DESIGN.md narrative would be new. Test profile-specific screenshots, a state inventory, `template:init` neutral branding and the absence of consumer data. Use the existing screenshot and local-CI conventions (see `docs/pengujian.md`) and compare against a baseline without replacing the architecture.

No consumer runtime dependency and no UAT here. Reusable foundations are promoted explicitly through their own upstream ADR and tests (the "Promotion is explicit" rule in `AGENTS.md`), not implicitly. There is no Lynx workspace in this repository ([ADR-0050](adr/0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md)).

## Evidence table: what exists, and what is only proposed (measured at `73da2a40e`)

The table was first written as a comment on issue #596 (1 December 2026). Each row was checked again for this version against the pinned tree; where the re-check differs from the comment, the row says so. Nothing was fetched from the vendor references, nothing proprietary is copied, and neither vendor page is evidence for any row.

| Artefact | State | Measured |
| --- | --- | --- |
| a `DESIGN.md` for the storefront | **does not exist** | no tracked file of that name; the only matches for a case-insensitive `DESIGN*.md` search are two README files under `design/` and their copies in the subtree |
| design tokens | **exist**, as CSS custom properties | **63** distinct custom properties declared across `apps/storefront/src/styles` (comments stripped before counting; a looser pattern reports 66 because it also matches three class-name modifiers that are not tokens) |
| stylesheets | **exist**: **11** hand-written, plus **2** generated at build time | the eleven in `apps/storefront/src/styles`: `global`, `a11y`, `berita`, `berita-chrome`, `toko`, `katalog`, `booking`, `akun`, `bagikan`, `dengar`, `iklan-popup`; the two generated ones are `apps/storefront/src/pages/theme-tokens.css.ts` and `apps/storefront/src/profil/toko/pages/product-labels.css.ts` (not in the comment's count) |
| brand values | **exist, from two sources** | the `theming` module of `apps/cms` at build time, and `apps/storefront/src/config/site.ts` as the fallback when `theming` has nothing published; `theme-tokens.css.ts` writes the six brand custom properties from whichever answered |
| brand entry point | **exists** | `template:init`: `--warna-primer` is validated as `#rrggbb` in `tools/template-init/cli.mjs`; `tools/template-init/color.mjs` derives the secondary shade, and the default accent is a fixed colour, deliberately not derived from the primary |
| accessibility evidence | **exists and gates** | `apps/storefront/tests/e2e/aksesibilitas.e2e.ts`: axe-core, impact `serious` or `critical`, tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, for every key page of the active profile (the comment said WCAG 2.1; the spec also carries the 2.2 AA tag) |
| responsive evidence | **exists and gates** | `apps/storefront/tests/e2e/responsif.e2e.ts` compares `document.documentElement.scrollWidth` with `window.innerWidth` at exactly two widths, **360 px and 1280 px**, for every key page of the active profile |
| screenshots | **captured, never compared** | `apps/storefront/tests/e2e/screenshots.e2e.ts` writes full-page images to the run's evidence directory for a human; no snapshot directory and no pixel baseline is tracked (the tracked images outside the subtree are three README pictures under `docs/assets` and four seed advertisements under `tools/seed-assets`, none of them a baseline) |
| profile isolation | **exists and gates** | `apps/storefront/tests/profil-routes.test.ts` and the matrix in [`template.md`](template.md), the first run by the root `bun test` of the check legs; `template:init` itself is exercised per profile by the `local-ci/template-*` legs |
| a DTCG token file | **proposed, deferred** | none exists; see the verdicts |
| a pixel baseline | **proposed, deferred** | none exists; see the verdicts |
| UAT evidence | **N/A here** | UAT is not run in this repository (owner decision, 19 November 2026, in [`AGENTS.md`](../AGENTS.md)); it belongs to each derived project |
| consumer brand assets | **N/A here** | no consumer asset or backend may enter the template (ADR-0024) |
| a Lynx or other non-Astro surface | **N/A here** | none exists in this repository (ADR-0050) |

Two rows carry the weight.

**Brand truth already has two sources.** A hand-maintained DTCG token file would be a third, and the first to drift, because neither `theming` nor `site.ts` would read it. That is the duplication step 3 of the issue guards against.

**Screenshots not being compared is a decision, not a gap.** The gate table of [`AGENTS.md`](../AGENTS.md) says the images are for human review and never compared against a committed baseline. A pixel baseline would make three required legs sensitive to font rendering and platform differences.

## Verdict per artefact

These are the research verdicts. None is an owner decision; each "propose" still `requires owner decision` before any issue is opened.

| Artefact | Verdict | Why |
| --- | --- | --- |
| axe, overflow and profile-route gates | **reuse unchanged** | already gating and already profile-aware |
| canonical `DESIGN.md` narrative | **propose (extend)** | it duplicates nothing, since none exists; its job would be to name the two brand sources, the stylesheet split and the three-profile matrix in one place. Writing it is implementation and needs its own issue |
| DTCG token source | **defer** | a third source of brand truth. Worth revisiting only as output generated from `theming` and `site.ts`, which is implementation |
| pixel baseline | **defer** | it trades a stable gate for a flaky one and would not see the blind spot named below either |
| the deterministic invariant family | **extend, later** | the existing checks assert invariants, not appearance, which is why they are stable; more widths or further DOM-level invariants buy evidence without rendering flakiness. Proposed only |
| UAT and consumer assets | **N/A** | owned by the derived project (ADR-0024) |

## One synthetic slice: the `toko` product listing

The slice is the product listing of the `toko` profile: `apps/storefront/src/scripts/produk-index-klien.ts`, its caller `apps/storefront/src/scripts/produk-listing.ts`, and `apps/storefront/src/styles/katalog.css`. It is a validation plan. None of the assertions below was run for this document, and no test was added.

What the code does, read at the pin: the first page of products is rendered at build time and is already in the DOM. The script fetches one static, same-origin file, `/index/produk.json`, once per page load, and filters, sorts and paginates it in the browser. It sends no credential and reads no session.

| State | How it is reached synthetically | Assertion | Status |
| --- | --- | --- | --- |
| success | the built index holds products | the grid is visible and the empty state is `hidden` | observed in code; proposed as a test |
| empty | a filter that matches nothing | the empty state is visible and the grid is `hidden` | observed in code; proposed as a test |
| loading | the index request is delayed in the test | the build-time first page stays visible while the request is pending | observed in code (there is no separate loading indicator); proposed as a test |
| error | the index request fails or answers non-2xx | **today:** the script logs a warning and continues with an empty index, so the next render shows the empty state; an error is not distinguishable from "no results" | observed in code. Whether a distinct error surface is wanted is `requires owner decision`; it would be a product change with its own issue |
| focus | keyboard traversal of the cards and the pager | every interactive element is reachable in DOM order and shows a visible focus indicator; the current page button is disabled and marked `aria-current` | proposed |
| responsive | 360 px and 1280 px | `scrollWidth <= innerWidth`, the existing check; the product listing is already a key page of the `toko` profile | exists |
| negative authorization | - | **N/A, with reason** (below) | N/A |

**Negative authorization is N/A for this slice.** The issue asks for it "where applicable", and here it is not: the page is anonymous. `produk-index-klien.ts` imports only a price formatter and catalogue types, and its single request is an unauthenticated read of a public static file, so there is no session to revoke and no `401` to receive. The issue comment's row (a revoked `cs_` customer session answering `401 UNAUTHENTICATED`) described behaviour this page does not have, and is corrected here. The row was marked N/A instead of moving the slice to an account page for two reasons: the product listing is the surface where the other six states sit together, and an account-page slice would need its own state inventory that this research did not make. The behaviour itself is real elsewhere: the account pages go through `apps/storefront/src/lib/akun-klien.ts`, which clears the stored session on `401 UNAUTHENTICATED` (ADR-0016 D3). A slice on such a page is a candidate follow-up, not part of this one.

**Deterministic screenshot strategy.** Capture each state at both widths into the run's evidence directory under a stable file name, and do not compare against a committed baseline. Deterministic here means the same states are always captured, not the same pixels. Fonts are self-hosted, so a later baseline would be less hostile than usual, but that is a separate decision with its own cost.

**The slice's blind spot.** A two-width check cannot see a layout that overflows only between 360 px and 1280 px; the docblock of `responsif.e2e.ts` says so itself. Extending the invariant family answers that. A pixel baseline at the same two widths would not.

## Acceptance criteria of issue #596, and where each is met

| Criterion | Met by |
| --- | --- |
| Evidence table distinguishes existing capabilities and proposals, includes N/A reasons | "Evidence table" (state column, three N/A rows with reasons) and "Verdict per artefact" |
| One synthetic slice covers empty/error/loading/success, focus, responsive, negative authorization where applicable and a deterministic screenshot strategy | "One synthetic slice"; negative authorization is N/A with its reason |
| Cross-spec drift returns to the originating spec or Gate 9; no invented UAT or CI evidence | "Evidence contract" (Gate 9 line) and "Outcome"; no test, CI leg or UAT was run for this document and none is claimed |

The Definition of Done's "reviewer decision" is not claimed here: it is made on the pull request that carries this version.

## Evidence contract (proposed)

- Steps 2 and 4: requirement and acceptance criteria, screen ID, review context and a synthetic prototype.
- Steps 5 to 8: explicit data, permission and operation, and a contract-generated mock when applicable.
- Gate 9: detect missing or conflicting links; corrections go back to the originating specification.
- Step 11: per-slice tests only after the applicable approval.
- Step 12: deterministic visual capture (a compared pixel baseline is deferred, see "Verdict per artefact"), plus manual and automated WCAG 2.2 checks; automation alone does not prove accessibility.
- Record observed, approved, inferred, unknown and proposed facts separately; pin the actual source SHA before any pilot. Where a UI is absent mark the item N/A. Reuse canonical artifacts instead of duplicating them.
- Measure time including review and rework, defect escape, task success and cost against a matched baseline. No fabricated tests, UAT or CI.

## Security and licensing (proposed)

Concept-only, independent adoption: no copying of proprietary assets or source, and no sending of confidential data to unapproved providers. Use synthetic fixtures, least privilege, redaction and licence review. Applicable Indonesian instruments are the personal data protection law ([UU 27/2022](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022); its article text was **not verified at takeover**, the page gives metadata only) and the copyright law ([UU 28/2014](https://peraturan.bpk.go.id/Details/38690/uu-no-28-tahun-2014); the page was reached, article text not shown). No compliance certification or performance result is claimed.

## Ownership and cost

**Ownership.** This repository owns the template's design evidence: the stylesheets, the tokens, the three profile builds and their gates. A derived application owns its own brand, assets, backend and UAT (ADR-0024).

**Cost.** This research adds no dependency, no service, no licence and no recurring cost: it changes documents only, and the root `package.json` and `bun.lock` are untouched. Its verdicts keep that true, since "reuse unchanged" costs nothing new. The three deferred or proposed items are not free and are not costed here: a `DESIGN.md` costs authoring plus upkeep whenever a stylesheet or profile changes; a pixel baseline costs stored images and reruns on three required legs; more widths cost e2e run time. Their size is `unknown` until an implementation issue measures it. No time saving or productivity figure is claimed for any of them.

## Outcome

The inspection that v0.2.0 left to issue #596 (ADRs, documents, code, CI conventions and overlap) is done and recorded above, so the research is complete. The only item worth an implementation issue is the `DESIGN.md` narrative, and opening it `requires owner decision`. The token source and the pixel baseline stay deferred for the reasons given. Cross-spec drift, for example a profile gaining a page that the matrix in [`template.md`](template.md) does not list, returns to that document and to Gate 9 and is not settled here. This note authorizes no implementation, dependency, release or gate approval.

## GitHub Projects lifecycle coordination (proposed, 2026-11-28)

Owner direction, general only: coordinate the applicable lifecycle steps through GitHub Projects (v2), integrated with existing project management and not as a second board or a replacement for repository authority. Template-only; profiles `toko`, `berita`, `landing`; consumer UAT and deployment stay in the consumer's issue and project. Existing work: #596.

- Steps 1 to 8: track research and specification deliverables with dependency, reviewer, acceptance criteria and evidence URL; no implementation issue before the applicable gate 9. The gate tracker references a recorded decision and never infers it from a board column.
- Steps 10 to 12: one canonical issue per S/M unit, native parent/sub-issue and blocked-by relations where supported, milestone, priority and assignee preserved; the PR references the issue and CI evidence. Steps 13 to 15: staging/UAT only if applicable, release-readiness evidence and decision. Steps 16 to 18: deployment, validation, monitoring and follow-up with release or incident evidence.
- Reuse the approved project and its existing fields; the field names (stage, assignee, priority, start, target) and their live values were **not verified at takeover**. Proposed status mapping: planned = backlog, ready = applicable definition of ready, running = claimed, waiting = dependency, review or approval, done = verified outcome, cancelled = cancelled with reason. The lifecycle step is a separate field or existing issue metadata, never inferred from the status. A gate rejection stays recorded even if the tracker closes. A closed-unmerged PR, a duplicate or not-planned issue, or missing evidence is never marked done automatically. Preserve owner, assignee and target; do not invent deadlines.
- Project membership and field changes: discover the live owner, number, access and field IDs; use the real issue URL or node ID, idempotent add, a dry-run diff, readback and reconcile; keep one canonical issue and distinguish PR items from work counts. No shared draft cards or confidential context. Review permissions, avoid broad seeding or status-automation conflicts, and never move an item across a visibility boundary automatically. The board is coordination only, never merge or deploy authority. No project membership was checked in this research.

References: [planning and tracking with Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects); [using the API to manage Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects); [issue dependencies](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies); [issue statuses](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses). These four GitHub documentation pages were **not verified at takeover**.

## Reference verification at takeover (2026-11-28)

Of the fifteen references checked in the original draft, eleven were supported (two with corrections applied above: METR counts 246 issues, not tasks, and its result is marked not current; the DORA ROI report has no publication year on its page), one was partly supported, and three could not be verified (Cui et al. and ISO 12207, both cited here and marked above, and ISO 25010, which this note does not cite). Two commercial-product references were removed rather than verified (see "For human review" in the pull request). Additionally checked: WCAG 2.2 (Recommendation, 12 December 2024) and UU 28/2014 as the copyright law (article text not visible). Marked not verified: the four GitHub documentation pages, ISO 9241-210 (access refused) and the article text of UU 27/2022. All checks were read-only, through page summaries rather than raw copies. This note makes no performance, test or compliance claim.

## Changelog

- v0.3.0 (2026-12-02): research completed. Re-pinned to `73da2a40e`. The evidence table, the per-artefact verdicts and the synthetic slice first written as a comment on issue #596 are folded in, each row checked again at the pin. Corrected against the comment: negative authorization is N/A on the anonymous product listing (the comment used a revoked customer session the page never has); the error state is recorded as it behaves today (it degrades to "no results"); two build-time stylesheets and the WCAG 2.2 AA tag are added to the counts. Cost and ownership review added; "Next decision" replaced by "Outcome"; acceptance-criteria mapping added.
- v0.2.0 (2026-11-28): takeover verification; rewording to proposed status; vendor product descriptions removed; unverifiable references marked; repository claims checked against the tree; index and changeset added; Indonesian mirror added.
- v0.1.0 (2026-11-28): initial research note and GitHub Projects coordination section.
