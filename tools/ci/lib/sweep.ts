/**
 * sweep.ts — removing disposable CI worktrees that a killed run (SIGKILL,
 * OOM, runner timeout) or `--keep` left behind in the temp directory
 * (issue #667).
 *
 * This deletes directories on a host shared with other repositories derived
 * from this template, which use the SAME name prefix. The name is therefore
 * only a pre-filter. A directory is removed only when every one of these
 * holds, and it is KEPT whenever one of them cannot be evaluated:
 *
 *   - a real directory (not a symlink), owned by the current user, with no
 *     group or other access;
 *   - provably a worktree of THIS repository: its `.git` file points into
 *     an entry of this repository's `<git common dir>/worktrees/` that points
 *     back at this very path, or, when it has no `.git` file at all,
 *     `git worktree list` of this repository names it;
 *   - not locked (except git's own `initializing` lock, which a `git worktree
 *     add` killed half way leaves behind);
 *   - no file or directory anywhere in it modified within the age threshold;
 *   - no process has its cwd, its executable, an open or mapped file, or a
 *     command-line argument inside it.
 *
 * Limits of the process check: `/proc` does not show another user's cwd or
 * files, so those processes are only matched by command line. Because the
 * directory is mode 0700, only root could be inside it. The current user's
 * non-dumpable session daemons are unreadable as well; the known ones
 * ({@link UNREADABLE_DAEMONS}) are ignored, any other unreadable process of
 * this user keeps every directory.
 */
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { gitLines, gitRun } from "../../../packages/gerbang/lib/git.mjs";
import { WORKTREE_DIR_PREFIX } from "./worktree.ts";

export const DEFAULT_MAX_AGE_MS = 6 * 60 * 60 * 1000;

/**
 * Session daemons that make themselves non-dumpable, so their own user cannot
 * read their cwd or files. None of them works inside a CI worktree. Without
 * this list the sweeper could never remove anything on a host with a login
 * session.
 */
export const UNREADABLE_DAEMONS = new Set(["systemd", "(sd-pam)", "gpg-agent", "ssh-agent", "sshd", "sshd-session", "fusermount3"]);

export interface SweepOptions {
  tempRoot?: string;
  maxAgeMs?: number;
  now?: number;
  procRoot?: string;
  uid?: number;
}

export interface SweepResult {
  swept: string[];
  kept: { path: string; reason: string }[];
  /** Disk usage of the removed directories (hard links counted once). */
  bytes: number;
}

/** `undefined` for "gone" (nothing to evaluate), rethrows anything else. */
function ignoreGone<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ESRCH") return undefined;
    throw error;
  }
}

function inside(path: string, dir: string): boolean {
  return path === dir || path.startsWith(`${dir}/`) || path === `${dir} (deleted)`;
}

/**
 * Why `dir` must be kept because of a running process, or `null` when no
 * process uses it. Any unexpected read error is a reason to keep.
 */
function processUsing(dir: string, procRoot: string, uid: number): string | null {
  let pids: string[];
  try {
    pids = readdirSync(procRoot).filter((name) => /^\d+$/.test(name));
  } catch {
    return "the process table cannot be read";
  }
  if (pids.length === 0) return "the process table is empty";

  for (const pid of pids) {
    const base = join(procRoot, pid);
    try {
      const status = ignoreGone(() => readFileSync(join(base, "status"), "utf8"));
      if (status === undefined) continue;
      const cmdline = ignoreGone(() => readFileSync(join(base, "cmdline"), "utf8")) ?? "";
      if (cmdline.includes(`${dir}/`) || cmdline.split("\0").includes(dir)) {
        return `process ${pid} names it on its command line`;
      }
      const uids = /^Uid:\s+(.+)$/m.exec(status)?.[1].trim().split(/\s+/);
      if (!uids) return `the owner of process ${pid} cannot be read`;
      if (!uids.includes(String(uid))) continue;

      try {
        const links = [join(base, "cwd"), join(base, "exe")];
        const fds = ignoreGone(() => readdirSync(join(base, "fd"))) ?? [];
        links.push(...fds.map((fd) => join(base, "fd", fd)));
        for (const link of links) {
          const target = ignoreGone(() => readlinkSync(link));
          if (target !== undefined && inside(target, dir)) return `process ${pid} is using it`;
        }
        const maps = ignoreGone(() => readFileSync(join(base, "maps"), "utf8")) ?? "";
        if (maps.includes(`${dir}/`)) return `process ${pid} has a file in it mapped`;
      } catch (error) {
        const comm = /^Name:\s+(.+)$/m.exec(status)?.[1];
        const code = (error as NodeJS.ErrnoException).code;
        if ((code === "EACCES" || code === "EPERM") && comm !== undefined && UNREADABLE_DAEMONS.has(comm)) continue;
        return `process ${pid} (${comm ?? "unknown"}) cannot be inspected`;
      }
    } catch {
      return `process ${pid} cannot be inspected`;
    }
  }
  return null;
}

