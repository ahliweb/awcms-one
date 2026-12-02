🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](agentic-engineering-loop-2026-12-02.id.md)

# Agentic engineering loop — AWCMS-One: template and profile verification

## Metadata

- Version: v0.1.1
- Last updated: 2026-12-02
- Changeset: corrected external references against sources read on 2026-12-02, added the Indonesian mirror, index rows and a changeset, and fixed internal references (docs only).
- Status: research proposal. Non-binding reference; not an ADR, not a Gate 9/15 decision, no install, no deployment. Items marked `proposed` are unapproved.
- Tracker: [#629](https://github.com/ahliweb/awcms-one/issues/629).
- Read baseline: `origin/main` at `73da2a40` (2026-12-01 commit date, read on 2026-12-02). The first draft cited the full SHA `73da2a40eb60a36a2a7c956f3267ff94e883a002`, which is the same commit. This is a documentation review, not a full code or CI audit.
- Authority: repo ADRs and the approved internal cross-portfolio standard take precedence over this document.

Status vocabulary: `verified` (read in a primary source on 2026-12-02), `reported` (a source says so; not opened directly), `proposed` (this document's suggestion), `deferred` (out of scope here).

## Repository-specific disposition

Reuse what the repo already has: the Bun workspace (`apps/cms`, `apps/storefront`, `packages/*`), the embedded CMS subtree, the static Astro storefront ([ADR-0007](../adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md)), the template with build profiles and idempotent init ([ADR-0018](../adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)), contract parity fixtures ([ADR-0058](../adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md)) and the template guide ([`template.md`](../template.md)).

- The template is not a consumer's production backend: derived apps own their backend ([ADR-0024](../adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).
- Generic foundation gaps go upstream, not into this repo ([ADR-0058](../adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md)).
- Preserve merge-commit-only subtree sync and the local-ci gates; do not add GitHub Actions ([ADR-0021](../adr/0021-zero-github-actions-local-ci-with-exact-sha-statuses.md)).

Deployment applicability: UAT belongs to the actual consumer repo; a staging claim needs an applicable ADR that proves a staging environment exists. None is claimed here.

## Candidate pilot (not run)

A synthetic checkout or landing slice, never real customer data, covering:

- `SITE_PROFILE` values `toko`, `berita` and `landing` ([ADR-0018](../adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)), with the profile build-smoke tests;
- `bun run template:init` run twice with no change on the second run;
- contract parity between `apps/cms` and `apps/storefront`;
- idempotency through the upstream store in `apps/cms`;
- the CMS against a real PostgreSQL, through the `local-ci/check-cms` leg;
- a storefront build and a consumer upgrade proof.

No Lynx app is added to this workspace; persona apps live in separate repositories ([ADR-0050](../adr/0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md)). Run checks only through the repo's local CI (`bun run ci:pr`). No API or schema change in this PR.

## Evidence and decision status

Each item below was checked on 2026-12-02. Where a page could not be opened, the item is marked `reported`.

- `verified` (source content): the Dosen Ngoding article (26 November 2026, no byline) describes one loop from a requirements interview ("grilling") to a retrospective. Its "Step 0, choose the stack" is the article author's own addition, not from the video. It runs one ticket per session with a clean context between tickets; blocked tickets wait and unblocked tickets run in parallel in sub-agents ("task graph" is this document's paraphrase). It reviews in a fresh-context sub-agent against the spec's acceptance criteria and code standards, assesses risk-based human review (reversibility and blast radius), uses stacked diffs, and prefers deterministic feedback (lint, type checks, tests, CI) over longer prompts.
- `verified` (source metadata): the Matt Pocock skills repository at commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643` (2026-11-30) exists and its root LICENSE is MIT. The AI Hero page lists the main skills of the idea-to-ship flow. Its v1.3 changelog entry (2026-10-05) records the convention rename from `CONTEXT.md` to `GLOSSARY.md`; the git commit that made the rename (`006a52b`) is dated 2026-09-17, so 2026-10-05 is a release date, not the date the file changed. No external source code is copied or installed. Pin provenance and review third-party notices before any later adoption.
- `verified` (research findings, via metadata and abstracts): Cui et al., Management Science (2026), pooled three field experiments with 4,867 developers and found +26.08% completed tasks (standard error 10.3%; the abstract says results vary across experiments). Becker et al., METR (2025), observed 19% longer completion time for 16 developers with moderate AI experience on 246 tasks in mature projects. The outcomes and settings differ, so the effect sizes are not comparable. The METR update of 24 February 2026 says the effect has likely changed and gives only very weak evidence on its size, with selection bias and measurement limits. Liu et al., TACL (2024), show that models use information at the start or end of a long context better than in the middle. Anthropic's context-engineering article describes compaction, structured note-taking and sub-agents. DORA 2025 describes AI's primary role as an amplifier that magnifies the strengths of high-performing organizations.
- Author's statement, not from the cited papers: no universal 120–150k token threshold is asserted here.
- `proposed`: an adaptive context budget calibrated by model, issue and evidence; independent review dimensions; a retrospective-to-guardrail workflow. No policy, benchmark result or production capability is asserted.
- `deferred`: installation, product code, dependency changes, model routing changes, global rollout, automatic merge or deploy, and policy changes, pending applicable review.

## Lifecycle mapping and operational method

| Loop            | Existing lifecycle mapping | Artifact                                               |
| --------------- | -------------------------- | ------------------------------------------------------ |
| Stack/ownership | 1                          | Existing ADR, owner and boundaries                     |
| Grilling        | 1–8                        | Open questions, requirements, glossary, ADR, prototype |
| Spec/tickets    | 9–10                       | DoR record, atomic issue and dependency graph          |
| Implement       | 11                         | TDD vertical slice, diff and tests                     |
| Review          | 12                         | Independent spec, standards, security, performance     |
| Release         | 13–17                      | Applicable staging/UAT, Gate 15, evidence and recovery |
| Retro           | 18 and after a session     | Root cause, proposed guardrail, follow-up issue        |

Rules of use:

- Small changes use the existing approved short path only when its criteria are met.
- No code before Gate 9 where applicable.
- No mega-PR and no automatic merge in conflict with repo policy.
- Risk-based human review does not replace required approvals.
- Feature flags and stacked diffs are options only if individually testable and approved. Direct production testing never substitutes for mandatory checks.
- A prototype is a marked disposable spike, not automatically production code.
- Keep the repo's stack and terms; do not create a competing glossary or standard.

## Context, verification and retrospective

Suggested handoff record (`proposed`): schema version, repository, issue, base and head SHA, stage, approved spec or ADR refs, permitted files and actions, changed files, actual test commands and results, failures, unresolved questions, next action and approval status.

- Store references rather than sensitive session contents.
- Validate live refs and scope at resume.
- Never infer approval from a summary.
- Use a fresh reviewer context pinned to the diff and spec.
- Use deterministic tests, lint and CI for mechanical violations, not growing prompts; shrink-only baselines only if the repo allows them.
- Retro findings return to the owning lifecycle step and require re-review where relevant.

## Risk and controls

| Risk                       | Control                                     | Evidence                                |
| -------------------------- | ------------------------------------------- | --------------------------------------- |
| Untrusted content or skill | Treat as data; least privilege, pin, review | Provenance and adversarial test         |
| Context loss               | Adaptive budget, verified handoff           | Resume scenario and stale SHA rejection |
| Scope creep                | Issue boundary, isolated worktree           | Diff and negative test                  |
| False test claim           | Independent verification                    | Exact command, exit status, commit SHA  |
| Security regression        | Threat/control trace, deny by default       | Negative test and CI                    |
| Irreversible change        | Risk gate, recovery proof                   | Approved decision and restore/rollback  |
| Data exposure              | Redaction, purpose limitation, retention    | Synthetic privacy test                  |

## Pilot measurement

Compare matched issue strata (risk, complexity, codebase familiarity, model and tool, date). Record:

- lead time, human review time, first-pass acceptance, rework;
- escaped defects, security regressions, context resets, handoff failures;
- token or actual cost and equivalent API cost, kept as separate figures;
- change failure and recovery.

Do not use LOC or issue count alone. Baseline and thresholds require an owner decision; no gains are invented. Report missing data and confounders. Pilot only when authorized.

## Standards and references

Applicability mapping, not certification. Editions below are `reported` by secondary sources (publisher listings, IEC webstore, ISO committee pages) unless stated; iso.org refused automated requests (HTTP 403) on 2026-12-02, so no iso.org page was opened.

- NIST SP 800-218 SSDF 1.1 (secure SDLC): `verified`, final, February 2022.
- ISO/IEC 42001:2023 (AI management): reported, published 2023-12.
- ISO/IEC 27001:2022 (ISMS): edition not verified this session.
- ISO/IEC 27002:2022 (controls): reported.
- ISO/IEC 27005 (risk): edition not verified; 2022 is listed, a newer edition may exist.
- ISO/IEC 27017:2026 (cloud): reported published 2026-07; one cached ISO page still showed "under publication".
- ISO/IEC 27018:2025 (PII in public cloud): reported.
- ISO/IEC 27034 (application security): a multi-part series; part and edition not verified.
- ISO/IEC 27701:2025 (privacy): reported, published 2025-10.
- ISO/IEC 20000-1 (service management): reported 2018 edition with Amd 1:2024; current edition not verified.
- ISO 22301 (continuity): reported 2019 edition with Amd 1:2024; base edition not confirmed directly.
- ISO/IEC 15408 (assurance when required): edition not verified.
- ISO/IEC/IEEE 12207:2026 (lifecycle): reported published 2026-04, replacing the 2017 edition.
- OWASP Top 10 for Agentic Applications and the Agent Control Standard, as referenced in the OWASP GenAI announcement of 1 September 2026.
- Indonesia: UU 27/2022 (PDP), PP 71/2019 (PSE), and UU 1/2024 (second amendment of UU 11/2008 on ITE). The JDIH page for UU 27/2022 shows inconsistent status fields ("Berlaku" and "Belum Tersedia"). Assess sector rules and later changes before any compliance claim.

Clause-level mapping and edition-specific verification of the other families are deferred.

1. Dosen Ngoding, _Kuliah AI Engineering pakai mattpocock/skills_: https://dosenngoding.com/blog/ai-engineering (read 2026-12-02).
2. Video: https://www.youtube.com/watch?v=Zr6_B27mMZc (only metadata checked: title, channel, upload date 2026-12-01; transcript not read and not claimed).
3. Matt Pocock, skills: https://github.com/mattpocock/skills/tree/fe3b143d813e0d9f0b22531e4e4c5f239745d643 ; https://www.aihero.dev/skills
4. Cui et al., Management Science (2026): https://doi.org/10.1287/mnsc.2025.00535 (checked through DOI redirect and Crossref; the publisher page returned 403).
5. Becker et al., METR (2025): https://arxiv.org/abs/2507.09089 ; update: https://metr.org/blog/2026-02-24-uplift-update/
6. Liu et al., TACL (2024): https://aclanthology.org/2024.tacl-1.9/
7. Anthropic: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
8. DORA: https://dora.dev/research/publications/
9. NIST: https://csrc.nist.gov/pubs/sp/800/218/final
10. ISO (not opened, see above): https://www.iso.org/standard/42001 ; https://www.iso.org/standard/27001 ; https://www.iso.org/standard/27017 ; https://www.iso.org/standard/27701 ; https://www.iso.org/standard/90219.html (12207:2026; the earlier `63712` link is the 2017 edition and was removed).
11. OWASP: https://genai.owasp.org/2026/09/01/owasp-genai-security-project-unveils-2026-top-10-for-llm-applications-new-agent-control-standard-and-sponsors-as-community-tops-30000-members/
12. JDIH BPK: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019 ; https://peraturan.bpk.go.id/details/274494/uu-no-1-tahun-2024

## Verification and rollback

Documentation-only. The reviewer checks source links, claim labels, confidentiality, metadata and the repo's gates. The local docs gates that fit the 60-second budget were run for this revision (see the PR body); the full local CI runs on the CI server. Revert this documentation PR if inconsistent.

Acceptance: evidence for each proposed pilot before any normative adoption. No runtime change, migration, deployment or production evidence.

## Changelog

- v0.1.1 (2026-12-02): corrected external references and claim labels, fixed the 12207 link, replaced internal references with checked ADRs and paths, added the Indonesian mirror, index rows and a changeset.
- v0.1.0 (2026-12-02): initial non-binding research and pilot proposal.
