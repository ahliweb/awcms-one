/**
 * opengrep-cli.ts — fetching and verifying the OpenGrep SAST binary the
 * `local-ci/security` leg runs, and the fixed scope/arguments of that run.
 *
 * Why OpenGrep, and why not CodeQL (ADR-0060): CodeQL is not run anywhere in
 * this portfolio, public repositories included (owner decision of 2026-11-27,
 * internal cross-portfolio standard DL-098). This repository is public, where
 * the CodeQL CLI licence would allow it, but it is a template: the repository
 * a product is created from is usually private, where the GitHub CodeQL Terms
 * and Conditions forbid the CLI without a paid GitHub Advanced Security
 * licence, and one SAST path for the template and every derived repository is
 * the point. OpenGrep's ENGINE is LGPL-2.1
 * (https://github.com/opengrep/opengrep/blob/main/LICENSE: "The act of running
 * a program using the Library is not restricted"), and the RULES this leg runs
 * are vendored under `tools/ci/sast/rules/` from opengrep/opengrep-rules at a
 * pinned commit (LGPL-2.1 with the Commons Clause condition, which only
 * withholds the right to SELL the software — see `tools/ci/sast/rules/README.md`).
 * Rules from the Semgrep registry are NOT used: they sit under the "Semgrep
 * Rules License v1.0" (internal business use only, no redistribution), which a
 * vendored, pinned copy in a public repository would breach.
 *
 * Pinned to an exact release and verified by sha256 (never trusted on URL
 * alone), cached under the state directory so a re-run does not re-download
 * ~160 MB. The download goes to a `.part` file and is renamed only after the
 * checksum matches, so a partial or tampered file is never executable here;
 * a cached binary is re-verified before every use.
 *
 * Signature verification (ADR-0062; internal cross-portfolio standard DL-122,
 * rule 17): the release also ships a detached `.sig` and a Fulcio `.cert` per
 * asset. After the sha256 check, both are fetched, matched against their own
 * pinned sha256 and checked with the pinned cosign of the L1 layer
 * (`tools/ci/l1/`) against the EXACT signer identity below, transparency log
 * included (no `--insecure-ignore-tlog`). A rejection fails the leg closed and
 * keeps the binary out of the cache. On a cache hit the record
 * `verifikasi.json` next to the binary is trusted only when it is bound to this
 * binary's sha256 and to the pinned identity; otherwise the cached binary is
 * verified in full and the record is rewritten. The record is audit evidence,
 * not a root of trust: the root is the pinned sha256.
 */
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { arch, platform } from "node:os";
import { join } from "node:path";
import {
  bacaCatatanVerifikasi,
  pasangAlat,
  tulisCatatanVerifikasi,
  unduhNyata,
  verifikasiBinerCache
} from "../l1/pasang-alat-l1.ts";
import {
  verifikasiArtefak,
  type HasilVerifikasi,
  type JalankanAnak,
  type PemverifikasiBiner,
  type PengunduhBerkas,
  type SpekCosignBlobCert
} from "../l1/verifikasi-tanda-tangan.ts";
import { stepBudgetMs } from "./exec.ts";

/** Bump deliberately: re-download, re-verify the digest on the release page, and re-run the baseline. */
export const OPENGREP_VERSION = "v2.1.0";
/** sha256 of the `opengrep_linux_x86` release asset (the release's own asset digest, re-computed from a real download). */
export const OPENGREP_LINUX_X86_SHA256 = "d6a68a84c01a3d8ee933f60847decf1b4d0fd7791a26833b32b95922baf28974";
const ASSET = "opengrep_linux_x86";
const DOWNLOAD_URL = `https://github.com/opengrep/opengrep/releases/download/${OPENGREP_VERSION}/${ASSET}`;

