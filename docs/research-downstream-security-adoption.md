🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-downstream-security-adoption.id.md)

# Downstream security adoption and session-abuse regression contract

- Version: 0.1.0
- Date: 2026-12-02
- Status: **proposed** research document, not a normative change or an implementation. It decides nothing, changes no ADR, and adds no runtime, migration or deployment change. Every disposition and every test below is a proposal.
- Related issue: [#595](https://github.com/ahliweb/awcms-one/issues/595)
- Dependencies named by the issue: [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405), [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482), local [#420](https://github.com/ahliweb/awcms-one/issues/420)

## 1. Baseline

Everything in this document was read against the revisions below. A claim is only as current as this table.

| Item | Value |
| --- | --- |
| This repository, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` |
| Upstream subtree embedded in `apps/cms` | `ahliweb/awcms` at `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` |
| AWCMS version of that revision | v10.12.0 |
| Merge commit that brought it in | `1b46d2a57` (PR #610) |
| Upstream `main` on the reading date | `c0311993ff796ee6e29dfca82d1bc137fedcf333`, 73 commits ahead of the embed (GitHub compare API) |
| Reading date | 2026-12-02 |

The embed is therefore **73 upstream commits behind** on the day this was written. Upstream work that landed in those commits is not in this repository and is marked as such wherever it matters below.

### How to read the evidence marks

- **observed**: the file named in the row was opened and read at the baseline above, or the issue was read through the GitHub CLI on the reading date.
- **assumed**: inferred from a comment, a name or a neighbouring file, not read end to end.
- **unknown**: not established. The row says why.

Nothing in this document was executed. No test, build, migration or CI leg was run to produce it, so no row is a test result.

### Identifiers

The issue asks to confirm real REQ, THR and PERM identifiers and to fabricate none. A search of `docs/`, `AGENTS.md` and the embedded upstream documentation found **no identifier of the form REQ-n, THR-n or PERM-n** in this repository. This document therefore cites none. The only permission identifier it uses is a real permission key read from the code (`media_library.media.download`).
