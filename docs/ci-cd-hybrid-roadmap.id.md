🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](ci-cd-hybrid-roadmap.md)

<!-- i18n-source-hash: sha256:6b322a24e95ae5b775b6a30405a85fc186bb6565914088773f5167fdee3a3f70 -->

# CI/CD portabel untuk template AWCMS-One

## Metadata

- Version: `v1.2.0`
- Last updated: `2026-12-12`
- Changeset: `Ditulis ulang dalam bahasa Inggris dengan cermin Indonesia; klaim runner dikoreksi sesuai ADR-0021 (tanpa GitHub Actions, status local-ci); lingkup Ansible dan DevSecOps direkonsiliasi.`
- Type: `reference`

Status: usulan implementasi; tidak ada isi dokumen ini yang mengubah workflow, host, atau rahasia. Issue pelacak: https://github.com/ahliweb/awcms-one/issues/652.

## Lingkup (P1)

- Petakan CI yang sudah ada di `tools/ci/` dan `bun run ci:pr`; jangan ditulis ulang. Tabel leg di `tools/ci/legs.ts` adalah satu-satunya sumber kebenaran dua belas konteks `local-ci/*` yang diwajibkan branch protection.
- Pisahkan kebutuhan per leg: lint dan typecheck, CMS dengan RLS dan ABAC PostgreSQL, isolasi tenant, integrasi dan E2E Playwright, keamanan (`local-ci/security`), serta leg build dan template Astro/React/Bun.
- Model runner (ADR-0021): repositori ini tidak punya workflow GitHub Actions dan tidak boleh menambahnya tanpa ADR baru, persetujuan eksplisit pemilik, dan pembaruan branch protection. Leg berjalan di server CI tepercaya dan memposting status commit pada SHA persis. Mesin kerja hanya menjalankan gerbang murah sebelum push (lihat `AGENTS.md`, "Where the legs run"). Runner GitHub-hosted publik karena itu BUKAN cara repositori ini diverifikasi saat ini; jangan menuliskannya seolah begitu.
- Ikuti arsitektur data di ADR (PostgreSQL dengan RLS, R2 dan Workers bila diterima ADR); jangan menambah SQLite atau Supabase Storage. Pakai data sintetis dan mock layanan eksternal.
- Pertahankan profil integrasi Docker terisolasi dan catat bukti terhadap SHA commit persis.
- Bukti rilis: digest artefak, SBOM, dan materi tanda tangan image rilis sudah dihasilkan `tools/release/` (`evidence.mjs`, `images.ts`); klaim provenance butuh sumber terverifikasi sebelum ditulis. Staging dan UAT hanya di repo produk pelaksana yang memilikinya: UAT tidak dijalankan di repositori ini.
- Validasi turunan: jalankan leg template (`local-ci/template-*`) dan dokumentasikan kode keluarnya.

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

### 2026-12-12 - v1.2.0

- Ditulis ulang dalam bahasa Inggris dengan cermin Indonesia; klaim runner dikoreksi ke ADR-0021 (tanpa GitHub Actions, status `local-ci/*`); klaim bukti rilis dan Ansible direkonsiliasi dengan repositori.

### 2026-12-12 - v1.1.0

- Rencana DevSecOps dan Ansible.

### 2026-12-12 - v1.0.0

- Baseline roadmap; belum ada perubahan runtime.
