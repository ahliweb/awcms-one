#!/usr/bin/env bash
# ops/run-job-compose.sh — issue #150 / ADR-0019 D3.
#
# The `compose.production.yaml` equivalent of `apps/cms/ops/run-job.sh`
# (upstream, never edited here). That script's whole design is host cron +
# `docker run` against a published `awcms-jobs` image; this wrapper keeps
# EXACTLY the same shape but runs the job through this repo's own
# `compose.production.yaml`'s `jobs` service instead of a bare `docker run`,
# so an operator who chose docker-compose as their orchestrator does not need
# a second, hand-copied image/registry pipeline just to run a job.
#
# `apps/cms/scripts/jobs-crontab.ts` generates `ops/awcms-jobs.crontab`
# (apps/cms's own artefact) from the module registry — the single source of
# truth for WHICH jobs exist and WHEN they run. That generated file's
# `AWCMS_RUN_JOB` variable is meant to point at a script with the exact
# signature `run-job.sh <bun-run-target> [args...]`; point it at this script
# instead of `apps/cms/ops/run-job.sh` when compose is the chosen runtime —
# nothing about the generated schedule itself changes, so there is still
# exactly one generated source of truth and no hand-copied cron list.
#
# Usage (from a host crontab, after `crontab ops/awcms-jobs.crontab` with
# AWCMS_RUN_JOB pointed here):
#   run-job-compose.sh <bun-run-target> [extra args...]
#   run-job-compose.sh commerce:whatsapp:dispatch --dry-run
#
# Which database role a job runs as (issue #391 unblock):
#   The `jobs` compose service holds the WORKER DSN as DATABASE_URL; the
#   `jobs-app` service holds the APP DSN. Upstream's own runner decides this
#   per target (a worker-client job has DATABASE_URL withheld; a job whose
#   import closure reaches the app client keeps it) and publishes that
#   decision as a GENERATED block in `apps/cms/ops/run-job.sh`
#   ("targets that need DATABASE_URL", from appConnectionTargets()). This
#   wrapper reads THAT block at run time — no hand-copied list — and routes
#   the target to `jobs-app` only when it is listed; everything else stays on
#   `jobs`. It fails closed: a missing/garbled block, or a target upstream
#   marks operator-only, refuses to run rather than guessing a role.
#   `tests/compose-produksi.test.mjs` holds the file's shape and every
#   generated-crontab target's routing to this contract.
#
# Dedicated-role jobs (issue #609):
#   A third class exists. Some targets connect as a database role of their
#   OWN, through their own DSN variable with no fallback, and upstream's
#   runner withholds DATABASE_URL, WORKER_DATABASE_URL and SETUP_DATABASE_URL
#   from them unconditionally — it publishes that set as a second generated
#   block, "dedicated-role jobs" (from dedicatedRoleTargets()). This wrapper
#   reads that block too and
#   routes a listed target to the `jobs-dedicated` service, which blanks all
#   three shared DSNs — the compose equivalent of that withholding, and
#   accepted by upstream's own check, which reads a blank value as unset.
#   Membership is derived, never hand-copied, so a dedicated-role target a
#   future sync adds is routed correctly with no change here; the test pins
#   the SET so the wiring is still reviewed. A target in BOTH blocks is a
#   contradiction (upstream cannot both withhold and require DATABASE_URL)
#   and refuses rather than picking one.
#
# Which secrets a job sees (the v11 sync):
#   Every service here reads the whole `apps/cms/.env`, while upstream's runner
#   hands a job only the names of `apps/cms/ops/awcms-jobs.env-global` and the
#   secrets that `awcms-jobs.env-scoped` grants to it. Two of its rules matter
#   most: the social token jobs REFUSE to start beside another job's database
#   login, and an app-role job that never opens the worker connection must not
#   hold that login. So this wrapper blanks (`-e NAME=`):
#   - every name that is granted to other jobs only;
#   - every name of the env file that looks like a secret (SECRET_NAME below)
#     and that no job may read, such as SETUP_DATABASE_URL or the MFA key;
#   - WORKER_DATABASE_URL for a target of the block "app-role jobs that never
#     open the worker connection".
#   Upstream reads a blank value as unset. A setting that does not look like a
#   secret stays visible, even one that upstream's runner would not pass on.
#
#   A target of the block "job-only secret files" gets the rest from a host
#   file, `${AWCMS_JOB_SECRET_DIR:-/etc/awcms/job-secrets}/<target>.env`,
#   because `cms` reads `apps/cms/.env` and must never hold those secrets. The
#   rules are upstream's: `NAME=value` lines, mode 0600 or stricter, owned by
#   the user running this script, only the names of that block. The values go
#   through this process's environment (`-e NAME`), never on a command line.
#
# Env:
#   COMPOSE_FILE            — defaults to compose.production.yaml, relative
#                             to this script's own directory's parent.
#   COMPOSE_PROJECT_NAME    — passed through if set; otherwise compose's own
#                             default (the directory name) applies.
#   AWCMS_UPSTREAM_RUN_JOB  — path of upstream's run-job.sh to read the
#                             classification from (default
#                             apps/cms/ops/run-job.sh; tests only). The files
#                             awcms-jobs.env-global and awcms-jobs.env-scoped
#                             are read from beside it.
#   AWCMS_JOB_ENV_FILE      — the env file that the jobs services read
#                             (default apps/cms/.env beside the compose file).
#                             Only its names are read here. Set it when your
#                             own COMPOSE_FILE names another file.
#   AWCMS_JOB_SECRET_DIR    — directory of the job-only secret files.
#   AWCMS_JOB_POOL_MAX      — database connections one job process may open
#                             (default 3, at least 2, as in upstream's runner).
#                             Every cron line starts a process with a pool of
#                             its own, so many jobs in one minute could use up
#                             max_connections. Set it in the cron environment,
#                             not in apps/cms/.env.
#   AWCMS_RUN_JOB_PRINT_SERVICE=1 — print the chosen compose service name
#                             and exit without calling docker (tests/ops).
set -euo pipefail

