---
bump: patch
type: docs
impact: internal
---

# Adopt the input validation and sanitization standard

Adds `docs/input-validation-and-sanitization.md` (with its Indonesian mirror and index rows) and a pointer bullet in `AGENTS.md` and `AGENTS.id.md`: the internal cross-portfolio standard (DL-190) on server-side allow-list validation, per-context output encoding and parameterized queries for untrusted input. Documentation only; no code, gate or ADR changes, and nothing under `apps/cms` is touched.
