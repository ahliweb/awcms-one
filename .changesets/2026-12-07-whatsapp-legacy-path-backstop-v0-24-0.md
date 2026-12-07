---
bump: patch
type: docs
impact: public
---

# The commerce WhatsApp legacy path is removed no later than v0.24.0 (ADR-0061)

This release, v0.23.0, is the first minor release after v0.22.0, which shipped [ADR-0061](../docs/adr/0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md). Under that ADR, the removal release for the commerce WhatsApp compatibility adapter and its legacy path ([#394](https://github.com/ahliweb/awcms-one/issues/394)) lands **no later than v0.24.0**, the next minor release. The aliases it introduces, and the migration that drops the two legacy tables, follow no later than v0.25.0.

A derived product that still runs a tenant in `legacy` mode should plan its cutover to `upstream` mode (ADR-0047) before v0.24.0. Every end condition of ADR-0054 D2 stays in force, and `legacy` remains the default until the removal release. This release changes no code, schema or table for it.
