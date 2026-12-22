---
bump: patch
type: fix
impact: public
---

# `template:init` leaves a tree that passes `audit:data-pribadi`

`template:init` now leaves a tree that passes `audit:data-pribadi` (issue #651): `.env.example`'s `SEED_OWNER_EMAIL` is the placeholder `owner@<slug>.local` instead of `--kontak-email`, allow-list entries that no longer cover anything are dropped, and the audit is one of the gates the tool runs.