/** sha256 of the release's detached signature (`<asset>.sig`) and Fulcio certificate (`<asset>.cert`) for the pinned asset. */
export const OPENGREP_LINUX_X86_SIG_SHA256 = "762eb7481a63cee1b545ac960892e34ee7e09295d8234dff9a290df161c2acda";
export const OPENGREP_LINUX_X86_CERT_SHA256 = "79521096561c52bb71c911fc0ed3533a9cea3a98f2ca2cc4c5c15f9708611b56";
/**
 * The signer identity, matched EXACTLY (never a regex): the rolling-release workflow on opengrep's `main`
 * branch, observed in the certificate of the v2.1.0 release. The issuer is GitHub Actions' OIDC provider.
 */
export const OPENGREP_SIGNER_IDENTITY =
  "https://github.com/opengrep/opengrep/.github/workflows/rolling-release.yml@refs/heads/main";
export const OPENGREP_SIGNER_ISSUER = "https://token.actions.githubusercontent.com";

/** The cosign verification spec of the pinned asset (urls of the `.sig` and `.cert`, their sha256, the exact identity and issuer). */
export function opengrepSignatureSpec(asset: string = ASSET): SpekCosignBlobCert {
  const base = `https://github.com/opengrep/opengrep/releases/download/${OPENGREP_VERSION}/${asset}`;
  return {
    jenis: "cosign-blob-cert",
    sig: { url: `${base}.sig`, sha256: OPENGREP_LINUX_X86_SIG_SHA256 },
    cert: { url: `${base}.cert`, sha256: OPENGREP_LINUX_X86_CERT_SHA256 },
    identitas: OPENGREP_SIGNER_IDENTITY,
    penerbit: OPENGREP_SIGNER_ISSUER
  };
}

/** The directory of the L1 tool binaries (cosign among them) under the state root; shared with `runners/security.ts`. */
export function toolCacheDir(stateRoot: string): string {
  return join(stateRoot, "ci-keamanan");
}

/** Where the vendored rules live, relative to the repo root, and the prefix the engine puts in every rule id. */
export const SAST_RULES_DIR = "tools/ci/sast/rules";
export const SAST_RULE_ID_PREFIX = "tools.ci.sast.rules.";

/** The committed baseline of triaged ERROR findings, relative to the repo root (see `lib/baseline.ts`). */
export const SAST_BASELINE_PATH = "tools/ci/security-baseline.json";

/**
 * What is NOT scanned: the same set as the removed `.github/codeql/codeql-config.yml`
 * `paths-ignore` (dependency/build output, generated or vendored datasets, tool
 * run artefacts, the machine-generated knowledge graph), plus the vendored rules.
 * apps/cms SOURCE stays in scope. A bare name matches at any depth.
 */
export const SAST_EXCLUDES: readonly string[] = [
  "node_modules",
  "dist",
  ".astro",
  "graphify-out",
  "apps/cms/src/lib/i18n/catalogs/*.generated.ts",
  "bun.lock",
  "apps/cms/data",
  "redesign",
  "playwright-report",
  "test-results",
  "blob-report",
  SAST_RULES_DIR
];

export function opengrepCacheDir(stateRoot: string): string {
  return join(stateRoot, "opengrep", OPENGREP_VERSION);
}

/** sha256 of a file, streamed (the binary is ~160 MB). */
export async function sha256File(path: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of Bun.file(path).stream()) hash.update(chunk);
  return hash.digest("hex");
}

/** Options of {@link ensureOpengrepCli}; every one exists for the unit tests, the leg uses the defaults. */
export interface EnsureOpengrepOptions {
  url?: string;
  sha256?: string;
  skipPlatformCheck?: boolean;
  /** The signature spec to verify against (default: {@link opengrepSignatureSpec}). */
  signature?: SpekCosignBlobCert;
  /** The pinned cosign (default: installed from the L1 pin into {@link toolCacheDir}; needs the network once). */
  cosign?: PemverifikasiBiner;
  /** Where the default cosign is cached (default: {@link toolCacheDir} of `stateRoot`). */
  cosignCache?: string;
  /** Fetches the `.sig` and `.cert` files (default: three tries over the network). */
  fetchSignatureFile?: PengunduhBerkas;
  /** Runs the cosign child process (default: a real spawn). */
  runVerifier?: JalankanAnak;
  /** Receives one line per verification decision (default: stdout). The leg writes them to its evidence directory. */
  log?: (line: string) => void;
}

