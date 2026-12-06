/**
 * Parsing and validation of the content files and the organisation profile
 * (issue #538). Pure: takes already-parsed JSON, returns the typed value or a
 * list of errors, each naming the path that is wrong. Unknown keys are errors,
 * so a misspelt field cannot silently drop out of a document.
 */

export type DocumentKind = "guide" | "sop";

export interface Screenshot {
  ref: string;
  alt: string;
}
export interface Step {
  text: string;
  screenshot?: Screenshot;
}
export interface Table {
  caption?: string;
  columns: string[];
  rows: string[][];
}
export interface Section {
  id: string;
  title: string;
  landscape: boolean;
  paragraphs: string[];
  steps: Step[];
  table?: Table;
  notes: string[];
}
export interface FormalDocument {
  id: string;
  kind: DocumentKind;
  title: string;
  version: string;
  date: string;
  purpose?: string;
  scope?: string;
  sections: Section[];
}

export interface Signatory {
  role: string;
  name: string;
  title: string;
}
export interface Approval {
  document: string;
  version: string;
  approver: string;
  date: string;
  inputHash: string;
}
export interface Profile {
  organisation: { name: string; unit: string };
  numbering: { prefix: string; documents: Record<string, number> };
  signatories: Signatory[];
  approvals: Approval[];
}

export type Parsed<T> =
  { ok: true; value: T } | { ok: false; errors: string[] };

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const VERSION = /^\d+\.\d+(\.\d+)?$/;
const SHA256 = /^[0-9a-f]{64}$/;

export function isIsoDate(text: unknown): text is string {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text))
    return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

class Checker {
  errors: string[] = [];
  fail(path: string, message: string) {
    this.errors.push(`${path}: ${message}`);
  }
  obj(
    value: unknown,
    path: string,
    allowed: string[],
  ): Record<string, unknown> | null {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      this.fail(path, "must be an object");
      return null;
    }
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (!allowed.includes(key)) this.fail(`${path}.${key}`, "unknown field");
    }
    return record;
  }
  str(value: unknown, path: string, max = 2000): string {
    if (typeof value !== "string" || value.trim() === "") {
      this.fail(path, "must be a non-empty string");
      return "";
    }
    if (value.length > max)
      this.fail(path, `must be at most ${max} characters`);
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))
      this.fail(path, "contains a control character");
    return value;
  }
  strList(value: unknown, path: string): string[] {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      this.fail(path, "must be an array of strings");
      return [];
    }
    return value.map((item, i) => this.str(item, `${path}[${i}]`));
  }
  arr(value: unknown, path: string, min = 0): unknown[] {
    if (!Array.isArray(value)) {
      this.fail(path, "must be an array");
      return [];
    }
    if (value.length < min)
      this.fail(path, `must hold at least ${min} item(s)`);
    return value;
  }
}

function finish<T>(c: Checker, value: T): Parsed<T> {
  return c.errors.length === 0
    ? { ok: true, value }
    : { ok: false, errors: c.errors };
}

export function parseDocument(
  raw: unknown,
  label: string,
): Parsed<FormalDocument> {
  const c = new Checker();
  const o = c.obj(raw, label, [
    "id",
    "kind",
    "title",
    "version",
    "date",
    "purpose",
    "scope",
    "sections",
  ]);
  const doc: FormalDocument = {
    id: "",
    kind: "guide",
    title: "",
    version: "",
    date: "",
    sections: [],
  };
  if (!o) return finish(c, doc);
  doc.id = c.str(o.id, `${label}.id`, 80);
  if (doc.id && !KEBAB.test(doc.id))
    c.fail(`${label}.id`, "must be kebab-case (a-z, 0-9, hyphen)");
  if (o.kind === "guide" || o.kind === "sop") doc.kind = o.kind;
  else c.fail(`${label}.kind`, 'must be "guide" or "sop"');
  doc.title = c.str(o.title, `${label}.title`, 200);
  doc.version = c.str(o.version, `${label}.version`, 20);
  if (doc.version && !VERSION.test(doc.version))
    c.fail(`${label}.version`, "must look like 1.0 or 1.0.0");
  if (!isIsoDate(o.date))
    c.fail(`${label}.date`, "must be a valid YYYY-MM-DD date");
  else doc.date = o.date;
  if (o.purpose !== undefined)
    doc.purpose = c.str(o.purpose, `${label}.purpose`);
  if (o.scope !== undefined) doc.scope = c.str(o.scope, `${label}.scope`);
  if (doc.kind === "sop") {
    if (doc.purpose === undefined)
      c.fail(`${label}.purpose`, "is required for an SOP");
    if (doc.scope === undefined)
      c.fail(`${label}.scope`, "is required for an SOP");
  }
  const seen = new Set<string>();
  c.arr(o.sections, `${label}.sections`, 1).forEach((rawSection, i) => {
    const p = `${label}.sections[${i}]`;
    const s = c.obj(rawSection, p, [
      "id",
      "title",
      "landscape",
      "paragraphs",
      "steps",
      "table",
      "notes",
    ]);
    if (!s) return;
    const id = c.str(s.id, `${p}.id`, 80);
    if (id && !KEBAB.test(id)) c.fail(`${p}.id`, "must be kebab-case");
    if (seen.has(id)) c.fail(`${p}.id`, `duplicate section id "${id}"`);
    seen.add(id);
    const section: Section = {
      id,
      title: c.str(s.title, `${p}.title`, 200),
      landscape: false,
      paragraphs: c.strList(s.paragraphs, `${p}.paragraphs`),
      steps: [],
      notes: c.strList(s.notes, `${p}.notes`),
    };
    if (s.landscape !== undefined) {
      if (typeof s.landscape === "boolean") section.landscape = s.landscape;
      else c.fail(`${p}.landscape`, "must be a boolean");
    }
    if (s.steps !== undefined) {
      c.arr(s.steps, `${p}.steps`).forEach((rawStep, j) => {
        const sp = `${p}.steps[${j}]`;
        const st = c.obj(rawStep, sp, ["text", "screenshot"]);
        if (!st) return;
        const step: Step = { text: c.str(st.text, `${sp}.text`) };
        if (st.screenshot !== undefined) {
          const sh = c.obj(st.screenshot, `${sp}.screenshot`, ["ref", "alt"]);
          if (sh) {
            const ref = c.str(sh.ref, `${sp}.screenshot.ref`, 80);
            if (ref && !KEBAB.test(ref))
              c.fail(`${sp}.screenshot.ref`, "must be kebab-case");
            step.screenshot = {
              ref,
              alt: c.str(sh.alt, `${sp}.screenshot.alt`, 300),
            };
          }
        }
        section.steps.push(step);
      });
    }
    if (s.table !== undefined) {
      const t = c.obj(s.table, `${p}.table`, ["caption", "columns", "rows"]);
      if (t) {
        const columns = c
          .arr(t.columns, `${p}.table.columns`, 1)
          .map((col, k) => c.str(col, `${p}.table.columns[${k}]`, 200));
        const rows = c.arr(t.rows, `${p}.table.rows`, 1).map((row, k) => {
          const cells = c
            .arr(row, `${p}.table.rows[${k}]`)
            .map((cell, m) => c.str(cell, `${p}.table.rows[${k}][${m}]`));
          if (cells.length !== columns.length)
            c.fail(
              `${p}.table.rows[${k}]`,
              `must have ${columns.length} cell(s)`,
            );
          return cells;
        });
        section.table = { columns, rows };
        if (t.caption !== undefined)
          section.table.caption = c.str(t.caption, `${p}.table.caption`, 300);
      }
    }
    doc.sections.push(section);
  });
  return finish(c, doc);
}

