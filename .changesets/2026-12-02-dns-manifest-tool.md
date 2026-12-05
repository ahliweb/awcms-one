---
bump: minor
type: structure
impact: public
---

# A declarative DNS manifest tool: `dns:plan`, `dns:check`, `dns:apply`

Closes issue #537. A deployment's DNS records were created by hand in a provider's dashboard: nothing recorded what should exist, a change could not be reviewed before it was made, and drift went unseen. `tools/dns-manifest.ts` reads a checked-in JSON manifest (zones and records: type, name, content, TTL, proxy flag, comment), compares it with the provider's records and prints or applies the difference. Cloudflare is the only provider, behind a five-method interface (`tools/dns-manifest/provider.ts`) that is the tool's single network seam; the diff (`tools/dns-manifest/diff.ts`) is pure and knows no provider.

- **Three new root scripts.** `bun run dns:plan -- --manifest <file>` prints create / update / delete / unchanged / conflict and changes nothing; `dns:check` is the same with exit code 1 on drift; `dns:apply` makes the changes after a typed confirmation (or `--yes`), and deletes only with the separate `--allow-delete`.
- **A new environment variable, `DNS_MANIFEST_API_TOKEN`**, documented in the root `.env.example`. Unset or empty, the tool refuses to run (exit 2). It needs only the Zone / DNS / Edit permission when the manifest carries each zone's `zoneId`. It is scrubbed from every line the command prints, provider error bodies included.
- **Ownership is explicit.** A record the tool writes carries `managed-by:dns-manifest` at the start of its comment. A record without that prefix is never updated, never deleted and never adopted; a manifest record it stands in the way of is reported as a conflict.
- **The template ships an example only**, `tools/dns-manifest/manifest.example.json`, with RFC 2606 domains and documentation addresses. No real zone name is in this repository.
- **What is not proven:** the tool is tested against an in-memory provider and an in-memory stand-in for Cloudflare's HTTP API. It has not been run against the real Cloudflare API, because this repository holds no DNS credential; the first run on a real zone should be a `dns:plan` that is read before any `dns:apply`.
- No dependency is added: JSON for the manifest and Bun's own `fetch`. The guide is in [`docs/deployment.md`](../docs/deployment.md) ("DNS records from a manifest") and its mirror.
