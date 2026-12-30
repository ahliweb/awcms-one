---
bump: patch
type: fix
impact: internal
---

# The readiness check for hardcoded secrets passes again (#791)

`security:readiness` in `apps/cms` no longer fails its critical check "No
hardcoded secret" on 15 lines that hold a label, a path, a role name or a
placeholder (#791). The scan also reads every non-overlapping match on a line now.
