🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0068-private-files-of-commerce-live-in-the-private-bucket-and-are-refused-until-they-are-moved.id.md)

# ADR-0068 — Private files of `commerce` live in the private media bucket and are refused until they are moved there

- **Status:** Accepted
- **Date:** 23 December 2026
- **Decision maker:** ahliweb, the owner. Chosen on 23 December 2026 in the standard choice dialog: "Bucket privat terpisah (Disarankan)" (a separate private bucket, recommended). Recorded on issue [#647](https://github.com/ahliweb/awcms-one/issues/647).
- **Related:** issue [#268](https://github.com/ahliweb/awcms-one/issues/268), which introduced private files here; `awcms` ADR-0186, which adopted them upstream; [ADR-0031](0031-expenses-are-commerce-local-register-linked-petty-cash.md) D7 (expense receipts).

## Context

`commerce` hands out two kinds of private files: the receipt of an expense and the file behind a paid product. Issue #268 stored them in the bucket of the public media and marked them as private in the registry. The application never shows an address for such a file, but the bucket has one: whoever knows the key of a file can read it at the public address, without signing in and without the permission or the purchase that the application asks for.

AWCMS v11 adopted the private class from this repository and changed one thing. Private files live in a second bucket that has no public address, under a key pair of its own. Its media library signs a link only for a file that is recorded in that bucket.

The files that this repository has stored so far are all in the public bucket.

## Decision

### D1 — `commerce` follows upstream's rule, without a fallback

Both routes ask the media library whether the file may be served, and sign with the private key pair. A deployment without the private bucket serves no private file.

### D2 — A refusal says what the caller may know

| Situation                                            | Receipt                           | Paid product                                                 |
| ---------------------------------------------------- | --------------------------------- | ------------------------------------------------------------ |
| Not private, not verified, or in another bucket      | `409 EXPENSE_RECEIPT_UNAVAILABLE` | `409 RESOURCE_MISCONFIGURED` and a warning in the server log |
| The deployment has no private bucket                 | `502 PROVIDER_ERROR`              | `502 PROVIDER_ERROR`, only to a customer who bought the file |
| The customer did not buy the file, or lost the right | n/a                               | `403 ENTITLEMENT_REQUIRED`, whatever the state of the file   |

Every link that is issued leaves an audit event with the outcome and the id of the file. The key of the file is no longer in it.

### D3 — One command moves the existing files

`bun run commerce:private-media:relocate` reads and compares. With `--commit` it also moves. For each file it:

1. compares the original with the size and the checksum recorded at upload;
2. writes the copy to the private bucket, reads it back and compares it;
3. removes the original;
4. changes the bucket in the record and writes an audit event.

The record changes last. A record that names the private bucket therefore has no public copy, and a run that stops halfway is completed by the next one. A file that differs from its record, or that is in neither bucket, is left alone and named. The first kind stays readable at its public address until an operator deals with it; the upgrade guide says how.

### D4 — The command has the web role's login and both key pairs

The jobs' role `awcms_worker` may not change the bucket of a record (`sql/870`), and that stays so. After `news-media:reconcile` this is the second job that holds the private key pair. No schedule runs it.

## Options considered

- **Private bucket, old files refused until they are moved** (chosen). Once the command has moved every file, no private file can be read at a public address. Between the upgrade and that run, receipts and paid downloads are unavailable.
- **Private bucket, old files still served from the public one.** No interruption. The public address of an old file keeps working until somebody moves it, and nothing presses for that. A second path that signs with the public key pair stays in the code.
- **Keep one bucket.** Nothing to do for an operator. Every private file stays readable at the public address, and the 14 files that this repository changed or added in two upstream modules have to be merged by hand at every sync.

## Consequences

- An operator creates a bucket and a key pair before the upgrade and runs the command after it. The upgrade guide has the steps, including the cache of a CDN in front of the media domain, which can outlive the original.
- Uploading a private file also needs the private bucket. Without it the upload is refused.
- A link now always saves the file instead of opening it, because upstream signs it as an attachment. The button on the expenses screen says so, and it tells a file that is not available apart from an error that may pass.
- Going back to an earlier release means copying the moved files back to the public bucket.
- The local changes to upstream's media library are gone. Two files are added in its directory: `private-media-relocation.ts`, because only the module that owns a table may write to it, and `media-r2-writer.ts`, because the storage client of the library reads, lists and removes but does not write.

## Implementation record: issue #268

- `CAP-268-01`: a private file of `commerce` is readable only through a short-lived link that the application issued.
- `REQ-268-01`: a receipt and a paid download are signed for the private bucket, and refused when the file is not there (`TST-268-01`: `commerce-protected-media-download.integration.test.ts`, `commerce-register-expenses.integration.test.ts`).
- `REQ-268-02`: no refusal and no audit event gives away a key or a link (`TST-268-02`: the same two files).
- `REQ-268-03`: a file is moved without loss, a stopped run can be repeated, and a file that does not match its record is never touched (`TST-268-03`: `commerce-private-media-relocate.integration.test.ts`).
- `REQ-268-04`: only the web process and two named jobs receive the private key pair (`TST-268-04`: `media-private-download-route.test.ts`, `jobs-env-scoped-reach.test.ts`).
- `REQ-268-05`: the expenses screen does not advise another try for a file that is not available (`TST-268-05`: `commerce-expense-messages.test.ts`).
