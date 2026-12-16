---
bump: patch
type: dependency
impact: internal
---

# Require semver 7.8.6 or later

`bun audit --audit-level=low` fails on `main`, and so on every PR (it blocked `local-ci/check-toko` on #666), on one moderate advisory in `semver@7.8.5`: GHSA-rfgr-cjwv-66j6, a regular expression denial of service in range parsing (affects `>=7.0.0 <7.8.6`). It is reached through `@changesets/cli`, `astro > sharp` and `@astrojs/check`. A root `overrides` entry `"semver": ">=7.8.6"` moves the whole workspace to 7.8.6, the first fixed release (same minor and major).

- Root `package.json` and `bun.lock` only; `apps/cms` is untouched and receives the upstream fix with its next subtree sync.
