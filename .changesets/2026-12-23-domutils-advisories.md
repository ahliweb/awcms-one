---
bump: patch
type: dependency
impact: internal
---

# Require domutils 4.1.0 or later

Issue #696. Six advisories for `domutils@3.2.2`, two of them high, were published on 22 December 2026, and `bun audit --audit-level=low` has failed on `main` and on every pull request since. The package is reached through `apps/cms > astro > svgo > css-select`, whose declared range does not admit the fix. A root `overrides` entry `"domutils": ">=4.1.0"` moves the workspace to 4.1.2.

- `svgo` passes its own adapter to `css-select`, so `domutils` is loaded but not called. `svgo` 4.1.0 writes the same bytes with the old and the new version for the 14 SVG files of this repository and for two files with style selectors.
- `apps/cms` has the same entry in its own `package.json` and `bun.lock`, from which its production images install. It is the fix that upstream merged as ahliweb/awcms#2243 (`dbe53752a`), taken before the next sync by the owner's decision of 23 December 2026, because the security check reads both lockfiles. The sync brings the same entry, so no lasting difference remains.
