# Portable CI/CD untuk template AWCMS-One

## Metadata

- Version: `v1.1.0`
- Last updated: `2026-12-12`
- Changeset: `Integrasi DevSecOps dan batas penggunaan Ansible.`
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

## Ansible dan DevSecOps (validasi 2026-12-12)

Ansible tidak menjadi dependency template atau CI aplikasi. Infra role di repo operator untuk runner/DB test/health/deploy sesuai ADR, inventory terpisah, trusted artifact digest. Security test RLS/ABAC cross-tenant, R2 private/signed URL, Workers policy, Turnstile dan secret handling sesuai fitur aktual. Test dengan data sintetis dan mock; template tidak mengklaim staging/UAT yang tidak ada.

DevSecOps end-to-end: threat model/data classification, review, secret/SAST/SCA dan IaC lint sesuai ekosistem, pin dependency/toolchain, SBOM/provenance/signing sesuai artifact, negative/integration/security test, release gate dan least privilege deployment, monitoring/drift/CVE/incident/rollback. Reuse pipeline kanonik dan kontrol existing; tidak menambah scanner redundan. Jika memakai Ansible, operator memakai reviewed role/inventory dan pinned isolated EE; check mode bukan sandbox, preview credential read-only, approval bound to plan/target/digest, no free-form shell/extra-vars, no secrets from PR. Uji syntax/lint, idempotence dua run dan postcondition. Bukti exact SHA/toolchain/policy/artifact digest, NOT_RUN bukan verified. Tidak ada runtime atau deployment lewat dokumen ini.

Referensi: [Ansible check mode](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html), [SSDF](https://csrc.nist.gov/pubs/sp/800/218/final), [SLSA](https://slsa.dev/).

## Changelog

### 2026-12-12 - v1.1.0

- Rencana DevSecOps/Ansible dan acceptance criteria.

### 2026-12-12 - v1.0.0

- Baseline roadmap; belum ada perubahan runtime.
