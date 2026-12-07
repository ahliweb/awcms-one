---
bump: minor
type: structure
impact: internal
---

# local-ci/security: the vendored rule set is mandatory, whole and hash-checked

Brings `local-ci/security` up to the 2026-12-06 revision of the internal cross-portfolio standard for the security leg (issue #643). Before, the 203 vendored OpenGrep rules were compared with `tools/ci/sast/rules.lock` only by a unit test, so a leg run on a tree with a missing, altered or extra rule file would still hand the directory to the engine. Now the leg itself refuses.

- The leg checks `tools/ci/sast/rules/` against `rules.lock` before it fetches or runs OpenGrep (`tools/ci/lib/sast-rules.ts`): exactly 203 JavaScript/TypeScript rules and the `LICENSE`, every sha256 equal, and nothing foreign (a fixture, a hand-written rule, a symlink). The nine `yaml/github-actions` rules are required only when the tree has workflows, which it does not (ADR-0021). The baseline generator makes the same check.
- `rules.lock` changes format: a `# commit` header and, per file, a sha256 and the git blob id, both over content with CRLF normalised to LF (a CRLF checkout is not refused; any other change is). The blob ids are unchanged from the old lock, so the files are still byte-identical to upstream's. The lock is read from the checkout that runs the CI code, the directory checked is the tree under test.
- `bun tools/ci/cli/sast-rules-lock.ts` checks by hand; `--write --commit <sha>` regenerates the lock after a deliberate bump and refuses anything but the complete set.
- A rule that fails to load now fails the leg at any level the engine reports it (a "Rule parse error", a schema or YAML error, or any error about a rules-directory file), not only at level `error`.
- `.gitattributes` marks `tools/ci/sast/rules/**` as `-text`.
- No change to `tools/ci/security-baseline.json`. The dispatcher runs `tools/ci/**` from the default branch, so this change is first exercised by a run of `ci:pr` from the PR head the owner chooses to make, and then by the first run after merge.
