/**
 * Loading a content directory and turning it into render inputs (issue #538).
 * Reads files, but only the paths it is given; prints nothing.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { sha256Hex } from "./hash.ts";
import {
  parseDocument,
  parseProfile,
  type FormalDocument,
  type Profile,
} from "./model.ts";
import { renderHtml, type ScreenshotAsset } from "./render.ts";
import {
  computeTemplateHash,
  evaluateDocument,
  type Evaluation,
  type ScreenshotHashes,
} from "./status.ts";

export const PROFILE_FILE = "profile.json";

export interface Project {
  contentDir: string;
  docs: { file: string; doc: FormalDocument }[];
  profile: Profile;
}

export type Loaded =
  { ok: true; project: Project } | { ok: false; errors: string[] };

function readJson(path: string, errors: string[]): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (cause) {
    errors.push(`${path}: ${(cause as Error).message}`);
    return undefined;
  }
}

export function loadProject(contentDir: string, profilePath: string): Loaded {
  const errors: string[] = [];
  const rawProfile = readJson(profilePath, errors);
  const profile =
    rawProfile === undefined ? null : parseProfile(rawProfile, profilePath);
  if (profile && !profile.ok) errors.push(...profile.errors);
  const files = readdirSync(contentDir)
    .filter((n) => n.endsWith(".json") && n !== PROFILE_FILE)
    .sort();
  if (files.length === 0)
    errors.push(`${contentDir}: no content files (*.json) found`);
  const docs: Project["docs"] = [];
  for (const name of files) {
    const raw = readJson(join(contentDir, name), errors);
    if (raw === undefined) continue;
    const parsed = parseDocument(raw, name);
    if (parsed.ok) docs.push({ file: name, doc: parsed.value });
    else errors.push(...parsed.errors);
  }
  if (errors.length > 0 || !profile || !profile.ok)
    return { ok: false, errors };
  const ids = new Set<string>();
  for (const { file, doc } of docs) {
    if (ids.has(doc.id))
      errors.push(`${file}: duplicate document id "${doc.id}"`);
    ids.add(doc.id);
    if (profile.value.numbering.documents[doc.id] === undefined)
      errors.push(
        `${profilePath}: numbering.documents has no sequence for "${doc.id}"`,
      );
  }
  for (const a of profile.value.approvals) {
    if (!ids.has(a.document))
      errors.push(
        `${profilePath}: approval for unknown document "${a.document}"`,
      );
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, project: { contentDir, docs, profile: profile.value } };
}

export interface Prepared {
  file: string;
  doc: FormalDocument;
  evaluation: Evaluation;
  templateHash: string;
  html: string;
  htmlSha256: string;
}

/** Template inputs: the code and CSS that produce the HTML. Paths are the generator's own files. */
export function readTemplate(generatorDir: string): {
  css: string;
  templateHash: string;
} {
  const css = readFileSync(join(generatorDir, "template.css"), "utf8");
  const render = readFileSync(join(generatorDir, "render.ts"), "utf8");
  return {
    css,
    templateHash: computeTemplateHash({
      "render.ts": render,
      "template.css": css,
    }),
  };
}

export function prepareAll(
  project: Project,
  template: { css: string; templateHash: string },
): Prepared[] {
  return project.docs.map(({ file, doc }) => {
    const hashes: ScreenshotHashes = {};
    const assets: Record<string, ScreenshotAsset> = {};
    for (const section of doc.sections) {
      for (const step of section.steps) {
        const ref = step.screenshot?.ref;
        if (!ref || ref in hashes) continue;
        const path = join(project.contentDir, "screenshots", `${ref}.png`);
        if (existsSync(path)) {
          const bytes = readFileSync(path);
          hashes[ref] = sha256Hex(bytes);
          assets[ref] = {
            dataUri: `data:image/png;base64,${bytes.toString("base64")}`,
          };
        } else {
          hashes[ref] = null;
          assets[ref] = { dataUri: null };
        }
      }
    }
    const evaluation = evaluateDocument(doc, project.profile, hashes);
    const html = renderHtml({
      doc,
      profile: project.profile,
      number: evaluation.number ?? "",
      status: evaluation.status,
      approval: evaluation.approval,
      css: template.css,
      screenshots: assets,
    });
    return {
      file,
      doc,
      evaluation,
      templateHash: template.templateHash,
      html,
      htmlSha256: sha256Hex(html),
    };
  });
}