JOB="${1:?usage: run-job-compose.sh <bun-run-target> [args...]   e.g. run-job-compose.sh commerce:whatsapp:dispatch --dry-run}"
shift

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$REPO_ROOT/compose.production.yaml}"
UPSTREAM="${AWCMS_UPSTREAM_RUN_JOB:-$REPO_ROOT/apps/cms/ops/run-job.sh}"
GLOBAL="$(dirname "$UPSTREAM")/awcms-jobs.env-global"
SCOPED="$(dirname "$UPSTREAM")/awcms-jobs.env-scoped"
ENV_FILE="${AWCMS_JOB_ENV_FILE:-$(dirname "$COMPOSE_FILE")/apps/cms/.env}"
SECRET_FILE="${AWCMS_JOB_SECRET_DIR:-/etc/awcms/job-secrets}/$JOB.env"

# What the name of a secret looks like: upstream's SECRET_NAME_PATTERN in
# apps/cms/scripts/jobs-env-allowlist.ts. A test holds the two equal.
SECRET_NAME='SECRET|TOKEN|_KEYS?$|(^|_)PASS(WORD|PHRASE|WD)?(_|$)|CREDENTIAL|PRIVATE|SALT|_URL$|_DSN$|ACCESS_KEY|PEPPER|HMAC|_AUTH(_|$)'

log() { echo "$(date -Is) run-job-compose.sh: $*" >&2; }
refuse() { log "$* — refusing to run $JOB"; exit 1; }

# Same rule as upstream: a package script NAME, never a path or an option.
case "$JOB" in
  -* | *[!A-Za-z0-9:_-]*)
    log "job target must be a package script name (letters, digits, ':', '-', '_'); refusing"
    exit 1
    ;;
esac

