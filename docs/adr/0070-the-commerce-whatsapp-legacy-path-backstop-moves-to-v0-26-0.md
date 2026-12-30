🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.id.md)

# ADR-0070 — The commerce WhatsApp legacy-path backstop moves to v0.26.0

**Note of 25 December 2026:** the plan for v0.25.0 in D1 was missed, because no derived product has given its statement yet. v0.26.0 is now the last release that can remove the path. The decision itself is unchanged.

**Amended by [ADR-0073](0073-the-commerce-whatsapp-legacy-path-backstop-moves-to-v1-0-0.md) (30 December 2026):** the removal lands no later than v1.0.0, not v0.26.0. The text below is kept as decided.

- **Status:** Accepted
- **Date:** 23 December 2026
- **Decision maker:** ahliweb, the owner. D1 and D2 are two choices made on 23 December 2026 in the standard choice dialog, shortly after the choice to release v0.24.0 without the removal. The rest follows from them and from the rules of ADR-0054 and ADR-0061.
- **Related:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394) (the removal, phase 4); pull request [#704](https://github.com/ahliweb/awcms-one/pull/704) (the removal, built, still a draft); [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) (the previous date, v0.24.0); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (the five end conditions, the evidence, and D6, which asks for this ADR); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (the mode router and the guarded cutover); upstream `awcms` ADR-0133 section 6 under `apps/cms/docs/adr/`; [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (derived products own their shops); issues [#675](https://github.com/ahliweb/awcms-one/issues/675) (sending through Meta) and [#676](https://github.com/ahliweb/awcms-one/issues/676) (the API aliases)

## Context

Commerce can send a WhatsApp message in two ways: through its own outbox, the legacy path, or through the upstream queue. Upstream `awcms` ADR-0133 section 6 wants the legacy path deleted when five end conditions hold, and no later than a stated release. [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) set that release at v0.24.0.

v0.24.0 is being cut now, and the path is still there. ADR-0054 D6 asks for an ADR before the tag in that case. It states the new date, what has been evidenced and what has not, and who owns the rest. Because this is the third postponement, it also says whether the template should keep carrying the path at all.

**Why the date was missed:**

- **The removal is built, but its evidence is not there.** The work started on 22 December 2026, when the owner decided to build it for v0.24.0, and #704 was opened the next day. It may be merged only with the evidence of conditions 2 and 3. Those are facts about shops that derived products run.
- **Nobody has attested yet.** Neither #394 nor #704 holds a statement from a derived product or a record of the reference deployment.
- **v0.24.0 holds fixes that shops should not have to wait for.** On 23 December 2026 the owner chose to release it without the removal.

The release notes of v0.22.0 and v0.23.0 both named ADR-0061 and its date, so its checks worked. The date was known and was missed all the same.

## Decision

### D1 — The removal lands no later than v0.26.0, and v0.25.0 is the plan

The removal is released in v0.25.0 if the evidence is there by then, and no later than v0.26.0 (owner decision). The new anchor is v0.24.0, the release that first ships this ADR. v0.25.0 is the first minor release after it and v0.26.0 the second, which is the counting rule of upstream `awcms` ADR-0133. A patch release does not count. A major release would ask the question again in a new ADR.

Two steps are tied to the removal release instead of a version number:

- **The two tables go in the removal release itself,** by a migration that refuses to run while one of them holds a row. The owner chose this on 22 December 2026 (recorded on #394). ADR-0061 D1 allowed one more minor release for it.
- **The API aliases go in the minor release after it.** This is the rule of ADR-0054 D4, unchanged.

This decision replaces ADR-0061 D1. The option that was not chosen is v0.25.0 as the last possible release: one late statement would then have asked for a fourth postponement.

### D2 — Until then the template carries the path unchanged

This answers the question of ADR-0054 D6 (owner decision). `legacy` stays the default of `whatsapp_mode`, also for a new shop. Nothing changes for a shop that does nothing, and v0.24.0 does not wait for new work.

The option that was not chosen is to freeze the path and make the upstream queue the default for new shops. That needs new code around a path that is about to go: the guarded cutover refuses `upstream` while the upstream channel is not configured, so the new default would need its own rule for a shop without that channel.

The answer holds for this date only. Another postponement has to ask the question again.

### D3 — What stays in force

- **ADR-0054:** D2 (the five end conditions, none relaxed), D3 (a date ADR changes no code), D4 (the evidence, with the dates of its last paragraph replaced by D1) and D5 (what a derived product does before the removal release).
- **ADR-0061:** D4 (who owns the missing evidence) and D5 (no gate on a version number).
- **The owner's decisions of 22 December 2026, recorded on #394:** a deployment that never used the path may show that instead of `mode: upstream`. A deployment that sends through Meta stays on the last release that carries the path until #675 is done.

This ADR is a decision record only. It changes no code, migration, table or setting.

### D4 — What has been evidenced and what has not, on 23 December 2026

Checked against the tree this ADR is committed with, the draft #704 at `24212af34`, and issue #394:

1. **Every caller goes through the router, and the boundary test is green with an empty allowlist: built, not merged.** In this tree the allowlist `LEGACY_TABLE_FILES` has six entries, because it cannot be empty while the path exists. In #704 it is empty.
2. **Every tenant on every deployment is in `upstream` mode with zero non-terminal legacy rows: not evidenced.** There is no statement from a derived product and no `commerce:whatsapp:cutover --status` record of the reference deployment.
3. **The old rows are past their retention or purged: not evidenced.** No purge run is recorded for any deployment.
4. **The legacy jobs, screen, API paths and flag are gone, with the paths aliased first: built, not merged.** #704 removes both jobs, the screen and the mode, and keeps the old API paths as aliases. In this tree all of them are present.
5. **A migration drops the two tables, as a restore-class decision: built, not merged.** #704 holds the migration and the note on how to restore.

### D5 — Who owns what is missing

- **The owner of each derived product** owns conditions 2 and 3 for its shops. Two products are known: `ahliweb/web-irmbydus.com` and a second repository that was created from this template. Each hands back one of three statements: it has switched every shop (with the records that ADR-0054 D4 lists), it never used the path, or it does not adopt the removal release yet.
- **The operator of this repository** owns the record of the reference deployment.
- **This repository, through issue #394,** keeps #704 up to date and merges it when it carries the evidence. A known product without a statement at that moment is named there as not covered, as ADR-0054 D4 says, and stays on the last release that carries the path.

### D6 — The checks for the new date

- The v0.24.0 release notes name this ADR, the plan (v0.25.0) and the last possible release (v0.26.0).
- The v0.25.0 release notes announce the removal, or they name this ADR and say that the next minor release is the last possible one.
- The "not here yet" list in [`docs/status.md`](../status.md) states the date and cites this ADR.
- #704 links back to this ADR.

If v0.26.0 is missed too, ADR-0054 D6 applies again: a new ADR before that tag, never a silent slip.

## Consequences

- Nothing changes for a shop today, whichever mode it is in.
- The template carries two WhatsApp queues for one or two more minor releases. That is the cost of this decision.
- **A derived product should take its evidence before it adopts the removal release.** The command that shows it, `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`, is deleted together with the path.
- The documents that named v0.24.0 now name the new dates: `docs/status.md`, the Definition of Done walkthrough, the standards map and the ADR index. ADR-0047, ADR-0054 and ADR-0061 carry a note that points here. Published release notes are not edited.
- #704 and #676 still name v0.24.0 and v0.25.0 in places. They follow this ADR from now on and are corrected when `main` is merged into #704.