interface Listed {
  locked: string | null;
}

/** `git worktree list` of this repository, keyed by path; `null` when git cannot answer. */
function listWorktrees(repoRoot: string): Map<string, Listed> | null {
  const output = gitRun(repoRoot, "worktree", "list", "--porcelain");
  if (output === null) return null;
  const listed = new Map<string, Listed>();
  let current: Listed | undefined;
  for (const line of gitLines(output)) {
    if (line.startsWith("worktree ")) {
      current = { locked: null };
      listed.set(line.slice("worktree ".length), current);
    } else if (current && (line === "locked" || line.startsWith("locked "))) {
      current.locked = line.slice("locked ".length);
    }
  }
  return listed;
}

/**
 * Whether `dir` is provably a worktree of the repository owning `commonDir`.
 * Returns the reason to keep it, or `null` when it is proven and not locked.
 */
function notOurs(dir: string, commonDir: string, listed: Map<string, Listed>): string | null {
  const entry = listed.get(dir);
  if (entry && entry.locked !== null && entry.locked !== "initializing") return "the worktree is locked";

  const gitFile = join(dir, ".git");
  const stat = ignoreGone(() => lstatSync(gitFile));
  if (stat === undefined) return entry ? null : "not a worktree of this repository";
  if (!stat.isFile()) return "not a worktree of this repository";

  const pointer = /^gitdir: (.+)$/m.exec(readFileSync(gitFile, "utf8"))?.[1];
  if (!pointer) return "not a worktree of this repository";
  const adminDir = resolve(dir, pointer);
  const adminParent = ignoreGone(() => realpathSync(dirname(adminDir)));
  if (adminParent !== join(commonDir, "worktrees")) return "not a worktree of this repository";

  // git must still record this worktree at this very path: a copy of a
  // worktree carries the same pointer.
  const backPointer = ignoreGone(() => readFileSync(join(adminDir, "gitdir"), "utf8"));
  const owner =
    backPointer === undefined
      ? undefined
      : ignoreGone(() => realpathSync(dirname(resolve(adminDir, backPointer.trim()))));
  if (owner !== dir) return "git does not record a worktree at this path";
  const lock = ignoreGone(() => readFileSync(join(adminDir, "locked"), "utf8"));
  if (lock !== undefined && lock.trim() !== "initializing") return "the worktree is locked";
  return null;
}

/** The newest mtime of the directory and its direct entries. */
function lastChange(dir: string): number {
  let newest = lstatSync(dir).mtimeMs;
  for (const name of readdirSync(dir)) {
    newest = Math.max(newest, lstatSync(join(dir, name)).mtimeMs);
  }
  return newest;
}

/**
 * Disk usage and newest mtime of a whole tree, without following symlinks.
 * An edit deep inside a kept worktree changes no top-level mtime, so the age
 * check needs the whole tree. A read error throws, which keeps the directory.
 */