function describeVerification(result: HasilVerifikasi): string {
  return `${result.mode}; identity ${result.identitas}; issuer ${result.penerbit}; cosign ${result.pemverifikasi.versi}`;
}

/**
 * Ensure the pinned OpenGrep binary is present, sha256-verified AND signature-verified under `stateRoot`.
 * Returns the path to the executable. Fails closed on an unsupported platform, a failed download, a
 * checksum mismatch or a rejected signature (the binary is then not kept; a cached binary that fails
 * is reported and left untouched, never run).
 */
export async function ensureOpengrepCli(stateRoot: string, options: EnsureOpengrepOptions = {}): Promise<string> {
  const url = options.url ?? DOWNLOAD_URL;
  const expected = options.sha256 ?? OPENGREP_LINUX_X86_SHA256;
  const log = options.log ?? ((line: string) => console.log(line));
  if (!options.skipPlatformCheck && (platform() !== "linux" || arch() !== "x64")) {
    throw new Error(
      `No pinned OpenGrep binary for ${platform()}/${arch()} (only linux/x64 is pinned). ` +
        "Run this leg on a linux/x64 host, or add a verified pin for this platform."
    );
  }
  const spec = options.signature ?? opengrepSignatureSpec();
  const fetchSignatureFile = options.fetchSignatureFile ?? unduhNyata;
  // The verifier is installed only when a verification actually has to run (a cache hit with a matching record needs none).
  const verifier = (): Promise<PemverifikasiBiner> =>
    options.cosign
      ? Promise.resolve(options.cosign)
      : pasangAlat("cosign", { cache: options.cosignCache ?? toolCacheDir(stateRoot), unduh: fetchSignatureFile, jalankan: options.runVerifier });
  const cacheDir = opengrepCacheDir(stateRoot);
  const executable = join(cacheDir, "opengrep");
  // A cached binary is trusted only after it re-verifies: a truncated or
  // replaced file in the cache must not run just because it exists.
  if (existsSync(executable) && (await sha256File(executable)) === expected) {
    const record = bacaCatatanVerifikasi(cacheDir, expected, spec);
    if (record && !("tercatat" in record)) {
      log(`OpenGrep ${OPENGREP_VERSION}: sha256 matches; signature verified at install time (${record.mode}, ${record.identitas})`);
      return executable;
    }
    // `alasan` is the vendored tool's own (Indonesian) reason; it is quoted, the sentence around it is ours.
    const reason = record && "tercatat" in record ? record.alasan : "none";
    log(`OpenGrep ${OPENGREP_VERSION}: sha256 matches; no matching verification record (${reason}); verifying the cached binary's signature in full`);
    // A failure throws: the binary is not used and the cache is neither deleted nor changed.
    const result = await verifikasiBinerCache({
      dir: cacheDir,
      exe: executable,
      sha256: expected,
      versi: OPENGREP_VERSION,
      namaAset: ASSET,
      spek: spec,
      cosign: await verifier(),
      unduh: fetchSignatureFile,
      jalankan: options.runVerifier
    });
    log(`OpenGrep ${OPENGREP_VERSION}: cached binary signature verified (${describeVerification(result)})`);
    return executable;
  }

  mkdirSync(cacheDir, { recursive: true });
  const partPath = `${executable}.part`;
  rmSync(partPath, { force: true });
  rmSync(executable, { force: true });

  const response = await fetch(url, { signal: AbortSignal.timeout(45 * 60 * 1000) });
  if (!response.ok) {
    throw new Error(`Downloading OpenGrep failed: ${response.status} ${url}`);
  }
  await Bun.write(partPath, response);

  const actual = await sha256File(partPath);
  if (actual !== expected) {
    rmSync(partPath, { force: true });
    throw new Error(
      `OpenGrep download checksum mismatch: expected ${expected}, got ${actual}. ` +
        "Refusing to keep and run an unverified binary."
    );
  }
  let result: HasilVerifikasi;
  try {
    result = await verifikasiArtefak(spec, {
      berkasArtefak: partPath,
      namaAset: ASSET,
      cosign: await verifier(),
      unduh: fetchSignatureFile,
      jalankan: options.runVerifier
    });
  } catch (error) {
    rmSync(partPath, { force: true });
    throw error;
  }
  log(`OpenGrep ${OPENGREP_VERSION}: signature verified (${describeVerification(result)})`);
  chmodSync(partPath, 0o755);
  renameSync(partPath, executable);
  tulisCatatanVerifikasi(cacheDir, expected, OPENGREP_VERSION, result);
  return executable;
}

