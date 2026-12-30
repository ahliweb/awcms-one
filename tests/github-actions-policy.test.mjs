/**
 * The GitHub Actions policy gate (ADR-0063, which amends ADR-0021; internal
 * cross-portfolio standard DL-170).
 *
 * ADR-0021 (issue #225) removed every root workflow and ran CI as `local-ci/*`
 * statuses. This repository is public, and the standard now says that every
 * public repository runs all CI jobs, the required per-PR checks included, on
 * standard GitHub-hosted runners, which are free for public repositories.
 * ADR-0063 (Proposed until the owner approves it) therefore brings back exactly
 * one root workflow, `ci.yml`, with one job per leg of `tools/ci/legs.ts`; each job runs the same leg runner the
 * local gate runs, so there is no second implementation of any leg.
 *
 * This test is what keeps that workflow inside the policy, so a change cannot
 * quietly widen it: a larger or self-hosted runner, an action pinned to a
 * moving tag, a secret, a privileged trigger, or a leg that drifts from the
 * table would otherwise only be noticed in review. It reads the workflow
 * files as data and needs no network.
 *
 * `apps/cms/.github/**` is out of scope on purpose: it is upstream's own tree,
 * carried by the `git subtree` embed, and GitHub only discovers workflows
 * under a repository's OWN root `.github/workflows/`, so those files are inert
 * here and are never edited locally (AGENTS.md, "The subtree embed").
 */
import { isDeepStrictEqual } from "node:util";
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { LEGS } from "../tools/ci/legs.ts";

const REPO_ROOT = new URL("..", import.meta.url).pathname;
const WORKFLOWS_DIR = join(REPO_ROOT, ".github", "workflows");
const CI_WORKFLOW = join(WORKFLOWS_DIR, "ci.yml");

/** Runner labels a public repository may use: the standard GitHub-hosted ones. */
const STANDARD_RUNNER = "ubuntu-24.04";

function workflowFiles() {
  if (!existsSync(WORKFLOWS_DIR)) return [];
  /** @type {string[]} */
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else found.push(full);
    }
  };
  walk(WORKFLOWS_DIR);
  return found;
}

const ciText = readFileSync(CI_WORKFLOW, "utf8");
const securityRunnerSource = readFileSync(
  join(REPO_ROOT, "tools/ci/runners/security.ts"),
  "utf8",
);

const EVIDENCE_PATH = "${{ runner.temp }}/ci-state/awcms-one-ci/evidence";

/** Every step of the job, key for key. `uses` holds the action name only; its pin is checked apart. */
const EXPECTED_STEPS = [
  {
    name: "Check out the commit under test",
    uses: "actions/checkout",
    with: { "fetch-depth": 0, "persist-credentials": false },
  },
  {
    name: "Set up Bun",
    uses: "oven-sh/setup-bun",
    with: { "bun-version-file": "package.json", "no-cache": true },
  },
  {
    name: "Install the PostgreSQL 18 client",
    if: "matrix.leg == 'check-cms'",
    run: [
      "sudo apt-get update -qq",
      "sudo apt-get install -y -qq postgresql-common",
      "sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y",
      "sudo apt-get install -y -qq postgresql-client-18",
      'echo "/usr/lib/postgresql/18/bin" >> "$GITHUB_PATH"',
      "",
    ].join("\n"),
  },
  {
    name: "Run leg",
    env: { LEG: "${{ matrix.leg }}" },
    run: [
      "# Keep the leg runner's state (evidence, tool caches) under the",
      "# runner temp directory so the evidence upload below can find it.",
      'export XDG_STATE_HOME="${RUNNER_TEMP}/ci-state"',
      'bun tools/ci/cli/ci.ts --leg "local-ci/${LEG}"',
      "",
    ].join("\n"),
  },
  {
    name: "Upload leg evidence",
    if: "always()",
    uses: "actions/upload-artifact",
    with: {
      name: "evidence-${{ matrix.leg }}",
      // The gitleaks report holds matched values, so it never leaves the runner.
      path: `${EVIDENCE_PATH}\n!${EVIDENCE_PATH}/**/gitleaks-report.json\n`,
      "if-no-files-found": "ignore",
      overwrite: true,
      "retention-days": 7,
    },
  },
];

/**
 * Everything that is wrong with a workflow text, judged on the parsed
 * document. The comparisons are exact on purpose: a key or a line that is not
 * expected here can leave a job green while it checks nothing.
 * @param {string} text
 * @returns {string[]}
 */
