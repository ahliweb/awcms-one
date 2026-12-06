---
bump: minor
type: docs
impact: internal
---

# Gateway outage regression suite, build-profile non-leak check and the upstream adoption record (issue #566)

The resilience work of ahliweb/awcms#1409 (single half-open probe) and #1410 (outcome taxonomy) had been in the tree since the `ff876138` sync, but nothing proved that `commerce`'s own provider clients obey the new breaker rule, and nothing recorded what is and is not adopted. This change adds the proof and the record. No runtime behaviour changes and nothing under `src/` was touched.

- `apps/cms/tests/commerce-provider-outage.test.ts` (no database): for Midtrans, RajaOngkir, Fonnte and Meta, five 5xx answers, timeouts or connection errors open the breaker and the next call never reaches the wire; half-open admits exactly one concurrent caller; a failed probe re-opens; a 4xx about a WhatsApp message hands the probe back; an open breaker is never answered by another provider (WhatsApp, `log` payments, `log` rates).
- `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` (PostgreSQL, proven on the CI server): the legacy WhatsApp dispatcher under outage, consent and opt-out decisions unchanged by provider health in upstream mode, and courier lookups served from cache, never poisoning it.
- `apps/storefront/tests/profil-commerce-isolation.test.ts`: the import closure of `berita` and `landing` reaches no shop module beyond seven pinned edges, and the flag-gated push routes are injected for `toko` only. The seven edges (five browser-side, two build-time) are a recorded finding: the shared header and layout mount shop scripts on every profile. They are pinned shrink-only; gating them is a separate storefront change.
- `docs/gateway-resilience-adoption.md` (with its Indonesian mirror): the decision matrix. Upstream #1411 (fault injection, PR #1494) is NOT in the tree yet: the `c8beaf22` sync predates it, so it is recorded as no-go until the next subtree sync.
