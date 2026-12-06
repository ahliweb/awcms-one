/**
 * The formal-document generator (issue #538), everything that needs no
 * browser: validation, hashing, approval and freeze, manifest staleness, the
 * neutral sample, and the CLI with a fake PDF renderer.
 *
 * What needs Chromium (the byte-for-byte determinism of the real PDFs) is NOT
 * a root test: it is `bun tools/dokumen-formal.ts determinism`, an operator
 * command, so a host without a browser never makes `bun test` red and a real
 * defect is never hidden behind a skipped test. `normalizePdf`, the one pure
 * piece of that story, is tested here on synthetic bytes.
 */
import { afterEach, describe, expect, test } from "bun:test";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { runCli } from "../tools/dokumen-formal/cli.ts";
import { parseDocument, parseProfile } from "../tools/dokumen-formal/model.ts";
import { normalizePdf } from "../tools/dokumen-formal/pdf.ts";
import {
  loadProject,
  prepareAll,
  readTemplate,
} from "../tools/dokumen-formal/project.ts";
import { esc } from "../tools/dokumen-formal/render.ts";
import { mergeManifest } from "../tools/dokumen-formal/status.ts";

const GENERATOR_DIR = new URL("../tools/dokumen-formal/", import.meta.url)
  .pathname;
const SAMPLE_DIR = join(GENERATOR_DIR, "contoh");
const GUIDE = "order-handling-guide.json";
const SOP = "order-fulfilment-sop.json";

const temps = [];
afterEach(() => {
  while (temps.length > 0)
    rmSync(temps.pop(), { recursive: true, force: true });
});

/** A disposable copy of the sample content and the committed manifest. */
function workspace() {
  const dir = mkdtempSync(join(tmpdir(), "dokumen-formal-"));
  temps.push(dir);
  cpSync(SAMPLE_DIR, join(dir, "contoh"), { recursive: true });
  cpSync(join(GENERATOR_DIR, "manifest.json"), join(dir, "manifest.json"));
  return {
    dir,
    content: join(dir, "contoh"),
    manifest: join(dir, "manifest.json"),
    out: join(dir, "out"),
    edit(file, fn) {
      const path = join(dir, "contoh", file);
      const value = JSON.parse(readFileSync(path, "utf8"));
      fn(value);
      writeFileSync(path, JSON.stringify(value, null, 2));
    },
  };
}

async function cli(ws, args, extra = {}) {
  const lines = { out: [], err: [] };
  const code = await runCli({
    argv: [
      ...args,
      "--content-dir",
      ws.content,
      "--manifest",
      ws.manifest,
      "--out",
      ws.out,
    ],
    generatorDir: GENERATOR_DIR,
    out: (l) => lines.out.push(l),
    err: (l) => lines.err.push(l),
    ...extra,
  });
  return { code, ...lines };
}

const fakeRenderer = () =>
  Promise.resolve({
    render: (html, date) =>
      Promise.resolve(new TextEncoder().encode(`%PDF-fake ${date}\n${html}`)),
    close: () => Promise.resolve(),
  });

function loadSample() {
  const loaded = loadProject(SAMPLE_DIR, join(SAMPLE_DIR, "profile.json"));
  if (!loaded.ok) throw new Error(loaded.errors.join("\n"));
  return prepareAll(loaded.project, readTemplate(GENERATOR_DIR));
}

describe("content and profile validation", () => {
  const good = () => JSON.parse(readFileSync(join(SAMPLE_DIR, SOP), "utf8"));

  test("the shipped sample is valid", () => {
    expect(loadSample().map((p) => p.doc.id)).toEqual([
      "order-fulfilment-sop",
      "order-handling-guide",
    ]);
  });

  test("an unknown field is an error naming its path", () => {
    const doc = good();
    doc.sections[0].colour = "red";
    const r = parseDocument(doc, "x.json");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("x.json.sections[0].colour: unknown field");
  });

  test("version, date, duplicate section ids, SOP purpose and table width are checked", () => {
    const doc = good();
    doc.version = "one";
    doc.date = "2026-02-30";
    delete doc.purpose;
    doc.sections[1].id = doc.sections[0].id;
    doc.sections[0].table.rows[0].pop();
    const r = parseDocument(doc, "x.json");
    expect(r.ok).toBe(false);
    const text = r.errors.join("\n");
    expect(text).toContain("x.json.version");
    expect(text).toContain("x.json.date");
    expect(text).toContain("x.json.purpose: is required for an SOP");
    expect(text).toContain("duplicate section id");
    expect(text).toContain("must have 4 cell(s)");
  });

  test("a profile needs signatories and well-formed approvals", () => {
    const profile = JSON.parse(
      readFileSync(join(SAMPLE_DIR, "profile.json"), "utf8"),
    );
    profile.signatories = [];
    profile.approvals[0].inputHash = "abc";
    const r = parseProfile(profile);
    expect(r.ok).toBe(false);
    expect(r.errors.join("\n")).toContain("signatories");
    expect(r.errors.join("\n")).toContain("inputHash");
  });

  test("a document with no numbering sequence in the profile is refused", () => {
    const ws = workspace();
    ws.edit(
      "profile.json",
      (p) => delete p.numbering.documents["order-handling-guide"],
    );
    const loaded = loadProject(ws.content, join(ws.content, "profile.json"));
    expect(loaded.ok).toBe(false);
    expect(loaded.errors.join("\n")).toContain(
      'no sequence for "order-handling-guide"',
    );
  });
});

