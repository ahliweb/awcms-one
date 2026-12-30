🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](podman-compatibility-plan.id.md)

# AWCMS-One — Compose to rootless Podman feasibility

**PROPOSED, runtime NOT_RUN.** [#784](https://github.com/ahliweb/awcms-one/issues/784); related #652 portable CI. Git baseline a330404d5242971c6beabb7ef01df8c28132f0ba (2026-12-30). Current compose.yaml, compose.production.yaml, ops/run-job-compose.sh and ops/run-backup-compose.sh remain authoritative; [deployment](deployment.md) is unchanged. Template research, not a shared runtime for consumers. Do not edit upstream-owned apps/cms subtree independently.

## Proposed matrix

Only in disposable VM with synthetic data, pinned engine, external Compose provider, pinned images and fresh volumes. Render config without secrets; compare semantic output against current provider, not byte equality.

| Case | Expected observable evidence | Status |
| --- | --- | --- |
| Dev | PostgreSQL readiness, migrate/seed synthetic DB, CMS/storefront health | NOT_RUN |
| Build profiles | toko, berita, landing parity and build-only secret boundary | NOT_RUN |
| Compose profiles | jobs/migrate/backup, dependencies, DNS/port, UID/GID and ownership | NOT_RUN |
| Jobs | arguments/exit code, lock/timeout, retry and no duplicate job | NOT_RUN |
| Backup | restore fresh DB, record count/checksum and auth invariant | NOT_RUN |
| Recovery | deny raw socket/privileged, clean teardown, restart/rollback, single writer | NOT_RUN |

No global alias, socket change or two engines writing shared state. Rootless is not a sandbox: use disposable VM. Keep Docker for unsupported dependencies; record engine/provider, source SHA, OCI digest/platform, redacted results, resource baselines and exception owners. Derived product repositories own deploy/config/secrets/recovery. Reconcile #652 and upstream AWCMS before a gated implementation issue.
## References / Referensi

- [Podman CLI](https://docs.podman.io/en/latest/markdown/podman.1.html)
- [Compose provider](https://docs.podman.io/en/latest/markdown/podman-compose.1.html)
- [Podman API service](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html)
- [Quadlet](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html)
- [OCI specification](https://github.com/opencontainers/image-spec)
- [Rootless Docker](https://docs.docker.com/engine/security/rootless/)
- [GitHub runner requirements](https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners/about-self-hosted-runners)