# The patterns of the first `case` arm between upstream's generated markers.
# Prints one target per line; exit 1 when the markers or the arm are absent.
generated_targets() {
  local begin="$1" end="$2"
  awk -v b="BEGIN GENERATED: $begin" -v e="END GENERATED: $end" '
    index($0, b) { inside = 1; next }
    index($0, e) { inside = 0; next }
    inside && /^[[:space:]]+[A-Za-z0-9:_| -]+\)[[:space:]]*$/ && !done {
      line = $0
      sub(/^[[:space:]]+/, "", line); sub(/\)[[:space:]]*$/, "", line)
      n = split(line, parts, /[[:space:]]*\|[[:space:]]*/)
      for (i = 1; i <= n; i++) if (parts[i] != "") print parts[i]
      done = 1
    }
    END { exit (done ? 0 : 1) }
  ' "$UPSTREAM"
}

# The names of the "job-only secret files" arm of this target, for REQUIRED or
# OPTIONAL. Empty for every other target; exit 1 when the block is absent.
job_secret_names() {
  awk -v job="$JOB" -v key="JOB_SECRET_$1=\"" '
    index($0, "BEGIN GENERATED: job-only secret files") { inside = 1; next }
    index($0, "END GENERATED: job-only secret files") { closed = inside; inside = 0; next }
    !inside { next }
    /\)[[:space:]]*$/ && !/=/ {
      gsub(/[[:space:])]/, "")
      n = split($0, arms, "|"); mine = 0
      for (i = 1; i <= n; i++) if (arms[i] == job) mine = 1
      next
    }
    mine && (at = index($0, key)) { value = substr($0, at + length(key)); sub(/".*/, "", value); print value }
    END { exit (closed ? 0 : 1) }
  ' "$UPSTREAM"
}

# The names that the env file sets, read the way Compose reads it: `export`,
# `NAME: value`, a bare NAME, a quoted value that runs over several lines. Prints
# the number of a line that it cannot read and exits 1: the text of that line may
# be part of a secret.
env_file_names() {
  awk '
    function fail(line) { print line; failed = 1; exit 1 }
    {
      rest = $0
      for (;;) {
        if (quote != "") {
          for (at = 1; at <= length(rest); at++) {
            char = substr(rest, at, 1)
            if (char == "\\") at++
            else if (char == quote) break
          }
          if (at > length(rest)) next
          rest = substr(rest, at + 1); quote = ""
        }
        sub(/^[[:space:]]+/, "", rest)
        if (rest == "" || rest ~ /^#/) next
        sub(/^export[[:space:]]+/, "", rest)
        if (!match(rest, /^[][A-Za-z0-9_.-]+/)) fail(NR)
        name = substr(rest, 1, RLENGTH)
        rest = substr(rest, RLENGTH + 1); sub(/^[[:space:]]+/, "", rest)
        if (rest != "" && rest !~ /^[=:]/) fail(NR)
        names[name] = 1
        rest = substr(rest, 2); sub(/^[[:space:]]+/, "", rest)
        if (rest !~ /^["\047]/) next
        quote = substr(rest, 1, 1); rest = substr(rest, 2); opened = NR
      }
    }
    END {
      if (!failed && quote != "") fail(opened)
      if (!failed) for (name in names) print name
    }
  ' "$ENV_FILE"
}

# Every secret that this job may not read, one name per line. Reads the names of
# the env file from its input.
hidden_secrets() {
  awk -v job="$JOB" -v own=" $SECRET_REQUIRED $SECRET_OPTIONAL " -v secret="$SECRET_NAME" '
    /^[[:space:]]*(#|$)/ { next }
    part == "global" { global[$1] = 1; next }
    part == "scoped" { hidden[$2] = 1; if ($1 == job) granted[$2] = 1; next }
    toupper($0) ~ secret && !($0 in global) { hidden[$0] = 1 }
    END { for (name in hidden) if (!(name in granted) && !index(own, " " name " ")) print name }
  ' part=global "$GLOBAL" part=scoped "$SCOPED" part=names - | sort
}

# Checks the host file of this target and exports its values. Messages name the
# file, a line number or a variable, never a value.
load_job_secret_file() {
  local allowed=" $1 $2 " mode line name lineno=0 seen=" " required
  [ -f "$SECRET_FILE" ] && [ ! -L "$SECRET_FILE" ] && [ -r "$SECRET_FILE" ] ||
    refuse "job secret file $SECRET_FILE is missing, unreadable or not a regular file"
  mode=$(stat -c '%a' "$SECRET_FILE")
  [ $((8#$mode & 8#177)) -eq 0 ] || refuse "job secret file $SECRET_FILE has mode $mode; it must be 0600 or stricter"
  [ "$(stat -c '%u' "$SECRET_FILE")" = "$(id -u)" ] || refuse "job secret file $SECRET_FILE is not owned by the user running this script"

  while IFS= read -r line || [ -n "$line" ]; do
    lineno=$((lineno + 1))
    case "$line" in
      "" | "#"*) continue ;;
      *$'\r'*) refuse "job secret file $SECRET_FILE line $lineno has a carriage return" ;;
      [A-Z]*=*) ;;
      *) refuse "job secret file $SECRET_FILE line $lineno is not NAME=value" ;;
    esac
    name="${line%%=*}"
    case "$name" in *[!A-Z0-9_]*) refuse "job secret file $SECRET_FILE line $lineno has an invalid variable name" ;; esac
    case "$allowed" in *" $name "*) ;; *) refuse "job secret file $SECRET_FILE carries $name, which this job may not read" ;; esac
    case "$seen" in *" $name "*) refuse "job secret file $SECRET_FILE sets $name more than once" ;; esac
    seen="$seen$name "
    export "$name=${line#*=}"
    ENV_ARGS+=(-e "$name")
  done < "$SECRET_FILE"

  for required in $1; do
    case "$seen" in *" $required "*) ;; *) refuse "job secret file $SECRET_FILE lacks $required" ;; esac
    [ -n "${!required}" ] || refuse "job secret file $SECRET_FILE has no value for $required"
  done
}

