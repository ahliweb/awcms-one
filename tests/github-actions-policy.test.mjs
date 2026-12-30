/**
 * The GitHub Actions policy gate (ADR-0063, which amends ADR-0021; internal
 * cross-portfolio standard DL-170).
 *
 * ADR-0021 (issue #225) removed every root workflow and ran CI as `local-ci/*`
 * statuses. This repository is public, and the standard now says that every
 * public repository runs all CI jobs, the required per-PR checks included, on
 * standard GitHub-hosted runners, which are free for public repositories.
 * ADR-0063 (status Proposed until the owner approves it) therefore brings back exactly one root workflow, `ci.yml`, with one
 * job per leg of `tools/ci/legs.ts`; each job runs the same leg runner the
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
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { LEGS } from "../tools/ci/legs.ts";

const REPO_ROOT = new URL("..", import.meta.url).pathname;
const WORKFLOWS_DIR = join(REPO_ROOT, ".github", "workflows");
const CI_WORKFLOW = join(WORKFLOWS_DIR, "ci.yml");

/** Runner labels a public repository may use: the standard GitHub-hosted ones. */
const STANDARD_RUNNERS = new Set(["ubuntu-24.04"]);

/** The only actions the workflow may use. A new one is a reviewed change to this list. */
const ALLOWED_ACTIONS = ["actions/checkout", "actions/upload-artifact", "oven-sh/setup-bun"];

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
const ci = Bun.YAML.parse(ciText);

describe("root workflows are exactly the one the policy allows", () => {
  test("ci.yml is the only file under root .github/workflows/", () => {
    assert.deepEqual(
      workflowFiles().map((file) => file.slice(WORKFLOWS_DIR.length + 1)),
      ["ci.yml"],
      "ADR-0063 allows one root workflow, ci.yml. Another workflow needs its own ADR and a review of this gate."
    );
  });

  test("this gate never looks at apps/cms/.github, which is upstream's own subtree and cannot execute here", () => {
    assert.ok(
      !WORKFLOWS_DIR.includes(`${join("apps", "cms")}${sep}`),
      "WORKFLOWS_DIR must point at the repository root's .github/workflows/, never apps/cms's"
    );
  });
});

