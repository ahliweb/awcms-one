---
bump: patch
type: docs
impact: internal
---

# Hold the local-ci documentation to the leg table

Refs issue #652. `tests/local-ci-docs-parity.test.mjs` fails when the documents that name the twelve `local-ci/*` contexts (`AGENTS.md`, ADR-0021, `docs/pengujian.md`, `docs/alur-kerja-pengembangan.md`, with their mirrors) name a context `tools/ci/legs.ts` lacks, when the context list in `docs/pengujian.md` differs from the leg table, or when `tools/ci/cli/ci-pr.ts` sets an exit code other than the documented `0` and `1`.

- `docs/pengujian.md` (and its mirror) gain the list of the twelve required contexts and the `ci:pr` exit-code table.
- No workflow, runner or leg changes. This repository still has no GitHub Actions (ADR-0021): merging needs the twelve `local-ci/*` statuses from the trusted CI server.