function policyProblems(text) {
  /** @type {string[]} */
  const problems = [];
  const expect = (what, actual, expected) => {
    if (!isDeepStrictEqual(actual, expected)) {
      problems.push(
        `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
      );
    }
  };
  const ci = Bun.YAML.parse(text);

  expect("top-level keys", Object.keys(ci).sort(), [
    "concurrency",
    "jobs",
    "name",
    "on",
    "permissions",
  ]);
  expect("name", ci.name, "CI");
  // No paths, branches or types filter under pull_request: a filtered check never runs.
  expect("on", ci.on, {
    pull_request: null,
    push: { branches: ["main"] },
    workflow_dispatch: null,
  });
  expect("permissions", ci.permissions, { contents: "read" });
  expect("concurrency", ci.concurrency, {
    group: "ci-${{ github.event.pull_request.number || github.sha }}",
    "cancel-in-progress": true,
  });
  expect("jobs", Object.keys(ci.jobs ?? {}), ["leg"]);
  if (/\bsecrets\b/i.test(JSON.stringify(ci)))
    problems.push("pull request jobs may not read secrets");

  const job = ci.jobs?.leg ?? {};
  expect("job keys", Object.keys(job).sort(), [
    "name",
    "runs-on",
    "steps",
    "strategy",
    "timeout-minutes",
  ]);
  expect("job name", job.name, "${{ matrix.leg }}");
  expect("runs-on", job["runs-on"], STANDARD_RUNNER);
  expect("timeout-minutes", job["timeout-minutes"], "${{ matrix.timeout }}");
  expect("strategy keys", Object.keys(job.strategy ?? {}).sort(), [
    "fail-fast",
    "matrix",
  ]);
  expect("fail-fast", job.strategy?.["fail-fast"], false);
  expect("matrix keys", Object.keys(job.strategy?.matrix ?? {}), ["include"]);

  const include = job.strategy?.matrix?.include ?? [];
  expect(
    "legs",
    include.map((entry) => `local-ci/${entry.leg}`),
    LEGS.map((leg) => leg.context),
  );
  for (const entry of include) {
    expect(`matrix entry ${entry.leg} keys`, Object.keys(entry).sort(), [
      "leg",
      "timeout",
    ]);
    if (!(entry.timeout > 0 && entry.timeout <= 360)) {
      problems.push(
        `${entry.leg}: timeout ${entry.timeout} minutes is outside 1..360`,
      );
    }
  }

  const steps = job.steps ?? [];
  expect("step count", steps.length, EXPECTED_STEPS.length);
  steps.forEach((step, index) => {
    const actual = { ...step };
    if (actual.uses !== undefined) {
      const ref = String(actual.uses);
      if (!/^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/.test(ref)) {
        problems.push(`${ref} is not pinned to a full commit SHA`);
      } else {
        const commented = new RegExp(
          `${ref.replaceAll(".", "\\.")}[^\\n]*#\\s*v\\d+(\\.\\d+)*`,
        );
        if (!commented.test(text))
          problems.push(`${ref} has no version comment`);
      }
      actual.uses = ref.split("@")[0];
    }
    expect(`step ${index + 1}`, actual, EXPECTED_STEPS[index]);
  });

  return problems;
}

describe("root workflows are exactly the one the policy allows", () => {
  test("ci.yml is the only file under root .github/workflows/", () => {
    assert.deepEqual(
      workflowFiles().map((file) => file.slice(WORKFLOWS_DIR.length + 1)),
      ["ci.yml"],
      "ADR-0063 allows one root workflow, ci.yml. Another workflow needs its own ADR and a review of this gate.",
    );
  });

  test("this gate never looks at apps/cms/.github, which is upstream's own subtree and cannot execute here", () => {
    assert.ok(
      !WORKFLOWS_DIR.includes(`${join("apps", "cms")}${sep}`),
      "WORKFLOWS_DIR must point at the repository root's .github/workflows/, never apps/cms's",
    );
  });
});

