---
bump: patch
type: docs
impact: internal
---

# Adopt the internal orchestrator section v1.17.0, US English code rule, and development flow v2.21.0

Replaces the stale "Orchestrator & agents" table in `AGENTS.md` (and its Indonesian mirror) with the internal cross-portfolio standard's section v1.17.0: a mid-tier default orchestrator with need detection and stepwise escalation (EKS-23), EKS-17 to EKS-25 and the US English code rule EKS-27. The `.claude/agents/` set gains `pelaksana-kritis` and the read-only `peninjau-senior`, and the two existing executors are refreshed. The "Language" section now states the US English rule and its scope, and the product development flow section moves from v2.0.0 to v2.21.0 (steps 13-14 for an upstream, requirement identity, AI output quality). Docs and agent instructions only; no code, configuration, or CI changes.
