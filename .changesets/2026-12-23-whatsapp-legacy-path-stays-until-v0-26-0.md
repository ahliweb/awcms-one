---
bump: patch
type: docs
impact: public
---

# The WhatsApp legacy path stays for now: removal planned for v0.25.0, no later than v0.26.0 (ADR-0070)

[ADR-0061](../docs/adr/0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) promised that commerce's own WhatsApp outbox, the legacy path beside the upstream queue, would be removed no later than v0.24.0. This release still carries it. [ADR-0070](../docs/adr/0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) (owner decision, 23 December 2026) sets the new dates: the removal is planned for v0.25.0 and lands no later than v0.26.0.

- **Nothing changes for a shop.** `legacy` stays the default until the removal release, also for a new shop.
- **Why it waits:** the removal is built ([#704](https://github.com/ahliweb/awcms-one/pull/704)), but it may only be merged when the known derived products have stated that their shops no longer use the path, or never did. None has yet.
- **What a derived product does now:** switch each shop to the upstream queue (runbook in `docs/deployment.md`), and keep the output of `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`. The removal release deletes that command.
- **In the removal release** the two legacy tables are dropped, by a migration that refuses to run while one of them holds a row. The old API paths keep working as aliases for one more minor release.
- **A shop that sends through Meta** stays on the last release that carries the path until [#675](https://github.com/ahliweb/awcms-one/issues/675) is done.
