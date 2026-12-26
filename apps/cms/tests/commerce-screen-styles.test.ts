/**
 * Styles of the store screens that no browser applies (issues #758 and #759).
 * Nothing reports them: the screen builds, and the style has no effect.
 *
 * - A `style` attribute. The content security policy of the admin
 *   (`src/lib/security/security-headers.ts`) allows none.
 * - A scoped rule for an element that is not in the template. Astro gives its
 *   scope attribute to the template only. What a script makes, and what comes
 *   in through `set:html`, is reached by `:global(...)` or by a style sheet.
 *
 * Reads source text. A rule is found by the name of a tag or class that the
 * scripts of the screen create, also when the template has one of that name.
 * Of ready-made HTML only the tags are known: a rule for a class that comes in
 * through `set:html` alone is not found.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { Glob } from "bun";
import { describe, expect, test } from "bun:test";

const SCREENS = [
  "src/pages/admin/commerce*.astro",
  "src/pages/admin/commerce-*/*.astro",
  "src/components/Commerce*.astro"
].flatMap((pattern) => [...new Glob(pattern).scanSync(".")]);

/** The contents of the `<script>` or `<style>` blocks. */
const blocks = (source: string, name: "script" | "style"): string[] =>
  source
    .split(`<${name}>`)
    .slice(1)
    .map((rest) => rest.split(`</${name}>`)[0]!);

/** The markup of a screen: without the code above it and in its blocks. */
function template(source: string): string {
  const markup = source.startsWith("---")
    ? source.split("\n---\n").slice(1).join("\n---\n")
    : source;
  return [...blocks(markup, "script"), ...blocks(markup, "style")].reduce(
    (rest, block) => rest.replace(block, () => ""),
    markup
  );
}

/** Splits a selector list, and names what each selector is for: `td` in `.a td`. */
function split(list: string): { selector: string; subject: string }[] {
  const found: { selector: string; subject: string }[] = [];
  let selector = "";
  let subject = "";
  let depth = 0;
  let ended = false;
  for (const char of `${list},`) {
    if (depth === 0 && char === ",") {
      found.push({ selector: selector.trim(), subject });
      selector = "";
      ended = true;
      continue;
    }
    selector += char;
    if (depth === 0 && /[\s>+~]/.test(char)) {
      ended = true;
      continue;
    }
    if (ended) subject = "";
    ended = false;
    if ("([".includes(char)) depth += 1;
    if (")]".includes(char)) depth -= 1;
    subject += char;
  }
  return found;
}

/** Tags and classes that the scripts of a screen create. */
function created(path: string, script: string) {
  const imported = [...script.matchAll(/from "(\.[^"]+)"/g)]
    .map((match) => join(dirname(path), `${match[1]}.ts`))
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, "utf8"));
  const code = [script, ...imported].join("\n");
  const names = (pattern: RegExp) =>
    [...code.matchAll(pattern)].flatMap((match) => match[1]!.match(/[\w-]+/g)!);
  return {
    tags: new Set(names(/createElement\(\s*"([a-z0-9]+)"/g)),
    classes: new Set([
      ...names(/className = "([^"]+)"/g),
      ...names(/classList\.add\(\s*"([^"]+)"/g)
    ])
  };
}

/** Scoped rules for something that a script or ready-made HTML adds. */
function rulesWithoutEffect(path: string, source: string): string[] {
  const { tags, classes } = created(path, blocks(source, "script").join("\n"));
  const css = blocks(source, "style")
    .join("\n")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  // What comes in through `set:html` is not in the template, so its tags are not.
  const markup = template(source);
  const foreign = markup.includes("set:html=");
  return [...css.matchAll(/([^{}]+)\{/g)]
    .map((match) => match[1]!.trim())
    .filter((selectors) => !selectors.startsWith("@"))
    .flatMap(split)
    .filter(({ subject }) => {
      if (subject.includes(":global")) return false;
      if (subject === "*") return tags.size > 0 || foreign;
      const plain = subject.replace(/\(.*\)/, "");
      const named = plain.match(/(?<=\.)[\w-]+/g) ?? [];
      if (named.length > 0) return named.some((name) => classes.has(name));
      const tag = plain.match(/^[a-z][a-z0-9]*/)?.[0];
      if (!tag) return false;
      const inMarkup = [" ", "\n", "/", ">"].some((end) =>
        markup.includes(`<${tag}${end}`)
      );
      return tags.has(tag) || (foreign && !inMarkup);
    })
    .map(({ selector }) => selector);
}

/** Rules that are for elements of the template only, although a name matches. */
const TEMPLATE_ONLY: Record<string, string[]> = {
  "src/pages/admin/commerce-pos.astro": [
    // The hits are clones of a `<template>`, which keep the scope attribute.
    ".pos-search-results li + li",
    // The sums below the payment lines; the script only fills them in.
    ".pos-tender-summary dd"
  ]
};

describe("every style of a store screen has an effect", () => {
  test("the check knows both kinds", () => {
    const screen = (style: string, script: string) =>
      rulesWithoutEffect("x.astro", `<style>${style}</style><script>${script}`);
    const makes = 'document.createElement("td"); row.className = "late new";';

    expect(screen("#a td:not(:is(b, i)), p { }", makes)).toEqual([
      "#a td:not(:is(b, i))"
    ]);
    expect(screen("@media print { #a * { } }", makes)).toEqual(["#a *"]);
    expect(screen(".a > .late { } td.other { }", makes)).toEqual([
      ".a > .late"
    ]);
    expect(screen("#a :global(:is(th, td)) { }", makes)).toEqual([]);
    expect(screen("#a td, #a * { }", "")).toEqual([]);

    const drawing = "<p set:html={drawing} /><b></b>";
    const rules = "<style>p svg, p > *, p b, p { }</style>";
    expect(rulesWithoutEffect("x.astro", `${drawing}${rules}`)).toEqual([
      "p svg",
      "p > *"
    ]);
    expect(rulesWithoutEffect("x.astro", `<p></p><b></b>${rules}`)).toEqual([]);

    // Neither `<article` nor a word of the code is an `<a` in the template.
    const near =
      '---\n// an <a>\n---\n<article set:html={text} /><script>"<a>"</script>';
    const link = "<style>article a { }</style>";
    expect(rulesWithoutEffect("x.astro", `${near}${link}`)).toEqual([
      "article a"
    ]);
    expect(rulesWithoutEffect("x.astro", `${near}<a\n/>${link}`)).toEqual([]);
  });

  test("the screens are found", () => {
    expect(SCREENS.length).toBeGreaterThan(40);
  });

  for (const path of SCREENS) {
    test(path, () => {
      const source = readFileSync(path, "utf8");
      expect({
        attributes: source.match(/\sstyle=["{].*/g) ?? [],
        rules: rulesWithoutEffect(path, source)
      }).toEqual({ attributes: [], rules: TEMPLATE_ONLY[path] ?? [] });
    });
  }
});
