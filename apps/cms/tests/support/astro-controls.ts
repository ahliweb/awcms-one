/**
 * Reads form controls and their accessible names from the source of an `.astro` file.
 *
 * Works on the syntax tree of the parser that formats these files
 * (`prettier-plugin-astro`), so markup in a comment, a string or a script is
 * never taken for an element. Attribute values are compared as written.
 */
import type { ParserOptions } from "prettier";
import { parsers } from "prettier-plugin-astro";

type Node = { type: string; start: number; end: number } & Record<
  string,
  unknown
>;

type Element = {
  tag: string;
  line: number;
  /** Attribute name to its value node, or `null` for an attribute without a value. */
  attributes: Map<string, Node | null>;
  children: Node[];
  ancestors: Element[];
};

export type FormControl = {
  line: number;
  tag: string;
  /** The opening tag as written, on one line. */
  source: string;
  named: boolean;
};

const CONTROLS = new Set(["input", "select", "textarea"]);

const isNode = (value: unknown): value is Node =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Node).type === "string";

/** The parser puts the markup of an element in `astroChildren`; `children` is then a stand-in. */
const childrenOf = (node: Node): Node[] =>
  (node.astroChildren ?? node.children ?? []) as Node[];

async function elementsOf(source: string): Promise<Element[]> {
  const root: unknown = await parsers.astro!.parse(source, {
    originalText: source,
    filepath: "page.astro"
  } as ParserOptions);
  const elements: Element[] = [];

  const visit = (value: unknown, ancestors: Element[]): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, ancestors);
      return;
    }
    if (!isNode(value)) return;

    if (value.type !== "JSXElement") {
      for (const [key, child] of Object.entries(value)) {
        if (key !== "children" || !value.astroChildren) visit(child, ancestors);
      }
      return;
    }

    const opening = value.openingElement as Node & { attributes: Node[] };
    const element: Element = {
      tag: source.slice(
        (opening.name as Node).start,
        (opening.name as Node).end
      ),
      line: source.slice(0, value.start).split("\n").length,
      attributes: new Map(
        opening.attributes
          .filter((attribute) => attribute.type === "JSXAttribute")
          .map((attribute) => [
            (attribute.name as Node).name as string,
            attribute.value as Node | null
          ])
      ),
      children: childrenOf(value),
      ancestors
    };

    elements.push(element);
    visit(opening.attributes, ancestors);
    visit(element.children, [...ancestors, element]);
  };

  visit(root, []);

  return elements;
}

/** Whether this part of a `<label>` prints text of its own; the options of a wrapped control do not count. */
function printsText(node: Node): boolean {
  if (node.type === "JSXText") return String(node.value).trim() !== "";
  if (node.type === "JSXExpressionContainer") {
    const expression = node.expression as Node;
    if (expression.type === "JSXEmptyExpression") return false;
    if (expression.type === "Literal")
      return String(expression.value).trim() !== "";
    return !holdsControl(expression);
  }
  if (node.type === "JSXElement") {
    const name = (node.openingElement as Node).name as Node;
    return (
      !CONTROLS.has(String(name.name)) && childrenOf(node).some(printsText)
    );
  }
  return childrenOf(node).some(printsText);
}

function holdsControl(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(holdsControl);
  if (!isNode(value)) return false;
  if (value.type === "JSXIdentifier" && CONTROLS.has(String(value.name)))
    return true;
  return Object.values(value).some(holdsControl);
}

export async function formControls(source: string): Promise<FormControl[]> {
  const written = (node: Node | null | undefined) =>
    node ? source.slice(node.start, node.end) : "";
  const elements = await elementsOf(source);
  const bound = new Set(
    elements
      .filter((element) => element.tag === "label")
      .filter((label) => label.children.some(printsText))
      .map((label) => written(label.attributes.get("for")))
      .filter(Boolean)
  );

  return elements
    .filter(({ tag }) => CONTROLS.has(tag))
    .filter(({ attributes }) => written(attributes.get("type")) !== '"hidden"')
    .map(({ tag, line, attributes, ancestors }) => {
      const wrapping = ancestors.findLast(
        (ancestor) => ancestor.tag === "label"
      );

      return {
        line,
        tag,
        source: [...attributes]
          .map(([name, value]) => (value ? `${name}=${written(value)}` : name))
          .join(" ")
          .replace(/\s+/g, " "),
        named:
          written(attributes.get("aria-label")) !== "" ||
          bound.has(written(attributes.get("id"))) ||
          (wrapping?.children.some(printsText) ?? false)
      };
    });
}

/** Every `aria-label` with words typed into the page, which no catalog can translate. */
export async function literalAriaLabels(source: string): Promise<string[]> {
  const typedText = (value: Node): string => {
    if (value.type === "JSXExpressionContainer")
      return typedText(value.expression as Node);
    if (value.type === "Literal") return String(value.value);
    if (value.type === "TemplateLiteral")
      return (value.quasis as Node[])
        .map((quasi) => (quasi.value as { raw: string }).raw)
        .join("");
    return "";
  };

  return (await elementsOf(source)).flatMap(({ line, attributes }) => {
    const label = attributes.get("aria-label");

    return label && /\p{L}/u.test(typedText(label))
      ? [`${line}: ${source.slice(label.start, label.end)}`]
      : [];
  });
}