if [ ! -r "$UPSTREAM" ]; then
  log "upstream classification $UPSTREAM is not readable — refusing to run $JOB"
  exit 1
fi

if ! OPERATOR_ONLY=$(generated_targets "operator-only targets" "operator-only targets"); then
  log "no operator-only block in $UPSTREAM — refusing to run $JOB (regenerate: bun run jobs:env-allowlist:generate in apps/cms)"
  exit 1
fi
if ! APP_TARGETS=$(generated_targets "targets that need DATABASE_URL" "targets that need DATABASE_URL"); then
  log "no 'targets that need DATABASE_URL' block in $UPSTREAM — refusing to run $JOB rather than guess a database role"
  exit 1
fi
if ! DEDICATED_TARGETS=$(generated_targets "dedicated-role jobs" "dedicated-role jobs"); then
  log "no 'dedicated-role jobs' block in $UPSTREAM — refusing to run $JOB rather than hand it a shared database login (issue #609; regenerate: bun run jobs:env-allowlist:generate in apps/cms)"
  exit 1
fi

NO_WORKER_BLOCK="app-role jobs that never open the worker connection"
NO_WORKER_TARGETS=$(generated_targets "$NO_WORKER_BLOCK" "$NO_WORKER_BLOCK") || refuse "no '$NO_WORKER_BLOCK' block in $UPSTREAM"
SECRET_REQUIRED=$(job_secret_names REQUIRED) || refuse "no 'job-only secret files' block in $UPSTREAM"
SECRET_OPTIONAL=$(job_secret_names OPTIONAL)
[ -r "$SCOPED" ] || refuse "$SCOPED, which says which job may read which secret, is not readable"
# Same rule as upstream's runner: a cut-off file would blank nothing.
grep -Eq '^[a-z][A-Za-z0-9:_-]*[[:space:]]+[A-Z][A-Z0-9_]*$' "$SCOPED" || refuse "$SCOPED grants no secret to any job, so it is not complete"
[ -r "$GLOBAL" ] || refuse "$GLOBAL, which names what every job gets, is not readable"
# The list is sorted, and this is its last name that looks like a secret. From a
# cut-off list the job would lose secrets that it needs.
grep -Fxq WORKER_DATABASE_URL "$GLOBAL" || refuse "$GLOBAL lacks WORKER_DATABASE_URL, so it is not complete"

