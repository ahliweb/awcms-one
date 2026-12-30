/**
 * `docker/backup/select-and-offsite-copy.sh` hands the newest backup and the
 * newest list of executed erasures to the off-site copy, each with the files
 * that prove it. Runs the script against a directory of empty files, with a
 * stand-in for the copy that prints what it was given.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dir, "../docker/backup/select-and-offsite-copy.sh");
const made = [];

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** `files` maps a name to its age in minutes. */
function run(files) {
  const dir = mkdtempSync(path.join(tmpdir(), "offsite-copy-"));
  made.push(dir);
  const now = Date.now() / 1000;
  for (const [name, minutes] of Object.entries(files)) {
    writeFileSync(path.join(dir, name), "");
    utimesSync(path.join(dir, name), now - minutes * 60, now - minutes * 60);
  }
  const copy = path.join(dir, "copy.sh");
  writeFileSync(copy, '#!/usr/bin/env bash\nprintf "%s\\n" "$@"\n');
  chmodSync(copy, 0o755);

  const { exitCode, stdout, stderr } = Bun.spawnSync(["bash", SCRIPT], {
    env: { PATH: process.env.PATH, BACKUP_DIR: dir, BACKUP_LABEL: "shop", OFFSITE_COPY_SCRIPT: copy },
  });
  return {
    exitCode,
    copied: stdout.toString().split("\n").filter(Boolean).map((file) => path.basename(file)),
    stderr: stderr.toString(),
  };
}

describe("select-and-offsite-copy.sh", () => {
  test("copies the newest backup and the newest erasure list, each with its sidecars", () => {
    const { exitCode, copied } = run({
      "shop_db_1.dump.age": 1500,
      "shop_db_2.dump.age": 10,
      "shop_db_2.dump.age.sha256": 10,
      "shop_db_2.dump.age.manifest.json": 10,
      "shop_db_2.dump.age.manifest.json.hmac": 10,
      "shop_db_1.erasures.jsonl.age": 70,
      "shop_db_2.erasures.jsonl.age": 5,
      "shop_db_2.erasures.jsonl.age.sha256": 5,
      "other_db_3.dump.age": 1,
      "other_db_3.erasures.jsonl.age": 1,
    });
    expect(exitCode).toBe(0);
    expect(copied).toEqual([
      "shop_db_2.dump.age",
      "shop_db_2.dump.age.sha256",
      "shop_db_2.dump.age.manifest.json",
      "shop_db_2.dump.age.manifest.json.hmac",
      "shop_db_2.erasures.jsonl.age",
      "shop_db_2.erasures.jsonl.age.sha256",
    ]);
  });

  test("without a list the backup is copied all the same, and the log says so", () => {
    const { exitCode, copied, stderr } = run({ "shop_db_1.dump": 10 });
    expect([exitCode, copied]).toEqual([0, ["shop_db_1.dump"]]);
    expect(stderr).toContain("no erasure list");
  });

  test("a list alone is no backup: it fails", () => {
    const { exitCode, copied, stderr } = run({ "shop_db_1.erasures.jsonl": 10 });
    expect([exitCode, copied]).toEqual([1, []]);
    expect(stderr).toContain("no eligible backup");
  });
});
