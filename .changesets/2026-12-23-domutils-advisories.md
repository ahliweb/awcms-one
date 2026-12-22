---
bump: patch
type: dependency
impact: internal
---

# Require domutils 4.1.0 or later

Part of issue #696. Six advisories for `domutils@3.2.2`, two of them high, were published on 22 December 2026, and `bun audit --audit-level=low` has failed on `main` and on every pull request since. The package is reached through `apps/cms > astro > svgo > css-select`, whose declared range does not admit the fix. A root `overrides` entry `"domutils": ">=4.1.0"` moves the workspace to 4.1.2.

- `svgo` passes its own adapter to `css-select`, so `domutils` is loaded but not called. `svgo` 4.1.0 writes the same bytes with the old and the new version for the 14 SVG files of this repository and for two files with style selectors.
- Root `package.json` and `bun.lock` only. `apps/cms/bun.lock`, which the production images of `apps/cms` install from, still holds 3.2.2; upstream tracks the same fix in ahliweb/awcms#2242.
