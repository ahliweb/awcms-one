# Portable CI/CD untuk template AWCMS-One

## Metadata

- Version: `v1.0.0`
- Last updated: `2026-12-12`
- Changeset: `Rencana CI/CD portabel dan evidence.`
- Tipe: `referensi`

Status: usulan implementasi. Pelacak: https://github.com/ahliweb/awcms-one/issues/652.

## Lingkup P1

Petakan tools/ci dan bun run ci:pr yang sudah ada; jangan rewrite. Pisahkan leg lint/typecheck, CMS/Postgres RLS/ABAC, tenant isolation, integration/E2E Playwright, security, build Astro/React/Bun. Gunakan Postgres/Auth/RLS, R2/Workers sesuai ADR; synthetic data, mock external service; jangan menambah SQLite/Supabase Storage. Profil Docker integration terisolasi dan evidence exact SHA. Public GitHub-hosted tetap, direct CI portable; artifact digest, SBOM, provenance bila release, staging/UAT hanya jika applicable. Uji downstream template dan dokumentasikan exit codes.

## Kontrak dan acceptance

Review AGENTS/ADR, issue dan pipeline; gunakan entrypoint kanonik yang sama di CI lokal dan hosted. Catat dependency pin, exit status, resource profile, exact SHA, pipeline digest, test report dan artifact digest jika relevan. NOT_RUN bukan verified. Test failure/retry; check wajib SUCCESS, approval manusia sesuai kebijakan, release lock dan rollback. Tidak mengubah workflow/host/secret dalam PR docs ini. Update indeks dan changelog.

## Referensi

- [GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [NIST SSDF](https://csrc.nist.gov/pubs/sp/800/218/final)
- [SLSA](https://slsa.dev/)

## Changelog

### 2026-12-12 - v1.0.0

- Baseline roadmap; belum ada perubahan runtime.
