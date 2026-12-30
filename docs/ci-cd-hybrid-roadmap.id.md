🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](ci-cd-hybrid-roadmap.md)

<!-- i18n-source-hash: sha256:cb70e0cca94618a9fc7864cfa97a36bfe8c66ad2ffd4447fe72f851bab543d31 -->

# CI/CD portabel untuk template AWCMS-One

## Metadata

- Version: `v1.3.0`
- Last updated: `2026-12-31`
- Changeset: `Model runner mengikuti ADR-0063: leg berjalan di GitHub Actions, dan gerbang lokal menjadi pelengkap. Kode keluar ditautkan.`
- Type: `reference`

Status: usulan implementasi; tidak ada isi dokumen ini yang mengubah workflow, host, atau rahasia. Issue pelacak: https://github.com/ahliweb/awcms-one/issues/652.

## Lingkup (P1)

- Petakan CI yang sudah ada di `tools/ci/` dan `bun run ci:pr`; jangan ditulis ulang. Tabel leg di `tools/ci/legs.ts` adalah satu-satunya sumber kebenaran dua belas konteks `local-ci/*` yang diwajibkan branch protection.
- Pisahkan kebutuhan per leg: lint dan typecheck, CMS dengan RLS dan ABAC PostgreSQL, isolasi tenant, integrasi dan E2E Playwright, keamanan (`local-ci/security`), serta leg build dan template Astro/React/Bun.
- Model runner ([ADR-0063](adr/0063-ci-runs-on-standard-github-hosted-runners-and-the-local-gate-becomes-a-supplement.id.md), yang mengamandemen ADR-0021): `.github/workflows/ci.yml` menjalankan dua belas leg sebagai dua belas job di runner standar GitHub. Runner leg yang sama juga berjalan di server CI tepercaya lewat `bun run ci:pr`, yang memposting status `local-ci/*` untuk commit yang persis. Branch protection masih mewajibkan status itu; mengubahnya ke nama job Actions adalah hak pemilik. Workflow kedua butuh ADR sendiri dan persetujuan pemilik. Mesin kerja hanya menjalankan gerbang murah sebelum push (lihat `AGENTS.md`, "Where the legs run").
- Ikuti arsitektur data di ADR (PostgreSQL dengan RLS, R2 dan Workers bila diterima ADR); jangan menambah SQLite atau Supabase Storage. Pakai data sintetis dan mock layanan eksternal.
- Pertahankan profil integrasi Docker terisolasi dan catat bukti terhadap SHA commit persis.
- Bukti rilis: digest artefak, SBOM, dan materi tanda tangan image rilis sudah dihasilkan `tools/release/` (`evidence.mjs`, `images.ts`); klaim provenance butuh sumber terverifikasi sebelum ditulis. Staging dan UAT hanya di repo produk pelaksana yang memilikinya: UAT tidak dijalankan di repositori ini.
- Validasi turunan: jalankan leg template (`local-ci/template-*`). Kode keluar didokumentasikan di [`pengujian.id.md`](pengujian.id.md) untuk `ci` dan `ci:pr`, dan di [`template.id.md`](template.id.md) untuk `template:init`.

## Kontrak dan kriteria penerimaan

- Tinjau `AGENTS.md`, ADR, issue pelacak, dan pipeline yang ada sebelum mengubah apa pun; pintu masuk kanonik yang sama dipakai verifikasi lokal dan hosted.
- Catat per run: dependensi dan alat yang dipin, status keluar, profil sumber daya, SHA commit persis, digest pipeline, laporan uji, dan digest artefak bila relevan. `NOT_RUN` tidak pernah `verified`.
- Check wajib harus `SUCCESS` (kedua belas konteks `local-ci/*` pada SHA head PR); persetujuan manusia mengikuti kebijakan branch protection; kunci rilis dan langkah rollback ada sebelum rilis.
- Perubahan dokumentasi ini tidak mengubah workflow, host, atau rahasia. Indeks dan changelog diperbarui bersamanya.

## Referensi

- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [NIST SSDF](https://csrc.nist.gov/pubs/sp/800/218/final)
- [SLSA](https://slsa.dev/)

## Ansible dan DevSecOps (divalidasi 2026-12-12)

Ansible bukan dependensi template maupun CI-nya (tidak ada konten Ansible di repositori ini, dicari 2026-12-12). Role infrastruktur untuk runner, basis data uji, health check, dan deploy berada di repositori operator, dengan inventory terpisah dan digest artefak tepercaya.

Uji keamanan mencakup RLS dan ABAC lintas tenant, objek R2 privat dan signed URL, kebijakan Workers, Turnstile, dan penanganan rahasia, masing-masing hanya sejauh fiturnya benar-benar ada. Uji memakai data sintetis dan mock; template tidak mengklaim tahap staging atau UAT yang tidak dimilikinya.

DevSecOps ujung ke ujung: threat model dan klasifikasi data, tinjauan, pemindaian rahasia, SAST, dan SCA serta lint IaC bila ekosistemnya berlaku, dependensi dan toolchain dipin, SBOM dan penandatanganan menurut jenis artefak, uji negatif, integrasi, dan keamanan, gerbang rilis dan deployment dengan privilese minimum, serta pemantauan, drift, CVE, insiden, dan rollback. Pakai ulang pipeline dan kontrol yang ada; jangan menambah pemindai redundan.

Bila operator memakai Ansible, ia memakai role dan inventory yang sudah ditinjau serta execution environment terisolasi yang dipin. Mode check bukan sandbox. Kredensial pratinjau hanya-baca. Persetujuan terikat pada rencana, target, dan digest. Tanpa shell bebas, tanpa extra variable bebas, dan tanpa rahasia dari pull request. Uji: sintaks dan lint, idempotensi dua run, dan postcondition. Bukti menyebut SHA, toolchain, kebijakan, dan digest artefak yang persis; `NOT_RUN` bukan `verified`. Tidak ada isi dokumen ini yang menjalankan atau men-deploy apa pun.

Referensi: [Ansible check mode](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html), [SSDF](https://csrc.nist.gov/pubs/sp/800/218/final), [SLSA](https://slsa.dev/).

## Changelog

### 2026-12-31 - v1.3.0

- Model runner dikoreksi ke ADR-0063: GitHub Actions menjalankan leg, gerbang lokal menjadi pelengkap. Tautan ke kode keluar yang sudah didokumentasikan.

### 2026-12-12 - v1.2.0

- Ditulis ulang dalam bahasa Inggris dengan cermin Indonesia; klaim runner dikoreksi ke ADR-0021 (tanpa GitHub Actions, status `local-ci/*`); klaim bukti rilis dan Ansible direkonsiliasi dengan repositori.

### 2026-12-12 - v1.1.0

- Rencana DevSecOps dan Ansible.

### 2026-12-12 - v1.0.0

- Baseline roadmap; belum ada perubahan runtime.
