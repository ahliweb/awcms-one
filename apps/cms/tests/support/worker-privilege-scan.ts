/**
 * Which table privileges does the code behind a worker entry point ask for?
 *
 * A scheduled job and a domain-event consumer connect as `awcms_worker`, and
 * every statement they run needs a grant. Tests of such code usually connect as
 * `awcms_app`, where a missing grant is invisible (Issue #683). This module
 * follows the calls of an entry point from declaration to declaration and lists
 * the tables, privileges and columns that the SQL on the way names.
 *
 * It reads source text, not types. That works in this tree because prettier
 * puts every top-level declaration at column 0 and because queries name their
 * tables in plain text.
 *
 * Limits, on purpose:
 *
 *   - It over-reports. A branch that the entry point never takes is followed
 *     too, so the caller keeps a reviewed list of those.
 *   - It cannot read the columns of a SELECT or a spliced column list. Such a
 *     need carries `columns: null`, and only a table-wide grant answers it.
 *   - It does not see a table name that is computed at run time, what lies
 *     behind the module registry and a module descriptor (a port composed
 *     there, such as `BookingPort`), or what the database runs by itself:
 *     triggers, the body of an SQL function and policies. A function that a
 *     query calls is no table; `calledFunctions` lists those.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { stripComments } from "../../scripts/lib/source-text";

export type Privilege = "SELECT" | "INSERT" | "UPDATE" | "DELETE";

export type TableNeed = {
  table: string;
  privilege: Privilege;
  /**
   * The columns the statement writes. `[]` when any column will do, which is
   * all a row lock asks for; `null` when the scan cannot tell.
   */
  columns: string[] | null;
};

export type SymbolRef = { file: string; name: string };

export type LocatedNeed = TableNeed & { where: string };

/** Composition roots: following them would reach every module of the platform. */
const BOUNDARIES = [
  /^src\/modules\/index\.ts$/,
  /^src\/modules\/[\w-]+\/module\.ts$/,
  /\/consumer-registry\.ts$/
];

/**
 * The text of each parenthesis or brace group on its own, with the groups
 * inside it blanked. A row lock applies to the tables of its own query level,
 * so a subquery must not be read together with the query around it.
 */
function queryLevels(source: string): string[] {
  const closed: string[] = [];
  const open: string[] = [""];

  for (const character of source) {
    if (character === "(" || character === "{") {
      open.push("");
    } else if ((character === ")" || character === "}") && open.length > 1) {
      closed.push(open.pop()!);
      open[open.length - 1] += " ";
    } else {
      open[open.length - 1] += character;
    }
  }

  return [...closed, ...open].flatMap((level) => level.split("`"));
}

/** `null` when a part is not a plain `column = value`, such as a splice. */
function assignedColumns(assignments: string): string[] | null {
  const parts = assignments.split(",").filter((part) => part.trim() !== "");
  const columns = parts
    .map((part) => /^\s*(\w+)\s*=/.exec(part)?.[1])
    .filter((column) => column !== undefined);

  return columns.length > 0 && columns.length === parts.length ? columns : null;
}

