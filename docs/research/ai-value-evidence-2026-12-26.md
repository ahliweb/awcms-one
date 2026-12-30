🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](ai-value-evidence-2026-12-26.id.md)

# AI value evidence across AWCMS-One template profiles

## Metadata

Version: v0.1.0  
Last updated: 2026-12-26  
Status: PROPOSED — F0/REF research; no runtime execution  
Changeset: initial evidence protocol and case  
Repository/base: ahliweb/awcms-one@caaef3f9cfde053f115a62997e70f360c19ad9c8  
Issue: #779; related: #629; ADR-0024, ADR-0021, current status

## Purpose

Research shows highly contextual AI outcomes (Peng 2023 and METR 2025 differ across tasks and populations; DORA 2025 is observational). Occupational exposure does not equate to job losses (ILO 2025/ASEAN 2026). Do not adopt 10x speed, 90% savings or layoff claims as targets. This proposal refines the existing work with repository-specific acceptance evidence, rather than creating a parallel standard.

## Template reuse exercise

Compare matched initialization slices for toko, berita and landing in disposable workspaces. This is reference-template research only, not a shared production backend or consumer integration.

| Profile | Synthetic exercise | Required evidence |
|---|---|---|
| toko | Initialize a separate product identity with commerce and news fixtures | profile configuration, contract, template initialization, build, E2E |
| berita | Initialize a news site with synthetic content | no unexpected commerce requirement, build, E2E |
| landing | Initialize landing with synthetic copy | static pages, profile behavior, E2E |

Use a clean checkout at the exact base SHA and agreed test harness; record template initialization (`bun run template:init`) inputs without secrets, elapsed time, human effort, rework and outputs per profile. Compare repeated initialization only within documented idempotency expectations; do not assume repetition is supported. Run required local-ci contexts on the exact PR head via trusted CI only when approved (ADR-0021, no GitHub Actions). Check [current status](../status.md); do not claim unsupported capabilities. Do not modify the embedded CMS or upstream migrations. Generic gaps follow upstream module admission. Each consumer owns its database, domains, data, deployment, UAT and product-specific backend. All profiles NOT RUN; no customer data or token. Accept only if all applicable gates pass, scope and ownership are intact, and reproducible evidence is attached.

## Acceptance criteria

Three profile cards record the command, SHA and local-ci outcome, using UNKNOWN/NOT RUN when absent. No consumer data or upstream modifications.

## Proposed evidence protocol (not a new gate)

Capture run ID, task class, acceptance criteria, base/head SHA, fixture and contract version, provider/model/version and effort if available, human active time (planning/review/rework), elapsed time, CI/queue, estimated model cost and actual billed cost separately, retries/failures, review findings and evidence links. Do not collect raw prompts, secrets, personal/customer data or employee rankings. Unknown is not zero; distinguish NOT RUN, FAIL, PASS and SKIPPED.

Cost per accepted slice = comparable total cost of all attempts (including failed attempts, retries and review) / count of accepted slices. Calculate only for a positive denominator and known coverage. Keep estimated and actual bases separate, reconcile charges and date FX conversion where applicable; avoid double counting. Use task cycle time; deployment lead time only for real deployments.

Match complexity, criteria and fixtures; pre-approve window, model, sampling, budget, acceptance criteria and attempt limits. Use independent blinded review when practical; record selection bias and learning effects. Security, isolation, contracts and required gates are hard rejects, never compensated by speed. Stop on high-risk findings or incidents. No production testing. Use a two-month baseline where available or UNKNOWN. No savings target has been validated. Reuse existing pilot work whenever it covers the question.

Trace Goal → AC → Threat/control → Contract/Data/Auth → Issue → Evidence → Review → Decision. ISO/IEC 27001, 27002, 27005, 27034, 27701 and 42001 and NIST SSDF/AI RMF are control references, not certification claims. Minimize data and apply access control, retention and human review under UU PDP, PP 71 and repository policy. No governance, release or readiness status change.

Current evidence: source/repository inspection only; pilot NOT RUN, no measured savings, CI/review pending. Adoption, gate changes and production require separate approval. Rollback for this docs-only proposal is a revert if merged; no migration or production impact.

## References (checked 2026-12-26)


- Peng et al. (2023), controlled HTTP-server task: https://arxiv.org/abs/2302.06590
- METR (2025), experienced open-source developers: https://arxiv.org/abs/2507.09089 ; 2026 methodological update: https://metr.org/blog/2026-02-24-uplift-update/
- DORA (2025), AI as organizational amplifier: https://dora.dev/research/2025/dora-report/
- ILO (2025), occupational exposure: https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure
- ILO (2026), ASEAN exposure brief: https://www.ilo.org/sites/default/files/2026-07/ILO%20Brief%20ASEAN%20AI%20v11%20clean.pdf
- NIST SSDF: https://csrc.nist.gov/projects/ssdf ; AI RMF GenAI profile: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- ISO/IEC 42001:2023: https://www.iso.org/standard/42001 ; UU 27/2022: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; PP 71/2019: https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019


## Changelog

- v0.1.0 (2026-12-26): initial research draft, no runtime change.
