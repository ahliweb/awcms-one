🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](dokumen-formal.id.md)

# Formal documents: user guide and SOP PDFs

`tools/dokumen-formal/` builds operating documents (a user guide, standard operating procedures) as PDFs from **one content source** and an **organisation profile**, so the same content renders for different organisations and the result is reproducible (issue [#538](https://github.com/ahliweb/awcms-one/issues/538)). It is generic tooling: the template ships neutral sample content and a sample profile with reserved example names only. A product owns its own copy of the content and profile (see [Using it in a derived repository](#using-it-in-a-derived-repository)).

## Commands

- **`bun run docs:formal:guide`:** renders the documents of kind `guide`.
- **`bun run docs:formal:sop`:** renders the documents of kind `sop`.
- **`bun run docs:formal:all`:** renders every document.
- **`bun run docs:formal:check`:** fails when the generated state no longer matches the content, the profile or the template. It needs **no browser**.

Generating needs the Chromium that Playwright provides (`@playwright/test` is a root dev dependency, at the same range as `apps/storefront`; install the browser once with `bunx playwright install chromium`). PDFs go to `tools/dokumen-formal/out/`, which is git-ignored: **generated PDFs are build artefacts and are never committed**. What is committed is `tools/dokumen-formal/manifest.json`.

Direct invocation, with options for a content directory of your own (`bun tools/dokumen-formal.ts <command>`):

- `generate [--kind guide|sop]` and `check`, as above.
- `determinism` renders every PDF twice, one second apart, and compares the bytes (exit 1 when they differ). Run it after changing the template or upgrading Playwright.
- `approval-entry --document <id> --approver <name> --date <YYYY-MM-DD>` prints the `approvals` entry for the document's current version and writes nothing.
- `--content-dir`, `--profile`, `--manifest`, `--out` redirect the inputs and outputs.

Exit codes: 0 success, 1 invalid, stale or refused documents, 2 usage or environment (for example no Chromium).

## The content source

One JSON file per document in the content directory, plus `profile.json`. JSON is parsed by Bun itself, so no dependency is added. Unknown fields are errors, so a misspelt field cannot silently drop out of a document. Text is plain text; the generator escapes everything.

A document has `id` (kebab-case), `kind` (`guide` or `sop`), `title`, `version` (`1.0` or `1.0.1`), `date` (`YYYY-MM-DD`, the date stamped on the document) and `sections`. An SOP also needs `purpose` and `scope`. A section has `id`, `title` and any of `paragraphs`, `steps`, `table` (`columns`, `rows`, optional `caption`) and `notes`; `landscape: true` prints that section on landscape pages. A step is `{ "text": "...", "screenshot": { "ref": "orders-list", "alt": "..." } }`.

`profile.json` holds the organisation (`name`, `unit`), the document numbering (`prefix` and one sequence number per document id, giving `EXM/UG/001` for a guide and `EXM/SOP/001` for an SOP), the `signatories` printed in the sign-off block, and the `approvals` (below). Every document needs a sequence number in the profile.

A screenshot reference is the file `screenshots/<ref>.png` beside the content. When the file is absent, the PDF shows a labelled placeholder; when it is present, it is embedded and its hash is part of the document's content hash.

## Versions, status and approval

Every document carries its version and date, and a status.

- **Draft** is the default: a draft carries a DRAFT watermark and "DRAFT" in the page header.
- **Approved** only when the profile has an `approvals` entry for exactly that document and that version, with the approver's name, the date and the `inputHash` of the content it approved. `approval-entry` prints that entry, and the approver's name is recorded by whoever pastes it into the profile. An approved PDF names the approver and the date.
- **An approved version is immutable.** The `inputHash` covers the document, the profile (without its `approvals`, or recording an approval would change the hash it records) and the screenshots. If any of those change while the version stays the same, `check` fails, and `generate` refuses to run, with the instruction to start a new version: raise `version` in the content file. The new version is a draft until it has its own approval entry. Old approval entries stay in the profile as the history.
- A template change (the CSS or the renderer) is **not** a content change: it makes the manifest stale, so you regenerate, but it does not unfreeze or invalidate an approval.

The approval is a record in a file under version control, not a signature: who may add an entry is decided by who may merge to the repository. Legal review of the documents is out of scope.

## The manifest and `check`

`manifest.json` records, per document and version, the status, the sha256 of the inputs (`contentHash`: content, profile and screenshots; `templateHash`: renderer and CSS) and the sha256 of the rendered HTML. Approved versions stay in the manifest as history; superseded drafts are dropped. `check` rebuilds the HTML in code, without a browser, and fails when any of those hashes differ, when a version has no entry, or when an approved version's inputs changed. It does not need the PDFs, which are not committed.

## Determinism

The same inputs give the same HTML (a pure function, checked by hash) and the same PDF bytes. The document date is the content's own `date`, so no clock is read at all. Chromium embeds a creation date, a modification date and a document ID that change on every run; `normalizePdf` rewrites them to values derived from the document date, keeping their length so the file stays valid. Proven by `bun run docs:formal:all` twice and comparing the files, and by the `determinism` command.

Two limits are real. The PDF bytes depend on the Chromium build and the fonts installed on the host (the CSS asks for the generic sans-serif family), so identical bytes are guaranteed for one host and one Playwright version, not across hosts. That is why the manifest records the hash of the HTML, which is portable, and not of the PDF. The root `bun test` does not launch a browser; `determinism` is the operator's check.

## Screenshots

Capturing screenshots is **not implemented**. The extension point is the `screenshots/<ref>.png` convention above: a capture step would write those files, and it must only target a disposable local environment, never a shared or production one. Until then, put the images there by hand or leave the placeholders.

## Using it in a derived repository

Copy `tools/dokumen-formal/contoh/` to a directory of your own, replace the content and the profile, and run the commands with `--content-dir`, `--manifest` and `--out` pointing at your copy (or change the defaults in `tools/dokumen-formal/cli.ts`). Keep real names and numbers in your repository only: the sample in this one must stay on reserved example names, which `bun run audit:data-pribadi` and `tests/dokumen-formal.test.mjs` hold. `bun run template:init` does not touch this tool.
