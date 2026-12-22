---
bump: patch
type: fix
impact: internal
---

# OpenAPI bundle and conformance tests get a 30 s budget in apps/cms

Closes issue #663. Brings upstream awcms #2073 into the `apps/cms` subtree ahead of the next full sync: the bundle and family-conformance tests that run the bundler took 5-8 s on a loaded CI host and failed bun's 5 s default. Test-only.
