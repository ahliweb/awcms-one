🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](plan-identity-aware-rate-limit-adoption.id.md)

# Plan: adopting upstream's identity-aware rate limiting, and the profile regression that goes with it (issue #600)

A plan, not an adoption. It changes no runtime: nothing under `apps/cms/src/**`, no migration, no patch to the limiter, no new gate and no new ADR. It records what must be true before this template takes upstream's rate-limit work, how it will be taken, what must be tested when it is, and what is still not known. [Issue #600](https://github.com/ahliweb/awcms-one/issues/600) says so itself: "no changes to runtime now".

Every statement is marked:

- **observed** - read from a file, a command output or an issue on the date given, by the author of this document;
- **assumed** - reasoned from what was observed, not checked by running anything;
- **unknown** - not readable or not decided yet. Nothing marked unknown is filled in by a guess.

**Nothing in this document was executed against a deployment, a database or a Redis.** No local-CI leg, test suite or UAT result is reported here, because none was run for this document.

## 1. Pinned baseline

Read on **2 December 2026**.

| What | Value | Mark |
| --- | --- | --- |
| This repository, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` | observed |
| Embedded upstream revision of `apps/cms` (`ahliweb/awcms`) | `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8`, committed upstream 30 November 2026 17:37 UTC | observed |
| AWCMS version of that revision | v10.12.0 (`apps/cms/package.json`) | observed |
| Upstream release tag v10.12.0 | `765e52c7aca35e91a57ed24fc04a035176a32c95`; the embedded revision is later than the tag and is not itself a tagged release | observed |
| Upstream `main` at the time of reading | `c0311993ff796ee6e29dfca82d1bc137fedcf333` (1 December 2026 23:17 UTC), 73 commits ahead of the embedded revision, still version 10.12.0 in its `package.json` | observed |
| `apps/cms/src/lib/security/rate-limit.ts` in this repository | byte-identical to upstream's file at the embedded revision (`cmp` against the file fetched at that SHA) | observed |

### 1.1 The four upstream issues, as read on 2 December 2026

| Upstream issue | State | What actually exists | In the embedded revision? |
| --- | --- | --- | --- |
| [ahliweb/awcms#1503](https://github.com/ahliweb/awcms/issues/1503) - effective instance count is replicas x `APP_PROCESS_COUNT`; above 1 fails closed without Redis | **closed, completed**, 1 December 2026 | Implemented by upstream PR #1567, merged as `ed2e66edeab23f0deecea92ea5bfce198ef20245` | **No** (observed: the embedded revision is 39 commits behind that merge) |
| [ahliweb/awcms#1540](https://github.com/ahliweb/awcms/issues/1540) - shared counter lifecycle and refund atomicity | **open** | Upstream PR #1557 ("bounded counter lifetime and non-minting refunds") is merged as `f4199f81666182b68b99f144e3af998661b61a57`. The issue stays open for the real-Redis suite in CI (upstream PR #1702, open) and the two-process test. An owner comment of 30 November 2026 accepts refunds that are not idempotent per charge as a documented deviation. | **No** (observed: 26 commits behind that merge) |
| [ahliweb/awcms#1541](https://github.com/ahliweb/awcms/issues/1541) - identity-aware multi-dimensional admission and policy contracts | **closed, completed**, 1 December 2026, **as a research and specification deliverable only** | Two documents merged by upstream PR #1587 (`99b3d57464b11d3267588a683e51b080263d969b`): `docs/awcms/identity-aware-resource-admission-research.md` and `docs/awcms/resource-admission-specification.md`. The specification's own header reads: version 0.1.0, "PROPOSED specification, pre-Gate 9. Not an accepted ADR, not an implemented feature". The closing comment says each implementation follow-up becomes its own small issue after Gate 9. | **No** (observed: 56 commits behind that merge) |
| [ahliweb/awcms#1508](https://github.com/ahliweb/awcms/issues/1508) - two-process coherence, failure and scaling measurement for ADR-0172 | **open** | No linked pull request and no comment | not applicable |

Three consequences, all observed:

1. **None of the four is in this repository today.** The embedded revision predates every merge above.
2. **No upstream release contains any of them.** The newest upstream tag is v10.12.0, which is older than the embedded revision.
3. **The identity-aware part has no implementation and no accepted ADR upstream.** The closing of #1541 delivered documents. Upstream's `docs/adr/` at the `main` revision above ends at ADR-0176 and holds no ADR on identity-aware admission; the relevant accepted ADRs are upstream's ADR-0066 (shared rate limiting) and ADR-0172 (more than one process per node).

So the title of this plan names work that is, for its identity-aware half, **still waiting upstream**. Section 3 says exactly what it waits for.

The two owner comments on issue #600 (1 December 2026) recorded #1541 as open and listed six `commerce` callers. Both are superseded by this document: #1541 closed later the same day as a specification, and the caller inventory in section 2 is larger.
