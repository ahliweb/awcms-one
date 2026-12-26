🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.md)

<!-- i18n-source-hash: sha256:05771455667397e9d57bbdc138d949b7a66f617786547a5a48c7b3dbb6029570 -->

# ADR-0066 — Nomor migrasi kedua silsilah berselang, dan migrasi lokal dikenali dari namanya

- **Status:** Diterima
- **Tanggal:** 22 Desember 2026
- **Pengambil keputusan:** ahliweb, lewat dialog pilihan baku: "Terima nomor berselang", opsi yang disarankan.
- **Terkait:** [ADR-0001](0001-git-subtree-with-full-history-for-apps-cms.id.md); [ADR-0015](0015-commerce-migrations-live-in-the-reserved-9xx-range.id.md) dan [ADR-0037](0037-the-commerce-migration-band-is-allocated-gap-first-and-widened-upstream.id.md), yang aturan rentangnya digantikan ADR ini; `awcms` ADR-0130 (urutan numerik) dan ADR-0186 (media privat); [ahliweb/awcms#2231](https://github.com/ahliweb/awcms/issues/2231).

## Konteks

`apps/cms/sql/` adalah satu direktori datar yang memuat migrasi dua silsilah: milik upstream dan milik repositori ini. ADR-0015 memisahkannya lewat nomor: upstream di bawah `900`, `commerce` mulai `901`. ADR-0037 melebarkan pita atas sampai `9999`, dan `880`-`899` menjadi pita untuk perubahan lokal pada modul upstream.

Aturan itu hanya bertahan selama hitungan upstream berada di bawah `880`. Upstream v11.0.0 punya 41 berkas bernomor `880` ke atas, sampai `1001`. Tiga puluh tiga nomornya juga dipakai sebuah berkas lokal. Dua dari berkas upstream itu, `890` dan `891`, adalah `880` dan `881` milik repositori ini yang diadopsi dengan byte identik.

Runner tidak terganggu oleh ini. Ia mengurutkan berkas menurut nilai numerik prefiksnya, lalu menurut nama lengkap, dan mencatat tiap berkas dengan nama lengkapnya. Dua berkas dengan satu nomor itu sah. Yang tidak lagi berlaku adalah setiap pernyataan dan setiap uji yang membaca pemilik sebuah berkas dari nomornya.

Satu akibat dari dua silsilah dalam satu direktori sejak dulu ada dan kini menjadi sering. Basis data baru menerapkan semua berkas menurut nomor. Basis data yang sudah bermigrasi menerapkan berkas baru upstream setelah semua berkas lokal yang sudah dimilikinya. Keduanya mencapai skema yang sama hanya bila urutan kedua silsilah tidak berpengaruh.

## Keputusan

**D1. Nama menyatakan pemilik berkas, bukan nomornya.** Berkas bernama `<nomor>_awcms_commerce_….sql` adalah milik modul `commerce` repositori ini. Berkas lokal yang mengubah modul upstream hanya sedikit dan didaftar menurut nama di uji pada D4 (saat ini `882` dan `883`). Setiap berkas lain milik upstream dan tetap identik byte demi byte dengan upstream.

**D2. Migrasi lokal baru mengambil nomor berikutnya di atas semua berkas di direktori itu,** termasuk milik upstream, pada saat ditulis. Ia diterapkan terakhir pada basis data baru maupun yang sudah ada. Kumpulan nomor celah pada ADR-0037 D1 ditutup: nomor celah tidak dipakai lagi, baik oleh `commerce` maupun oleh perubahan lokal lain.

**D3. Sebuah uji membuktikan bahwa urutan antarsilsilah tidak berpengaruh.** Uji integrasi `migration-order` membangun dua basis data dengan runner yang sebenarnya. Yang pertama menerapkan semua berkas menurut nomor, seperti basis data baru. Yang kedua menerapkan berkas yang sudah ada sebelum sinkronisasi terakhir lalu sisanya, seperti basis data yang sudah berjalan. Relasi, constraint, policy, fungsi, hak akses, dan baris awal keduanya harus sama. Bila tidak sama, sinkronisasi menambah migrasi lokal baru yang menyatakan ulang keadaan akhir yang dimaksud. Berkas yang sudah diterapkan tidak pernah diubah.

**D4. Sebuah catatan menyatakan pemilik tiap berkas, dan sebuah uji menahannya.** `apps/cms/tests/support/migration-lineage.json` mendaftar berkas upstream pada sinkronisasi terakhir, berkas yang ditambahkan sinkronisasi itu, dan berkas lokal. Satu perintah menulisnya saat sinkronisasi. Uji unit `migration-lineage` menggantikan `commerce-migrations-range.test.ts`. Ia gagal bila:

- sebuah berkas ada di direktori tetapi tidak ada di catatan, kecuali bila ia berkas `commerce` atau ada di daftar D1 dan nomornya di atas semua nomor yang tercatat (jadi nomor celah gagal);
- sebuah berkas yang tercatat tidak ada lagi dengan nama itu;
- sebuah berkas lokal yang tercatat bukan `commerce` dan tidak ada di daftar D1;
- dua berkas lokal bernomor sama, seperti yang bisa dihasilkan dua cabang yang ditulis berdampingan.

**D5. Dua berkas yang diadopsi diganti namanya di ledger.** Basis data yang sudah menerapkan `880_awcms_news_media_objects_visibility.sql` dan `881_awcms_media_library_media_download_permission.sql` menjalankan satu perintah sebelum `db:migrate` berikutnya. Perintah itu mengganti nama dua baris ledger menjadi `890_…` dan `891_…` milik upstream. Ia mengambil advisory lock yang sama dengan runner, mengerjakan kedua baris dalam satu transaksi, bisa dijalankan ulang, dan menolak bila nama baru sudah tercatat di samping nama lama atau bila checksum yang tercatat bukan checksum berkasnya. Tanpa langkah ini `db:migrate` berhenti di `890`, karena constraint yang ditambahkannya sudah ada. Basis data baru tidak memerlukan apa pun.

## Opsi yang dipertimbangkan

| Opsi                                          | Penilaian                                                                                                                                                                                                   |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Berselang, dikenali dari nama** (dipilih)   | Tidak ada berkas terapan yang berubah dan operator menjalankan satu penggantian nama kecil. Nomor berhenti menjadi tanda pemilik, sehingga uji dan dokumen harus menyatakan siapa pemilik sebuah berkas.    |
| Memindahkan berkas lokal ke pita lebih tinggi | Lebih dari 140 berkas `commerce` yang sudah diterapkan memerlukan nama baru di setiap ledger dan di setiap dokumen yang mengutipnya. Pita itu lagi-lagi menjadi janji yang hanya harus ditepati satu pihak. |
| Meminta upstream menomori ulang               | Upstream sudah merilis berkas-berkas itu di v11.0.0. Setiap deployment pada versi itu akan memerlukan penggantian nama ledger sebagai ganti milik kita.                                                     |
| Direktori kedua untuk berkas lokal            | Runner membaca satu direktori. Mengubahnya berarti divergensi tetap pada berkas yang dijalankan setiap deployment, yang ditolak ADR-0015.                                                                   |

## Konsekuensi

- `AGENTS.md`, README `commerce`, `docs/pengujian.md`, `docs/research-commerce-bounded-contexts.md`, dan skill berhenti menyatakan rentang dan menunjuk ke sini. ADR-0015 dan ADR-0037 mempertahankan teksnya dan mendapat catatan yang menyebut ADR ini.
- Header `882` dan `883` masih menyebut pita `880`-`899`. Keduanya berkas terapan, jadi dibiarkan apa adanya.
- Setiap sinkronisasi menulis catatan itu sekali dan mendapat perbandingannya dari rangkaian uji integrasi. Untuk v11.0.0 tidak ada perbedaan antara kedua urutan, walaupun kedua silsilah mengubah 13 objek yang sama.
- Perbandingan itu mencakup satu sinkronisasi. Basis data yang melompati satu rilis repositori ini menerapkan berkas dua sinkronisasi dalam satu kali jalan, urutan yang tidak dibangun uji mana pun. Memperbarui satu rilis demi satu rilis menghindarinya, dan panduan upgrade menyebutkannya.
- Role adalah milik klaster, jadi uji itu tidak dapat melihat atribut role yang bergantung pada urutan. Untuk v11.0.0, pengujian dengan satu klaster per urutan tidak menemukannya.
- Nomor yang dipakai kedua silsilah adalah hal biasa dan bukan cacat.
- Repositori turunan template ini mengikuti aturan yang sama untuk migrasinya sendiri: di atas semua berkas yang dimilikinya.

## Keamanan, kepatuhan, dan operasi

Tidak ada yang berubah saat berjalan. Aturan ini melindungi sifat yang menjadi sandaran pemulihan: cadangan yang dipulihkan ke klaster kosong lalu dimigrasikan mencapai skema yang sama dengan basis data yang dimigrasikan setahap demi setahap.
