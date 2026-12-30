import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { removeTempTree } from "./support/temp-tree.mjs";
import { fileURLToPath } from "node:url";

/**
 * Parses `compose.production.yaml` (issue #150, ADR-0019) with `Bun.YAML` —
 * available since Bun 1.4, so no extra dependency is added for a file this
 * repo's own root tooling never needs to parse at runtime, only to verify.
 *
 * These assertions are the compose file's own load-bearing claims, stated in
 * its comments: no literal credential value anywhere in it, the runtime
 * `cms`/`jobs` DSNs are documented as `awcms_app`/`awcms_worker` (never
 * `awcms_setup`/`postgres`), postgres publishes no host port, and the
 * storefront build never takes `AWCMS_API_TOKEN` as a build ARG.
 */

// The routing cases start bash several times each; two of them took 4.7 s and
// more than 5 s on the busy CI server (24 December 2026).
setDefaultTimeout(60_000);

const REPO_ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const COMPOSE_PATH = join(REPO_ROOT, "compose.production.yaml");
const raw = readFileSync(COMPOSE_PATH, "utf8");
const doc = Bun.YAML.parse(raw);

/** A value that LOOKS like a real, hardcoded credential rather than a `${VAR}` reference, a placeholder path, or a plain identifier. */
function looksLikeHardcodedSecret(value) {
  if (typeof value !== "string") return false;
  if (value.includes("${")) return false; // an env-var reference, not a literal
  // A long, high-entropy-looking alnum string with no spaces and no slash —
  // the shape of an actual password/token, not a role name or a path.
  return (
    /^[A-Za-z0-9_\-.]{20,}$/.test(value) &&
    /[0-9]/.test(value) &&
    /[A-Za-z]/.test(value)
  );
}

function walkStrings(value, out = []) {
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const v of value) walkStrings(v, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) walkStrings(v, out);
  }
  return out;
}

