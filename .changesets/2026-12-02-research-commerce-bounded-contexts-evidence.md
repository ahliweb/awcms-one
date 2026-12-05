---
bump: patch
type: docs
impact: internal
---

# Commerce bounded-contexts research carries its audit (issue #601)

The audit that issue #601 asks for existed only as a comment on the issue, while [`docs/research-commerce-bounded-contexts.md`](../docs/research-commerce-bounded-contexts.md) still said it was "not done". A reader of the repository alone would have concluded the opposite of what was known, so the evidence now lives in the document (v0.3.0).

- Re-pinned to `main` at `73da2a40e` and the `apps/cms` subtree at upstream `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0); every count was measured again at that pin.
- The evidence matrix is in the document: layer, HTTP adapter, route, migration, table and port counts, and the seams that are enforced today.
- One list of fifteen logical contexts replaces the ten of v0.2.0, with file counts and the clusters it does not name.
- One gap is stated (nothing verifies a boundary between contexts inside the module) with one proposal, a static check. It is proposed only: no gate, ADR or issue is created, and it needs the owner's approval.
- One claim of the issue comment is corrected: `packages/kontrak` is not imported by `apps/cms`; the dependency runs one way.
- No runtime, SQL, contract or gate change. ADR-0008 (one module) and ADR-0024 (the consumer owns its backend) stand.
