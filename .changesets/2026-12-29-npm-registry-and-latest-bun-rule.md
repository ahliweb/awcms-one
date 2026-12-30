---
bump: patch
type: docs
impact: internal
---

# Rule: the npm registry is a reference only, and Bun stays on the latest stable release

`AGENTS.md` and its Indonesian mirror now state that registry.npmjs.org is only a reference for package versions and requirements and the source of package files, that Node.js and npm are not installed or run, and that version pins move to the latest stable Bun release together in one pull request. The owner decided this on 29 December 2026 so that the rule is written down and not only remembered.

- No version pin changes here.
