---
bump: patch
type: dependency
impact: internal
---

# Require css-what 8.1.0 or later

Closes issue #655. `bun audit --audit-level=low` failed on `main`, and so on every PR, on three moderate advisories in `css-what@7.0.0` reached through `apps/cms > astro > svgo > css-select`. A root `overrides` entry `"css-what": ">=8.1.0"` moves the whole workspace to 8.1.0, the latest release and the first with the fixes.

- Root `package.json` and `bun.lock` only; `apps/cms` is untouched and receives the upstream fix (ahliweb/awcms#2070) with its next subtree sync.
- css-what 8 is ESM-only; `svgo@4.1.0` and `css-select@6.0.0` are already ESM.
