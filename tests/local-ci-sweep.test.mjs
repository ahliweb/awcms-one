/**
 * The leftover-worktree sweeper (`tools/ci/lib/sweep.ts`, issue #667). Every
 * case runs against fixture repositories and an injected temp root; the real
 * temp directory is never swept.
 */
import { afterEach, beforeEach, describe, setDefaultTimeout, test } from "bun:test";
import assert from "node:assert/strict";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gitRunOrThrow } from "../packages/gerbang/lib/git.mjs";
import { DEFAULT_MAX_AGE_MS, sweepAndReport, sweepLeftoverWorktrees } from "../tools/ci/lib/sweep.ts";
import { removeTempTree } from "./support/temp-tree.mjs";

// Each case starts many git processes, which is slow on a loaded host.
setDefaultTimeout(30_000);

const uid = process.getuid();
const later = () => Date.now() + DEFAULT_MAX_AGE_MS + 60_000;

let base;
let tempRoot;
let repo;
let procRoot;

function fixtureRepo(name) {
  const dir = join(base, name);
  mkdirSync(dir);
  gitRunOrThrow(dir, "init", "-q");
  writeFileSync(join(dir, "file.txt"), "fixture\n");
  gitRunOrThrow(dir, "add", "file.txt");
  gitRunOrThrow(
    dir,
    "-c", "user.name=fixture",
    "-c", "user.email=fixture@example.com",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "-q", "-m", "fixture"
  );
  return dir;
}

function addWorktree(of, name) {
  const dir = mkdtempSync(join(tempRoot, `awcms-one-ci-${name}-`));
  gitRunOrThrow(of, "worktree", "add", "-q", "--detach", dir, "HEAD");
  return dir;
}

/** A fake `/proc` entry; `links` maps `cwd`, `exe` or `fd/<n>` to a target. */
function fakeProcess(pid, { user = uid, name = "bun", cmdline = "bun\0", links = { cwd: "/" } } = {}) {
  const dir = join(procRoot, String(pid));
  mkdirSync(join(dir, "fd"), { recursive: true });
  writeFileSync(join(dir, "status"), `Name:\t${name}\nUid:\t${user}\t${user}\t${user}\t${user}\n`);
  writeFileSync(join(dir, "cmdline"), cmdline);
  for (const [link, target] of Object.entries(links)) symlinkSync(target, join(dir, link));
  return dir;
}

const sweep = (options = {}) =>
  sweepLeftoverWorktrees(repo, { tempRoot, procRoot, now: later(), ...options });

const registered = () => gitRunOrThrow(repo, "worktree", "list", "--porcelain");

beforeEach(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), "sweep-fixture-")));
  tempRoot = join(base, "tmp");
  procRoot = join(base, "proc");
  mkdirSync(tempRoot);
  mkdirSync(procRoot);
  fakeProcess(1, { user: uid + 1, name: "init" });
  repo = fixtureRepo("repo");
});

afterEach(() => removeTempTree(base));