describe("compose.production.yaml", () => {
  test("parses and declares the expected services", () => {
    expect(Object.keys(doc.services).sort()).toEqual(
      [
        "backup",
        "cms",
        "export-erasures",
        "jobs",
        "jobs-app",
        "jobs-dedicated",
        "migrate",
        "offsite-copy",
        "postgres",
        "restore-drill",
        "storefront",
      ].sort(),
    );
  });

  test("no service's environment/build-args contains a hardcoded credential-shaped value", () => {
    const offenders = [];
    for (const [name, service] of Object.entries(doc.services)) {
      const strings = walkStrings(service.environment ?? {}).concat(
        walkStrings(service.build?.args ?? {}),
      );
      for (const value of strings) {
        if (looksLikeHardcodedSecret(value))
          offenders.push(`${name}: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  test("cms's runtime DATABASE_URL is documented as the awcms_app role, never awcms_setup/postgres", () => {
    const env = doc.services.cms.environment;
    expect(env.DATABASE_URL).toMatch(/awcms_app/);
    expect(env.DATABASE_URL).not.toMatch(/awcms_setup/);
  });

  test("jobs's runtime DATABASE_URL is documented as the awcms_worker role", () => {
    const env = doc.services.jobs.environment;
    expect(env.DATABASE_URL).toMatch(/awcms_worker/);
  });

  test("migrate uses the privileged setup DSN, distinct from cms/jobs", () => {
    const env = doc.services.migrate.environment;
    expect(env.DATABASE_URL).toMatch(/SETUP_DATABASE_URL/);
  });

  test("postgres publishes no host port by default", () => {
    expect(doc.services.postgres.ports).toBeUndefined();
  });

  test("postgres has no env_file — it must never receive apps/cms's own secrets (issue #150 review)", () => {
    // Every ${VAR:?...} on postgres is meant to be interpolated by `docker
    // compose` itself from the root .env/shell — the SAME source
    // compose.yaml's own local/CI postgres service already reads. An
    // `env_file: [apps/cms/.env]` here would hand the DATABASE container
    // every apps/cms-only secret (Midtrans server key, WhatsApp tokens, …)
    // it has no reason to hold.
    expect(doc.services.postgres.env_file).toBeUndefined();
  });

  test("cms and storefront publish no host port by default (reverse proxy expected in front)", () => {
    expect(doc.services.cms.ports).toBeUndefined();
    expect(doc.services.storefront.ports).toBeUndefined();
  });

  test("storefront's build has no AWCMS_API_TOKEN build arg — it is a BuildKit secret instead", () => {
    const args = doc.services.storefront.build.args ?? {};
    expect(Object.keys(args)).not.toContain("AWCMS_API_TOKEN");
    expect(doc.services.storefront.build.secrets).toContain("awcms_api_token");
  });

  test("storefront's runtime carries no env_file/environment/secrets — a static build needs no runtime credential", () => {
    const service = doc.services.storefront;
    expect(service.env_file).toBeUndefined();
    expect(service.environment).toBeUndefined();
    expect(service.secrets).toBeUndefined();
  });

  test("migrate and jobs are gated behind explicit profiles, never started by a plain `up`", () => {
    expect(doc.services.migrate.profiles).toEqual(["migrate"]);
    expect(doc.services.jobs.profiles).toEqual(["jobs"]);
    expect(doc.services["jobs-app"].profiles).toEqual(["jobs-app"]);
    expect(doc.services["jobs-dedicated"].profiles).toEqual(["jobs-dedicated"]);
  });

  test("jobs-dedicated holds NO shared login: all three shared DSNs are blank, which upstream's own guard reads as unset (issue #609)", () => {
    const service = doc.services["jobs-dedicated"];
    // Blank, not absent: a compose service cannot remove a variable its
    // env_file defines, and upstream's `assertNoSharedLogins` trims before it
    // compares, so "" is a real withholding. A non-empty value here would
    // hand a dedicated-role job a shared credential and make the payroll
    // check exit 1 on every run.
    for (const name of [
      "DATABASE_URL",
      "WORKER_DATABASE_URL",
      "SETUP_DATABASE_URL",
    ]) {
      expect(service.environment).toHaveProperty(name);
      expect(service.environment[name]).toBe("");
    }
    // No per-job DSN is named here: each arrives from the env file, exactly
    // as it does under upstream's runner.
    expect(Object.keys(service.environment).sort()).toEqual([
      "DATABASE_URL",
      "SETUP_DATABASE_URL",
      "WORKER_DATABASE_URL",
    ]);
    // The same one image and env file as the other two roles.
    expect(service.image).toBe(doc.services.jobs.image);
    expect(service.build).toEqual(doc.services.jobs.build);
    expect(service.env_file).toEqual(doc.services.jobs.env_file);
  });

  test("jobs-app holds the APP role DSN (the cms one), never the worker/setup DSN, and jobs never holds the app DSN", () => {
    const app = doc.services["jobs-app"].environment.DATABASE_URL;
    expect(app).toMatch(/^\$\{DATABASE_URL:\?/);
    expect(app).toMatch(/awcms_app/);
    expect(app).not.toMatch(/WORKER_DATABASE_URL|SETUP_DATABASE_URL/);
    expect(doc.services.jobs.environment.DATABASE_URL).not.toMatch(
      /^\$\{DATABASE_URL[:}-]/,
    );
    // Same image and build as `jobs`: one image, two roles.
    expect(doc.services["jobs-app"].image).toBe(doc.services.jobs.image);
    expect(doc.services["jobs-app"].build).toEqual(doc.services.jobs.build);
    expect(doc.services["jobs-app"].env_file).toEqual(
      doc.services.jobs.env_file,
    );
  });

  test("every DATABASE_URL-shaped variable across services is distinct by role name", () => {
    const roles = new Set();
    for (const name of ["cms", "jobs", "jobs-app", "migrate"]) {
      const value = doc.services[name].environment.DATABASE_URL;
      roles.add(value);
    }
    // `cms` and `jobs-app` deliberately share the APP DSN expression; the
    // other two are distinct (DATABASE_URL, WORKER_DATABASE_URL,
    // SETUP_DATABASE_URL) — a real drift (e.g. jobs accidentally reusing
    // cms's own DATABASE_URL) would collapse this set to fewer than 3.
    expect(roles.size).toBe(3);
    expect(doc.services["jobs-app"].environment.DATABASE_URL).toBe(
      doc.services.cms.environment.DATABASE_URL,
    );
  });
});

/**
 * Backup assurance (issue #213) — a thin wrapper around upstream
 * apps/cms/deploy/backup/*.sh. The safety-critical claim here is structural,
 * not documentary: `restore-drill` must have NO possible path to a
 * `--target`-style destructive restore, ever, regardless of environment
 * variables or arguments a caller might supply.
 */
describe("compose.production.yaml — backup assurance (issue #213)", () => {
  test("backup, export-erasures, restore-drill, and offsite-copy are each gated behind their own profile", () => {
    expect(doc.services.backup.profiles).toEqual(["backup"]);
    expect(doc.services["export-erasures"].profiles).toEqual(["export-erasures"]);
    expect(doc.services["restore-drill"].profiles).toEqual(["restore-drill"]);
    expect(doc.services["offsite-copy"].profiles).toEqual(["offsite-copy"]);
  });

  test("backup, export-erasures and restore-drill connect with the SAME migration-owner DSN as migrate, never awcms_app/awcms_worker", () => {
    for (const name of ["backup", "export-erasures", "restore-drill"]) {
      expect(doc.services[name].environment.DATABASE_URL).toMatch(
        /SETUP_DATABASE_URL/,
      );
    }
  });

  test("restore-drill's command is hard-coded to restore-drill.sh — no --target flag anywhere in this file", () => {
    const command = doc.services["restore-drill"].command;
    expect(command).toEqual(["bash", "/scripts/restore-drill.sh"]);
    expect(JSON.stringify(command)).not.toMatch(/--target/);
  });

  test("backup's command is hard-coded to backup-postgres.sh", () => {
    expect(doc.services.backup.command).toEqual([
      "bash",
      "/scripts/backup-postgres.sh",
    ]);
  });

  test("the erasure list is written where restore-drill looks for it, under the same label", () => {
    const { volumes, environment, command } = doc.services["export-erasures"];
    const drill = doc.services["restore-drill"];
    expect(command).toEqual(["bash", "/scripts/export-erasures.sh"]);
    expect(volumes).toEqual(drill.volumes);
    expect([environment.BACKUP_DIR, environment.BACKUP_LABEL]).toEqual([
      drill.environment.BACKUP_DIR,
      drill.environment.BACKUP_LABEL,
    ]);
    // The drill fails when the newest list is older than three hours.
    expect(
      readFileSync(new URL("../ops/awcms-one-backup.crontab", import.meta.url), "utf8"),
    ).toMatch(/^\d+ \* \* \* \* .*run-backup-compose\.sh export-erasures /m);
  });

  test("cms gets more time to stop than its server takes to finish the requests in flight", () => {
    // APP_SHUTDOWN_TIMEOUT_MS is 30000 by default.
    expect(Number.parseInt(doc.services.cms.stop_grace_period, 10)).toBeGreaterThan(30);
  });

  test("no compose service anywhere in this file passes --target to a backup script", () => {
    // Structural, not just for restore-drill: nothing in this file should
    // ever be able to make a scheduled/automated invocation destructive.
    for (const [name, service] of Object.entries(doc.services)) {
      if (service.command) {
        expect(JSON.stringify(service.command)).not.toMatch(/--target/);
      }
    }
  });

  test("restore_age_identity (private key) is never in backup's own secret list — only in restore-drill's", () => {
    expect(doc.services.backup.secrets ?? []).not.toContain(
      "restore_age_identity",
    );
    expect(doc.services["restore-drill"].secrets ?? []).toContain(
      "restore_age_identity",
    );
  });

  test("backup/restore-drill/offsite-copy read their secrets from /run/secrets, never a literal value in `environment:`", () => {
    for (const name of ["backup", "export-erasures", "restore-drill", "offsite-copy"]) {
      const strings = walkStrings(doc.services[name].environment ?? {});
      for (const value of strings) {
        if (/AGE|HMAC|SSH_KEY/.test(value)) {
          expect(
            value.startsWith("/run/secrets/") || value.includes("${"),
          ).toBe(true);
        }
      }
    }
  });

  test("the four backup-assurance secrets are declared, file-backed, and never committed inline", () => {
    for (const name of [
      "backup_age_recipients",
      "backup_hmac_key",
      "restore_age_identity",
      "offsite_ssh_key",
    ]) {
      expect(doc.secrets[name]).toBeDefined();
      expect(doc.secrets[name].file).toMatch(/\.secrets\//);
    }
  });

  test("awcms-one-production-backups is a named volume, distinct from the pgdata volume", () => {
    expect(doc.volumes["awcms-one-production-backups"]).toBeDefined();
    expect(doc.volumes["awcms-one-production-backups"].name).toBe(
      "awcms-one-production-backups",
    );
  });
});

describe("root .dockerignore (apps/storefront/Dockerfile's build stage COPYs the whole repo — issue #150 review)", () => {
  const dockerignorePath = join(REPO_ROOT, ".dockerignore");
  const dockerignore = readFileSync(dockerignorePath, "utf8");

  test("exists at the repo root", () => {
    expect(dockerignore.length).toBeGreaterThan(0);
  });

  // Docker's own pattern matcher does NOT recurse a directory-less pattern
  // the way `.gitignore` does — verified empirically (issue #150 review):
  // `node_modules/` alone excludes only a TOP-LEVEL `node_modules`, not
  // `apps/cms/node_modules`. So the required entries below must carry the
  // `**/` prefix wherever the excluded thing can exist inside a nested
  // workspace, not merely be present under some name.
  for (const required of ["**/node_modules", ".git", ".secrets"]) {
    test(`lists \`${required}\``, () => {
      expect(
        dockerignore.split("\n").some((line) => line.trim() === required),
      ).toBe(true);
    });
  }
});

/**
 * Job -> database role routing on the compose path (issue #391 unblock).
 *
 * `ops/run-job-compose.sh` picks `jobs` (awcms_worker) or `jobs-app`
 * (awcms_app) per target from upstream's GENERATED classification in
 * `apps/cms/ops/run-job.sh`. These tests hold the wrapper to that file and to
 * the generated crontab, so a future upstream job cannot silently land on the
 * wrong role.
 */
// Every temp tree a test below creates is removed after the file (issue #593).
const TEMP_TREES = [];
afterAll(() => {
  while (TEMP_TREES.length) removeTempTree(TEMP_TREES.pop());
});

describe("ops/run-job-compose.sh — job to database-role routing", () => {
  const SCRIPT = join(REPO_ROOT, "ops", "run-job-compose.sh");
  const UPSTREAM = join(REPO_ROOT, "apps", "cms", "ops", "run-job.sh");

  // Two tests spawn bash once per crontab target (40+); on the busy CI server
  // one loop took 40 s (24 December 2026).
  const ROUTE_LOOP_TIMEOUT_MS = 600_000;

  function route(job, upstream = UPSTREAM) {
    const r = spawnSync("bash", [SCRIPT, job], {
      encoding: "utf8",
      env: {
        ...process.env,
        AWCMS_RUN_JOB_PRINT_SERVICE: "1",
        AWCMS_UPSTREAM_RUN_JOB: upstream,
      },
    });
    return { code: r.status, out: r.stdout.trim(), err: r.stderr };
  }

  /** One generated block's first case arm, parsed independently of the shell (regex on the generated source). */
  function generatedTargets(blockName) {
    const src = readFileSync(UPSTREAM, "utf8");
    const block = src.match(
      new RegExp(
        `BEGIN GENERATED: ${blockName}[\\s\\S]*?case "\\$JOB" in\\n\\s+([^)\\n]+)\\)`,
      ),
    );
    expect(block, `no '${blockName}' block in ${UPSTREAM}`).not.toBeNull();
    return block[1].split("|").map((t) => t.trim());
  }

  /** The app-client block. */
  function appTargets() {
    return generatedTargets("targets that need DATABASE_URL");
  }

  /** The dedicated-role block (issue #609): its own role, its own DSN, every shared login withheld. */
  function dedicatedTargets() {
    return generatedTargets("dedicated-role jobs");
  }

  /** The service the wrapper must choose for a target, from upstream's two blocks alone. */
  function expectedService(job) {
    if (dedicatedTargets().includes(job)) return "jobs-dedicated";
    if (appTargets().includes(job)) return "jobs-app";
    return "jobs";
  }

  function crontabTargets() {
    const text = readFileSync(
      join(REPO_ROOT, "apps", "cms", "ops", "awcms-jobs.crontab"),
      "utf8",
    );
    const out = [];
    for (const line of text.split("\n")) {
      const m = line.match(/\$AWCMS_RUN_JOB (\S+)/);
      if (m) out.push(m[1]);
    }
    return out;
  }

  test("hr-commission:intents:post runs as the app role; a worker job does not", () => {
    expect(route("hr-commission:intents:post")).toMatchObject({
      code: 0,
      out: "jobs-app",
    });
    expect(route("email:dispatch")).toMatchObject({ code: 0, out: "jobs" });
    expect(route("commerce:whatsapp:dispatch")).toMatchObject({
      code: 0,
      out: "jobs",
    });
  });

  test(
    "every generated-crontab target routes exactly as upstream's classification says",
    () => {
      const targets = crontabTargets();
      expect(targets.length).toBeGreaterThan(20);
      for (const t of targets) {
        expect(route(t).out).toBe(expectedService(t));
      }
    },
    ROUTE_LOOP_TIMEOUT_MS,
  );

  test("a dedicated-role job runs in jobs-dedicated, never beside a shared login (issue #609)", () => {
    for (const t of dedicatedTargets()) {
      expect(route(t)).toMatchObject({ code: 0, out: "jobs-dedicated" });
    }
    // And no target is in both blocks: upstream cannot both require and
    // withhold DATABASE_URL, and the wrapper refuses such a target outright.
    const app = new Set(appTargets());
    expect(dedicatedTargets().filter((t) => app.has(t))).toEqual([]);
  });

  test("the SET of dedicated-role scheduled targets is pinned — a new one needs a deliberate review here", () => {
    // If upstream gives another scheduled job a role of its own, this fails:
    // confirm the compose wiring (docs/deployment.md, "Which job runs under
    // which database role") and extend the list on purpose. The wrapper
    // itself needs no change — membership is read from the generated block.
    // 1 December 2026 (`c8beaf22` sync): `payroll:catalog-boundary:job`
    // joined the two dispatchers that arrived with `f476fdbb`.
    // The v11.0.0 sync: `email:senders:verify` left the app role for a role of
    // its own; the two social token jobs and `workflow:purge` are new. (The
    // crontab ships the last one commented out; the parser reads it anyway.)
    const dedicated = new Set(dedicatedTargets());
    expect(
      crontabTargets()
        .filter((t) => dedicated.has(t))
        .sort(),
    ).toEqual([
      "email:senders:verify",
      "payroll:catalog-boundary:job",
      "social-publishing:dispatch",
      "social-publishing:token-exchange",
      "social-publishing:token-refresh",
      "telegram-engagement:dispatch",
      "workflow:purge",
    ]);
  });

  test("the SET of scheduled targets on the app role is pinned — a new app-client cron job needs a deliberate review here", () => {
    // If upstream schedules another job that reaches the app client, this
    // fails: confirm the compose wiring (docs/deployment.md "Which job runs
    // under which database role") and extend the list on purpose.
    // 14 November 2026 sync: upstream scheduled `omnichannel-inbox:sla`
    // (ADR-0160) as a named app-role exception (`APP_ROLE_SCHEDULED_EXCEPTIONS`
    // in apps/cms/scripts/jobs-env-allowlist.ts); the wrapper routes it to
    // `jobs-app` by itself. The v11.0.0 sync added
    // `channel-accounts:oauth-state:sweep`.
    // 22 December 2026 (issue #683, ADR-0067): `commerce:payments:reconcile`
    // records payments, which `awcms_worker` must not.
    const app = new Set(appTargets());
    expect(
      crontabTargets()
        .filter((t) => app.has(t))
        .sort(),
    ).toEqual([
      "channel-accounts:oauth-state:sweep",
      "commerce:payments:reconcile",
      "hr-commission:intents:post",
      "omnichannel-inbox:sla",
    ]);
  });

  test("fails closed: a missing or garbled classification, an operator-only target and a path-shaped target all refuse", () => {
    const dir = mkdtempSync(join(tmpdir(), "run-job-compose-"));
    TEMP_TREES.push(dir);
    // The wrapper reads these two files from beside run-job.sh.
    for (const file of ["awcms-jobs.env-global", "awcms-jobs.env-scoped"]) {
      copyFileSync(
        join(REPO_ROOT, "apps", "cms", "ops", file),
        join(dir, file),
      );
    }
    const noBlock = join(dir, "no-block.sh");
    writeFileSync(
      noBlock,
      "#!/usr/bin/env bash\necho nothing generated here\n",
    );
    expect(route("hr-commission:intents:post", noBlock).code).toBe(1);
    expect(route("email:dispatch", join(dir, "absent.sh")).code).toBe(1);
    expect(route("config:validate").code).toBe(1); // operator-only per upstream
    expect(route("./scripts/security-readiness.ts").code).toBe(1);
    expect(route("a b").code).toBe(1);

    // A run-job.sh with the app block but NO dedicated-role block: every
    // target refuses, because the wrapper cannot tell whether this one is
    // the kind that must not see a shared login (issue #609).
    const noDedicated = join(dir, "no-dedicated.sh");
    writeFileSync(
      noDedicated,
      readFileSync(UPSTREAM, "utf8").replace(
        /# BEGIN GENERATED: dedicated-role jobs[\s\S]*?# END GENERATED: dedicated-role jobs\n/,
        "",
      ),
    );
    expect(route("email:dispatch", noDedicated).code).toBe(1);
    expect(route("payroll:catalog-boundary:job", noDedicated).code).toBe(1);

    // A target in BOTH blocks is a contradiction, not a preference.
    const bothBlocks = join(dir, "both-blocks.sh");
    writeFileSync(
      bothBlocks,
      readFileSync(UPSTREAM, "utf8").replace(
        /(BEGIN GENERATED: targets that need DATABASE_URL[\s\S]*?case "\$JOB" in\n\s+)([^)\n]+)\)/,
        "$1payroll:catalog-boundary:job | $2)",
      ),
    );
    const contradiction = route("payroll:catalog-boundary:job", bothBlocks);
    expect(contradiction.code).toBe(1);
    expect(contradiction.err).toMatch(/BOTH app-client and dedicated-role/);
  });

  test(
    "never routes an operator-only target and never names a service other than the three jobs roles",
    () => {
      for (const t of crontabTargets()) {
        expect(["jobs", "jobs-app", "jobs-dedicated"]).toContain(route(t).out);
      }
    },
    ROUTE_LOOP_TIMEOUT_MS,
  );
});