describe("ci.yml follows the public-repository policy (DL-170)", () => {
  test("the parsed workflow is exactly the expected one", () => {
    assert.deepEqual(policyProblems(ciText), []);
  });

  test("no self-hosted or larger-runner label appears anywhere", () => {
    assert.doesNotMatch(
      ciText.replace(/^\s*#.*$/gm, ""),
      /self-hosted|-(\d+-core|large|xlarge|xl)\b|\bgpu\b/i,
      "no self-hosted or larger-runner label may appear",
    );
  });

  test("the excluded report is the one the security leg writes", () => {
    assert.match(
      securityRunnerSource,
      /join\(evidenceDir, "gitleaks-report\.json"\)/,
      "the security leg renamed its report; update the exclusion",
    );
  });
});

describe("the policy rejects a workflow that could stay green while checking nothing", () => {
  const LEG_COMMAND = 'bun tools/ci/cli/ci.ts --leg "local-ci/${LEG}"';
  /** @type {Array<[string, string | RegExp, string]>} */
  const mutations = [
    [
      "continue-on-error on the job",
      "    runs-on: ubuntu-24.04\n",
      "    runs-on: ubuntu-24.04\n    continue-on-error: true\n",
    ],
    [
      "continue-on-error on a step",
      "      - name: Run leg\n",
      "      - name: Run leg\n        continue-on-error: true\n",
    ],
    [
      "if: false on the job",
      "    runs-on: ubuntu-24.04\n",
      "    runs-on: ubuntu-24.04\n    if: false\n",
    ],
    [
      "if: false on a step",
      "      - name: Run leg\n",
      "      - name: Run leg\n        if: false\n",
    ],
    ["|| true after the leg command", LEG_COMMAND, `${LEG_COMMAND} || true`],
    [
      "exit 0 before the leg command",
      LEG_COMMAND,
      `exit 0\n          ${LEG_COMMAND}`,
    ],
    [
      "a shell that ignores failures",
      "      - name: Run leg\n",
      "      - name: Run leg\n        shell: bash {0}\n",
    ],
    ["a status report from the job", LEG_COMMAND, `${LEG_COMMAND} --report`],
    [
      "a paths filter on pull_request",
      "  pull_request:\n",
      "  pull_request:\n    paths: [docs/**]\n",
    ],
    [
      "a branches filter on pull_request",
      "  pull_request:\n",
      "  pull_request:\n    branches: [release]\n",
    ],
    [
      "a types filter on pull_request",
      "  pull_request:\n",
      "  pull_request:\n    types: [closed]\n",
    ],
    ["a privileged trigger", "  pull_request:\n", "  pull_request_target:\n"],
    [
      "ref on checkout",
      "          fetch-depth: 0\n",
      "          fetch-depth: 0\n          ref: main\n",
    ],
    [
      "repository on checkout",
      "          fetch-depth: 0\n",
      "          fetch-depth: 0\n          repository: someone/else\n",
    ],
    [
      "persisted credentials",
      "persist-credentials: false",
      "persist-credentials: true",
    ],
    [
      "toJSON(secrets)",
      "          LEG: ${{ matrix.leg }}\n",
      "          LEG: ${{ matrix.leg }}\n          ALL: ${{ toJSON(secrets) }}\n",
    ],
    [
      "Secrets.X in another case",
      "          LEG: ${{ matrix.leg }}\n",
      "          LEG: ${{ matrix.leg }}\n          KEY: ${{ Secrets.X }}\n",
    ],
    ["a wider token", "  contents: read\n", "  contents: write\n"],
    [
      "job permissions",
      "    runs-on: ubuntu-24.04\n",
      "    runs-on: ubuntu-24.04\n    permissions: write-all\n",
    ],
    ["a self-hosted runner", "runs-on: ubuntu-24.04", "runs-on: self-hosted"],
    [
      "an extra upload path",
      "          if-no-files-found: ignore\n",
      "            ${{ runner.temp }}/ci-state\n          if-no-files-found: ignore\n",
    ],
    [
      "the gitleaks report re-included",
      "          if-no-files-found: ignore\n",
      "            ${{ runner.temp }}/ci-state/awcms-one-ci/evidence/**/gitleaks-report.json\n          if-no-files-found: ignore\n",
    ],
    [
      "an extra run step",
      "      - name: Run leg\n",
      "      - run: rm -rf tools/ci\n      - name: Run leg\n",
    ],
    [
      "a flow-style step with a tag pin",
      "      - name: Run leg\n",
      "      - { uses: actions/cache@v4 }\n      - name: Run leg\n",
    ],
    [
      "a tag instead of a SHA",
      /actions\/checkout@[0-9a-f]{40}/,
      "actions/checkout@v7",
    ],
    [
      "a matrix exclude",
      "        include:\n",
      "        exclude: [{ leg: security }]\n        include:\n",
    ],
    ["a dropped leg", /\n {10}- \{ leg: security, timeout: \d+ \}/, ""],
  ];

  for (const [label, from, to] of mutations) {
    test(`rejects ${label}`, () => {
      // A replacement function keeps `$` in the new text literal.
      const mutated = ciText.replace(from, () => to);
      assert.notEqual(
        mutated,
        ciText,
        "the mutation did not apply; update its anchor",
      );
      assert.notDeepEqual(policyProblems(mutated), []);
    });
  }
});