/** Every table privilege that the SQL texts in `source` need. */
export function tableNeeds(source: string): TableNeed[] {
  const needs: TableNeed[] = [];
  const need = (
    table: string,
    privilege: Privilege,
    columns: string[] | null = null
  ) => needs.push({ table, privilege, columns });

  // On the whole text: the column list is itself a parenthesis group.
  for (const match of source.matchAll(
    /\bINSERT\s+INTO\s+(awcms_\w+)(?:\s+AS\s+\w+)?(?:\s*\(([^()]*)\))?/gi
  )) {
    need(
      match[1]!,
      "INSERT",
      match[2]?.split(",").map((column) => column.trim()) ?? null
    );
  }
  // A conflict target reads its columns; a bare ON CONFLICT DO NOTHING does not.
  for (const match of source.matchAll(
    /\bINSERT\s+INTO\s+(awcms_\w+)[^`]*?\bON\s+CONFLICT\s*(?:\(|ON\s+CONSTRAINT\b)/gi
  )) {
    need(match[1]!, "SELECT");
  }

  // A name with an argument list is a function. The levels below have lost the
  // parenthesis, so it is taken out here.
  const withoutCalls = source.replace(
    /((?:\b(?:FROM|JOIN)|,)\s+)awcms_\w+(?=\s*\()/gi,
    "$1called"
  );

  for (const sql of queryLevels(withoutCalls)) {
    const inserted = /\bINSERT\s+INTO\s+(awcms_\w+)/i.exec(sql)?.[1];
    const onConflict = /\bDO\s+UPDATE\s+SET\s+([\s\S]*)/i.exec(sql)?.[1];

    if (inserted && onConflict) {
      need(inserted, "UPDATE", assignedColumns(onConflict));
    }
    if (inserted && /\bRETURNING\b/i.test(sql)) need(inserted, "SELECT");

    for (const match of sql.matchAll(
      /\bUPDATE\s+(awcms_\w+)(?:\s+(?:AS\s+)?(?!SET\b)\w+)?\s+SET\s+([\s\S]*?)(?=\b(?:FROM|WHERE|RETURNING)\b|$)/gi
    )) {
      need(match[1]!, "UPDATE", assignedColumns(match[2]!));
      need(match[1]!, "SELECT");
    }

    for (const match of sql.matchAll(/\bDELETE\s+FROM\s+(awcms_\w+)/gi)) {
      need(match[1]!, "DELETE");
    }

    const lock =
      /\bFOR\s+(?:NO\s+KEY\s+UPDATE|UPDATE|SHARE|KEY\s+SHARE)\b(?:\s+OF\s+(\w+(?:\s*,\s*\w+)*))?/i.exec(
        sql
      );
    const locked = lock?.[1]?.split(",").map((name) => name.trim());

    // The alias is only looked at, not consumed: after a table without one comes
    // the next JOIN or USING, and the next match has to start there.
    for (const match of sql.matchAll(
      /(?:\b(?:FROM|JOIN|USING)|,)\s+(awcms_\w+)(?=(?:\s+(?:AS\s+)?(\w+))?)/gi
    )) {
      const [, table, alias] = match;

      need(table!, "SELECT");
      if (
        lock &&
        (!locked || locked.includes(alias ?? "") || locked.includes(table!))
      ) {
        need(table!, "UPDATE", []);
      }
    }
  }

  return needs;
}

/** Every SQL function of this platform that the SQL texts in `source` call. */
export function calledFunctions(source: string): string[] {
  // After INTO, a name with a parenthesis is a table and its column list.
  return [...source.matchAll(/(?<!\bINTO\s+)\b(awcms_\w+)\s*\(/gi)].map(
    (match) => match[1]!
  );
}

type ParsedFile = {
  /** Declaration name to its source text, up to the next declaration. */
  declarations: Map<string, string>;
  imports: Map<string, SymbolRef>;
};

export class PrivilegeScan {
  /** Names that `reach` met and could not follow: what it does not see. */
  readonly unresolved = new Set<string>();

  private readonly files = new Map<string, ParsedFile>();

  constructor(private readonly root: string) {}

  /** The file behind a relative import, or `null` for a package. */
  resolveImport(fromFile: string, specifier: string): string | null {
    if (!specifier.startsWith(".")) return null;

    const base = path.resolve(path.dirname(fromFile), specifier);

    return (
      [`${base}.ts`, path.join(base, "index.ts"), base].find(
        (candidate) => existsSync(candidate) && statSync(candidate).isFile()
      ) ?? null
    );
  }

  private parse(file: string): ParsedFile {
    const known = this.files.get(file);

    if (known) return known;

    const source = stripComments(readFileSync(file, "utf8"));
    const starts = [
      ...source.matchAll(
        /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?|const|let|var|class|type|interface|enum)\s+(\w+)/gm
      )
    ].map((match) => ({
      name: match[1]!,
      index: match.index
    }));
    const parsed: ParsedFile = {
      declarations: new Map(
        starts.map((start, position) => [
          start.name,
          source.slice(start.index, starts[position + 1]?.index)
        ])
      ),
      imports: new Map()
    };
    const addImports = (
      names: string,
      specifier: string,
      renamedBy: RegExp
    ) => {
      const target = this.resolveImport(file, specifier);

      if (!target) return;

      for (const entry of names.split(",")) {
        const [exported, local] = entry
          .trim()
          .replace(/^type\s+/, "")
          .split(renamedBy);

        if (exported) {
          parsed.imports.set(local ?? exported, {
            file: target,
            name: exported
          });
        }
      }
    };

    for (const match of source.matchAll(
      /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/g
    )) {
      addImports(match[1]!, match[2]!, /\s+as\s+/);
    }
    for (const match of source.matchAll(
      /\{([^{}]*)\}\s*=\s*await\s+import\(\s*"([^"]+)"\s*\)/g
    )) {
      addImports(match[1]!, match[2]!, /\s*:\s*/);
    }

    this.files.set(file, parsed);

    return parsed;
  }

  /** Follows re-exports to the file that declares the symbol. */
  private locate(ref: SymbolRef, depth = 0): SymbolRef | null {
    const { declarations, imports } = this.parse(ref.file);

    if (declarations.has(ref.name)) return ref;

    const next = imports.get(ref.name);

    return next && depth < 8 ? this.locate(next, depth + 1) : null;
  }

  /** The source text of a declaration, or `null` when it cannot be found. */
  declaration(ref: SymbolRef): string | null {
    const located = this.locate(ref);

    return located
      ? this.parse(located.file).declarations.get(located.name)!
      : null;
  }

  /** Every declaration that can run once one of `start` is called. */
  reach(start: readonly SymbolRef[]): SymbolRef[] {
    const seen = new Map<string, SymbolRef>();
    const queue = [...start];

    while (queue.length > 0) {
      const ref = queue.shift()!;
      const located = this.locate(ref);

      if (!located) {
        this.unresolved.add(
          `${path.relative(this.root, ref.file)}#${ref.name}`
        );
        continue;
      }

      const relative = path.relative(this.root, located.file);
      const key = `${relative}#${located.name}`;

      if (seen.has(key)) continue;
      seen.set(key, located);
      if (BOUNDARIES.some((boundary) => boundary.test(relative))) continue;

      const { declarations, imports } = this.parse(located.file);
      const identifiers = new Set(
        declarations.get(located.name)!.match(/[A-Za-z_$][\w$]*/g)
      );

      identifiers.delete(located.name);
      for (const identifier of identifiers) {
        if (declarations.has(identifier)) {
          queue.push({ file: located.file, name: identifier });
        } else if (imports.has(identifier)) {
          queue.push(imports.get(identifier)!);
        }
      }
    }

    return [...seen.values()];
  }

  /** What the code behind `start` needs, each with the declaration that asks. */
  needs(start: readonly SymbolRef[]): LocatedNeed[] {
    return this.reach(start).flatMap((ref) =>
      tableNeeds(this.parse(ref.file).declarations.get(ref.name)!).map(
        (need) => ({ ...need, where: `${path.basename(ref.file)}#${ref.name}` })
      )
    );
  }

  /** The SQL functions that the code behind `start` calls. */
  functions(start: readonly SymbolRef[]): string[] {
    return this.reach(start).flatMap((ref) =>
      calledFunctions(this.parse(ref.file).declarations.get(ref.name)!)
    );
  }
}
