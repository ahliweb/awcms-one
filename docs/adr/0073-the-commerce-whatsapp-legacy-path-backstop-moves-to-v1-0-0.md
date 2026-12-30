🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0073-the-commerce-whatsapp-legacy-path-backstop-moves-to-v1-0-0.id.md)

# ADR-0073 — The commerce WhatsApp legacy-path backstop moves to v1.0.0

- **Status:** Accepted
- **Date:** 30 December 2026
- **Decision maker:** ahliweb, the owner. The postponement, D1 and D2 are choices made on 30 December 2026 in the standard choice dialog. The rest follows from them and from the rules of ADR-0054 and ADR-0070.
- **Related:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394); draft pull request [#704](https://github.com/ahliweb/awcms-one/pull/704) (the removal, built); [ADR-0070](0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) (the previous date); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (the end conditions, the evidence and D6, which asks for this ADR); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (the mode router); upstream `awcms` ADR-0133 section 6 under `apps/cms/docs/adr/`

## Context

ADR-0070 planned the removal of the legacy path for v0.25.0 and set v0.26.0 as the last release that can remove it. v0.25.0 was released with the path. On 30 December 2026 v0.26.0 is the next release and the evidence that ADR-0054 D2 asks for is still not there: neither #394 nor #704 holds a statement of a derived product or a record of the reference deployment. This is the fourth postponement.

## Decision

### D1 — The removal lands no later than v1.0.0

The removal is released when the evidence is there, and no later than v1.0.0 (owner decision). No minor release before it has to carry the removal. The rule of ADR-0070 D1 that a major release asks the question again is replaced by this date.

As in ADR-0070 D1, the two tables go in the removal release itself, by a migration that refuses to run while one of them holds a row, and the API aliases go in the minor release after it.

The options that were not chosen are v0.28.0, two further minor releases, and no date at all.

### D2 — Until then the template carries the path unchanged

This answers the question that ADR-0070 D2 asks of every further postponement (owner decision). `legacy` stays the default of `whatsapp_mode`, also for a new shop. The option that was not chosen is to freeze the path and make the upstream queue the default for new shops.

### D3 — What stays in force

- **ADR-0054:** D2 (the five end conditions, none relaxed), D3 (a date ADR changes no code), D4 (the evidence, with its dates replaced by D1) and D5 (what a derived product does before the removal release).
- **ADR-0070:** D5 (who owns what is missing), and the decisions of 22 December 2026 that its D3 repeats.

This ADR is a decision record only. It changes no code, migration, table or setting.

### D4 — The checks for the new date

- The v0.26.0 release notes name this ADR.
- The "not here yet" list in [`docs/status.md`](../status.md) states the date and cites this ADR.
- #704 links to this ADR.

If v1.0.0 is planned while the path is still there, ADR-0054 D6 applies again: a new ADR before that tag.

## Consequences

- Nothing changes for a shop today.
- The template carries two WhatsApp queues for as long as the version stays below 1.0.0. No minor release puts pressure on the date any more, so the removal depends on somebody collecting the statements of the derived products.
- Upstream `awcms` ADR-0133 wants the path gone by a stated release. That release is now stated, but it is later than the upstream rule of two minor releases.
