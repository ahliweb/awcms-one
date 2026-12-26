/**
 * opengrep-json.ts — pulling `{ ruleId, path, severity, message }` findings out of an OpenGrep `--json` report, and
 * telling a complete scan from one that is not (`scanProblem`).
 */
import type { SecurityFinding, Severity } from "./baseline.ts";
import { TIMEOUT_SCALE_ENV } from "./exec.ts";
import { SAST_RULES_DIR, SAST_RULE_ID_PREFIX } from "./opengrep-cli.ts";

/** One entry of the report's `errors` array. `type` is a string or an array (`["PartialParsing", [...]]`). */
export interface EngineError {
  level?: string;
  type?: unknown;
  message?: string;
  path?: string;
  rule_id?: string;
}

interface OpengrepReport {
  results?: Array<{
    check_id?: string;
    path?: string;
    start?: { line?: number };
    extra?: { severity?: string; message?: string };
  }>;
  errors?: Array<EngineError>;
  paths?: { scanned?: string[] };
}

export interface OpengrepSummary {
  findings: SecurityFinding[];
  /** Engine errors that mean the scan itself is not trustworthy: a rule that did not load, or any level-error entry (see {@link fatalReason}). */
  fatalErrors: string[];
  /** Work that was not done, as `rule @ file`: findings may be missing there (see {@link isUnfinished}). */
  unfinished: string[];
  /** Source files the engine cannot read or match in full however long it takes: a blind spot the leg counts, not a failure. */
  unreadable: string[];
  scannedFiles: number;
}

function toSeverity(raw: string | undefined): Severity {
  const value = (raw ?? "").toUpperCase();
  // Anything the engine reports that is not clearly lower than ERROR counts as ERROR (fail closed).
  if (value === "WARNING" || value === "INFO") return value;
  return "ERROR";
}

/** Strip the config-directory prefix the engine puts in every rule id, so baseline entries stay short and stable. */
export function normalizeRuleId(checkId: string): string {
  return checkId.startsWith(SAST_RULE_ID_PREFIX) ? checkId.slice(SAST_RULE_ID_PREFIX.length) : checkId;
}

/** The error's type name: the first element of an array type, `""` when it is not a string. */
function typeName(e: EngineError): string {
  const t = Array.isArray(e.type) ? e.type[0] : e.type;
  return typeof t === "string" ? t : "";
}

/** `path` (relative to the scan's working directory, or absolute) is a file under `rulesDir`. */
function isInRulesDir(path: string, rulesDir: string): boolean {
  const norm = (p: string) => p.replace(/\\/g, "/").replace(/^(\.\/)+/, "");
  const dir = norm(rulesDir).replace(/\/+$/, "");
  const file = norm(path);
  return file === dir || file.startsWith(`${dir}/`) || file.includes(`/${dir}/`);
}

/**
 * Why an engine error means a rule did not load (so the scan silently ran without it), or `undefined` when it is
 * only a problem with a scanned source file, which is reported and not gated. Rule-loading errors are never a
 * warning (internal cross-portfolio standard, 2026-12-06 revision). An error is fatal when ANY of:
 *   - its level is `error` (kept from the first version of this leg: fail closed);
 *   - its type is of the rule/pattern/schema/config/YAML family ("Rule parse error", "InvalidRuleSchemaError",
 *     "Invalid YAML", ...), whatever level the engine gave it: a pattern that does not parse is reported as a
 *     "Rule parse error";
 *   - its `path` is a file of the rules directory: those files are never scan targets (the scan excludes them), so an
 *     error about one is a loading error.
 * A source-file error ("Syntax error", "Lexical error", "PartialParsing", ...) carries the target's path and no
 * rule id, matches none of these at level warn, and stays informational.
 */
export function fatalReason(e: EngineError, rulesDir: string = SAST_RULES_DIR): string | undefined {
  if ((e.level ?? "").toLowerCase() === "error") return "level error";
  if (/rule|pattern|schema|config|yaml/i.test(typeName(e))) return "rule, pattern, schema or configuration error";
  if (e.path !== undefined && isInRulesDir(e.path, rulesDir)) return "error in a rules directory file";
  return undefined;
}

/** What the engine cannot read, or not match with one rule, however long it takes. Such a file is counted, not gated. */
const BLIND_SPOTS = new Set(["Syntax error", "Lexical error", "Other syntax error", "PartialParsing", "Internal matching error"]);

/** The time was up while the file was being read (an "Other syntax error" in v2.1.0), so no rule saw it. */
const ranOutWhileReading = (e: EngineError): boolean => (e.message ?? "").includes("Limit_reached");

/**
 * The engine did not do all of its work (issue #748). It writes that down as a warning and still ends with exit code
 * 0, so a scan on a busy machine looks like a scan that found less: a `Timeout` of one rule on one file, or a file
 * that was not read to its end. A kind of warning that is not known counts too (fail closed).
 */
function isUnfinished(e: EngineError): boolean {
  return !BLIND_SPOTS.has(typeName(e)) || ranOutWhileReading(e);
}

export function parseOpengrepReport(text: string, rulesDir: string = SAST_RULES_DIR): OpengrepSummary {
  const doc = JSON.parse(text) as OpengrepReport;
  const findings: SecurityFinding[] = (doc.results ?? []).map((r) => ({
    ruleId: normalizeRuleId(r.check_id ?? "unknown-rule"),
    path: r.path ?? "(unknown-path)",
    severity: toSeverity(r.extra?.severity),
    message: r.extra?.message ?? "",
    line: r.start?.line
  }));
  const fatalErrors: string[] = [];
  const unfinished: string[] = [];
  const unreadable = new Set<string>();
  for (const e of doc.errors ?? []) {
    const file = e.path ?? "(unknown-path)";
    if (fatalReason(e, rulesDir) !== undefined) {
      fatalErrors.push(`${typeName(e) || JSON.stringify(e.type)}${e.path ? ` @ ${e.path}` : ""}: ${(e.message ?? "").slice(0, 200)}`);
    } else if (isUnfinished(e)) {
      const kind = typeName(e) === "Timeout" || ranOutWhileReading(e) ? "" : `${typeName(e) || "unknown error"}: `;
      unfinished.push(`${kind}${e.rule_id ? normalizeRuleId(e.rule_id) : "every rule"} @ ${file}`);
    } else {
      unreadable.add(file);
    }
  }
  return { findings, fatalErrors, unfinished, unreadable: [...unreadable], scannedFiles: doc.paths?.scanned?.length ?? 0 };
}

/** Why a report must not be used, or `undefined` for a complete scan. The leg and the baseline generator both refuse on it. */
export function scanProblem(summary: OpengrepSummary): string | undefined {
  const firstThree = (entries: string[]) => entries.slice(0, 3).join("; ");
  if (summary.fatalErrors.length > 0) {
    return `opengrep reported ${summary.fatalErrors.length} engine error(s): ${firstThree(summary.fatalErrors)}`;
  }
  if (summary.scannedFiles === 0) return "opengrep scanned 0 files (scope or rules misconfigured)";
  if (summary.unfinished.length > 0) {
    return (
      `opengrep did not finish ${summary.unfinished.length} check(s): ${firstThree(summary.unfinished)}. ` +
      `When it ran out of time, repeat the scan on a calmer machine or raise ${TIMEOUT_SCALE_ENV}`
    );
  }
  return undefined;
}
