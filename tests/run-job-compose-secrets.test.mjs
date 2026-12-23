import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { removeTempTree } from "./support/temp-tree.mjs";

/**
 * Which secrets a job container sees on the compose path. Every jobs service
 * reads the whole `apps/cms/.env`, so `ops/run-job-compose.sh` has to blank what
 * upstream's generated files grant to other jobs only.
 *
 * A stub `docker`, first on PATH, records its arguments and its environment: the
 * whole wrapper runs and no container starts. The values below are fake.
 */
const REPO_ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const SCRIPT = join(REPO_ROOT, "ops", "run-job-compose.sh");
const OPS = join(REPO_ROOT, "apps", "cms", "ops");
const RUN_JOB = readFileSync(join(OPS, "run-job.sh"), "utf8");
const TOKEN_JOB = "social-publishing:token-exchange";
const SECRET_VALUE = "fake-value-that-must-not-leak";
const GOOD = `# comment\n\nSOCIAL_TOKEN_DATABASE_URL=postgres://token:${SECRET_VALUE}@db/a$b\n`;
const NO_WORKER_BLOCK = "app-role jobs that never open the worker connection";

const trees = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "run-job-secrets-"));
  trees.push(dir);
  return dir;
};
afterAll(() => trees.forEach(removeTempTree));

const stubs = tempDir();
writeFileSync(
  join(stubs, "docker"),
  '#!/usr/bin/env bash\nprintf "%s\\0" "$@" > "$STUB_OUT/args"\nenv -0 > "$STUB_OUT/env"\n',
  { mode: 0o755 },
);

function run(job, { secretDir = join(stubs, "none"), upstream = join(OPS, "run-job.sh"), extra = [], poolMax } = {}) {
  const out = tempDir();
  const { AWCMS_RUN_JOB_PRINT_SERVICE: _, AWCMS_JOB_POOL_MAX: __, ...env } = process.env;
  const result = spawnSync("bash", [SCRIPT, job, ...extra], {
    encoding: "utf8",
    env: {
      ...env,
      PATH: `${stubs}:${process.env.PATH}`,
      STUB_OUT: out,
      AWCMS_JOB_SECRET_DIR: secretDir,
      AWCMS_UPSTREAM_RUN_JOB: upstream,
      ...(poolMax === undefined ? {} : { AWCMS_JOB_POOL_MAX: poolMax }),
    },
  });
  const read = (name) => (existsSync(join(out, name)) ? readFileSync(join(out, name), "utf8").split("\0").slice(0, -1) : []);
  const args = read("args");
  const flags = args.filter((_, index) => args[index - 1] === "-e");
  return {
    code: result.status,
    err: result.stderr,
    args,
    env: read("env"),
    blanked: flags.filter((flag) => flag.endsWith("=")).map((flag) => flag.slice(0, -1)).sort(),
    passed: flags.filter((flag) => !flag.includes("=")),
    poolMax: flags.filter((flag) => flag.startsWith("AWCMS_JOB_POOL_MAX=")),
  };
}

/** `<target> <NAME>` lines of the generated grant file. */
const SCOPED = readFileSync(join(OPS, "awcms-jobs.env-scoped"), "utf8");
const grants = SCOPED.split("\n")
  .filter((line) => line.trim() !== "" && !line.startsWith("#"))
  .map((line) => line.trim().split(/\s+/));
const scheduled = [...readFileSync(join(OPS, "awcms-jobs.crontab"), "utf8").matchAll(/\$AWCMS_RUN_JOB (\S+)/g)].map((match) => match[1]);
const noWorkerTargets = RUN_JOB.match(new RegExp(`BEGIN GENERATED: ${NO_WORKER_BLOCK}[\\s\\S]*?in\\n\\s+([^)\\n]+)\\)`))[1]
  .split("|")
  .map((target) => target.trim());
const secretFileTargets = [...RUN_JOB.match(/BEGIN GENERATED: job-only secret files[\s\S]*?END GENERATED/)[0].matchAll(/^ {2}([a-z][a-z:-]+)\)$/gm)].map(
  (match) => match[1],
);

function expectedBlanks(job) {
  const granted = new Set(grants.filter(([target]) => target === job).map(([, name]) => name));
  const names = new Set(grants.map(([, name]) => name).filter((name) => !granted.has(name)));
  if (noWorkerTargets.includes(job)) names.add("WORKER_DATABASE_URL");
  return [...names].sort();
}

function secretDirWith(text, mode = 0o600, target = TOKEN_JOB) {
  const dir = tempDir();
  writeFileSync(join(dir, `${target}.env`), text);
  chmodSync(join(dir, `${target}.env`), mode);
  return dir;
}

describe("ops/run-job-compose.sh: a job sees its own secrets only", () => {
  test(
    "every scheduled job has the secrets of other jobs blanked, and nothing it was granted",
    () => {
      expect(scheduled.length).toBeGreaterThan(40);
      for (const job of scheduled.filter((target) => !secretFileTargets.includes(target))) {
        const got = run(job, { extra: ["--dry-run"] });
        expect(got.code, `${job}: ${got.err}`).toBe(0);
        expect(got.blanked, job).toEqual(expectedBlanks(job));
        expect(got.passed, job).toEqual([]);
        expect(got.poolMax, job).toEqual(["AWCMS_JOB_POOL_MAX=3"]);
        expect(got.args.slice(-4), job).toEqual(["bun", "run", job, "--dry-run"]);
      }
    },
    120_000,
  );

  test("a token job never starts beside the login of another job", () => {
    const got = run(TOKEN_JOB, { secretDir: secretDirWith(GOOD) });
    expect(got.args).toContain("jobs-dedicated");
    expect(got.blanked).toEqual(expect.arrayContaining(["SOCIAL_PUBLISHING_DATABASE_URL", "TELEGRAM_ENGAGEMENT_DATABASE_URL"]));
    expect(got.blanked).not.toContain("CHANNEL_SECRETS_ENCRYPTION_KEYS");
  });

  test("the set of jobs that need a host file is pinned: a new one needs its file in docs/deployment.md", () => {
    expect(secretFileTargets).toEqual([TOKEN_JOB, "social-publishing:token-refresh"]);
  });
});

