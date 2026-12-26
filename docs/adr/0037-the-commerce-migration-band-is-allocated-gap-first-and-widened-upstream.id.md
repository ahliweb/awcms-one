🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0037-the-commerce-migration-band-is-allocated-gap-first-and-widened-upstream.md)

<!-- i18n-source-hash: sha256:7bd3a7d53b3a401e0172bb1556c93c4b8c0ddf1561771570bf7d939eb0f4ae60 -->

# ADR-0037 — Pita migrasi commerce dialokasikan celah-dulu, dan diperluas upstream

**Digantikan sebagian oleh [ADR-0066](0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.id.md):** D1 ditutup, karena nomor celah tidak dipakai lagi, dan pita pada D3 tidak ada lagi, karena nomor kedua silsilah berselang. D2 tetap menjelaskan alasannya: berkas yang ditaruh di celah berjalan dengan urutan berbeda pada basis data baru dan pada yang sudah ada.

- **Status:** Diterima
- **Tanggal:** 5 Oktober 2026
- **Pengambil keputusan:** ahliweb
- **Terkait:** [ADR-0015](0015-commerce-migrations-live-in-the-reserved-9xx-range.md), [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md), [ADR-0035](0035-pos-operational-reports-are-commerce-projections-over-the-existing-ledgers-on-the-reporting-engine.md); isu #281, #282, #283, #290, #293

## Konteks

