/**
 * Content + profile -> one self-contained HTML string (issue #538).
 * Pure: no clock, no file, no network. Same arguments give the same string,
 * which is what lets `check` compare a hash of it without a browser.
 *
 * Every text goes through `esc`; content files hold plain text only.
 */
import type { Approval, FormalDocument, Profile, Section } from "./model.ts";
import type { Status } from "./status.ts";

export interface ScreenshotAsset {
  /** `data:` URI of the file, or null when the file does not exist and a placeholder is drawn. */
  dataUri: string | null;
}

export interface RenderInput {
  doc: FormalDocument;
  profile: Profile;
  number: string;
  status: Status;
  approval: Approval | null;
  css: string;
  screenshots: Record<string, ScreenshotAsset>;
}

export function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A CSS string literal for `content:`. */
export function cssString(text: string): string {
  // eslint-disable-next-line no-control-regex
  return `"${text
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')}"`;
}

function pageBoxes(input: RenderInput): string {
  const { doc, profile, number, status } = input;
  const left = cssString(
    `${profile.organisation.name} - ${profile.organisation.unit}`,
  );
  const right = cssString(
    `${number} | v${doc.version} | ${status.toUpperCase()}`,
  );
  const bottomLeft = cssString(doc.title);
  const boxes = `
  @top-left { content: ${left}; }
  @top-right { content: ${right}; }
  @bottom-left { content: ${bottomLeft}; }
  @bottom-right { content: "Page " counter(page) " of " counter(pages); }`;
  return `@page {${boxes}\n}\n@page wide {${boxes}\n}`;
}

function renderSection(
  section: Section,
  index: number,
  input: RenderInput,
): string {
  const parts: string[] = [
    `<section id="${esc(section.id)}"${section.landscape ? ' class="wide"' : ""}>`,
    `<h2>${index + 1}. ${esc(section.title)}</h2>`,
  ];
  for (const p of section.paragraphs) parts.push(`<p>${esc(p)}</p>`);
  if (section.steps.length > 0) {
    parts.push('<ol class="steps">');
    for (const step of section.steps) {
      let shot = "";
      if (step.screenshot) {
        const asset = input.screenshots[step.screenshot.ref];
        const body = asset?.dataUri
          ? `<img src="${asset.dataUri}" alt="${esc(step.screenshot.alt)}">`
          : `<div class="placeholder">Screenshot to be captured: ${esc(step.screenshot.ref)}</div>`;
        shot = `<figure class="shot">${body}<figcaption>${esc(step.screenshot.alt)}</figcaption></figure>`;
      }
      parts.push(`<li>${esc(step.text)}${shot}</li>`);
    }
    parts.push("</ol>");
  }
  if (section.table) {
    const t = section.table;
    parts.push('<table class="data">');
    if (t.caption) parts.push(`<caption>${esc(t.caption)}</caption>`);
    parts.push(
      `<thead><tr>${t.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>`,
    );
    parts.push(
      `<tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
    );
  }
  for (const n of section.notes)
    parts.push(`<div class="note">${esc(n)}</div>`);
  parts.push("</section>");
  return parts.join("\n");
}

export function renderHtml(input: RenderInput): string {
  const { doc, profile, number, status, approval } = input;
  const kindLabel =
    doc.kind === "sop" ? "Standard Operating Procedure" : "User Guide";
  // Values are HTML that is already escaped.
  const rows: [string, string][] = [
    ["Document number", esc(number)],
    ["Version", esc(doc.version)],
    ["Date", esc(doc.date)],
    [
      "Status",
      `<span class="status-${status}">${status === "draft" ? "DRAFT" : "APPROVED"}</span>`,
    ],
  ];
  if (approval)
    rows.push([
      "Approved by",
      `${esc(approval.approver)}, ${esc(approval.date)}`,
    ]);
  const meta = rows
    .map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`)
    .join("");

  const body: string[] = [];
  if (status === "draft")
    body.push('<div class="draft-mark" aria-hidden="true">DRAFT</div>');
  body.push(
    `<header class="cover"><div class="org">${esc(profile.organisation.name)} - ${esc(profile.organisation.unit)}</div>`,
    `<div>${esc(kindLabel)}</div><h1>${esc(doc.title)}</h1><table class="meta">${meta}</table></header>`,
  );
  if (doc.purpose)
    body.push(`<section><h2>Purpose</h2><p>${esc(doc.purpose)}</p></section>`);
  if (doc.scope)
    body.push(`<section><h2>Scope</h2><p>${esc(doc.scope)}</p></section>`);
  body.push(
    `<nav><h2>Contents</h2><ol class="toc">${doc.sections.map((s) => `<li>${esc(s.title)}</li>`).join("")}</ol></nav>`,
  );
  doc.sections.forEach((s, i) => body.push(renderSection(s, i, input)));

  const head = `<tr>${profile.signatories.map((s) => `<th scope="col">${esc(s.role)}</th>`).join("")}</tr>`;
  const names = `<tr>${profile.signatories.map((s) => `<td>${esc(s.name)}<br>${esc(s.title)}</td>`).join("")}</tr>`;
  const sign = `<tr>${profile.signatories.map(() => '<td class="sign"></td>').join("")}</tr>`;
  body.push(
    `<section class="signoff"><h2>Sign-off</h2><table class="data"><thead>${head}</thead><tbody>${names}${sign}</tbody></table></section>`,
  );

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(doc.title)}</title>
<style>
${input.css}
${pageBoxes(input)}
</style>
</head>
<body>
${body.join("\n")}
</body>
</html>
`;
}
