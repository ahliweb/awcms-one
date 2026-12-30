🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](podman-compatibility-plan.md)

<!-- i18n-source-hash: sha256:cb1d2e57564e21d41d979875a567b32fb70172a28c88e1fc45b51e64c532e1b8 -->

# AWCMS-One — Kelayakan Compose ke Podman rootless

**USULAN, runtime NOT_RUN.** [#784](https://github.com/ahliweb/awcms-one/issues/784); terkait CI portabel #652. Baseline Git a330404d5242971c6beabb7ef01df8c28132f0ba (30-12-2026). compose.yaml, compose.production.yaml, ops/run-job-compose.sh dan ops/run-backup-compose.sh tetap otoritatif; [deployment](deployment.md) tidak berubah. Riset template, bukan runtime bersama untuk konsumen. Jangan edit subtree apps/cms milik upstream secara independen.

## Matriks usulan

Hanya di VM disposable dengan data sintetis, engine, provider Compose eksternal, image terpin dan volume baru. Render config tanpa rahasia; bandingkan hasil semantik dengan provider kini, bukan kesamaan byte.

| Kasus | Bukti teramati yang diharapkan | Status |
| --- | --- | --- |
| Dev | readiness PostgreSQL, migrasi/seed DB sintetis, kesehatan CMS/storefront | NOT_RUN |
| Profil build | parity toko, berita, landing dan batas rahasia hanya saat build | NOT_RUN |
| Profil Compose | jobs/migrate/backup, dependency, DNS/port, UID/GID dan kepemilikan | NOT_RUN |
| Job | argumen/exit code, lock/timeout, retry dan tanpa job ganda | NOT_RUN |
| Backup | restore DB baru, jumlah record/checksum dan invarian auth | NOT_RUN |
| Recovery | tolak raw socket/privileged, teardown bersih, restart/rollback, satu writer | NOT_RUN |

Tanpa alias global, perubahan socket atau dua engine menulis state bersama. Rootless bukan sandbox: gunakan VM disposable. Pertahankan Docker bagi dependensi yang belum didukung; catat engine/provider, SHA sumber, digest/platform OCI, hasil tersamar, baseline resource dan pemilik pengecualian. Repo produk turunan memiliki deploy/config/rahasia/recovery sendiri. Rekonsiliasi #652 dan AWCMS upstream sebelum issue implementasi ber-gate.
## References / Referensi

- [Podman CLI](https://docs.podman.io/en/latest/markdown/podman.1.html)
- [Compose provider](https://docs.podman.io/en/latest/markdown/podman-compose.1.html)
- [Podman API service](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html)
- [Quadlet](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html)
- [OCI specification](https://github.com/opencontainers/image-spec)
- [Rootless Docker](https://docs.docker.com/engine/security/rootless/)
- [GitHub runner requirements](https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners/about-self-hosted-runners)