describe("status: draft until approved, frozen once approved", () => {
  test("no approval entry means draft and the page says so", () => {
    const guide = loadSample().find((p) => p.doc.id === "order-handling-guide");
    expect(guide.evaluation.status).toBe("draft");
    expect(guide.html).toContain("DRAFT");
    expect(guide.html).not.toContain('<th scope="row">Approved by</th>');
  });

  test("the approval entry for exactly this version and hash makes it approved", () => {
    const sop = loadSample().find((p) => p.doc.id === "order-fulfilment-sop");
    expect(sop.evaluation.status).toBe("approved");
    expect(sop.evaluation.approval.approver).toBe("Example Approver (contoh)");
    expect(sop.html).toContain("APPROVED");
    expect(sop.html).toContain(
      '<th scope="row">Approved by</th><td>Example Approver (contoh), 2026-01-15</td>',
    );
    expect(sop.html).not.toContain('class="draft-mark"');
  });

  test("an approval for another version does not approve this one", () => {
    const ws = workspace();
    ws.edit(SOP, (d) => (d.version = "1.1"));
    const sop = prepareAll(
      loadProject(ws.content, join(ws.content, "profile.json")).project,
      readTemplate(GENERATOR_DIR),
    ).find((p) => p.doc.id === "order-fulfilment-sop");
    expect(sop.evaluation.status).toBe("draft");
    expect(sop.evaluation.frozenViolation).toBeNull();
  });

  test("changing an approved version's content is refused, by check and by generate", async () => {
    const ws = workspace();
    ws.edit(
      SOP,
      (d) => (d.sections[1].steps[0].text = "Take any order from the queue."),
    );
    const check = await cli(ws, ["check"]);
    expect(check.code).toBe(1);
    expect(check.err.join("\n")).toContain("immutable");
    expect(check.err.join("\n")).toContain("Start a new version");
    const gen = await cli(ws, ["generate"], { openRenderer: fakeRenderer });
    expect(gen.code).toBe(1);
    expect(readdirSync(ws.dir)).not.toContain("out");
  });

  test("changing the profile also breaks an approved version", async () => {
    const ws = workspace();
    ws.edit(
      "profile.json",
      (p) => (p.organisation.unit = "Another Unit (contoh)"),
    );
    const check = await cli(ws, ["check"]);
    expect(check.code).toBe(1);
    expect(check.err.join("\n")).toContain("immutable");
  });

  test("a new version of an approved document starts as a draft and needs a manifest entry", async () => {
    const ws = workspace();
    ws.edit(SOP, (d) => {
      d.version = "1.1";
      d.sections[1].steps[0].text = "Take the next order.";
    });
    const check = await cli(ws, ["check"]);
    expect(check.code).toBe(1);
    expect(check.err.join("\n")).toContain(
      "order-fulfilment-sop version 1.1 is not in manifest.json",
    );
    const gen = await cli(ws, ["generate"], { openRenderer: fakeRenderer });
    expect(gen.code).toBe(0);
    const manifest = JSON.parse(readFileSync(ws.manifest, "utf8"));
    const entries = manifest.documents.filter(
      (d) => d.id === "order-fulfilment-sop",
    );
    expect(entries.map((e) => `${e.version}:${e.status}`)).toEqual([
      "1.0:approved",
      "1.1:draft",
    ]);
    expect((await cli(ws, ["check"])).code).toBe(0);
  });
});

