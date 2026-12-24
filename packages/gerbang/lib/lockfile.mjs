/**
 * lockfile.mjs — reading `bun.lock`, which is JSONC and not JSON.
 *
 * `tools/cek-lockfile.mjs` is the only tool that reads the file with it today.
 * The scanner is kept in its own module rather than inlined there because it is exactly the kind of
 * helper that gets a second copy the day a second script needs the same
 * read — `ahliweb/media-lenterakalteng`'s own `packages/gerbang/lib/lockfile.mjs`
 * exists because its two copies (in that repo's lockfile gate and its SBOM
 * generator) had drifted into asymmetric test coverage before anyone
 * noticed. Starting from one module here means that drift has nowhere to
 * begin.
 */

/**
 * Strip JSONC trailing commas so `JSON.parse` accepts the text.
 *
 * A regex is the wrong tool and was rejected: a comma inside a string
 * literal (`"a, b"`) matches the same shape as a structural one, so a naive
 * `,\s*([}\]])` replacement corrupts data it was never meant to touch. This
 * scanner tracks string and escape state, and drops a comma only when it is
 * genuinely outside a string and followed by `}` or `]`.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripTrailingCommas(text) {
  let result = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];

    if (inString) {
      result += c;
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }

    if (c === '"') {
      inString = true;
      result += c;
      continue;
    }

    if (c === ",") {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j += 1;
      if (text[j] === "}" || text[j] === "]") continue;
    }

    result += c;
  }

  return result;
}

/** Where a range starts: `1.3.0` for `^1.3.0` and `>=1.3.0 <2`. An alias, a tag and an address have no such version. */
const LOWEST_VERSION = /^\s*(?:[\^~=]|>=?)?\s*v?(\d[\w.+-]*)/;

/**
 * The package that a key of `overrides` is about: `smol-toml` for `smol-toml@<1.9.0`.
 *
 * @param {string} key
 * @returns {string}
 */
export function overriddenPackage(key) {
  return key.replace(/(?!^)@.*$/, "");
}

function isBelow(version, range) {
  return (
    !Bun.semver.satisfies(version, range) &&
    range.split("||").every((part) => {
      const lowest = LOWEST_VERSION.exec(part)?.[1];
      return lowest !== undefined && Bun.semver.order(version, lowest) < 0;
    })
  );
}

/**
 * The requests of a parsed `bun.lock` that got a version lower than anything
 * they accept.
 *
 * Only `overrides` does that: Bun replaces every request with the entry, also a
 * newer one, so a security floor (`"smol-toml": "^1.9.0"`) holds a package back
 * as soon as one of its users moves on. An entry with one exact version is such
 * a hold on purpose and is left out. Peer dependencies are not judged.
 *
 * @param {{ workspaces?: object, overrides?: object, packages?: object }} lock
 * @returns {{ name: string, installed: string, user: string, range: string }[]}
 */
export function requestsHeldBack({ workspaces = {}, overrides = {}, packages = {} }) {
  // As in node_modules the nearest copy counts: "a/b/name", "a/name", then "name".
  const installedFor = (parents, name) => {
    const copy = packages[[...parents, name].join("/")];
    if (copy) return copy[0].slice(copy[0].lastIndexOf("@") + 1);
    return parents.length > 0 ? installedFor(parents.slice(0, -1), name) : "";
  };
  // Bun writes an entry as its version, and one with a condition in its key as `{ ".": version }`.
  const onPurpose = new Set(
    Object.entries(overrides).map(([key, entry]) => `${overriddenPackage(key)}@${entry["."] ?? entry}`)
  );
  const users = [
    ...Object.entries(workspaces).map(([path, own]) => ({
      user: path || "package.json",
      parents: path ? [own.name] : [],
      own
    })),
    ...Object.entries(packages).map(([key, entry]) => ({
      user: entry[0],
      parents: key.match(/(?:@[^/]+\/)?[^/]+/g),
      own: entry.find((part) => typeof part === "object") ?? {}
    }))
  ];

  return users.flatMap(({ user, parents, own }) =>
    Object.entries({ ...own.devDependencies, ...own.optionalDependencies, ...own.dependencies })
      .map(([name, range]) => ({ name, installed: installedFor(parents, name), user, range }))
      .filter(
        ({ name, installed, range }) =>
          /^\d/.test(installed) && !onPurpose.has(`${name}@${installed}`) && isBelow(installed, range)
      )
  );
}
