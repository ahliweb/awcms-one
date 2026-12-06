/**
 * The `dokumen-formal` command (issue #538): generate, check, determinism,
 * approval-entry. All output goes through the `out`/`err` callbacks; the
 * return value is the exit code (0 ok, 1 documents invalid or stale, 2 usage
 * or environment, such as no Chromium).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import {
  loadProject,
  prepareAll,
  readTemplate,
  PROFILE_FILE,
  type Prepared,
} from "./project.ts";
import { openRenderer, type PdfRenderer } from "./pdf.ts";
import {
  checkAgainstManifest,
  emptyManifest,
  mergeManifest,
  parseManifest,
  type Manifest,
} from "./status.ts";

export interface CliDeps {
  argv: string[];
  generatorDir: string;
  out: (line: string) => void;
  err: (line: string) => void;
  /** Injected in tests; defaults to the Playwright Chromium. */
  openRenderer?: () => Promise<PdfRenderer>;
  /** Injected in tests so the determinism run does not really wait. */
  sleep?: (ms: number) => Promise<void>;
}

const USAGE = `Usage: bun tools/dokumen-formal.ts <command> [options]

Commands:
  generate [--kind guide|sop]   Render PDFs and update manifest.json (needs Chromium)
  check                         Fail when content, profile or template no longer match manifest.json (no browser)
  determinism                   Render every PDF twice and compare the bytes (needs Chromium)
  approval-entry --document <id> --approver <name> --date <YYYY-MM-DD>
                                Print the profile approvals entry for the current version; writes nothing

Options:
  --content-dir <dir>   Content files and ${PROFILE_FILE} (default: the bundled contoh/ sample)
  --profile <file>      Organisation profile (default: <content-dir>/${PROFILE_FILE})
  --manifest <file>     Manifest (default: manifest.json beside this tool)
  --out <dir>           PDF output directory, git-ignored (default: out/ beside this tool)
`;

function parseArgs(argv: string[]): {
  command: string;
  flags: Map<string, string>;
  error?: string;
} {
  const [command = "", ...rest] = argv;
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i];
    const value = rest[i + 1];
    if (!key.startsWith("--") || value === undefined || value.startsWith("--"))
      return { command, flags, error: `Bad option near "${key}"` };
    flags.set(key.slice(2), value);
  }
  return { command, flags };
}

function pdfName(p: Prepared): string {
  return `${p.doc.id}-v${p.doc.version}.pdf`;
}

function readManifest(path: string): Manifest {
  return existsSync(path)
    ? parseManifest(JSON.parse(readFileSync(path, "utf8")))
    : emptyManifest();
}

export async function runCli(deps: CliDeps): Promise<number> {
  const { command, flags, error } = parseArgs(deps.argv);
  const known = new Set([
    "content-dir",
    "profile",
    "manifest",
    "out",
    "kind",
    "document",
    "approver",
    "date",
  ]);
  if (
    error ||
    ![...flags.keys()].every((k) => known.has(k)) ||
    !["generate", "check", "determinism", "approval-entry"].includes(command)
  ) {
    deps.err(
      error ??
        (command
          ? `Unknown command or option: ${command}`
          : "No command given"),
    );
    deps.err(USAGE);
    return 2;
  }
  const contentDir = resolve(
    flags.get("content-dir") ?? join(deps.generatorDir, "contoh"),
  );
  const profilePath = resolve(
    flags.get("profile") ?? join(contentDir, PROFILE_FILE),
  );
  const manifestPath = resolve(
    flags.get("manifest") ?? join(deps.generatorDir, "manifest.json"),
  );
  const outDir = resolve(flags.get("out") ?? join(deps.generatorDir, "out"));

  const loaded = loadProject(contentDir, profilePath);
  if (!loaded.ok) {
    for (const e of loaded.errors) deps.err(`invalid: ${e}`);
    return 1;
  }
  const prepared = prepareAll(loaded.project, readTemplate(deps.generatorDir));

  if (command === "check") {
    let manifest: Manifest;
    try {
      manifest = readManifest(manifestPath);
    } catch (cause) {
      deps.err((cause as Error).message);
      return 1;
    }
    const problems = checkAgainstManifest(
      prepared.map((p) => ({
        evaluation: p.evaluation,
        templateHash: p.templateHash,
        htmlSha256: p.htmlSha256,
      })),
      manifest,
    );
    for (const p of problems) deps.err(`stale: ${p}`);
    if (problems.length === 0)
      deps.out(`ok: ${prepared.length} document(s) match ${manifestPath}`);
    return problems.length === 0 ? 0 : 1;
  }

  if (command === "approval-entry") {
    const id = flags.get("document");
    const approver = flags.get("approver");
    const date = flags.get("date");
    const target = prepared.find((p) => p.doc.id === id);
    if (!target || !approver || !date) {
      deps.err(
        "approval-entry needs --document <id of an existing document>, --approver and --date",
      );
      return 2;
    }
    deps.out(
      JSON.stringify(
        {
          document: target.doc.id,
          version: target.doc.version,
          approver,
          date,
          inputHash: target.evaluation.contentHash,
        },
        null,
        2,
      ),
    );
    return 0;
  }

  const kind = flags.get("kind");
  const selected =
    command === "generate" && kind
      ? prepared.filter((p) => p.doc.kind === kind)
      : prepared;
  if (kind && kind !== "guide" && kind !== "sop") {
    deps.err('--kind must be "guide" or "sop"');
    return 2;
  }
  const violations = selected.filter((p) => p.evaluation.frozenViolation);
  if (violations.length > 0) {
    for (const v of violations)
      deps.err(`refused: ${v.evaluation.frozenViolation}`);
    return 1;
  }
  if (selected.length === 0) {
    deps.err(`no document of kind "${kind}" in ${contentDir}`);
    return 1;
  }

  let renderer: PdfRenderer;
  try {
    renderer = await (deps.openRenderer ?? openRenderer)();
  } catch (cause) {
    deps.err((cause as Error).message);
    return 2;
  }
  try {
    if (command === "determinism") {
      const sleep =
        deps.sleep ??
        ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
      let different = 0;
      for (const p of selected) {
        const first = await renderer.render(p.html, p.doc.date);
        await sleep(1200);
        const second = await renderer.render(p.html, p.doc.date);
        const same =
          Buffer.compare(Buffer.from(first), Buffer.from(second)) === 0;
        if (!same) different += 1;
        deps.out(
          `${same ? "identical" : "DIFFERENT"}: ${pdfName(p)} (${first.length} bytes, ${second.length} bytes)`,
        );
      }
      return different === 0 ? 0 : 1;
    }
    mkdirSync(outDir, { recursive: true });
    for (const p of selected) {
      const bytes = await renderer.render(p.html, p.doc.date);
      writeFileSync(join(outDir, pdfName(p)), bytes);
      deps.out(
        `wrote ${join(outDir, pdfName(p))} (${p.evaluation.status}, ${bytes.length} bytes)`,
      );
    }
  } finally {
    await renderer.close();
  }
  const merged = mergeManifest(
    readManifest(manifestPath),
    selected.map((p) => ({
      id: p.doc.id,
      version: p.doc.version,
      status: p.evaluation.status,
      contentHash: p.evaluation.contentHash,
      templateHash: p.templateHash,
      htmlSha256: p.htmlSha256,
    })),
  );
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(merged, null, 2)}\n`);
  deps.out(`updated ${manifestPath}`);
  return 0;
}