describe("ci.yml follows the public-repository policy (DL-170)", () => {
  test("the matrix job is the only job, with no container or service of its own", () => {
    assert.deepEqual(Object.keys(ci.jobs), ["leg"]);
    assert.equal(ci.jobs.leg.container, undefined);
    assert.equal(ci.jobs.leg.services, undefined);
  });

  test("every job runs on a standard GitHub-hosted runner", () => {
    for (const [id, job] of Object.entries(ci.jobs)) {
      const labels = Array.isArray(job["runs-on"]) ? job["runs-on"] : [job["runs-on"]];
      assert.ok(labels.length > 0 && labels.every((label) => STANDARD_RUNNERS.has(label)), `job ${id}: runs-on ${JSON.stringify(job["runs-on"])} is not a standard runner (${[...STANDARD_RUNNERS].join(", ")})`);
    }
    assert.doesNotMatch(ciText.replace(/^\s*#.*$/gm, ""), /self-hosted|-(\d+-core|large|xlarge|xl)\b|\bgpu\b/i, "no self-hosted or larger-runner label may appear");
  });

  test("triggers are pull_request, push to main, and workflow_dispatch, and never a privileged trigger", () => {
    assert.deepEqual(Object.keys(ci.on).sort(), ["pull_request", "push", "workflow_dispatch"]);
    assert.deepEqual(ci.on.push.branches, ["main"]);
    assert.doesNotMatch(ciText, /pull_request_target|workflow_run/);
  });

  test("least privilege: read-only contents at the top level, no job widens it, no secrets", () => {
    assert.deepEqual(ci.permissions, { contents: "read" });
    for (const [id, job] of Object.entries(ci.jobs)) {
      assert.equal(job.permissions, undefined, `job ${id} must not set its own permissions`);
    }
    assert.doesNotMatch(ciText, /secrets\.|secrets:|\$\{\{\s*secrets/, "pull request jobs need no secrets");
  });

  test("a newer push to a pull request cancels the older run, and every commit on main keeps its own", () => {
    assert.equal(ci.concurrency["cancel-in-progress"], true);
    assert.equal(ci.concurrency.group, "ci-${{ github.event.pull_request.number || github.sha }}");
  });

  test("every third-party action is pinned to a full commit SHA with a version comment", () => {
    const uses = [...ciText.matchAll(/^\s*(?:-\s+)?uses:\s*(\S+)(.*)$/gm)];
    assert.ok(uses.length > 0, "the workflow uses no action at all, which is not what this test expects");
    for (const [, ref, rest] of uses) {
      assert.match(ref, /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/, `${ref} is not pinned to a full commit SHA`);
      assert.match(rest, /#\s*v\d+(\.\d+)*/, `${ref} has no version comment`);
    }
  });

  test("only the listed actions are used, and nothing is cached between runs", () => {
    const used = ci.jobs.leg.steps.filter((step) => step.uses).map((step) => String(step.uses).split("@")[0]);
    assert.deepEqual([...used].sort(), ALLOWED_ACTIONS);
    const setup = ci.jobs.leg.steps.find((step) => String(step.uses).startsWith("oven-sh/setup-bun@"));
    assert.equal(setup.with["no-cache"], true);
  });

  test("no expression is expanded inside a shell script", () => {
    for (const step of ci.jobs.leg.steps) {
      if (step.run) assert.doesNotMatch(step.run, /\$\{\{/, `step "${step.name}" must take values through env`);
    }
  });

  test("the uploaded evidence leaves out the gitleaks report, which holds matched values", () => {
    const upload = ci.jobs.leg.steps.find((step) => String(step.uses).startsWith("actions/upload-artifact@"));
    assert.match(upload.with.path, /^!.*\/evidence\/\*\*\/gitleaks-report\.json$/m);
    const runner = readFileSync(join(REPO_ROOT, "tools/ci/runners/security.ts"), "utf8");
    assert.match(runner, /join\(evidenceDir, "gitleaks-report\.json"\)/, "the security leg renamed its report; update the exclusion");
  });

  test("checkout does not keep the token in the working tree", () => {
    const checkout = ci.jobs.leg.steps.find((step) => String(step.uses).startsWith("actions/checkout@"));
    assert.ok(checkout, "no checkout step");
    assert.equal(checkout.with["persist-credentials"], false);
  });

  test("the Bun version is read from the packageManager pin the leg runners enforce", () => {
    const setup = ci.jobs.leg.steps.find((step) => String(step.uses).startsWith("oven-sh/setup-bun@"));
    assert.ok(setup, "no setup-bun step");
    assert.equal(setup.with["bun-version-file"], "package.json");
    assert.equal(setup.with["bun-version"], undefined, "a second copy of the version would drift from the pin");
  });

  test("the legs are exactly the leg table (LEGS, which a derived product narrows through derived-product.ts): one job per leg, named without the local-ci/ prefix, no job timeout over the six-hour limit", () => {
    const include = ci.jobs.leg.strategy.matrix.include;
    assert.deepEqual(
      include.map((entry) => `local-ci/${entry.leg}`),
      LEGS.map((leg) => leg.context)
    );
    assert.equal(ci.jobs.leg.name, "${{ matrix.leg }}", "the check name must be the leg name so it can be marked required");
    for (const entry of include) assert.ok(entry.timeout > 0 && entry.timeout <= 360, `${entry.leg}: timeout ${entry.timeout} minutes is outside 1..360`);
    assert.equal(ci.jobs.leg.strategy["fail-fast"], false, "one failing leg must not cancel the others");
  });

  test("the run step reuses the existing leg runner and posts no status", () => {
    const run = ci.jobs.leg.steps.find((step) => step.name === "Run leg");
    assert.ok(run, "no Run leg step");
    assert.match(run.run, /bun tools\/ci\/cli\/ci\.ts --leg "local-ci\/\$\{LEG\}"/);
    assert.doesNotMatch(run.run, /--report/, "an Actions job must not post local-ci/* statuses");
  });
});