describe("check against the manifest (no browser)", () => {
  test("the committed manifest matches the shipped sample", async () => {
    const ws = workspace();
    const r = await cli(ws, ["check"]);
    expect(r.err).toEqual([]);
    expect(r.code).toBe(0);
  });

  test("content changed without regenerating fails, then regenerating fixes it", async () => {
    const ws = workspace();
    ws.edit(GUIDE, (d) => (d.sections[0].paragraphs[0] = "Different text."));
    const stale = await cli(ws, ["check"]);
    expect(stale.code).toBe(1);
    expect(stale.err.join("\n")).toContain("stale");
    expect(stale.err.join("\n")).toContain("content or profile");
    expect(
      (await cli(ws, ["generate"], { openRenderer: fakeRenderer })).code,
    ).toBe(0);
    expect((await cli(ws, ["check"])).code).toBe(0);
  });

  test("a profile change on a draft document fails the check", async () => {
    const ws = workspace();
    ws.edit(
      "profile.json",
      (p) => (p.signatories[0].name = "Someone Else (contoh)"),
    );
    const r = await cli(ws, ["check"]);
    expect(r.code).toBe(1);
  });

  test("a screenshot file appearing is a content change", async () => {
    const ws = workspace();
    const { mkdirSync } = await import("node:fs");
    mkdirSync(join(ws.content, "screenshots"));
    writeFileSync(
      join(ws.content, "screenshots", "sign-in.png"),
      Buffer.from("not really a png"),
    );
    expect((await cli(ws, ["check"])).code).toBe(1);
  });

  test("a missing manifest fails", async () => {
    const ws = workspace();
    rmSync(ws.manifest);
    const r = await cli(ws, ["check"]);
    expect(r.code).toBe(1);
  });
});

describe("generate (fake renderer)", () => {
  test("is repeatable: the second run changes neither the manifest nor the PDFs", async () => {
    const ws = workspace();
    const first = await cli(ws, ["generate"], { openRenderer: fakeRenderer });
    expect(first.code).toBe(0);
    const manifest1 = readFileSync(ws.manifest, "utf8");
    const pdf1 = readFileSync(join(ws.out, "order-handling-guide-v0.1.pdf"));
    await cli(ws, ["generate"], { openRenderer: fakeRenderer });
    expect(readFileSync(ws.manifest, "utf8")).toBe(manifest1);
    expect(
      readFileSync(join(ws.out, "order-handling-guide-v0.1.pdf")).equals(pdf1),
    ).toBe(true);
    expect(manifest1).toBe(
      readFileSync(join(GENERATOR_DIR, "manifest.json"), "utf8"),
    );
  });

  test("--kind renders only that kind", async () => {
    const ws = workspace();
    await cli(ws, ["generate", "--kind", "sop"], {
      openRenderer: fakeRenderer,
    });
    expect(readdirSync(ws.out)).toEqual(["order-fulfilment-sop-v1.0.pdf"]);
  });

  test("no Chromium is exit 2, not a silent success", async () => {
    const ws = workspace();
    const r = await cli(ws, ["generate"], {
      openRenderer: () => Promise.reject(new Error("Chromium could not start")),
    });
    expect(r.code).toBe(2);
    expect(r.err.join("\n")).toContain("Chromium could not start");
  });

  test("determinism reports a renderer that is not repeatable", async () => {
    const ws = workspace();
    let n = 0;
    const flaky = () =>
      Promise.resolve({
        render: () => Promise.resolve(new Uint8Array([n++])),
        close: () => Promise.resolve(),
      });
    const r = await cli(ws, ["determinism"], {
      openRenderer: flaky,
      sleep: () => Promise.resolve(),
    });
    expect(r.code).toBe(1);
    expect(r.out.join("\n")).toContain("DIFFERENT");
  });

  test("approval-entry prints the entry that approves the current version", async () => {
    const ws = workspace();
    const r = await cli(ws, [
      "approval-entry",
      "--document",
      "order-handling-guide",
      "--approver",
      "Example Approver (contoh)",
      "--date",
      "2026-03-01",
    ]);
    expect(r.code).toBe(0);
    const entry = JSON.parse(r.out.join("\n"));
    ws.edit("profile.json", (p) => p.approvals.push(entry));
    // Recording the approval does not change the hash it recorded.
    const guide = prepareAll(
      loadProject(ws.content, join(ws.content, "profile.json")).project,
      readTemplate(GENERATOR_DIR),
    ).find((p) => p.doc.id === "order-handling-guide");
    expect(guide.evaluation.status).toBe("approved");
  });
});