function measure(path: string, seen: Set<string>): { bytes: number; newest: number } {
  const stat = lstatSync(path);
  const inode = `${stat.dev}:${stat.ino}`;
  const measured = { bytes: seen.has(inode) ? 0 : stat.blocks * 512, newest: stat.mtimeMs };
  seen.add(inode);
  if (stat.isDirectory()) {
    for (const name of readdirSync(path)) {
      const child = measure(join(path, name), seen);
      measured.bytes += child.bytes;
      measured.newest = Math.max(measured.newest, child.newest);
    }
  }
  return measured;
}

/**
 * Remove this repository's leftover disposable worktrees from `tempRoot`,
 * then `git worktree prune`. See the module docblock for what qualifies.
 */
export function sweepLeftoverWorktrees(repoRoot: string, options: SweepOptions = {}): SweepResult {
  const tempRoot = realpathSync(options.tempRoot ?? tmpdir());
  const maxAgeMs = options.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const now = options.now ?? Date.now();
  const procRoot = options.procRoot ?? "/proc";
  const uid = options.uid ?? process.getuid?.();
  const result: SweepResult = { swept: [], kept: [], bytes: 0 };

  const commonOutput = gitRun(repoRoot, "rev-parse", "--path-format=absolute", "--git-common-dir");
  const listed = listWorktrees(repoRoot);
  if (commonOutput === null || listed === null) {
    throw new Error("git cannot describe this repository's worktrees; nothing was removed");
  }
  const commonDir = realpathSync(commonOutput.trim());
  const seen = new Set<string>();

  for (const name of readdirSync(tempRoot)) {
    if (!name.startsWith(WORKTREE_DIR_PREFIX)) continue;
    const dir = join(tempRoot, name);
    const keep = (reason: string) => result.kept.push({ path: dir, reason });
    try {
      const stat = lstatSync(dir);
      if (!stat.isDirectory()) {
        keep("not a directory");
        continue;
      }
      if (uid === undefined || stat.uid !== uid) {
        keep("not owned by the current user");
        continue;
      }
      if ((stat.mode & 0o077) !== 0) {
        keep("accessible to other users");
        continue;
      }
      const foreign = notOurs(dir, commonDir, listed);
      if (foreign !== null) {
        keep(foreign);
        continue;
      }
      if (now - lastChange(dir) <= maxAgeMs) {
        keep("younger than the age threshold");
        continue;
      }
      const { bytes, newest } = measure(dir, seen);
      if (now - newest <= maxAgeMs) {
        keep("younger than the age threshold");
        continue;
      }
      // Last check, right before the removal.
      const user = processUsing(dir, procRoot, uid);
      if (user !== null) {
        keep(user);
        continue;
      }

      if (listed.get(dir)?.locked === "initializing") gitRun(repoRoot, "worktree", "unlock", dir);
      gitRun(repoRoot, "worktree", "remove", "--force", dir);
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
        // git drops the entry of a worktree whose directory is gone.
        gitRun(repoRoot, "worktree", "remove", "--force", dir);
      }
      if (existsSync(dir)) {
        keep("removal left it in place");
        continue;
      }
      result.swept.push(dir);
      result.bytes += bytes;
    } catch (error) {
      keep(`could not be checked or removed: ${(error as Error).message}`);
    }
  }

  // With an age limit: a worktree this process merely cannot see (a private
  // temp directory, a sandbox) must not lose its entry.
  gitRun(repoRoot, "worktree", "prune", `--expire=${Math.round(maxAgeMs / 1000)}.seconds.ago`);
  return result;
}

/**
 * The startup step of `ci:pr` and `ci:watch`: sweep, log what was removed,
 * and never fail the run over housekeeping.
 */
export function sweepAndReport(repoRoot: string, options: SweepOptions = {}, log: (line: string) => void = console.log): void {
  try {
    const { swept, kept, bytes } = sweepLeftoverWorktrees(repoRoot, options);
    log(
      `local-ci: swept ${swept.length} leftover worktree(s), ${(bytes / 1024 / 1024).toFixed(1)} MiB; ` +
        `kept ${kept.length} matching directory(ies)`
    );
    for (const { path, reason } of kept) log(`local-ci: kept ${path}: ${reason}`);
  } catch (error) {
    log(`local-ci: leftover worktree sweep skipped: ${(error as Error).message}`);
  }
}
