---
bump: patch
type: structure
impact: internal
---

# Fail a stub build whose output holds a build secret or personal data

Nothing but naming and review kept the build token and personal data out of the static storefront (issue #639). Every stub-backed profile build now scans `dist/`: the stub token in any file, and personal data in `dist/client/` using the `audit:data-pribadi` detector. Findings name path, line and category only.

- `apps/storefront/tests/build-canary.ts`, run by `buildProfile()`; documented in `docs/pengujian.md`.