describe("rendering", () => {
  test("the HTML is a pure function of its inputs and escapes content", () => {
    expect(loadSample().map((p) => p.html)).toEqual(
      loadSample().map((p) => p.html),
    );
    expect(esc("<script>\"&'")).toBe("&lt;script&gt;&quot;&amp;&#39;");
  });

  test("a screenshot with no file is a labelled placeholder; the landscape section is on its own page", () => {
    const sop = loadSample().find((p) => p.doc.id === "order-fulfilment-sop");
    expect(sop.html).toContain("Screenshot to be captured: order-shipped");
    expect(sop.html).toContain('<section id="responsibilities" class="wide">');
  });
});

describe("PDF normalisation", () => {
  const pdf = (date, id) =>
    Buffer.concat([
      Buffer.from(
        `%PDF-1.4\n<< /CreationDate (D:${date}+00'00') /ModDate (D:${date}+00'00') >>\n/ID [<${id}> <${id}>]\n`,
        "latin1",
      ),
      Buffer.from([0x00, 0xff, 0x80, 0x0a, 0x25]),
    ]);

  test("runs that differ only in dates and ID give the same bytes, the same length, binary untouched", () => {
    const a = normalizePdf(
      pdf("20261206101010", "0123456789ABCDEF0123456789ABCDEF"),
      "2026-01-10",
    );
    const b = normalizePdf(
      pdf("20271231235959", "FEDCBA9876543210FEDCBA9876543210"),
      "2026-01-10",
    );
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    expect(a.length).toBe(
      pdf("20261206101010", "0123456789ABCDEF0123456789ABCDEF").length,
    );
    expect([...a.slice(-5)]).toEqual([0x00, 0xff, 0x80, 0x0a, 0x25]);
    expect(Buffer.from(a).toString("latin1")).toContain("D:20260110000000Z");
  });

  test("a different stamp date gives different bytes", () => {
    const x = pdf("20261206101010", "0123456789ABCDEF0123456789ABCDEF");
    expect(
      Buffer.from(normalizePdf(x, "2026-01-10")).equals(
        Buffer.from(normalizePdf(x, "2026-01-11")),
      ),
    ).toBe(false);
  });
});

describe("manifest history", () => {
  const e = (id, version, status) => ({
    id,
    version,
    status,
    contentHash: "c",
    templateHash: "t",
    htmlSha256: "h",
  });

  test("approved versions are kept, superseded drafts dropped, other documents untouched", () => {
    const merged = mergeManifest(
      {
        schema: 1,
        documents: [
          e("a", "1.0", "approved"),
          e("a", "1.1", "draft"),
          e("b", "0.1", "draft"),
        ],
      },
      [e("a", "1.2", "draft")],
    );
    expect(merged.documents.map((d) => `${d.id}@${d.version}`)).toEqual([
      "a@1.0",
      "a@1.2",
      "b@0.1",
    ]);
  });
});

describe("the sample carries no organisation-specific or personal data", () => {
  const strings = [];
  const walk = (value) => {
    if (typeof value === "string") strings.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object")
      Object.values(value).forEach(walk);
  };
  for (const name of readdirSync(SAMPLE_DIR).filter((n) => n.endsWith(".json")))
    walk(JSON.parse(readFileSync(join(SAMPLE_DIR, name), "utf8")));
  const profile = JSON.parse(
    readFileSync(join(SAMPLE_DIR, "profile.json"), "utf8"),
  );

  test("every organisation, unit and person name is marked as an example", () => {
    const names = [
      profile.organisation.name,
      profile.organisation.unit,
      ...profile.signatories.flatMap((s) => [s.name, s.title]),
      ...profile.approvals.map((a) => a.approver),
    ];
    for (const name of names) expect(name).toContain("(contoh)");
  });

  test("addresses and links use reserved example domains only", () => {
    const text = strings.join("\n");
    for (const m of text.matchAll(/[\w.+-]+@([\w.-]+)/g))
      expect(m[1]).toMatch(/^example\.(com|org|net)$/);
    for (const m of text.matchAll(/https?:\/\/([\w.-]+)/g))
      expect(m[1]).toMatch(/(^|\.)example\.(com|org|net)$/);
  });

  test("no phone-number-like or identity-number-like digit run", () => {
    for (const s of strings)
      expect(
        s.replace(/\d{4}-\d{2}-\d{2}/g, "").replace(/[0-9a-f]{64}/g, ""),
      ).not.toMatch(/\d[\d\s().-]{7,}\d/);
  });
});
