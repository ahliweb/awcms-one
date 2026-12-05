---
bump: patch
type: docs
impact: internal
---

# Research: controls for Hermes-assisted CRM in commerce (issue #590)

`docs/openbot-hermes-reference-2026-11-25.md` moves to v0.2.0 so that issue #459 has a checked starting point instead of an assumption: which commerce actions an agent may only draft, and which are mutations that an authenticated staff member (or a verified provider event) performs. Research only; no code, dependency, ADR or gate status changes.

- A draft versus mutation matrix, with the permission keys read in the source at `main` `73da2a40e` (upstream `c8beaf22`, AWCMS v10.12.0), and for each mutation whether it takes an `Idempotency-Key`, a step-up, a high-risk verb, a second person, and whether it can be undone.
- The rule that `accepted`, `delivered` and `unknown` are three different states, and that a model must never be the reason a payment or refund is shown as settled.
- A scoped correlation chain (customer message, draft, staff approval, provider send, receipt) with the data, retention and egress notes, and the ownership split of ADR-0024.
- A synthetic test specification (Given/When/Then, no test code) for duplicate send and refund, same key with a different payload, provider timeout, a revoked staff grant, a tenant mismatch and malicious chat content.
- OpenBot stays concept-only: no code, asset, skill or service is reused.