describe("ops/run-job-compose.sh: job-only secret files", () => {
  test("the value reaches docker through the environment, unchanged, and never through an argument", () => {
    const got = run(TOKEN_JOB, { secretDir: secretDirWith(GOOD) });
    expect(got.code, got.err).toBe(0);
    expect(got.passed).toEqual(["SOCIAL_TOKEN_DATABASE_URL"]);
    expect(got.env).toContain(`SOCIAL_TOKEN_DATABASE_URL=postgres://token:${SECRET_VALUE}@db/a$b`);
    expect(got.args.join("\n") + got.err).not.toContain(SECRET_VALUE);
  });

  const refusals = [
    ["a mode that lets the group read", GOOD, 0o640, /mode 640; it must be 0600 or stricter/],
    ["a shared login", `${GOOD}DATABASE_URL=${SECRET_VALUE}\n`, 0o600, /carries DATABASE_URL, which this job may not read/],
    ["the secret of another job", `${GOOD}TELEGRAM_BOT_TOKEN=${SECRET_VALUE}\n`, 0o600, /carries TELEGRAM_BOT_TOKEN/],
    ["a name set twice", GOOD + GOOD, 0o600, /sets SOCIAL_TOKEN_DATABASE_URL more than once/],
    ["no required name", `SOCIAL_META_APP_SECRET=${SECRET_VALUE}\n`, 0o600, /lacks SOCIAL_TOKEN_DATABASE_URL/],
    ["an empty required name", "SOCIAL_TOKEN_DATABASE_URL=\n", 0o600, /has no value for SOCIAL_TOKEN_DATABASE_URL/],
    ["a line without a name", `${GOOD}${SECRET_VALUE}\n`, 0o600, /line 4 is not NAME=value/],
    ["a carriage return", GOOD.replaceAll("\n", "\r\n"), 0o600, /carriage return/],
  ];
  for (const [title, text, mode, message] of refusals) {
    test(`refuses ${title}, without a container and without the value in the message`, () => {
      const got = run(TOKEN_JOB, { secretDir: secretDirWith(text, mode) });
      expect(got.code).toBe(1);
      expect(got.err).toMatch(message);
      expect(got.err).not.toContain(SECRET_VALUE);
      expect(got.args).toEqual([]);
    });
  }

  test("refuses a missing file and a symlink", () => {
    expect(run(TOKEN_JOB)).toMatchObject({ code: 1, args: [], err: expect.stringContaining("missing, unreadable or not a regular file") });
    const linked = tempDir();
    symlinkSync(join(secretDirWith(GOOD), `${TOKEN_JOB}.env`), join(linked, `${TOKEN_JOB}.env`));
    expect(run(TOKEN_JOB, { secretDir: linked })).toMatchObject({ code: 1, args: [] });
  });
});

describe("ops/run-job-compose.sh: the connection pool of one job", () => {
  test("the host sets it; a value that is not an integer of at least 2 falls back to 3, with a line in the log", () => {
    expect(run("email:dispatch", { poolMax: "5" }).poolMax).toEqual(["AWCMS_JOB_POOL_MAX=5"]);
    for (const poolMax of ["1", "0", "-4", "many", "2.5"]) {
      const got = run("email:dispatch", { poolMax });
      expect(got.poolMax, poolMax).toEqual(["AWCMS_JOB_POOL_MAX=3"]);
      expect(got.err, poolMax).toContain("is not an integer >= 2");
    }
  });
});

describe("ops/run-job-compose.sh: fails closed when upstream's files are incomplete", () => {
  const without = (block) => RUN_JOB.replace(new RegExp(`# BEGIN GENERATED: ${block}[\\s\\S]*?# END GENERATED: ${block}\\n`), "");
  const upstreamWith = (text, scoped = SCOPED) => {
    const dir = tempDir();
    writeFileSync(join(dir, "run-job.sh"), text);
    if (scoped !== null) writeFileSync(join(dir, "awcms-jobs.env-scoped"), scoped);
    return join(dir, "run-job.sh");
  };

  test("a missing block or a missing grant file refuses every job", () => {
    expect(run("email:dispatch", { upstream: upstreamWith(RUN_JOB) }).code).toBe(0);
    for (const upstream of [upstreamWith(without(NO_WORKER_BLOCK)), upstreamWith(without("job-only secret files")), upstreamWith(RUN_JOB, null)]) {
      expect(run("email:dispatch", { upstream })).toMatchObject({ code: 1, args: [], err: expect.stringContaining("refusing to run") });
    }
  });

  // It names no secret, so none would be blanked and the job would see them all.
  test("a grant file that was cut off before its first grant refuses every job", () => {
    const header = SCOPED.split("\n").filter((line) => line.startsWith("#")).join("\n");
    expect(header).toContain("awcms-jobs-env-fingerprint");
    for (const scoped of ["", "\n", `${header}\n`]) {
      expect(run("email:dispatch", { upstream: upstreamWith(RUN_JOB, scoped) })).toMatchObject({
        code: 1,
        args: [],
        err: expect.stringContaining("refusing to run"),
      });
    }
  });
});
