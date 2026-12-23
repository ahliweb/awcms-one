---
bump: minor
type: structure
impact: public
---

# Expense receipts and paid downloads need the private media bucket

Private files of `commerce` are now served from AWCMS v11's private bucket only ([ADR-0068](../docs/adr/0068-private-files-of-commerce-live-in-the-private-bucket-and-are-refused-until-they-are-moved.md), [#268](https://github.com/ahliweb/awcms-one/issues/268)). Files stored so far are in the public bucket and are refused with `409` until they are moved.

- Before the upgrade, create the bucket and set `NEWS_MEDIA_R2_PRIVATE_BUCKET`, `NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID` and `NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY`. Without them private files can be neither uploaded nor opened.
- After it, run the new command `bun run commerce:private-media:relocate --commit`. It checks every copy, removes the public original and can be run again. Without `--commit` it only reports. A file that differs from its record stays public until you deal with it; "Private files" in the upgrade guide says how.
- The link to a receipt or a paid product always saves the file, and its answer is not cached. A receipt whose file is in the trash is now refused with `409` instead of `404`.
- The button on the expenses screen reads "Download receipt". For a file that is not available the screen says so instead of advising another try.
