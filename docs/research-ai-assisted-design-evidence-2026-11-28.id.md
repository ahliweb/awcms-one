🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](research-ai-assisted-design-evidence-2026-11-28.md)

<!-- i18n-source-hash: sha256:0d84e003bdaa8de83614f10ae13db428b71c12cea713875e480d2f619272e658 -->

# Bukti desain dan spesifikasi berbantuan AI — template multi-profil yang dapat dipakai ulang

- Versi: 0.3.0
- Tanggal: 2026-12-02 (pertama ditulis 2026-11-28)
- Status: riset selesai, bukan perubahan normatif atau implementasi. Setiap butir desain, kontrol, dan pemetaan di bawah ini berstatus **usulan**; baris bertanda "ada" pada tabel bukti adalah pengamatan atas pohon repo, bukan persetujuan.
- Issue terkait: #596. Versi ini memuat tabel bukti, putusan per artefak, slice sintetis, dan kajian biaya yang diminta issue; pull request yang membawanya menutup issue itu.
- Snapshot bukti: branch default di commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` (`73da2a40e`), tempat `AGENTS.md` adalah blob `e74915e2d65554eb9d3f3ba3e57f2af12f207f26` dan `docs/template.md` adalah blob `0336fe0d69bfdadde60264de5727a7b5b26ca679` (SHA blob, bukan SHA commit). Setiap hitungan pada "Tabel bukti" diukur pada pohon itu pada 2026-12-02. Snapshot pengambilalihan v0.2.0 (`b95d76d54cbb482587ffb2b7ef6e409c48771838`) digantikan.

## Metode riset dan bukti

Tinjauan cepat atas sumber publik primer, bukan tinjauan sistematis dan bukan uji produk. Riset ini dipicu uraian publik perangkat perencanaan dan desain berbantuan AI yang komersial; uraian itu adalah klaim fitur vendor, bukan bukti efektivitas, sehingga tidak ada produk yang disebut atau dinilai di sini. Hanya konsep fungsional umum dan standar terbuka yang dipakai.

- Cui dkk., studi eksperimen lapangan produktivitas pengembang ([halaman penerbit](https://doi.org/10.1287/mnsc.2025.00535)): **tidak terverifikasi saat pengambilalihan** (halaman penerbit menolak akses). Tahun, jumlah peserta, dan angka efeknya tidak ditulis di sini dan tidak boleh dikutip sebelum diperiksa.
- [METR 2025](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/): studi acak atas 16 pengembang berpengalaman pada 246 issue, melaporkan waktu penyelesaian 19% lebih lama; halaman itu menandai hasilnya tidak mutakhir. [Pembaruan 2026](https://metr.org/blog/2026-02-24-uplift-update/) menguraikan perubahan desain studi dan efek seleksi. Hasil antarstudi berbeda: jangan digabungkan dan jangan menjanjikan penghematan.
- [Perry dkk.](https://arxiv.org/abs/2211.03622): dalam studi terbatas, peserta lebih cenderung percaya kodenya aman; dibaca sebagai sinyal risiko keamanan dan terlalu percaya diri, bukan sebagai angka laju.
- Laporan DORA 2025: ringkasan halamannya sesuai dengan pemakaian di sini; PDF lengkap tidak dibuka (tautan tidak ditambahkan). Ada laporan ROI DORA, tetapi halamannya hanya memberi tanggal pembaruan (22 April 2026), bukan tahun terbit.
- ISO/IEC/IEEE 12207 (proses siklus hidup perangkat lunak) dan ISO 9241-210 (desain berpusat pada manusia): **tidak terverifikasi saat pengambilalihan** (halaman katalog menolak akses); tahun edisi karena itu tidak ditulis.
- [Format Design Tokens Community Group 2025.10](https://www.designtokens.org/tr/2025.10/format/) adalah laporan akhir Community Group bertanggal 28 Oktober 2025, bukan W3C Recommendation. [Draf spesifikasi DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) bertanggal 21 April 2026. Keduanya rujukan interoperabilitas, bukan alat wajib.
- [NIST SSDF](https://csrc.nist.gov/projects/ssdf/publications): versi 1.1 final (Februari 2022); versi 1.2 adalah draf yang dirilis 17 Desember 2025.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) adalah W3C Recommendation yang terbit 12 Desember 2024.

## Batas dan validasi yang diusulkan

Ini template Bun/Astro/PostgreSQL dengan deployment referensi sendiri; repo konsumen memiliki backend, data, domain, dan operasinya ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.id.md)). `SITE_PROFILE` adalah `toko`, `berita`, atau `landing`.

Usulan: tinjau pemakaian ulang tema dan token kanonis; repo tidak memiliki `DESIGN.md` saat pengambilalihan dan materi desain yang ada berada di bawah `design/`, sehingga narasi DESIGN.md akan baru. Uji tangkapan layar per profil, inventaris state, branding netral `template:init`, dan ketiadaan data konsumen. Pakai konvensi tangkapan layar dan CI lokal yang ada (lihat `docs/pengujian.md`) dan bandingkan dengan baseline tanpa mengganti arsitektur.

Tidak ada dependensi runtime konsumen dan tidak ada UAT di sini. Fondasi yang dapat dipakai ulang dipromosikan secara eksplisit lewat ADR hulu dan ujinya sendiri (aturan "Promotion is explicit" di `AGENTS.md`), bukan secara implisit. Tidak ada workspace Lynx di repo ini ([ADR-0050](adr/0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.id.md)).

## Tabel bukti: apa yang ada, dan apa yang baru diusulkan (diukur pada `73da2a40e`)

Tabel ini mula-mula ditulis sebagai komentar pada issue #596 (1 Desember 2026). Setiap baris diperiksa ulang untuk versi ini terhadap pohon yang di-pin; bila pemeriksaan ulang berbeda dari komentar, barisnya menyatakan itu. Tidak ada yang diambil dari rujukan vendor, tidak ada materi berhak milik yang disalin, dan tidak satu pun halaman vendor menjadi bukti bagi baris mana pun.

| Artefak | Keadaan | Terukur |
| --- | --- | --- |
| `DESIGN.md` untuk storefront | **tidak ada** | tidak ada berkas terlacak bernama itu; hasil pencarian `DESIGN*.md` tanpa membedakan huruf besar-kecil hanyalah dua berkas README di bawah `design/` dan salinannya di subtree |
| token desain | **ada**, sebagai CSS custom property | **63** custom property berbeda dideklarasikan di `apps/storefront/src/styles` (komentar dibuang sebelum menghitung; pola yang lebih longgar melaporkan 66 karena ikut mencocokkan tiga modifier nama kelas yang bukan token) |
| stylesheet | **ada**: **11** tulisan tangan, ditambah **2** yang dibangkitkan saat build | sebelas di `apps/storefront/src/styles`: `global`, `a11y`, `berita`, `berita-chrome`, `toko`, `katalog`, `booking`, `akun`, `bagikan`, `dengar`, `iklan-popup`; dua yang dibangkitkan adalah `apps/storefront/src/pages/theme-tokens.css.ts` dan `apps/storefront/src/profil/toko/pages/product-labels.css.ts` (tidak termasuk hitungan komentar) |
| nilai merek | **ada, dari dua sumber** | modul `theming` milik `apps/cms` saat build, dan `apps/storefront/src/config/site.ts` sebagai cadangan bila `theming` belum menerbitkan apa pun; `theme-tokens.css.ts` menulis enam custom property merek dari sumber yang menjawab |
| pintu masuk merek | **ada** | `template:init`: `--warna-primer` divalidasi sebagai `#rrggbb` di `tools/template-init/cli.mjs`; `tools/template-init/color.mjs` menurunkan warna sekunder, dan aksen bawaan adalah warna tetap yang sengaja tidak diturunkan dari warna primer |
| bukti aksesibilitas | **ada dan menjadi gerbang** | `apps/storefront/tests/e2e/aksesibilitas.e2e.ts`: axe-core, dampak `serious` atau `critical`, tag `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, dan `wcag22aa`, untuk setiap halaman kunci profil aktif (komentar menyebut WCAG 2.1; spec ini juga memuat tag 2.2 AA) |
| bukti responsif | **ada dan menjadi gerbang** | `apps/storefront/tests/e2e/responsif.e2e.ts` membandingkan `document.documentElement.scrollWidth` dengan `window.innerWidth` pada tepat dua lebar, **360 px dan 1280 px**, untuk setiap halaman kunci profil aktif |
| tangkapan layar | **diambil, tidak pernah dibandingkan** | `apps/storefront/tests/e2e/screenshots.e2e.ts` menulis gambar halaman penuh ke direktori bukti run itu untuk manusia; tidak ada direktori snapshot maupun baseline piksel yang terlacak (gambar terlacak di luar subtree adalah tiga gambar README di bawah `docs/assets` dan empat iklan seed di bawah `tools/seed-assets`, tidak satu pun baseline) |
| isolasi profil | **ada dan menjadi gerbang** | `apps/storefront/tests/profil-routes.test.ts` dan matriks di [`template.md`](template.id.md), yang pertama dijalankan oleh `bun test` root pada leg check; `template:init` sendiri diuji per profil oleh leg `local-ci/template-*` |
| berkas token DTCG | **usulan, ditunda** | tidak ada; lihat putusan |
| baseline piksel | **usulan, ditunda** | tidak ada; lihat putusan |
| bukti UAT | **N/A di sini** | UAT tidak dijalankan di repo ini (keputusan pemilik, 19 November 2026, di [`AGENTS.md`](../AGENTS.id.md)); itu milik tiap proyek turunan |
| aset merek konsumen | **N/A di sini** | tidak ada aset atau backend konsumen yang boleh masuk template (ADR-0024) |
| permukaan Lynx atau non-Astro lain | **N/A di sini** | tidak ada di repo ini (ADR-0050) |

Dua baris memikul bobot.

**Kebenaran merek sudah punya dua sumber.** Berkas token DTCG yang dipelihara tangan akan menjadi yang ketiga, dan yang pertama menyimpang, karena baik `theming` maupun `site.ts` tidak akan membacanya. Itulah duplikasi yang dijaga langkah 3 issue.

**Tangkapan layar yang tidak dibandingkan adalah keputusan, bukan celah.** Tabel gerbang di [`AGENTS.md`](../AGENTS.id.md) menyatakan gambar itu untuk tinjauan manusia dan tidak pernah dibandingkan dengan baseline yang di-commit. Baseline piksel akan membuat tiga leg wajib peka terhadap rendering font dan perbedaan platform.

## Putusan per artefak

Ini putusan riset. Tidak satu pun merupakan keputusan pemilik; setiap "usulkan" tetap `requires owner decision` sebelum issue apa pun dibuka.

| Artefak | Putusan | Alasan |
| --- | --- | --- |
| gerbang axe, overflow, dan rute profil | **pakai ulang tanpa perubahan** | sudah menjadi gerbang dan sudah sadar profil |
| narasi `DESIGN.md` kanonis | **usulkan (perluas)** | tidak menduplikasi apa pun karena belum ada; tugasnya menyebut dua sumber merek, pembagian stylesheet, dan matriks tiga profil di satu tempat. Menulisnya adalah implementasi dan memerlukan issue tersendiri |
| sumber token DTCG | **tunda** | sumber kebenaran merek ketiga. Layak ditinjau lagi hanya sebagai keluaran yang dibangkitkan dari `theming` dan `site.ts`, dan itu implementasi |
| baseline piksel | **tunda** | menukar gerbang stabil dengan gerbang yang goyah, dan tetap tidak melihat titik buta yang disebut di bawah |
| keluarga invarian deterministik | **perluas, nanti** | pemeriksaan yang ada menegaskan invarian, bukan tampilan, dan karena itu stabil; lebih banyak lebar atau invarian tingkat DOM lain menambah bukti tanpa kegoyahan rendering. Hanya usulan |
| UAT dan aset konsumen | **N/A** | milik proyek turunan (ADR-0024) |

## Satu slice sintetis: daftar produk `toko`

Slice-nya adalah daftar produk profil `toko`: `apps/storefront/src/scripts/produk-index-klien.ts`, pemanggilnya `apps/storefront/src/scripts/produk-listing.ts`, dan `apps/storefront/src/styles/katalog.css`. Ini rencana validasi. Tidak satu pun penegasan di bawah dijalankan untuk dokumen ini, dan tidak ada uji yang ditambahkan.

Apa yang dilakukan kodenya, dibaca pada pin: halaman pertama produk dirender saat build dan sudah ada di DOM. Skrip mengambil satu berkas statis se-origin, `/index/produk.json`, sekali per pemuatan halaman, lalu memfilter, mengurutkan, dan memaginasinya di peramban. Skrip tidak mengirim kredensial dan tidak membaca sesi.

| State | Cara mencapainya secara sintetis | Penegasan | Status |
| --- | --- | --- | --- |
| success | indeks hasil build berisi produk | grid terlihat dan empty state `hidden` | teramati di kode; diusulkan sebagai uji |
| empty | filter yang tidak cocok dengan apa pun | empty state terlihat dan grid `hidden` | teramati di kode; diusulkan sebagai uji |
| loading | permintaan indeks ditunda di dalam uji | halaman pertama hasil build tetap terlihat selama permintaan menunggu | teramati di kode (tidak ada indikator loading tersendiri); diusulkan sebagai uji |
| error | permintaan indeks gagal atau menjawab non-2xx | **hari ini:** skrip mencatat peringatan dan lanjut dengan indeks kosong, sehingga render berikutnya menampilkan empty state; galat tidak dapat dibedakan dari "tidak ada hasil" | teramati di kode. Apakah permukaan galat tersendiri diinginkan `requires owner decision`; itu perubahan produk dengan issue sendiri |
| focus | penelusuran keyboard atas kartu dan pager | setiap elemen interaktif terjangkau menurut urutan DOM dan menampilkan indikator fokus yang terlihat; tombol halaman aktif dinonaktifkan dan ditandai `aria-current` | usulan |
| responsive | 360 px dan 1280 px | `scrollWidth <= innerWidth`, pemeriksaan yang sudah ada; daftar produk sudah menjadi halaman kunci profil `toko` | ada |
| otorisasi negatif | - | **N/A, dengan alasan** (di bawah) | N/A |

**Otorisasi negatif adalah N/A untuk slice ini.** Issue memintanya "where applicable", dan di sini tidak berlaku: halamannya anonim. `produk-index-klien.ts` hanya mengimpor pemformat harga dan tipe katalog, dan satu-satunya permintaannya adalah pembacaan tanpa autentikasi atas berkas statis publik, sehingga tidak ada sesi yang bisa dicabut dan tidak ada `401` yang bisa diterima. Baris pada komentar issue (sesi pelanggan `cs_` yang dicabut dan dijawab `401 UNAUTHENTICATED`) menggambarkan perilaku yang tidak dimiliki halaman ini, dan dikoreksi di sini. Baris itu ditandai N/A, bukan slice-nya dipindah ke halaman akun, karena dua alasan: daftar produk adalah permukaan tempat enam state lainnya berada bersama, dan slice halaman akun memerlukan inventaris state sendiri yang tidak dibuat riset ini. Perilakunya sendiri nyata di tempat lain: halaman akun lewat `apps/storefront/src/lib/akun-klien.ts`, yang menghapus sesi tersimpan saat `401 UNAUTHENTICATED` (ADR-0016 D3). Slice pada halaman semacam itu adalah calon tindak lanjut, bukan bagian dari slice ini.

**Strategi tangkapan layar deterministik.** Ambil tiap state pada kedua lebar ke direktori bukti run dengan nama berkas yang stabil, dan jangan bandingkan dengan baseline yang di-commit. Deterministik di sini berarti state yang sama selalu diambil, bukan piksel yang sama. Font di-host sendiri, sehingga baseline di kemudian hari tidak seganas biasanya, tetapi itu keputusan terpisah dengan biayanya sendiri.

**Titik buta slice ini.** Pemeriksaan dua lebar tidak dapat melihat tata letak yang hanya meluap di antara 360 px dan 1280 px; docblock `responsif.e2e.ts` sendiri menyatakannya. Memperluas keluarga invarian menjawab itu. Baseline piksel pada dua lebar yang sama tidak.

## Acceptance criteria issue #596, dan di mana masing-masing dipenuhi

| Kriteria | Dipenuhi oleh |
| --- | --- |
| Tabel bukti membedakan kapabilitas yang ada dari usulan, dengan alasan N/A | "Tabel bukti" (kolom keadaan, tiga baris N/A beralasan) dan "Putusan per artefak" |
| Satu slice sintetis mencakup empty/error/loading/success, fokus, responsif, otorisasi negatif bila berlaku, dan strategi tangkapan layar deterministik | "Satu slice sintetis"; otorisasi negatif N/A dengan alasannya |
| Penyimpangan lintas spesifikasi kembali ke spesifikasi asal atau Gerbang 9; tanpa bukti UAT atau CI rekaan | "Kontrak bukti" (baris Gerbang 9) dan "Hasil"; tidak ada uji, leg CI, atau UAT yang dijalankan untuk dokumen ini dan tidak ada yang diklaim |

"Reviewer decision" pada Definition of Done tidak diklaim di sini: keputusan itu dibuat pada pull request yang membawa versi ini.

## Kontrak bukti (usulan)

- Langkah 2 dan 4: kebutuhan dan kriteria penerimaan, ID layar, konteks tinjauan, dan prototipe sintetis.
- Langkah 5 sampai 8: data, izin, dan operasi eksplisit, serta mock yang dibangkitkan dari kontrak bila berlaku.
- Gerbang 9: deteksi tautan yang hilang atau bertentangan; koreksi kembali ke spesifikasi asalnya.
- Langkah 11: uji per slice hanya setelah persetujuan yang berlaku.
- Langkah 12: pengambilan visual deterministik (baseline piksel yang dibandingkan ditunda, lihat "Putusan per artefak"), ditambah pemeriksaan WCAG 2.2 manual dan otomatis; otomasi saja tidak membuktikan aksesibilitas.
- Catat fakta teramati, disetujui, disimpulkan, tidak diketahui, dan diusulkan secara terpisah; pin SHA sumber yang sebenarnya sebelum pilot apa pun. Bila UI tidak ada, tandai butir N/A. Pakai artefak kanonis, jangan menduplikasinya.
- Ukur waktu termasuk tinjauan dan pengerjaan ulang, lolosnya cacat, keberhasilan tugas, dan biaya terhadap baseline yang sepadan. Tidak ada uji, UAT, atau CI rekaan.

## Keamanan dan lisensi (usulan)

Adopsi konsep saja, secara independen: tidak menyalin aset atau sumber berhak milik pihak lain, dan tidak mengirim data rahasia ke penyedia yang belum disetujui. Pakai fixture sintetis, hak akses minimum, redaksi, dan tinjauan lisensi. Instrumen Indonesia yang berlaku adalah undang-undang pelindungan data pribadi ([UU 27/2022](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022); teks pasalnya **tidak terverifikasi saat pengambilalihan**, halaman hanya memberi metadata) dan undang-undang hak cipta ([UU 28/2014](https://peraturan.bpk.go.id/Details/38690/uu-no-28-tahun-2014); halaman terbuka, teks pasal tidak tampil). Tidak ada klaim sertifikasi kepatuhan atau hasil kinerja.

## Kepemilikan dan biaya

**Kepemilikan.** Repo ini memiliki bukti desain template: stylesheet, token, tiga build profil, dan gerbangnya. Aplikasi turunan memiliki merek, aset, backend, dan UAT-nya sendiri (ADR-0024).

**Biaya.** Riset ini tidak menambah dependensi, layanan, lisensi, maupun biaya berulang: ia hanya mengubah dokumen, dan `package.json` root serta `bun.lock` tidak disentuh. Putusannya menjaga hal itu, karena "pakai ulang tanpa perubahan" tidak menimbulkan biaya baru. Tiga butir yang ditunda atau diusulkan tidak gratis dan tidak dihitung biayanya di sini: `DESIGN.md` menuntut penulisan dan pemeliharaan setiap kali stylesheet atau profil berubah; baseline piksel menuntut gambar tersimpan dan pengulangan run pada tiga leg wajib; lebih banyak lebar menuntut waktu run e2e. Besarnya `unknown` sampai sebuah issue implementasi mengukurnya. Tidak ada penghematan waktu atau angka produktivitas yang diklaim untuk satu pun di antaranya.

## Hasil

Inspeksi yang oleh v0.2.0 diserahkan ke issue #596 (ADR, dokumen, kode, konvensi CI, dan tumpang tindih) sudah dilakukan dan dicatat di atas, sehingga riset ini selesai. Satu-satunya butir yang layak mendapat issue implementasi adalah narasi `DESIGN.md`, dan membukanya `requires owner decision`. Sumber token dan baseline piksel tetap ditunda dengan alasan yang sudah diberikan. Penyimpangan lintas spesifikasi, misalnya profil yang mendapat halaman yang tidak tercantum pada matriks di [`template.md`](template.id.md), kembali ke dokumen itu dan ke Gerbang 9 dan tidak diselesaikan di sini. Catatan ini tidak mengizinkan implementasi, dependensi, rilis, atau persetujuan gerbang.

## Koordinasi siklus hidup lewat GitHub Projects (usulan, 2026-11-28)

Arahan pemilik, hanya yang bersifat umum: koordinasikan langkah siklus hidup yang berlaku lewat GitHub Projects (v2), terintegrasi dengan manajemen proyek yang ada dan bukan papan kedua atau pengganti otoritas repositori. Hanya template; profil `toko`, `berita`, `landing`; UAT dan deployment konsumen tetap di issue dan proyek konsumen. Pekerjaan yang ada: #596.

- Langkah 1 sampai 8: lacak hasil riset dan spesifikasi dengan ketergantungan, peninjau, kriteria penerimaan, dan URL bukti; tidak ada issue implementasi sebelum gerbang 9 yang berlaku. Pelacak gerbang merujuk keputusan yang tercatat dan tidak pernah menyimpulkannya dari kolom papan.
- Langkah 10 sampai 12: satu issue kanonis per unit S/M, relasi parent/sub-issue dan blocked-by native bila didukung, milestone, prioritas, dan assignee dipertahankan; PR merujuk issue dan bukti CI. Langkah 13 sampai 15: staging/UAT hanya bila berlaku, bukti kesiapan rilis dan keputusan. Langkah 16 sampai 18: deployment, validasi, pemantauan, dan tindak lanjut dengan bukti rilis atau insiden.
- Pakai proyek yang disetujui beserta field yang ada; nama field (tahap, pelaksana, prioritas, mulai, target) dan nilai hidupnya **tidak terverifikasi saat pengambilalihan**. Pemetaan status yang diusulkan: rencana = backlog, siap = definition of ready yang berlaku, berjalan = diklaim, menunggu = ketergantungan, tinjauan, atau persetujuan, selesai = hasil terverifikasi, batal = dibatalkan dengan alasan. Langkah siklus hidup adalah field terpisah atau metadata issue yang ada, tidak pernah disimpulkan dari status. Penolakan gerbang tetap tercatat walau pelacak ditutup. PR yang ditutup tanpa merge, issue duplikat atau not-planned, atau bukti yang hilang tidak pernah otomatis ditandai selesai. Pertahankan pemilik, assignee, dan target; jangan mengarang tenggat.
- Perubahan keanggotaan dan field proyek: temukan pemilik, nomor, akses, dan ID field yang hidup; pakai URL atau node ID issue yang sebenarnya, penambahan idempoten, diff dry-run, baca ulang, dan rekonsiliasi; pertahankan satu issue kanonis dan bedakan butir PR dari hitungan pekerjaan. Tanpa kartu draf bersama atau konteks rahasia. Tinjau izin, hindari seeding luas atau konflik otomasi status, dan jangan pernah memindahkan butir melintasi batas visibilitas secara otomatis. Papan hanya untuk koordinasi, bukan otoritas merge atau deploy. Tidak ada keanggotaan proyek yang diperiksa dalam riset ini.

Rujukan: [perencanaan dan pelacakan dengan Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects); [memakai API untuk mengelola Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects); [ketergantungan issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies); [status issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses). Keempat halaman dokumentasi GitHub ini **tidak terverifikasi saat pengambilalihan**.

## Verifikasi rujukan saat pengambilalihan (2026-11-28)

Dari lima belas rujukan yang diperiksa pada draf awal, sebelas didukung (dua dengan koreksi yang diterapkan di atas: METR menghitung 246 issue, bukan tugas, dan hasilnya ditandai tidak mutakhir; laporan ROI DORA tidak punya tahun terbit di halamannya), satu didukung sebagian, dan tiga tidak dapat diverifikasi (Cui dkk. dan ISO 12207, keduanya dikutip di sini dan ditandai di atas, serta ISO 25010 yang tidak dikutip catatan ini). Dua rujukan produk komersial dihapus, bukan diverifikasi (lihat "For human review" di pull request). Diperiksa tambahan: WCAG 2.2 (Recommendation, 12 Desember 2024) dan UU 28/2014 sebagai undang-undang hak cipta (teks pasal tidak tampil). Ditandai tidak terverifikasi: empat halaman dokumentasi GitHub, ISO 9241-210 (akses ditolak), dan teks pasal UU 27/2022. Semua pemeriksaan bersifat baca-saja, lewat ringkasan halaman, bukan salinan mentah. Catatan ini tidak membuat klaim kinerja, uji, atau kepatuhan.

## Changelog

- v0.3.0 (2026-12-02): riset diselesaikan. Di-pin ulang ke `73da2a40e`. Tabel bukti, putusan per artefak, dan slice sintetis yang mula-mula ditulis sebagai komentar pada issue #596 dimasukkan, tiap baris diperiksa ulang pada pin. Dikoreksi terhadap komentar: otorisasi negatif N/A pada daftar produk yang anonim (komentar memakai sesi pelanggan yang dicabut, yang tidak pernah dimiliki halaman itu); state error dicatat sebagaimana perilakunya hari ini (turun menjadi "tidak ada hasil"); dua stylesheet hasil build dan tag WCAG 2.2 AA ditambahkan ke hitungan. Kajian biaya dan kepemilikan ditambahkan; "Keputusan berikutnya" diganti "Hasil"; pemetaan acceptance criteria ditambahkan.
- v0.2.0 (2026-11-28): verifikasi pengambilalihan; perumusan ulang ke status usulan; uraian produk vendor dihapus; rujukan yang tak dapat diverifikasi ditandai; klaim repo diperiksa terhadap pohon; indeks dan changeset ditambahkan; mirror Indonesia ditambahkan.
- v0.1.0 (2026-11-28): catatan riset awal dan bagian koordinasi GitHub Projects.
