---
bump: patch
type: dependency
impact: internal
---

# Two security floors no longer hold a package back

The root `overrides` kept `smol-toml` at 1.9.0 and `source-map-js` at 1.2.2, although Astro asks for 1.9.1 and PostCSS for 1.3.0. Bun replaces every request with such an entry, also a newer one (issue #757).

- **Dependencies.** The two entries name the unsafe versions in their key, for example `"smol-toml@<1.9.0"`. The lockfile installs `smol-toml` 1.9.1 and `source-map-js` 1.3.0.
- **Check.** `bun run check:lockfile` fails when `bun.lock` installs a package below what one of its users asks for. An entry with one exact version stays allowed.
- **Lockfile format.** Bun writes `lockfileVersion` 3 for such keys.