export function parseProfile(raw: unknown, label = "profile"): Parsed<Profile> {
  const c = new Checker();
  const profile: Profile = {
    organisation: { name: "", unit: "" },
    numbering: { prefix: "", documents: {} },
    signatories: [],
    approvals: [],
  };
  const o = c.obj(raw, label, [
    "organisation",
    "numbering",
    "signatories",
    "approvals",
  ]);
  if (!o) return finish(c, profile);
  const org = c.obj(o.organisation, `${label}.organisation`, ["name", "unit"]);
  if (org)
    profile.organisation = {
      name: c.str(org.name, `${label}.organisation.name`, 200),
      unit: c.str(org.unit, `${label}.organisation.unit`, 200),
    };
  const num = c.obj(o.numbering, `${label}.numbering`, ["prefix", "documents"]);
  if (num) {
    profile.numbering.prefix = c.str(
      num.prefix,
      `${label}.numbering.prefix`,
      20,
    );
    if (
      profile.numbering.prefix &&
      !/^[A-Z0-9]+$/.test(profile.numbering.prefix)
    )
      c.fail(
        `${label}.numbering.prefix`,
        "must be upper-case letters and digits",
      );
    const docs = c.obj(
      num.documents,
      `${label}.numbering.documents`,
      Object.keys((num.documents as object) ?? {}),
    );
    if (docs) {
      for (const [id, seq] of Object.entries(docs)) {
        if (
          !Number.isInteger(seq) ||
          (seq as number) < 1 ||
          (seq as number) > 9999
        )
          c.fail(
            `${label}.numbering.documents.${id}`,
            "must be an integer from 1 to 9999",
          );
        else profile.numbering.documents[id] = seq as number;
      }
    }
  }
  c.arr(o.signatories, `${label}.signatories`, 1).forEach((raw2, i) => {
    const p = `${label}.signatories[${i}]`;
    const s = c.obj(raw2, p, ["role", "name", "title"]);
    if (s)
      profile.signatories.push({
        role: c.str(s.role, `${p}.role`, 80),
        name: c.str(s.name, `${p}.name`, 200),
        title: c.str(s.title, `${p}.title`, 200),
      });
  });
  const seen = new Set<string>();
  c.arr(o.approvals, `${label}.approvals`).forEach((raw2, i) => {
    const p = `${label}.approvals[${i}]`;
    const a = c.obj(raw2, p, [
      "document",
      "version",
      "approver",
      "date",
      "inputHash",
    ]);
    if (!a) return;
    const approval: Approval = {
      document: c.str(a.document, `${p}.document`, 80),
      version: c.str(a.version, `${p}.version`, 20),
      approver: c.str(a.approver, `${p}.approver`, 200),
      date: "",
      inputHash: "",
    };
    if (!isIsoDate(a.date))
      c.fail(`${p}.date`, "must be a valid YYYY-MM-DD date");
    else approval.date = a.date;
    if (typeof a.inputHash !== "string" || !SHA256.test(a.inputHash))
      c.fail(`${p}.inputHash`, "must be a 64-character lower-case sha256");
    else approval.inputHash = a.inputHash;
    const key = `${approval.document}@${approval.version}`;
    if (seen.has(key)) c.fail(p, `second approval for ${key}`);
    seen.add(key);
    profile.approvals.push(approval);
  });
  return finish(c, profile);
}
