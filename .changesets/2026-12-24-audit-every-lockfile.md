---
bump: patch
type: fix
impact: internal
---

# `local-ci/security` audits every lockfile, also the one of the CMS production image

`apps/cms/Dockerfile.production` installs from `apps/cms/bun.lock`. `bun audit` never read that file here: inside the workspace it reads the root `bun.lock`, whatever directory it starts in. Three moderate advisories in `css-what` stood in it until the sync to AWCMS v11, and no required check showed them. The OSV scan of the same leg does read both files, but it blocks only high and critical advisories that have a fix.

- The leg now runs `bun audit --audit-level=low` once for each tracked `bun.lock`, with the same dated exceptions. A lockfile below the root is audited on a copy outside the workspace (`tools/ci/lib/lockfile-audit.ts`, issue #723).
- **A new advisory that only the lockfile of `apps/cms` contains now blocks every pull request.** [`docs/alur-kerja-pengembangan.md`](../docs/alur-kerja-pengembangan.md) says what to do then.