ADR-0015 memberikan modul `commerce` repo ini pita `900`–`999` di `apps/cms/sql/`. Epik OSPOS (#281) menggunakan ujung pita itu: `sql/998` dan `sql/999` ada, dan tidak ada yang bisa melebihi mereka. Catatan status epik terakhir mengatakan pita itu "penuh kecuali 947–949 dan 953–959". Pemindaian `main` pada 5 Oktober 2026 menemukan lebih banyak ruang dari itu. Dua puluh nomor tidak pernah dipakai di cabang mana pun: `900`, `944`, `947`–`949`, `953`–`959`, `968`, `969`, `977`–`979`, `983`, `984` dan `989`.

Tiga isu terbuka sekarang membutuhkan migrasi, karena upstream `ahliweb/awcms` v10.5.0 mengirimkan fondasi yang mereka tunggu:

- #282 adalah adaptor commerce di atas buku besar inventori.
- #293 adalah adaptor commerce di atas modul pajak.
- #290 adalah bundel, dan sudah memegang `953`–`959`.

#283 (pengadaan) mungkin membutuhkan satu lagi.

Jumlah slot bebas bukan kendala pengikat. **Urutan** adalah. `apps/cms/scripts/db-migrate.ts` (upstream, tidak pernah disunting di sini) menerapkan setiap berkas _yang belum diterapkan_ dalam urutan leksikal. Berkas yang ditempatkan dalam celah karenanya berjalan pada dua titik berbeda dalam dua basis data berbeda:

| Basis data                                   | Saat `948_…` baru berjalan                                  |
| -------------------------------------------- | ----------------------------------------------------------- |
| Segar (CI, aplikasi turunan baru, pemulihan) | Sebelum `949`–`999`, di tempat leksikal-nya                 |
| Sudah dimigrasikan melewati `999`            | Setelah `999`, karena semuanya di bawahnya sudah diterapkan |

Migrasi celah yang merujuk pada objek yang dibuat berkas bernomor lebih tinggi karenanya bekerja pada setiap basis data yang ada dan gagal pada setiap basis data segar. Ia juga bisa diterapkan tetapi berperilaku berbeda, misalnya blok `DO` yang menguji keberadaan tabel. Tidak ada nomor bebas yang berada di atas `989`. Apa pun yang harus merujuk tabel retur (`994`–`997`) atau tabel laporan operasional (`998`, `999`) tidak memiliki slot valid yang tersisa.

## Keputusan

**D1. Alokasikan celah secara eksplisit, menurut isu.** Dicatat di sini dan tidak di tempat lain:

| Nomor               | Pemilik                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `947`               | #282 — adaptor inventori commerce (terpakai)                                                                 |
| `948`               | #293 — adaptor pajak commerce (terpakai)                                                                     |
| `949`               | Pita pool yang tidak dialokasikan (#283 tidak butuh migrasi)                                                 |
| `953`–`955`         | #290 — bundel / item kit (terpakai); `956`–`959` kembali ke pool                                             |
| `968`, `969`        | Pita pool yang tidak dialokasikan                                                                            |
| `977`–`979`         | Pita pool yang tidak dialokasikan                                                                            |
| `983`, `984`, `989` | Pita pool yang tidak dialokasikan                                                                            |
| `900`, `944`        | Ditahan. Diambil hanya dengan amandemen ADR ini                                                              |
| `1000`–`9999`       | Pita lanjutan (D3 sudah masuk): diambil berurutan, bukan celah. `1000` — #323, refund pajak retur (terpakai) |

Isu kemudian mengambil nomor pool terendah yang memenuhi D2. Ia mencatat alokasi dengan mengamandemen tabel ini dalam perubahan yang sama.

**Amandemen (isu #323).** D3 sudah masuk: `db-migrate.ts` upstream mengurutkan prefiks empat digit secara numerik (ADR-0130 `awcms` upstream, disinkronkan oleh #329) dan `commerce-migrations-range.test.ts` menerima `900`–`9999`. Perubahan yang mengubah tabel retur atau laporan `994`–`999` tidak dapat mengambil nomor celah (D2), jadi ia mengambil nomor berikutnya mulai dari `1000`. #323 (refund pajak pada retur) mengambil `1000`, yang mengubah tabel retur `994` dan pemicu penjaganya. Nomor lanjutan bebas berikutnya adalah `1001`.

**Amandemen (isu #568), 1 Desember 2026.** Pita lanjutan sekarang punya celahnya sendiri, dan daftar per-nomor tentang isu mana memegang nomor mana hidup di paragraf pita commerce [`AGENTS.id.md`](../../AGENTS.id.md), bukan di tabel di atas — tabel itu tetap mencatat celah `9xx` dan aturannya, dan untuk itulah ia ada. #568 mengambil `1026`, sebuah **celah** di dalam pita lanjutan, untuk penjaga status maju-saja pada `awcms_commerce_payment_gateway_sessions`. Ia memenuhi D2: satu-satunya objek yang disentuhnya adalah tabel itu, yang dibuat `926`, dan ia tidak membaca maupun menulis kolom deposit milik `1025`. Satu bahaya urutan yang tidak dinyatakan D2 perlu dicatat, karena tidak terlihat oleh gerbang mana pun: migrasi celah tidak boleh `CREATE OR REPLACE` sebuah fungsi yang sudah dipin berkas bernomor LEBIH TINGGI dengan `ALTER FUNCTION … SET search_path`. Basis data segar menerapkan pin itu kembali (berkas yang lebih tinggi berjalan sesudahnya), basis data yang sudah termigrasi tidak (berkas celah berjalan terakhir), dan baik `db:function-search-path:check` — yang melipat berkas menurut urutan migrasi — maupun tes bersandar-basis-data, yang berjalan pada basis data segar, melaporkan hijau pada kedua kasus. Karena itu #568 mengirim fungsi trigger kedua miliknya sendiri, bukan menerbitkan ulang milik `1025`, yang sudah dipin `1040`.

**D2. Migrasi celah hanya boleh bergantung pada objek yang dibuat berkas bernomor lebih rendah.** Itu mencakup setiap tabel, kolom, fungsi, tipe, pemberian peran dan baris izin yang dirujuknya, termasuk yang disentuh pemicu atau blok `DO`. Upstream `001`–`899` dan pita `880`–`899` repo ini selalu diurutkan lebih rendah, jadi selalu aman. Pemeriksaan yang menegakkan ini adalah yang sudah berjalan: `local-ci/check-cms` memigrasikan PostgreSQL 18 **segar** dari `001` pada setiap PR, jadi referensi maju gagal CI daripada penerapan. Perubahan yang tidak bisa memenuhi D2 tidak mendapat nomor celah. Ia menunggu D3.

**D3. Perluas pita upstream, bukan di sini.** Perbaikan yang tahan lama adalah agar `db-migrate.ts` menerima awalan empat digit dan mengurutkan berkas menurut nilai numerik awalan mereka. Setelah melakukannya, repo ini melanjutkan di `1000` tanpa penomoran ulang. Setiap nama yang ada persis tiga digit, dan di antara nama dengan lebar yang sama, urutan numerik adalah urutan leksikal. Perubahan itu kompatibel ke belakang untuk upstream dan untuk setiap aplikasi turunan. Ia diusulkan upstream sebagai peningkatan pelari generik di bawah ADR-0024 D3 upstream, sebagai [ahliweb/awcms#911](https://github.com/ahliweb/awcms/issues/911). Ia **bukan** ditambal secara lokal: ADR-0015 sudah menolak penyuntingan `db-migrate.ts` di sini, karena alasan yang masih berlaku, yaitu konflik senyap pada setiap tarik subtree mendatang. Saat perubahan upstream tiba melalui sinkronisasi normal, `apps/cms/tests/commerce-migrations-range.test.ts` diperluas dalam sinkronisasi yang sama itu untuk menerima `900`–`9999`.

### Opsi yang dipertimbangkan

| Opsi                                                                                   | Penilaian                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Alokasi celah-dulu sekarang, perluasan empat digit upstream** (dipilih)              | Ia membuka blokir #282, #283, #290 dan #293 hari ini. Masing-masing telah diperiksa bergantung hanya pada `901`–`905` (katalog dan pesanan), upstream `169`–`175` dan tabel pengaturan, tidak pernah pada `994`–`999`. CI basis data segar menegakkan aturan pengurutan. Perbaikan yang tahan lama mendarat di mana pelari hidup.                                                        |
| Pakai ulang awalan (`999_awcms_commerce_z_…`), andalkan pengurutan dalam-awalan pelari | Ia bekerja secara mekanis, karena pelari tidak mewajibkan awalan unik dan tes rentang menerimanya. Tetapi urutan kemudian bergantung pada ejaan alfabet sisa nama, yang tidak ada yang baca sebagai sinyal pengurutan. ADR-0015 menolak persis pendekatan "dokumentasikan pengikat leksikal" ini. Dalam pita kami sendiri ia kurang berbahaya, tetapi sama kuatnya tidak jelas. Ditolak. |
| Tambal `MIGRATION_FILE_PATTERN` secara lokal                                           | Satu perbedaan pendirian pada berkas upstream satu-satunya yang setiap penerapan jalankan. Ditolak oleh ADR-0015 dan masih ditolak.                                                                                                                                                                                                                                                      |
| Beri nomor ulang migrasi commerce yang ada untuk membuka ruang di atas                 | Checksum migrasi yang diterapkan tidak dapat berubah dan setiap basis data yang diterapkan memberi kunci mereka menurut nama. Setiap operator perlu rename buku besar, biaya sama dengan `db:commerce:renumber` sekali-saja ADR-0015, dan ia hanya membeli beberapa lusin slot. Ditolak.                                                                                                 |
| Lipat beberapa kekhawatiran ke dalam satu berkas migrasi                               | Masih diizinkan, dan didorong, di mana kekhawatiran dikirim dalam satu PR. Ia mengurangi permintaan tetapi tidak menghilangkan kendala pengurutan. Pelengkap, bukan alternatif.                                                                                                                                                                                                          |

## Konsekuensi

- #282, #293, #283 dan #290 dapat mengambil migrasi tanpa keputusan penomoran lebih lanjut. Nomor mereka adalah D1.
- Migrasi yang membutuhkan tabel retur atau laporan (`994`–`999`) tidak dapat ditulis sampai D3 mendarat. Tindak lanjut yang membutuhkan satu, misalnya kolom laporan retur, menunggu atau dirancang sehingga perubahan skema tidak merujuk tabel-tabel itu.
- Pada basis data yang ada, migrasi celah diterapkan setelah `999`, dalam urutan celah naik. Efeknya sama dengan pada basis data segar persis karena D2 berlaku.
- `apps/cms/tests/commerce-migrations-range.test.ts` tidak berubah oleh ADR ini. Ia berubah hanya dalam sinkronisasi yang membawa D3.

## Keamanan, kepatuhan dan operasi

Tidak ada perubahan runtime. Aturan melindungi kemampuan ulang skema: pemulihan cadangan ke kluster kosong, diikuti oleh `db:migrate`, harus mencapai skema yang sama yang dimiliki kluster yang dimigrasikan secara bertahap. Kemampuan ulang itu adalah titik bukti untuk kontrol keberlanjutan bisnis dan manajemen perubahan (pemulihan ISO/IEC 22301, manajemen perubahan ISO/IEC 27001 Annex A 8.32).