describe("tools/ci/lib/sweep.ts", () => {
  test("removes an old leftover worktree of this repository and prunes it", () => {
    const dir = addWorktree(repo, "old");
    const result = sweep();
    assert.deepEqual(result.swept, [dir]);
    assert.ok(result.bytes > 0);
    assert.equal(existsSync(dir), false);
    assert.ok(!registered().includes(dir));
  });

  test("keeps a worktree younger than the threshold", () => {
    const dir = addWorktree(repo, "young");
    assert.deepEqual(sweep({ now: Date.now() }).swept, []);
    assert.ok(existsSync(dir));
  });

  test("keeps a worktree with a recent edit deep inside it", () => {
    const dir = addWorktree(repo, "edited");
    mkdirSync(join(dir, "a", "b"), { recursive: true });
    const file = join(dir, "a", "b", "note.txt");
    writeFileSync(file, "work in progress\n");
    const recent = new Date(later() - 60_000);
    utimesSync(file, recent, recent);
    assert.deepEqual(sweep().swept, []);
    assert.ok(existsSync(file));
  });

  test("keeps another repository's worktree with the same prefix", () => {
    const other = fixtureRepo("derived");
    const dir = addWorktree(other, "pr1");
    const result = sweep();
    assert.deepEqual(result.swept, []);
    assert.match(result.kept[0].reason, /not a worktree of this repository/);
    assert.ok(existsSync(dir));
  });

  test("never deletes on the name alone", () => {
    const plain = mkdtempSync(join(tempRoot, "awcms-one-ci-plain-"));
    const clone = join(tempRoot, "awcms-one-ci-clone-x");
    mkdirSync(join(clone, ".git"), { recursive: true, mode: 0o700 });
    chmodSync(clone, 0o700);
    assert.deepEqual(sweep().swept, []);
    assert.ok(existsSync(plain));
    assert.ok(existsSync(clone));
  });

  test("keeps a copy of a worktree, a symlink and a directory without the prefix", () => {
    const real = addWorktree(repo, "real");
    const copy = join(tempRoot, "awcms-one-ci-copy-x");
    cpSync(real, copy, { recursive: true });
    chmodSync(copy, 0o700);
    const link = join(tempRoot, "awcms-one-ci-link-x");
    symlinkSync(real, link);
    const unprefixed = join(tempRoot, "operator-worktree");
    gitRunOrThrow(repo, "worktree", "add", "-q", "--detach", unprefixed, "HEAD");

    assert.deepEqual(sweep().swept, [real]);
    assert.ok(existsSync(copy));
    assert.ok(existsSync(unprefixed));
  });

  test("keeps a worktree of another user, a shared one and a locked one", () => {
    const foreign = addWorktree(repo, "foreign");
    assert.deepEqual(sweep({ uid: uid + 2 }).swept, []);
    chmodSync(foreign, 0o755);
    assert.deepEqual(sweep().swept, []);
    chmodSync(foreign, 0o700);
    gitRunOrThrow(repo, "worktree", "lock", "--reason", "inspecting", foreign);
    assert.deepEqual(sweep().swept, []);
    assert.ok(existsSync(foreign));
  });

  test("removes a half-created worktree and one whose .git file is gone", () => {
    const halfway = addWorktree(repo, "halfway");
    gitRunOrThrow(repo, "worktree", "lock", "--reason", "initializing", halfway);
    const headless = addWorktree(repo, "headless");
    rmSync(join(headless, ".git"));
    assert.deepEqual(sweep().swept.sort(), [halfway, headless].sort());
    assert.ok(!registered().includes(halfway));
    assert.ok(!registered().includes(headless));
  });

  test("keeps a worktree a process is using", () => {
    const uses = {
      cwd: (dir) => ({ links: { cwd: join(dir, "sub") } }),
      openFile: (dir) => ({ links: { cwd: "/", "fd/3": join(dir, "file.txt") } }),
      argument: (dir) => ({ user: uid + 1, cmdline: `docker\0run\0-v\0${dir}\0` })
    };
    let pid = 100;
    for (const [name, use] of Object.entries(uses)) {
      const dir = addWorktree(repo, name);
      const entry = fakeProcess(pid++, use(dir));
      assert.ok(!sweep().swept.includes(dir), name);
      assert.ok(existsSync(dir), name);
      rmSync(entry, { recursive: true });
      assert.deepEqual(sweep().swept, [dir], name);
    }
  });

  test("keeps a worktree when a process of this user cannot be inspected", () => {
    const dir = addWorktree(repo, "unknown");
    // A plain file where `fd` is expected makes the listing fail.
    const entry = fakeProcess(100);
    rmSync(join(entry, "fd"), { recursive: true });
    writeFileSync(join(entry, "fd"), "");
    assert.match(sweep().kept[0].reason, /cannot be inspected/);
    assert.ok(existsSync(dir));
  });

  test("keeps everything when the process table cannot be read", () => {
    const dir = addWorktree(repo, "noproc");
    assert.deepEqual(sweep({ procRoot: join(base, "missing") }).swept, []);
    assert.ok(existsSync(dir));
  });

  test("keeps the directory of a real running process", async () => {
    const dir = addWorktree(repo, "live");
    const child = Bun.spawn(["sleep", "30"], { cwd: dir });
    try {
      assert.deepEqual(sweep({ procRoot: "/proc" }).swept, []);
      assert.ok(existsSync(dir));
    } finally {
      child.kill();
      await child.exited;
    }
  });

  test("logs the count and size, and never throws", () => {
    addWorktree(repo, "logged");
    const lines = [];
    sweepAndReport(repo, { tempRoot, procRoot, now: later() }, (line) => lines.push(line));
    assert.match(lines[0], /swept 1 leftover worktree\(s\), \d+\.\d MiB/);
    sweepAndReport(join(base, "not-a-repo"), { tempRoot, procRoot }, (line) => lines.push(line));
    assert.match(lines.at(-1), /sweep skipped/);
  });

  test("both CI entry points sweep at startup", async () => {
    for (const cli of ["ci-pr.ts", "ci-watch.ts"]) {
      const source = await Bun.file(new URL(`../tools/ci/cli/${cli}`, import.meta.url)).text();
      assert.match(source, /sweepAndReport\(repoRoot\);/, cli);
    }
  });
});
