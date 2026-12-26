🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.id.md)

# ADR-0066 — Migration numbers of both lineages interleave, and a local migration is recognized by its name

- **Status:** Accepted
- **Date:** 22 December 2026
- **Decision maker:** ahliweb, through the standard choice dialog: "Terima nomor berselang" (accept interleaved numbers), the recommended option.
- **Related:** [ADR-0001](0001-git-subtree-with-full-history-for-apps-cms.md); [ADR-0015](0015-commerce-migrations-live-in-the-reserved-9xx-range.md) and [ADR-0037](0037-the-commerce-migration-band-is-allocated-gap-first-and-widened-upstream.md), whose range rules this ADR replaces; `awcms` ADR-0130 (numeric order) and ADR-0186 (private media); [ahliweb/awcms#2231](https://github.com/ahliweb/awcms/issues/2231).

## Context

`apps/cms/sql/` is one flat directory that holds the migrations of two lineages: upstream's and this repository's. ADR-0015 kept them apart by number: upstream below `900`, `commerce` from `901`. ADR-0037 widened the upper band to `9999`, and `880`-`899` became the band for local changes to upstream modules.

The rule held only while upstream counted below `880`. Upstream v11.0.0 has 41 files numbered `880` or higher, up to `1001`. Thirty-three of their numbers are also used by a local file. Two of those upstream files, `890` and `891`, are this repository's own `880` and `881`, adopted with identical bytes.

The runner has no trouble with this. It orders files by the numeric value of the prefix, then by full name, and it records each file under its full name. Two files with one number are legal. What no longer holds is every statement and every test that reads the owner of a file from its number.

One effect of two lineages in one directory was always there and becomes frequent now. A fresh database applies all files by number. An already-migrated one applies upstream's new files after every local file it already has. The two databases reach the same schema only when the order of the two lineages does not matter.

## Decision

**D1. The name says who owns a file, not the number.** A file named `<number>_awcms_commerce_….sql` is this repository's `commerce` module. The local files that change an upstream module are few and listed by name in the test of D4 (today `882` and `883`). Every other file is upstream's and stays byte-identical to upstream.

**D2. A new local migration takes the next number above every file in the directory,** upstream's included, at the time it is written. It is applied last on a fresh database and on an existing one. The gap pool of ADR-0037 D1 is closed: a gap number is not used again, by `commerce` or by another local change.

**D3. A test proves that the order between the lineages does not matter.** The integration test `migration-order` builds two databases with the real runner. One applies every file by number, as a fresh database does. The other applies the files that existed before the last sync and then the rest, as an existing database does. Relations, constraints, policies, functions, grants and seed rows must be equal. When they are not, the sync adds a new local migration that restates the intended end state. An applied file is never edited.

**D4. A record says who owns each file, and a test holds it.** `apps/cms/tests/support/migration-lineage.json` lists upstream's files at the last sync, those that the sync added and the local files. One command writes it during the sync. The unit test `migration-lineage` replaces `commerce-migrations-range.test.ts`. It fails when:

- a file is on disk and not in the record, unless it is a `commerce` file or on the list of D1 and its number is above every recorded one (a gap number therefore fails);
- a recorded file no longer exists under its name;
- a recorded local file is neither `commerce` nor on the list of D1;
- two local files have one number, as two branches written side by side can produce.

**D5. The two adopted files are renamed in the ledger.** A database that has applied `880_awcms_news_media_objects_visibility.sql` and `881_awcms_media_library_media_download_permission.sql` runs one command before its next `db:migrate`. It renames the two ledger rows to upstream's `890_…` and `891_…`. It takes the same advisory lock as the runner, does both rows in one transaction, can be run again, and refuses when a new name is already recorded beside the old one or when the recorded checksum is not that of the file. Without this step `db:migrate` stops at `890`, because the constraint it adds exists. A fresh database needs nothing.

## Options considered

| Option                                     | Assessment                                                                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Interleave, recognize by name** (chosen) | No applied file changes and operators run one small rename. The number stops being a signature, so the test and the documents must say who owns a file.                              |
| Move the local files to a higher band      | More than 140 applied `commerce` files would need new names in every ledger and in every document that cites them. The band would again be a promise that only one side has to keep. |
| Ask upstream to renumber                   | Upstream released those files in v11.0.0. Every deployment on that version would need the ledger rename instead of ours.                                                             |
| A second directory for local files         | The runner reads one directory. A change to it is a standing divergence on the file every deployment runs, which ADR-0015 rejected.                                                  |

## Consequences

- `AGENTS.md`, the `commerce` README, `docs/pengujian.md`, `docs/research-commerce-bounded-contexts.md` and the skills stop stating a range and point here. ADR-0015 and ADR-0037 keep their text and get a note that names this ADR.
- The headers of `882` and `883` still mention the `880`-`899` band. They are applied files, so they stay as they are.
- Each sync writes the record once and gets the comparison from the integration suite. For v11.0.0 it found no difference between the two orders, although both lineages change 13 of the same objects.
- The comparison covers one sync at a time. A database that skips a release of this repository applies the files of two syncs in one run, an order that no test builds. Upgrading one release at a time avoids it, and the upgrade guide says so.
- Roles belong to the cluster, so the test cannot see an attribute of a role that depends on the order. For v11.0.0 a run with one cluster per order found none.
- A number that both lineages use is normal and not a defect.
- A repository derived from this template follows the same rule for its own migrations: above every file it has.

## Security, compliance and operations

Nothing changes at runtime. The rule protects a property that recovery depends on: a backup restored into an empty cluster and then migrated reaches the same schema as a database that was migrated step by step.
