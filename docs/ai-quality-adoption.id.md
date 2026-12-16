🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](ai-quality-adoption.md)

<!-- i18n-source-hash: sha256:85f6b6979b97b82451a109ce43dac5dc21c0c3a2a5fb93a427dc914dec995fa7 -->

# Kualitas keluaran AI dan adopsi konsep eksternal

- Version: 0.1.0
- Date: 2026-12-16
- Status: usulan, panduan tidak mengikat; tidak ada perubahan normatif
- Related issue: #665

## Cakupan dan status

Cakupan: template dan deployment referensi. `apps/cms` adalah git subtree dari `ahliweb/awcms` (milik upstream) ditambah storefront Astro statis dengan profil build `toko`, `berita`, dan `landing` (BjekMart adalah deployment referensi). Dokumen ini tidak mengubah keduanya; khususnya, tidak ada yang berubah di dalam `apps/cms`.

Dokumen ini adalah panduan yang tidak mengikat. Aturan yang mengikat di repositori ini hanya berasal dari ADR dan `AGENTS.md`; dokumen ini tidak mengubah keduanya, tidak menambah check wajib, dan tidak mengimpor kode, dependensi, skrip, maupun perilaku runtime. Skill di `.claude/skills/` adalah prosedur, bukan pemberian izin; dokumen ini adalah profil penerapan lokal dan bukan registri skill maupun pemberian izin. Untuk peta bukti standar (OWASP ASVS, ISO/IEC 27001, PCI DSS, UU PDP) lihat [aw-business-platform-standards-map.md](aw-business-platform-standards-map.id.md); catatan ini tidak mengulanginya. Dokumen ini melengkapi [bukti desain dan spesifikasi berbantuan AI](research-ai-assisted-design-evidence-2026-11-28.id.md).

## Pemeriksaan yang berlaku

Tinjau halaman storefront, formulir, dan layar admin sadar peran; bila profil build yang aktif memilikinya, sertakan alur checkout, akun, dan inventaris. Uji kondisi kosong, galat, dan memuat, penggunaan keyboard, tata letak seluler, dan aksi nyata. Untuk konten, verifikasi klaim dan pertahanan XSS rich text.

- Sebelum bekerja: identifikasi tugas, bukti, desain dan arsitektur yang ada, dan otorisasi. Untuk UI tanpa arah yang disetujui, tandai hasilnya sebagai draf; jangan memaksakan aturan visual generik atau memperkenalkan stack alternatif.
- Untuk UI dan teks yang berlaku: verifikasi perilaku nyata, konten yang jujur, hierarki visual yang bermakna, penggunaan keyboard dan aksesibilitas, tata letak responsif, serta kondisi izin, galat, dan memuat. Untuk komentar kode, pertahankan alasan, invarian, pemberitahuan hukum, dan batasan keselamatan; jangan mengubah kode eksekusi dalam tinjauan komentar saja.
- Untuk pekerjaan API dan cloud yang berlaku: verifikasi kontrak, validasi input, otorisasi, isolasi data, retry dan timeout, penanganan rahasia, dan uji negatif memakai alat yang disetujui. Tidak ada runtime atau penyedia baru tanpa persetujuan.
- Untuk analisis rujukan, pakai pola abstrak dan aset orisinal; jangan meniru ekspresi yang dilindungi. Tidak ada data eksternal, komputasi berbayar, atau installer vendor yang belum disetujui.

## Laporan bukti yang disarankan

Disarankan, tidak wajib: laporkan PASS, FAIL, NOT RUN, atau N/A per pemeriksaan yang berlaku, beserta persyaratan, perintah atau artefak, lingkungan, tingkat keparahan, dan perbaikannya. N/A disertai alasan. Jalankan check milik repositori serta uji visual, aksesibilitas, keamanan, atau kontrak yang relevan; jangan melemahkan check yang ada. Dokumen ini tidak mengubah check wajib, gerbang, maupun ADR apa pun. Perubahan docs ini belum menjalankan uji produk. Implementasi di masa depan tetap tunduk pada alur 18 langkah di `AGENTS.md` (gerbang 9 dan gerbang 15 bila berlaku) dan gerbang merge local-ci (`bun run ci:pr`).

## Rujukan publik dan lisensi

Adopsi hanya pada tingkat konsep: tidak ada kode, berkas skill, aturan, atau aset yang diimpor atau disalin.

- [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop): MIT, Copyright (c) 2026 Miqdad Badjuber; tujuh skill dibaca hanya untuk konsep.
- [Repositori publik](https://github.com/davidalfasunarna?tab=repositories) penulisnya ditinjau hanya sebagai konsep. `3d-engineering-video-claude-skills` berlisensi GPL-3.0 dan tidak diimpor. `azure-node-js-hands-on`, `big-data-ibm-watson`, `trail-backend`, `trail-backend-mvc`, dan `universalcoco` tidak memiliki berkas lisensi dan tidak memberi hak menyalin, sehingga tidak ada yang dipakai ulang. `social-media` (MIT) dikutip hanya sebagai rujukan konsep. `http-deep-linking` kosong.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) bila berlaku.
- Setiap impor di masa depan memerlukan ADR dan issue tersendiri, revisi yang dipin, audit lisensi dan dependensi, pemberitahuan yang dipertahankan, dan provenance yang dicatat.
