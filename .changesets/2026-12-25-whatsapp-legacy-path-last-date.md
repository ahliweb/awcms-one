---
bump: patch
type: docs
impact: public
---

# The WhatsApp legacy path is still here; v0.26.0 is the last release that can remove it

Commerce's own WhatsApp outbox, the legacy path beside the upstream queue, was planned to go in v0.25.0. This release still carries it, because the derived products have not yet stated that their shops no longer use it. [ADR-0070](../docs/adr/0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) allows one more minor release: the removal lands in v0.26.0 at the latest.

- **Nothing changes for a shop.** `legacy` stays the default until the removal release.
- **What a derived product does now:** switch each shop to the upstream queue (runbook in [`docs/deployment.md`](../docs/deployment.md)), keep the output of `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`, and state the result on [#394](https://github.com/ahliweb/awcms-one/issues/394). The removal release deletes that command.
- **A shop that sends through Meta** stays on the last release that carries the path until [#675](https://github.com/ahliweb/awcms-one/issues/675) is done.
