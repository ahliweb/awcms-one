---
bump: patch
type: dependency
impact: internal
---

# CONTRIBUTING states the Bun 1.4.5 floor

The root pin is already Bun 1.4.5 (`packageManager` `bun@1.4.5`, `engines.bun` `>=1.4.5`, `apps/storefront/Dockerfile` `ARG BUN_VERSION=1.4.5`), the latest stable release (19 November 2026). The setup step in `CONTRIBUTING.md` still said `bun --version # >= 1.3.0, per engines.bun`, a floor `engines.bun` no longer has, so a contributor following it could start on a Bun that every `local-ci/*` leg refuses.

- `CONTRIBUTING.md` and its Indonesian mirror: `>= 1.3.0` → `>= 1.4.5`; mirror re-stamped with `bun run docs:i18n:stamp`.
- No code, image, lockfile or `apps/cms` change.
