---
bump: patch
type: fix
impact: internal
---

# The security leg fails when the code scanner runs out of time

On a busy CI server `local-ci/security` could pass although OpenGrep had not finished: the engine drops a rule after five seconds on a file, only warns about it and exits 0. In a trial run on 24 December 2026 it dropped a rule 71 times, in 53 files, and did not read ten files at all. The leg passed (issue #748).

- Each rule now has a minute per file, times `LOCAL_CI_TIMEOUT_SCALE`. No file is given up, and none is left out for its size.
- The leg, and the command that writes the adoption baseline, refuse a scan with work that ran out of time, or with a warning of a kind that is not known, and name the first three cases.
- The result line of the leg says how many files the engine cannot read in full. That was so before and is not gated.
- **For a repository made from this template:** on a slow or busy machine the leg can now fail where it passed before. Repeat it when the machine is calmer, or raise `LOCAL_CI_TIMEOUT_SCALE`.