/**
 * Worker count: `CI_LOKAL_CPUS` (the owner's local-CI wrapper quota) when set to
 * an integer >= 1, otherwise 5. OpenGrep's own default is 16, far above the CPU
 * quota of the owner's workstation (5 vCPU, internal cross-portfolio standard DL-099).
 */
export function sastJobs(env: Record<string, string | undefined> = process.env): number {
  const raw = env.CI_LOKAL_CPUS;
  if (raw !== undefined && /^[0-9]+$/.test(raw.trim())) {
    const value = Number.parseInt(raw.trim(), 10);
    if (value >= 1) return value;
  }
  return 5;
}

/**
 * Seconds the engine may spend on one rule in one file, and on reading that file: a minute, scaled like the budget of
 * every step. The engine's own default is five seconds, which a busy machine does not keep (issue #748). At least 1,
 * because 0 means "no limit" to the engine.
 */
export function ruleFileLimitSeconds(env: Record<string, string | undefined> = process.env): number {
  return Math.max(1, Math.round(stepBudgetMs(1, env) / 1000));
}

/**
 * The fixed argv of the scan, run with `cwd` = the tree under test and target `.`.
 * No network after the pinned download: the version check is off and the
 * rules are the vendored directory. There is no `--metrics` option: OpenGrep
 * v2.1.0 rejects it ("unknown option", exit 2); telemetry is switched off by
 * {@link opengrepScanEnv} instead.
 */
export function opengrepScanArgs(
  jsonOutputPath: string,
  jobs = sastJobs(),
  env: Record<string, string | undefined> = process.env
): string[] {
  return [
    "scan",
    `--config=${SAST_RULES_DIR}`,
    "--disable-version-check",
    // Without this the engine applies its built-in default ignore list (tests/,
    // vendor/ and similar), narrower than the CodeQL scope this leg replaces.
    // An unstable `--x-` flag: re-check it whenever OPENGREP_VERSION is bumped.
    "--x-ignore-semgrepignore-files",
    `--jobs=${jobs}`,
    `--timeout=${ruleFileLimitSeconds(env)}`,
    // By default the engine drops a file after three rules ran out of time on
    // it, and leaves out every file above 1 MB without a word. What should not
    // be scanned is named in SAST_EXCLUDES instead.
    "--timeout-threshold=0",
    "--max-target-bytes=0",
    "--json",
    `--json-output=${jsonOutputPath}`,
    "--quiet",
    ...SAST_EXCLUDES.map((pattern) => `--exclude=${pattern}`),
    "."
  ];
}

/** The scan's environment: the caller's, with telemetry off (belt and braces; never a `--metrics` flag). */
export function opengrepScanEnv(env: Record<string, string | undefined> = process.env): Record<string, string | undefined> {
  return { ...env, SEMGREP_SEND_METRICS: "off" };
}
