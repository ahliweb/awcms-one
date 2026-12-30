🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](ci-cd-hybrid-roadmap.id.md)

# Portable CI/CD for the AWCMS-One template

## Metadata

- Version: `v1.3.0`
- Last updated: `2026-12-31`
- Changeset: `The runner model follows ADR-0063: the legs run on GitHub Actions, and the local gate is a supplement. The exit codes are linked.`
- Type: `reference`

Status: implementation proposal; nothing in this document changes a workflow, host or secret. Tracking issue: https://github.com/ahliweb/awcms-one/issues/652.

## Scope (P1)

- Map the CI that already exists under `tools/ci/` and `bun run ci:pr`; do not rewrite it. The leg table in `tools/ci/legs.ts` is the single source of truth for the twelve `local-ci/*` contexts that branch protection requires.
- Keep the concerns separated by leg: lint and typecheck, CMS with PostgreSQL RLS and ABAC, tenant isolation, integration and Playwright E2E, security (`local-ci/security`), and the Astro/React/Bun build and template legs.
- Runner model ([ADR-0063](adr/0063-ci-runs-on-standard-github-hosted-runners-and-the-local-gate-becomes-a-supplement.md), which amends ADR-0021): `.github/workflows/ci.yml` runs the twelve legs as twelve jobs on standard GitHub-hosted runners. The same leg runners also run on a trusted CI server with `bun run ci:pr`, which posts the `local-ci/*` statuses for the exact commit. Branch protection still requires those statuses; the change to the names of the Actions jobs is the owner's. A second workflow needs its own ADR and the owner's approval. A work machine runs only the cheap gates before a push (see `AGENTS.md`, "Where the legs run").
- Follow the data architecture in the ADRs (PostgreSQL with RLS, R2 and Workers where an ADR admits them); do not add SQLite or Supabase Storage. Use synthetic data and mock external services.
- Keep an isolated Docker integration profile and record evidence against the exact commit SHA.
- Release evidence: artifact digest, SBOM and signature material for release images are already produced by `tools/release/` (`evidence.mjs`, `images.ts`); provenance claims need a verified source before they are written down. Staging and UAT only where an implementing product repository has them: UAT is not run in this repository.
- Downstream validation: exercise the template legs (`local-ci/template-*`). The exit codes are documented in [`pengujian.md`](pengujian.md) for `ci` and `ci:pr` and in [`template.md`](template.md) for `template:init`.

## Contract and acceptance

- Review `AGENTS.md`, the ADRs, the tracking issue and the existing pipeline before changing anything; the same canonical entrypoints are used by local and hosted verification.
- Record, per run: pinned dependencies and tools, exit status, resource profile, exact commit SHA, pipeline digest, test report, and artifact digest where relevant. `NOT_RUN` is never `verified`.
- Required checks must be `SUCCESS` (all twelve `local-ci/*` contexts on the PR head SHA); human approval follows the branch-protection policy; a release lock and a rollback step exist before a release.
- This documentation change does not modify workflows, hosts or secrets. The index and changelog are updated with it.

## References

- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [NIST SSDF](https://csrc.nist.gov/pubs/sp/800/218/final)
- [SLSA](https://slsa.dev/)

## Ansible and DevSecOps (validated 2026-12-12)

Ansible is not a dependency of the template or of its CI (no Ansible content exists in this repository, searched 2026-12-12). Infrastructure roles for runners, test databases, health checks and deploys belong in an operator repository, with a separate inventory and a trusted artifact digest.

Security tests cover cross-tenant RLS and ABAC, private R2 objects and signed URLs, Workers policy, Turnstile and secret handling, each only as far as the feature actually exists. Tests use synthetic data and mocks; the template does not claim a staging or UAT stage it does not have.

DevSecOps end to end: threat model and data classification, review, secret, SAST and SCA scanning and IaC lint where the ecosystem applies, pinned dependencies and toolchain, SBOM and signing by artifact type, negative, integration and security tests, a release gate and least-privilege deployment, and monitoring, drift, CVE, incident and rollback handling. Reuse the existing pipeline and controls; add no redundant scanner.

If an operator uses Ansible, it uses a reviewed role and inventory and a pinned, isolated execution environment. Check mode is not a sandbox. Preview credentials are read-only. Approval is bound to the plan, the target and the digest. No free-form shell, no free-form extra variables, no secrets sourced from a pull request. Tests: syntax and lint, idempotence over two runs, and postconditions. Evidence names the exact SHA, toolchain, policy and artifact digest; `NOT_RUN` is not `verified`. Nothing in this document runs or deploys anything.

References: [Ansible check mode](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html), [SSDF](https://csrc.nist.gov/pubs/sp/800/218/final), [SLSA](https://slsa.dev/).

## Changelog

### 2026-12-31 - v1.3.0

- Runner model corrected to ADR-0063: GitHub Actions runs the legs, the local gate is a supplement. Links to the documented exit codes.

### 2026-12-12 - v1.2.0

- Rewritten in English with an Indonesian mirror; runner claim corrected to ADR-0021 (zero GitHub Actions, `local-ci/*` statuses); release-evidence and Ansible claims reconciled with the repository.

### 2026-12-12 - v1.1.0

- DevSecOps and Ansible plan.

### 2026-12-12 - v1.0.0

- Baseline roadmap; no runtime change.
