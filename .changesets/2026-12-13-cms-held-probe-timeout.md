---
bump: patch
type: fix
impact: internal
---

# The held half-open probe no longer times out on a busy host

Closes issue #659. The concurrent half-open test in `apps/cms/tests/commerce-provider-outage.test.ts` holds its single probe on purpose, but used the 60 ms client timeout meant for the timeout tests, so a loaded CI host failed it with no `ok` verdict. That one client now gets a 10 s budget; the timeout tests keep 60 ms. Test-only.
