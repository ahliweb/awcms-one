🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](ai-quality-adoption.id.md)

# AI output quality and external concept adoption

- Version: 0.1.0
- Date: 2026-12-16
- Status: proposal, non-binding guidance; no normative change
- Related issue: #665

## Scope and status

Scope: template and reference deployment. `apps/cms` is a git subtree of `ahliweb/awcms` (upstream-owned) plus an Astro static storefront with build profiles `toko`, `berita` and `landing` (BjekMart is the reference deployment). This document changes neither; in particular, nothing changes inside `apps/cms`.

This document is non-binding guidance. Binding rules in this repository come only from its ADRs and `AGENTS.md`; this document changes none of them, adds no required check and imports no code, dependency, script or runtime behavior. Skills under `.claude/skills/` are procedures, not permission grants; this document is a local applicability profile and neither a skill registry nor a permission grant. For the standards evidence map (OWASP ASVS, ISO/IEC 27001, PCI DSS, UU PDP) see [aw-business-platform-standards-map.md](aw-business-platform-standards-map.md); this note does not restate it. It complements [AI-assisted design and specification evidence](research-ai-assisted-design-evidence-2026-11-28.md).

## Applicable checks

Review storefront pages, forms and role-aware admin screens; where the active build profile has them, include checkout, account and inventory flows. Test empty, error and loading states, keyboard use, mobile layout and real actions. For content, verify claims and rich-text XSS defenses.

- Before work: identify the task, the evidence, the existing design and architecture, and authorization. For UI without an approved direction, label the result as a draft; do not impose generic visual rules or introduce an alternate stack.
- For applicable UI and copy: verify actual behavior, truthful content, meaningful visual hierarchy, keyboard use and accessibility, responsive layouts, and permission, error and loading states. For code comments, preserve rationale, invariants, legal notices and safety constraints; do not edit executable code in comment-only reviews.
- For applicable API and cloud work: verify the contract, input validation, authorization, data isolation, retries and timeouts, secret handling and negative tests using approved tools. No new runtime or provider without approval.
- For reference analysis, use abstract patterns and original assets; do not clone protected expression. No unapproved external data, paid compute or vendor installers.

## Suggested evidence report

Suggested, not required: report PASS, FAIL, NOT RUN or N/A per applicable check, with the requirement, the command or artifact, the environment, the severity and the remediation. N/A comes with a rationale. Run the repository's own checks and the relevant visual, accessibility, security or contract tests; do not weaken existing checks. This document does not change any required check, gate or ADR. This docs change has not run product tests. Future implementation remains subject to the 18-step flow in `AGENTS.md` (gate 9 and gate 15 where applicable) and the local-ci merge gate (`bun run ci:pr`).

## Public references and licensing

Adoption is concept-only: no code, skill file, rule or asset was imported or copied.

- [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop): MIT, Copyright (c) 2026 Miqdad Badjuber; seven skills read for concepts only.
- The author's [public repositories](https://github.com/davidalfasunarna?tab=repositories) were reviewed as concepts only. `3d-engineering-video-claude-skills` is GPL-3.0 and was not imported. `azure-node-js-hands-on`, `big-data-ibm-watson`, `trail-backend`, `trail-backend-mvc` and `universalcoco` carry no licence file and grant no copy rights, so nothing was reused. `social-media` (MIT) is cited only as a concept reference. `http-deep-linking` is empty.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) where applicable.
- Any future import needs its own ADR and issue, a pinned revision, a licence and dependency audit, retained notices and recorded provenance.
