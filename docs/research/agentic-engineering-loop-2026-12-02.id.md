🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](agentic-engineering-loop-2026-12-02.md)

<!-- i18n-source-hash: sha256:ad6e57897ff71cccd006ff2dfc7b67081b8ab2c0d44c026d89fad7a145876369 -->

# Agentic engineering loop — AWCMS-One: verifikasi template dan profil

## Metadata

- Versi: v0.1.1
- Terakhir diperbarui: 2026-12-02
- Changeset: rujukan eksternal dikoreksi terhadap sumber yang dibaca pada 2026-12-02, cermin bahasa Indonesia, baris indeks, dan changeset ditambahkan, rujukan internal diperbaiki (hanya dokumen).
- Status: usulan riset. Referensi tidak mengikat; bukan ADR, bukan keputusan Gate 9/15, tanpa instalasi, tanpa deployment. Butir bertanda `proposed` belum disetujui.
- Pelacak: [#629](https://github.com/ahliweb/awcms-one/issues/629).
- Baseline bacaan: `origin/main` pada `73da2a40` (tanggal commit 2026-12-01, dibaca pada 2026-12-02). Draf pertama menyebut SHA penuh `73da2a40eb60a36a2a7c956f3267ff94e883a002`, yaitu commit yang sama. Ini tinjauan dokumen, bukan audit kode atau CI penuh.
- Otoritas: ADR repo dan standar lintas-portofolio internal yang disetujui didahulukan atas dokumen ini.

Kosakata status: `verified` (dibaca di sumber primer pada 2026-12-02), `reported` (sumber menyatakannya; tidak dibuka langsung), `proposed` (saran dokumen ini), `deferred` (di luar lingkup).

## Disposisi khusus repo

Pakai ulang yang sudah ada di repo: workspace Bun (`apps/cms`, `apps/storefront`, `packages/*`), subtree CMS yang tertanam, storefront Astro statis ([ADR-0007](../adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md)), template dengan profil build dan init idempoten ([ADR-0018](../adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)), fixture paritas kontrak ([ADR-0058](../adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md)), dan panduan template ([`template.md`](../template.md)).

- Template bukan backend produksi konsumen: aplikasi turunan memiliki backend sendiri ([ADR-0024](../adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).
- Celah fondasi generik masuk ke upstream, bukan ke repo ini ([ADR-0058](../adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md)).
- Pertahankan sinkronisasi subtree hanya dengan merge commit dan gerbang local-ci; jangan menambah GitHub Actions ([ADR-0021](../adr/0021-zero-github-actions-local-ci-with-exact-sha-statuses.md)).

Penerapan deployment: UAT milik repo konsumen yang sebenarnya; klaim staging memerlukan ADR yang berlaku dan membuktikan adanya lingkungan staging. Tidak ada yang diklaim di sini.

## Kandidat pilot (belum dijalankan)

Satu irisan checkout atau landing sintetis, tanpa data pelanggan nyata, yang mencakup:

- nilai `SITE_PROFILE` `toko`, `berita`, dan `landing` ([ADR-0018](../adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)), beserta tes build-smoke profil;
- `bun run template:init` dijalankan dua kali tanpa perubahan pada run kedua;
- paritas kontrak antara `apps/cms` dan `apps/storefront`;
- idempotency lewat store upstream di `apps/cms`;
- CMS terhadap PostgreSQL sungguhan, lewat leg `local-ci/check-cms`;
- build storefront dan bukti upgrade konsumen.

Tidak ada aplikasi Lynx yang ditambahkan ke workspace ini; aplikasi persona berada di repo terpisah ([ADR-0050](../adr/0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.md)). Jalankan pemeriksaan hanya lewat CI lokal repo (`bun run ci:pr`). Tidak ada perubahan API atau skema di PR ini.

## Bukti dan status keputusan

Setiap butir di bawah diperiksa pada 2026-12-02. Bila halaman tidak dapat dibuka, butir ditandai `reported`.

- `verified` (isi sumber): artikel Dosen Ngoding (26 November 2026, tanpa byline) menggambarkan satu loop dari wawancara kebutuhan ("grilling") sampai retrospektif. "Langkah 0, tentukan stack" adalah tambahan penulis artikel, bukan dari video. Ia menjalankan satu tiket per sesi dengan konteks bersih di antara tiket; tiket yang terblokir menunggu dan tiket yang tidak terblokir berjalan paralel di sub-agent ("task graph" adalah parafrase dokumen ini). Ia mereview di sub-agent berkonteks segar terhadap kriteria penerimaan spec dan standar kode, menilai review manusia berbasis risiko (reversibilitas dan blast radius), memakai stacked diffs, dan lebih memilih umpan balik deterministik (lint, type check, tes, CI) daripada prompt yang makin panjang.
- `verified` (metadata sumber): repositori skills Matt Pocock pada commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643` (2026-11-30) ada dan LICENSE root-nya MIT. Halaman AI Hero memuat daftar skill utama alur dari ide sampai rilis. Entri changelog v1.3 (2026-10-05) mencatat penggantian nama konvensi `CONTEXT.md` menjadi `GLOSSARY.md`; commit git yang melakukannya (`006a52b`) bertanggal 2026-09-17, jadi 2026-10-05 adalah tanggal rilis, bukan tanggal berkas berubah. Tidak ada kode sumber eksternal yang disalin atau dipasang. Pin provenance dan tinjau pemberitahuan pihak ketiga sebelum adopsi berikutnya.
- `verified` (temuan riset, lewat metadata dan abstrak): Cui dkk., Management Science (2026), menggabungkan tiga eksperimen lapangan dengan 4.867 developer dan menemukan +26,08% tugas selesai (galat baku 10,3%; abstrak menyatakan hasil bervariasi antar eksperimen). Becker dkk., METR (2025), mengamati waktu penyelesaian 19% lebih lama pada 16 developer dengan pengalaman AI moderat, 246 tugas di proyek matang. Hasil dan latarnya berbeda, jadi besar efeknya tidak sebanding. Pembaruan METR 24 Februari 2026 menyebut efeknya kemungkinan telah berubah dan hanya memberi bukti sangat lemah tentang besarnya, dengan bias seleksi dan keterbatasan pengukuran. Liu dkk., TACL (2024), menunjukkan model memakai informasi di awal atau akhir konteks panjang lebih baik daripada di tengah. Artikel context engineering Anthropic menjelaskan compaction, pencatatan terstruktur, dan sub-agent. DORA 2025 menggambarkan peran utama AI sebagai amplifier yang memperbesar kekuatan organisasi berkinerja tinggi.
- Pernyataan penulis dokumen, bukan dari makalah yang dirujuk: tidak ada ambang universal 120–150k token yang diklaim di sini.
- `proposed`: anggaran konteks adaptif yang dikalibrasi per model, isu, dan bukti; dimensi review independen; alur retrospektif-ke-guardrail. Tidak ada kebijakan, hasil benchmark, atau kapabilitas produksi yang diklaim.
- `deferred`: instalasi, kode produk, perubahan dependensi, perubahan routing model, rollout global, merge atau deploy otomatis, dan perubahan kebijakan, menunggu review yang berlaku.

## Pemetaan siklus hidup dan metode operasional

| Loop              | Pemetaan siklus hidup yang ada | Artefak                                                  |
| ----------------- | ------------------------------ | -------------------------------------------------------- |
| Stack/kepemilikan | 1                              | ADR yang ada, pemilik, dan batas                         |
| Grilling          | 1–8                            | Pertanyaan terbuka, kebutuhan, glosarium, ADR, prototipe |
| Spec/tiket        | 9–10                           | Catatan DoR, issue atomik, dan graf ketergantungan       |
| Implementasi      | 11                             | Irisan vertikal TDD, diff, dan tes                       |
| Review            | 12                             | Review independen spec, standar, keamanan, performa      |
| Rilis             | 13–17                          | Staging/UAT yang berlaku, Gate 15, bukti, dan pemulihan  |
| Retro             | 18 dan setelah sesi            | Akar masalah, usulan guardrail, issue tindak lanjut      |

Aturan pemakaian:

- Perubahan kecil memakai jalur ringkas yang sudah disetujui hanya bila kriterianya terpenuhi.
- Tidak ada kode sebelum Gate 9 bila berlaku.
- Tidak ada mega-PR dan tidak ada merge otomatis yang bertentangan dengan kebijakan repo.
- Review manusia berbasis risiko tidak menggantikan persetujuan wajib.
- Feature flag dan stacked diffs hanya opsi bila dapat diuji sendiri-sendiri dan disetujui. Uji langsung di produksi tidak pernah menggantikan pemeriksaan wajib.
- Prototipe adalah spike sekali pakai yang ditandai, bukan otomatis kode produksi.
- Pertahankan stack dan istilah repo; jangan membuat glosarium atau standar tandingan.

## Konteks, verifikasi, dan retrospektif

Catatan serah terima yang disarankan (`proposed`): versi skema, repositori, issue, SHA base dan head, tahap, rujukan spec atau ADR yang disetujui, berkas dan aksi yang diizinkan, berkas yang berubah, perintah uji dan hasil sebenarnya, kegagalan, pertanyaan terbuka, aksi berikutnya, dan status persetujuan.

- Simpan rujukan, bukan isi sesi yang sensitif.
- Validasi rujukan dan cakupan yang masih berlaku saat melanjutkan.
- Jangan menyimpulkan persetujuan dari ringkasan.
- Pakai konteks reviewer segar yang dipaku ke diff dan spec.
- Pakai tes, lint, dan CI deterministik untuk pelanggaran mekanis, bukan prompt yang bertambah panjang; baseline yang hanya boleh menyusut hanya bila repo mengizinkan.
- Temuan retro kembali ke langkah siklus hidup pemiliknya dan memerlukan review ulang bila relevan.

## Risiko dan kontrol

| Risiko                          | Kontrol                                                 | Bukti                                        |
| ------------------------------- | ------------------------------------------------------- | -------------------------------------------- |
| Konten atau skill tak tepercaya | Perlakukan sebagai data; privilese minimum, pin, review | Provenance dan uji adversarial               |
| Hilangnya konteks               | Anggaran adaptif, serah terima terverifikasi            | Skenario lanjut dan penolakan SHA basi       |
| Scope creep                     | Batas issue, worktree terisolasi                        | Diff dan uji negatif                         |
| Klaim uji palsu                 | Verifikasi independen                                   | Perintah, kode keluar, dan SHA commit persis |
| Regresi keamanan                | Jejak ancaman/kontrol, tolak secara default             | Uji negatif dan CI                           |
| Perubahan tak dapat dibalik     | Gerbang risiko, bukti pemulihan                         | Keputusan disetujui dan restore/rollback     |
| Paparan data                    | Redaksi, pembatasan tujuan, retensi                     | Uji privasi sintetis                         |

## Pengukuran pilot

Bandingkan strata issue yang dipadankan (risiko, kompleksitas, keakraban dengan basis kode, model dan tool, tanggal). Catat:

- lead time, waktu review manusia, penerimaan lolos-pertama, pengerjaan ulang;
- cacat lolos, regresi keamanan, reset konteks, kegagalan serah terima;
- biaya token atau aktual dan biaya setara-API, sebagai dua angka terpisah;
- kegagalan perubahan dan pemulihan.

Jangan memakai LOC atau jumlah issue saja. Baseline dan ambang memerlukan keputusan pemilik; tidak ada keuntungan yang dikarang. Laporkan data yang hilang dan faktor pengganggu. Pilot hanya bila diizinkan.

## Standar dan rujukan

Pemetaan penerapan, bukan sertifikasi. Edisi di bawah berstatus `reported` dari sumber sekunder (daftar penerbit, IEC webstore, halaman komite ISO) kecuali dinyatakan lain; iso.org menolak permintaan otomatis (HTTP 403) pada 2026-12-02, jadi tidak ada halaman iso.org yang dibuka.

- NIST SP 800-218 SSDF 1.1 (SDLC aman): `verified`, final, Februari 2022.
- ISO/IEC 42001:2023 (manajemen AI): reported, terbit 2023-12.
- ISO/IEC 27001:2022 (ISMS): edisi tidak diverifikasi pada sesi ini.
- ISO/IEC 27002:2022 (kontrol): reported.
- ISO/IEC 27005 (risiko): edisi tidak diverifikasi; 2022 tercatat, edisi lebih baru mungkin ada.
- ISO/IEC 27017:2026 (cloud): reported terbit 2026-07; satu halaman ISO di cache masih menampilkan "under publication".
- ISO/IEC 27018:2025 (PII di cloud publik): reported.
- ISO/IEC 27034 (keamanan aplikasi): seri multi-bagian; bagian dan edisi tidak diverifikasi.
- ISO/IEC 27701:2025 (privasi): reported, terbit 2025-10.
- ISO/IEC 20000-1 (manajemen layanan): reported edisi 2018 dengan Amd 1:2024; edisi terkini tidak diverifikasi.
- ISO 22301 (kontinuitas): reported edisi 2019 dengan Amd 1:2024; edisi dasar tidak dikonfirmasi langsung.
- ISO/IEC 15408 (jaminan bila diperlukan): edisi tidak diverifikasi.
- ISO/IEC/IEEE 12207:2026 (siklus hidup): reported terbit 2026-04, menggantikan edisi 2017.
- OWASP Top 10 for Agentic Applications dan Agent Control Standard, sebagaimana dirujuk dalam pengumuman OWASP GenAI 1 September 2026.
- Indonesia: UU 27/2022 (PDP), PP 71/2019 (PSE), dan UU 1/2024 (perubahan kedua UU 11/2008 tentang ITE). Halaman JDIH UU 27/2022 menampilkan kolom status yang tidak konsisten ("Berlaku" dan "Belum Tersedia"). Nilai aturan sektor dan perubahan berikutnya sebelum klaim kepatuhan apa pun.

Pemetaan tingkat klausul dan verifikasi edisi untuk keluarga lain ditunda.

1. Dosen Ngoding, _Kuliah AI Engineering pakai mattpocock/skills_: https://dosenngoding.com/blog/ai-engineering (dibaca 2026-12-02).
2. Video: https://www.youtube.com/watch?v=Zr6_B27mMZc (hanya metadata yang diperiksa: judul, kanal, tanggal unggah 2026-12-01; transkrip tidak dibaca dan tidak diklaim).
3. Matt Pocock, skills: https://github.com/mattpocock/skills/tree/fe3b143d813e0d9f0b22531e4e4c5f239745d643 ; https://www.aihero.dev/skills
4. Cui dkk., Management Science (2026): https://doi.org/10.1287/mnsc.2025.00535 (diperiksa lewat pengalihan DOI dan Crossref; halaman penerbit mengembalikan 403).
5. Becker dkk., METR (2025): https://arxiv.org/abs/2507.09089 ; pembaruan: https://metr.org/blog/2026-02-24-uplift-update/
6. Liu dkk., TACL (2024): https://aclanthology.org/2024.tacl-1.9/
7. Anthropic: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
8. DORA: https://dora.dev/research/publications/
9. NIST: https://csrc.nist.gov/pubs/sp/800/218/final
10. ISO (tidak dibuka, lihat di atas): https://www.iso.org/standard/42001 ; https://www.iso.org/standard/27001 ; https://www.iso.org/standard/27017 ; https://www.iso.org/standard/27701 ; https://www.iso.org/standard/90219.html (12207:2026; tautan `63712` sebelumnya adalah edisi 2017 dan dihapus).
11. OWASP: https://genai.owasp.org/2026/09/01/owasp-genai-security-project-unveils-2026-top-10-for-llm-applications-new-agent-control-standard-and-sponsors-as-community-tops-30000-members/
12. JDIH BPK: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019 ; https://peraturan.bpk.go.id/details/274494/uu-no-1-tahun-2024

## Verifikasi dan rollback

Hanya dokumen. Reviewer memeriksa tautan sumber, label klaim, kerahasiaan, metadata, dan gerbang repo. Gerbang dokumen lokal yang muat dalam anggaran 60 detik dijalankan untuk revisi ini (lihat badan PR); CI lokal penuh berjalan di server CI. Revert PR dokumen ini bila tidak konsisten.

Penerimaan: bukti untuk setiap pilot yang diusulkan sebelum adopsi normatif. Tanpa perubahan runtime, migrasi, deployment, atau bukti produksi.

## Changelog

- v0.1.1 (2026-12-02): rujukan eksternal dan label klaim dikoreksi, tautan 12207 diperbaiki, rujukan internal diganti dengan ADR dan path yang sudah diperiksa, cermin bahasa Indonesia, baris indeks, dan changeset ditambahkan.
- v0.1.0 (2026-12-02): usulan riset dan pilot awal yang tidak mengikat.
