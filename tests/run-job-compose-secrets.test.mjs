import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { removeTempTree } from "./support/temp-tree.mjs";

// Every case starts the whole wrapper, one of them once per scheduled job, and
// one start takes more than a second on a busy host.
setDefaultTimeout(600_000);

/**
 * Which secrets a job container sees on the compose path. Every jobs service
 * reads the whole `apps/cms/.env`, so `ops/run-job-compose.sh` has to blank what
 * upstream's generated files grant to other jobs only, and every secret of that
 * file which they grant to no job at all.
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
const names = (text) => text.split("\n").filter((line) => /^[A-Z]/.test(line));
const GLOBAL = readFileSync(join(OPS, "awcms-jobs.env-global"), "utf8");
const DOCUMENTED = [...readFileSync(join(OPS, "..", ".env.example"), "utf8").matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]);
/** Upstream's own rule for a name that looks like a secret. */
const SECRET_NAME = readFileSync(join(OPS, "..", "scripts", "jobs-env-allowlist.ts"), "utf8").match(/SECRET_NAME_PATTERN =\s*\/(.+)\/;/)[1];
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

const envFileWith = (text) => {
  const file = join(tempDir(), ".env");
  writeFileSync(file, text);
  return file;
};

function run(
  job,
  { secretDir = join(stubs, "none"), upstream = join(OPS, "run-job.sh"), extra = [], poolMax, envFile = FULL_ENV_FILE, composeFile, tools = stubs } = {},
) {
  const out = tempDir();
  const { AWCMS_RUN_JOB_PRINT_SERVICE: _, AWCMS_JOB_POOL_MAX: __, AWCMS_JOB_ENV_FILE: ___, COMPOSE_FILE: ____, ...env } = process.env;
  const result = spawnSync("bash", [SCRIPT, job, ...extra], {
    encoding: "utf8",
    env: {
      ...env,
      PATH: `${tools}:${stubs}:${process.env.PATH}`,
      STUB_OUT: out,
      AWCMS_JOB_SECRET_DIR: secretDir,
      AWCMS_UPSTREAM_RUN_JOB: upstream,
      ...(composeFile === undefined ? { AWCMS_JOB_ENV_FILE: envFile } : { COMPOSE_FILE: composeFile }),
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

/** An env file that sets everything this repository documents or hands to a job. */
const everyName = [...new Set([...DOCUMENTED, ...names(GLOBAL), ...grants.map(([, name]) => name)])];
const FULL_ENV_FILE = envFileWith(everyName.map((name) => `${name}=${SECRET_VALUE}\n`).join(""));

function expectedBlanks(job) {
  const granted = new Set(grants.filter(([target]) => target === job).map(([, name]) => name));
  const readable = new Set([...names(GLOBAL), ...granted]);
  const blanked = everyName.filter((name) => new RegExp(SECRET_NAME).test(name) && !readable.has(name));
  if (noWorkerTargets.includes(job)) blanked.push("WORKER_DATABASE_URL");
  return blanked.sort();
}

/** What the wrapper blanks because of the env file, for a job that is granted nothing. */
const PLAIN_JOB = "commerce:orders:expire";
const blankedFrom = (text) => {
  const got = run(PLAIN_JOB, { envFile: envFileWith(text) });
  expect(got.code, got.err).toBe(0);
  const always = new Set(grants.map(([, name]) => name));
  return got.blanked.filter((name) => !always.has(name));
};

function secretDirWith(text, mode = 0o600, target = TOKEN_JOB) {
  const dir = tempDir();
  writeFileSync(join(dir, `${target}.env`), text);
  chmodSync(join(dir, `${target}.env`), mode);
  return dir;
}

describe("ops/run-job-compose.sh: a job sees its own secrets only", () => {
  test("every scheduled job has each secret blanked that it may not read, and nothing it was granted", () => {
    expect(scheduled.length).toBeGreaterThan(40);
    for (const job of scheduled.filter((target) => !secretFileTargets.includes(target))) {
      const got = run(job, { extra: ["--dry-run"] });
      expect(got.code, `${job}: ${got.err}`).toBe(0);
      expect(got.blanked, job).toEqual(expectedBlanks(job));
      expect(got.passed, job).toEqual([]);
      expect(got.poolMax, job).toEqual(["AWCMS_JOB_POOL_MAX=3"]);
      expect(got.args.slice(-4), job).toEqual(["bun", "run", job, "--dry-run"]);
    }
  });

  test("a token job never starts beside the login of another job", () => {
    const got = run(TOKEN_JOB, { secretDir: secretDirWith(GOOD) });
    expect(got.args).toContain("jobs-dedicated");
    expect(got.blanked).toEqual(expect.arrayContaining(["SOCIAL_PUBLISHING_DATABASE_URL", "TELEGRAM_ENGAGEMENT_DATABASE_URL"]));
    expect(got.blanked).not.toContain("CHANNEL_SECRETS_ENCRYPTION_KEYS");
  });

  test("no job sees a secret of the web application, and every job keeps the ordinary settings", () => {
    const secrets = ["SETUP_DATABASE_URL", "AUTH_MFA_SECRET_ENCRYPTION_KEY", "TURNSTILE_SECRET_KEY", "AWCMS_SYNC_HMAC_SECRET", "AUTH_SSO_CLIENT_SECRET_ACME"];
    const settings = ["DATABASE_URL", "APP_URL", "IDEMPOTENCY_HMAC_SECRET", "PRODUCT_NAME", "TZ", "HTTPS_PROXY", "NODE_EXTRA_CA_CERTS"];
    const envFile = envFileWith([...secrets, ...settings].map((name) => `${name}=${SECRET_VALUE}\n`).join(""));
    for (const job of [PLAIN_JOB, "omnichannel-inbox:sla", "social-publishing:dispatch"]) {
      const got = run(job, { envFile });
      expect(got.code, got.err).toBe(0);
      expect(got.blanked, job).toEqual(expect.arrayContaining(secrets));
      expect(settings.filter((name) => got.blanked.includes(name)), job).toEqual([]);
    }
  });

  test("the log names what a job does not see of the env file, never a value", () => {
    const envFile = envFileWith(`SHOP_API_KEY=${SECRET_VALUE}\nSETUP_DATABASE_URL=${SECRET_VALUE}\nAPP_ENV=production\n`);
    const got = run(PLAIN_JOB, { envFile });
    expect(got.code, got.err).toBe(0);
    expect(got.err).toContain("not shown to this job: SETUP_DATABASE_URL SHOP_API_KEY\n");
    expect(got.err).not.toContain(SECRET_VALUE);
    expect(run(PLAIN_JOB, { envFile: envFileWith("APP_ENV=production\n") }).err).not.toContain("not shown to this job");
  });

  test("the wrapper's rule for the name of a secret is upstream's", () => {
    expect(readFileSync(SCRIPT, "utf8")).toContain(`\nSECRET_NAME='${SECRET_NAME}'\n`);
  });

  test("the set of jobs that need a host file is pinned: a new one needs its file in docs/deployment.md", () => {
    expect(secretFileTargets).toEqual(["channel-accounts:secrets:rekey", TOKEN_JOB, "social-publishing:token-refresh"]);
  });
});

describe("ops/run-job-compose.sh: the names in the env file", () => {
  // `docker compose config` (2.40.3) reads the same names from this text, with
  // BARE_SECRET set in its own environment.
  test("every form that Compose reads is read, and a line inside a quoted value is not a name", () => {
    const text = [
      "# COMMENTED_SECRET=x",
      "PLAIN_SECRET=x",
      "  INDENTED_SECRET=x",
      "export EXPORTED_SECRET=x",
      "YAML_SECRET: x",
      "SPACED_SECRET = x",
      "BARE_SECRET",
      "EMPTY_SECRET=",
      'DOUBLE_SECRET="first line',
      "INSIDE_DOUBLE_SECRET=x",
      'last line" # comment',
      "SINGLE_SECRET='first line",
      "INSIDE_SINGLE_SECRET=x",
      "last line'",
      'ESCAPED_SECRET="a \\" b',
      "INSIDE_ESCAPED_SECRET=x",
      'c"',
      'BACKSLASH_SECRET="x\\\\"',
      "AFTER_BACKSLASH_SECRET=x",
      'FIRST_SECRET="a" SAME_LINE_SECRET=b',
      'QUOTE_INSIDE_SECRET=a"b',
      "CRLF_SECRET=x\r",
      "lower_case_secret=x",
    ].join("\n");
    expect(blankedFrom(text)).toEqual(
      [
        "PLAIN_SECRET",
        "INDENTED_SECRET",
        "EXPORTED_SECRET",
        "YAML_SECRET",
        "SPACED_SECRET",
        "BARE_SECRET",
        "EMPTY_SECRET",
        "DOUBLE_SECRET",
        "SINGLE_SECRET",
        "ESCAPED_SECRET",
        "BACKSLASH_SECRET",
        "AFTER_BACKSLASH_SECRET",
        "FIRST_SECRET",
        "SAME_LINE_SECRET",
        "QUOTE_INSIDE_SECRET",
        "CRLF_SECRET",
        "lower_case_secret",
      ].sort(),
    );
  });

  test("the file is the one beside the compose file, as Compose itself resolves it", () => {
    const root = tempDir();
    mkdirSync(join(root, "apps", "cms"), { recursive: true });
    writeFileSync(join(root, "apps", "cms", ".env"), `SETUP_DATABASE_URL=${SECRET_VALUE}\n`);
    expect(run(PLAIN_JOB, { composeFile: join(root, "compose.production.yaml") }).blanked).toContain("SETUP_DATABASE_URL");
  });

  const unreadable = [
    ["a line that is not a setting", `PLAIN_SECRET=x\nabc+${SECRET_VALUE}/==\n`, /line 2/],
    ["a quoted value without an end", `PLAIN_SECRET=x\n\nOPEN_SECRET="${SECRET_VALUE}\nmore\n`, /line 3/],
  ];
  for (const [title, text, message] of unreadable) {
    test(`refuses ${title}: names the line, never its text`, () => {
      const got = run(PLAIN_JOB, { envFile: envFileWith(text) });
      expect(got.code).toBe(1);
      expect(got.err).toMatch(message);
      expect(got.err).not.toContain(SECRET_VALUE);
      expect(got.args).toEqual([]);
    });
  }

  test("refuses a missing file, because it cannot tell what the container would see", () => {
    expect(run(PLAIN_JOB, { envFile: join(stubs, "no-such-file") })).toMatchObject({
      code: 1,
      args: [],
      err: expect.stringContaining("AWCMS_JOB_ENV_FILE"),
    });
  });

  test("no value of the file reaches an argument or the log", () => {
    const got = run(PLAIN_JOB, { envFile: envFileWith(`A_SECRET="\nB_SECRET=${SECRET_VALUE}\n"\nPLAIN=${SECRET_VALUE}\n`) });
    expect(got.blanked).toContain("A_SECRET");
    expect(got.args.join("\n") + got.err).not.toContain(SECRET_VALUE);
    expect(got.blanked).not.toContain("B_SECRET");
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
  const upstreamWith = (text, scoped = SCOPED, global = GLOBAL) => {
    const dir = tempDir();
    writeFileSync(join(dir, "run-job.sh"), text);
    if (scoped !== null) writeFileSync(join(dir, "awcms-jobs.env-scoped"), scoped);
    if (global !== null) writeFileSync(join(dir, "awcms-jobs.env-global"), global);
    return join(dir, "run-job.sh");
  };

  test("a missing block, a missing grant file or a missing list refuses every job", () => {
    expect(run("email:dispatch", { upstream: upstreamWith(RUN_JOB) }).code).toBe(0);
    for (const upstream of [
      upstreamWith(without(NO_WORKER_BLOCK)),
      upstreamWith(without("job-only secret files")),
      upstreamWith(RUN_JOB, null),
      upstreamWith(RUN_JOB, SCOPED, null),
    ]) {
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

  // The list is sorted, so a file that was cut off has lost its last names. The
  // job would run without settings that it needs.
  test("a list of settings that was cut off refuses every job", () => {
    for (const global of ["", GLOBAL.slice(0, GLOBAL.length / 2), GLOBAL.slice(0, GLOBAL.indexOf("WORKER_DATABASE_URL"))]) {
      expect(run("email:dispatch", { upstream: upstreamWith(RUN_JOB, SCOPED, global) })).toMatchObject({
        code: 1,
        args: [],
        err: expect.stringContaining("refusing to run"),
      });
    }
  });

  test("a job never starts when the list of secrets to hide cannot be made", () => {
    const tools = tempDir();
    writeFileSync(join(tools, "sort"), "#!/usr/bin/env bash\nexit 2\n", { mode: 0o755 });
    expect(run("email:dispatch", { tools })).toMatchObject({ code: 1, args: [], err: expect.stringContaining("refusing to run") });
  });
});
