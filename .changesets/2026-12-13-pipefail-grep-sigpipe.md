---
bump: patch
type: fix
impact: internal
---

# Job routing and the production healthcheck no longer race on SIGPIPE

Closes issue #662. Under `set -o pipefail`, `printf ... | grep -q` could fail when `grep` exited on its match before `printf` finished writing, so `ops/run-job-compose.sh` sometimes routed an app-role job to the worker service (and could miss an operator-only refusal), and `tools/deploy/healthcheck-production.sh` could miss an `unhealthy` service. The checks now read a here-string instead of a pipe.
