---
bump: minor
type: structure
impact: public
---

# A formal-document generator: `docs:formal:guide`, `docs:formal:sop`, `docs:formal:check`, `docs:formal:all`

Closes issue #538. Operating documents for a deployed product (a user guide, SOPs) were written and exported by hand, drifted from the screens they describe and had no version history. `tools/dokumen-formal/` builds them as PDFs from structured content files and an organisation profile (name, unit, signatories, numbering, approvals), so the same content renders for different organisations and the result is reproducible.

- **Four new root scripts.** `docs:formal:guide`, `docs:formal:sop` and `docs:formal:all` render PDFs with the Chromium Playwright provides, into a git-ignored `tools/dokumen-formal/out/` (generated PDFs are build artefacts, never committed); `docs:formal:check` needs no browser.
- **A committed manifest.** `tools/dokumen-formal/manifest.json` records, per document and version, the sha256 of the inputs (content, profile, screenshots; renderer and CSS) and of the rendered HTML. `check` fails when content, profile or template changed without regenerating.
- **Draft until approved, then frozen.** A document is a draft (watermark and header) unless the profile holds an approval entry for exactly that document and version, with the approver's name, the date and the hash of what was approved. Changing an approved version's content or the profile makes `check` and `generate` fail and tells the user to start a new version.
- **Deterministic.** The stamped date is the content's own date; the creation date, modification date and document ID Chromium embeds are rewritten to values derived from it. Two runs gave identical bytes. `bun tools/dokumen-formal.ts determinism` repeats that check; the root `bun test` never launches a browser.
- **One dependency entry, no new package.** `@playwright/test` `^1.64.0` (the range `apps/storefront` already uses) is now also a root dev dependency, so root tooling can import it; `bun.lock` gains one line and still holds one `playwright-core`. No existing version changed.
- **The template ships a neutral sample only**, in `tools/dokumen-formal/contoh/`: a guide (draft) and an SOP (approved), with every name marked "(contoh)" and reserved example domains. `template:init` does not touch it.
- **Screenshot capture is not implemented**; the `screenshots/<ref>.png` convention is the extension point, and a capture step must only target a disposable local environment.
- The guide is in [`docs/dokumen-formal.md`](../docs/dokumen-formal.md) and its mirror, indexed in `docs/README.md`, with a pointer in `docs/template.md`.
