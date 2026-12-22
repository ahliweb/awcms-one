/**
 * The push-only worker's fallback text in a locale other than the source's
 * (ADR-0064 D4). The worker is plain JavaScript, served unbundled, so it cannot
 * import the catalogue: the build replaces exactly its two fallback literals.
 * It FAILS rather than ship a worker whose text it did not replace.
 */
export type WorkerFallback = { title: string; body: string };

export function localizeWorkerFallback(source: string, from: WorkerFallback, to: WorkerFallback): string {
  let result = source;
  for (const key of ["title", "body"] as const) {
    const literal = JSON.stringify(from[key]);
    const parts = result.split(literal);
    if (parts.length !== 2) {
      throw new Error(
        `The push worker must contain the fallback ${key} literal ${literal} exactly once; found ${parts.length - 1}.`
      );
    }
    result = parts.join(JSON.stringify(to[key]));
  }
  return result;
}