if grep -Fxq -- "$JOB" <<<"$OPERATOR_ONLY"; then
  log "$JOB is an operator-only command and does not run in a job container; refusing"
  exit 1
fi

IS_APP=0
IS_DEDICATED=0
grep -Fxq -- "$JOB" <<<"$APP_TARGETS" && IS_APP=1
grep -Fxq -- "$JOB" <<<"$DEDICATED_TARGETS" && IS_DEDICATED=1

if [ "$IS_APP" = 1 ] && [ "$IS_DEDICATED" = 1 ]; then
  log "$JOB is classified BOTH app-client and dedicated-role in $UPSTREAM — upstream cannot both require and withhold DATABASE_URL, so refusing rather than picking a role"
  exit 1
fi

if [ "$IS_DEDICATED" = 1 ]; then
  SERVICE="jobs-dedicated"  # its own role via its own DSN; every shared login blanked
elif [ "$IS_APP" = 1 ]; then
  SERVICE="jobs-app"   # awcms_app: this target opens the app connection
else
  SERVICE="jobs"       # awcms_worker: upstream never gives it the app credential
fi

if [ "${AWCMS_RUN_JOB_PRINT_SERVICE:-}" = "1" ]; then
  echo "$SERVICE"
  exit 0
fi

[ -f "$ENV_FILE" ] && [ -r "$ENV_FILE" ] ||
  refuse "env file $ENV_FILE is missing or unreadable, so the secrets in the container are unknown (AWCMS_JOB_ENV_FILE names another file)"
ENV_NAMES=$(env_file_names) || refuse "env file $ENV_FILE line $ENV_NAMES is not NAME=value, or its quoted value has no end"
HIDDEN=$(hidden_secrets <<<"$ENV_NAMES") || refuse "cannot work out which secrets to hide"
# For the log: to the job, a name that is hidden looks like one that is not set.
UNSEEN=$(comm -12 <(sort <<<"$ENV_NAMES") <(printf '%s\n' "$HIDDEN") | tr '\n' ' ')

ENV_ARGS=()
while IFS= read -r name; do
  [ -z "$name" ] || ENV_ARGS+=(-e "$name=")
done <<<"$HIDDEN"
grep -Fxq -- "$JOB" <<<"$NO_WORKER_TARGETS" && ENV_ARGS+=(-e WORKER_DATABASE_URL=)
[ -z "$SECRET_REQUIRED$SECRET_OPTIONAL" ] || load_job_secret_file "$SECRET_REQUIRED" "$SECRET_OPTIONAL"

JOB_POOL_MAX="${AWCMS_JOB_POOL_MAX:-3}"
case "$JOB_POOL_MAX" in
  *[!0-9]* | 0 | 1)
    log "AWCMS_JOB_POOL_MAX=$JOB_POOL_MAX is not an integer >= 2; using 3"
    JOB_POOL_MAX=3
    ;;
esac
ENV_ARGS+=(-e "AWCMS_JOB_POOL_MAX=$JOB_POOL_MAX")

log "$JOB -> compose service $SERVICE"
[ -z "$UNSEEN" ] || log "not shown to this job: ${UNSEEN% }"
exec docker compose -f "$COMPOSE_FILE" --profile "$SERVICE" run --rm "${ENV_ARGS[@]}" "$SERVICE" bun run "$JOB" "$@"
