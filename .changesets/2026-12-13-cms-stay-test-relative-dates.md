---
bump: patch
type: fix
impact: internal
---

# Stay test nights no longer expire

Closes issue #660. `local-ci/check-cms` failed on `main` and every PR from 2026-12-13 because one booking-stay integration test in `apps/cms` hard-coded 2026-12-10..12, which became the past. Upstream fixed it in ahliweb/awcms c43a4b76; this applies that commit unchanged under `apps/cms` ahead of the next subtree sync.

- The test now picks nights 30 and 32 days from today; the security-readiness trigger test gets an explicit 30 s bound.
- Test-only; no production code changes.
