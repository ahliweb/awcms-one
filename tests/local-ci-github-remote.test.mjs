/**
 * `parseGitHubRemoteUrl` (`tools/ci/lib/github.ts`): the parser behind the
 * repository local CI posts `local-ci/*` statuses to (issue #650).
 */
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { parseGitHubRemoteUrl } from "../tools/ci/lib/github.ts";

const FORMS = [
  (name) => `git@github.com:owner/${name}`,
  (name) => `https://github.com/owner/${name}`,
  (name) => `ssh://git@github.com/owner/${name}`
];

describe("tools/ci/lib/github.ts parseGitHubRemoteUrl", () => {
  for (const repo of ["repo", "example.sch.id", "a.b.c", "owner.github.io"]) {
    test(`parses ${repo} with and without .git and a trailing slash`, () => {
      for (const form of FORMS) {
        for (const suffix of ["", ".git", "/", ".git/", "\n"]) {
          const url = `${form(repo)}${suffix}`;
          assert.deepEqual(parseGitHubRemoteUrl(url), { owner: "owner", repo }, url);
        }
      }
    });
  }

  test("strips only a trailing .git", () => {
    assert.deepEqual(parseGitHubRemoteUrl("git@github.com:owner/a.git.b"), { owner: "owner", repo: "a.git.b" });
    assert.deepEqual(parseGitHubRemoteUrl("git@github.com:owner/a.git.git"), { owner: "owner", repo: "a.git" });
  });

  test("returns null for a remote that is not on github.com", () => {
    assert.equal(parseGitHubRemoteUrl("https://gitlab.com/owner/example.sch.id.git"), null);
    assert.equal(parseGitHubRemoteUrl("https://example.com/owner/repo"), null);
    assert.equal(parseGitHubRemoteUrl("/srv/git/repo.git"), null);
  });

  test("returns null for a path that is not owner/repo", () => {
    assert.equal(parseGitHubRemoteUrl("https://github.com/owner"), null);
    assert.equal(parseGitHubRemoteUrl("https://github.com/owner/repo/tree"), null);
  });
});
