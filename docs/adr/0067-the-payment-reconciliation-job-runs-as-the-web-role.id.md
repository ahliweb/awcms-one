🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0067-the-payment-reconciliation-job-runs-as-the-web-role.md)

<!-- i18n-source-hash: sha256:02318c54b358096b00d326dd4921251472d52a685e927cd77f929bbe9e5e4610 -->

# ADR-0067 — Job rekonsiliasi pembayaran berjalan sebagai peran web, bukan peran worker milik job

- **Status:** Diusulkan
- **Tanggal:** 23 Desember 2026
- **Pengambil keputusan:** ahliweb. Belum diputuskan: pilihannya disajikan kepada pemilik lewat dialog pilihan baku, dan jawabannya dicatat di issue #683. Sebelum itu perubahan ini tidak di-merge.
- **Terkait:** issue [#683](https://github.com/ahliweb/awcms-one/issues/683); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.id.md) (buku besar pembayaran); [ADR-0059](0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.id.md) (sesi kedaluwarsa ditanyakan sekali lagi); [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.id.md) (webhook yang dicadangkan job ini); `awcms` ADR-0147, `awcms` ADR-0160, dan `awcms` ADR-0162 (tiga job terjadwal yang kini berjalan sebagai peran web)

## Konteks

`commerce:payments:reconcile` ada untuk webhook yang hilang. Setiap dua menit job ini menanyakan kepada penyedia pembayaran setiap sesi yang masih terbuka, lalu mencatat jawabannya dengan cara yang sama seperti rute webhook: pembayaran dibukukan di buku besar dan pesanan pindah ke `paid` atau `expired`.

Pada deployment yang job terjadwalnya login sebagai `awcms_worker`, seperti pada `compose.production.yaml`, job ini tidak pernah bekerja. Pernyataan pertamanya mengunci sesi yang terbuka, penguncian membutuhkan hak `UPDATE`, dan worker hanya memegang `SELECT` dan `DELETE` pada tabel itu. PostgreSQL menolak, dan run berhenti sebelum bertanya apa pun kepada penyedia. Pesanan pembeli yang sudah membayar tetapi webhook-nya hilang tetap belum dibayar sampai seseorang memakai pemeriksaan status pada pesanan itu di admin, dan pesanannya bisa kedaluwarsa lebih dulu. Pemeriksaan itu berjalan sebagai peran web, `awcms_app`, dan berfungsi.

Hak `UPDATE` yang tidak ada itu bukan kelalaian yang harus ditutup dengan grant. Worker menjalankan mesin retensi, sehingga ia boleh menghapus baris buku besar yang lama, dan `sql/942` menyatakan aturannya: peran yang mencatat pembayaran tidak boleh menjadi peran yang bisa menghapusnya.

## Keputusan

### D1 — Job membuka koneksi peran web

Job login sebagai `awcms_app`, seperti rute webhook yang pekerjaannya ia ulangi. Peran itu boleh mencatat pembayaran dan memindahkan pesanan. Ia tidak bisa menghapus baris buku besar, dan row-level security mengikatnya pada satu tenant setiap kali.

### D2 — Pengecualiannya disebut namanya

`APP_ROLE_SCHEDULED_EXCEPTIONS` mencantumkan job ini beserta alasan dan ADR ini. Dari daftar itu dan impor milik job, `bun run jobs:env-allowlist:generate` menulis blok yang dibaca `ops/run-job-compose.sh` dan `run-job.sh`, sehingga compose menjalankan job di `jobs-app` dan runner host membiarkan `DATABASE_URL` untuknya.

Daftar itu menerima keputusan repositori ini, ditulis `awcms-one ADR-0067`. Kedua seri ADR dihitung dari 0001, jadi nomor tanpa awalan tetap berarti milik hulu.

### D3 — Tidak ada perubahan hak

`awcms_worker` tetap memegang persis hak yang ia miliki sekarang, dan tidak ada migrasi.

## Yang dipertimbangkan

1. **Peran web, sebagai pengecualian yang disebut namanya (D1).** Direkomendasikan.
2. **Peran database khusus untuk job ini,** dengan login dan connection string sendiri.
3. **Hak lebih banyak untuk peran worker.**

- **Kelebihan dan kekurangan:** opsi 1 memperbaiki setiap deployment bersama rilisnya, dengan harga satu proses terjadwal lagi yang memegang login peran web. Opsi 2 memberi login paling sempit, tetapi pemindaian kode job menemukan 29 tabel, 20 di antaranya ditulis, jadi perannya tidak akan sempit. Opsi 3 adalah perubahan terkecil dan pilihan yang salah.
- **Keamanan:** opsi 1 tidak membuka jalur baru. Rute webhook mencatat pembayaran dengan peran yang sama atas permintaan dari internet, sedangkan job ini hanya bertanya kepada penyedia. Opsi 2 membatasi apa yang bisa dibaca oleh login job yang dicuri. Opsi 3 membuat satu login bisa mencatat sekaligus menghapus pembayaran, hal yang dilarang `sql/942`.
- **Performa dan skalabilitas:** sama pada ketiganya. Job, jadwalnya, dan batas per run tidak berubah.
- **Pemeliharaan dan jangka panjang:** job ini berbagi kode dengan rute webhook. Dengan opsi 2 dan 3, setiap perubahan pada kode itu memerlukan daftar grant kedua, dan satu entri yang terlupa menghentikan job tanpa tanda di aplikasi web. Begitulah cacat ini terjadi.
- **Kompatibilitas:** opsi 1 tidak memerlukan migrasi maupun variabel baru. Opsi 2 memerlukan keduanya.
- **Operasional:** opsi 1 memerlukan skrip runner dari rilis yang sama, yang memang sudah diminta saat peningkatan. Dengan opsi 2, job tetap rusak pada sebuah deployment sampai operatornya membuat login itu.
- **Aksesibilitas, SEO, dan UI/UX:** tidak terpengaruh.

## Konsekuensi

- **Run pertama juga menangani sesi lama.** Job tidak punya batas umur dan mulai dari yang tertua. Bila penyedia mengonfirmasi pembayaran dan pesanannya masih menunggu, pesanan menjadi `paid`. Bila pesanannya sudah kedaluwarsa atau dibatalkan, pembayarannya dicatat dan pesanannya tetap tertutup, sehingga status bayarnya `paid` sementara status pesanannya `expired` atau `cancelled`. Pelanggan itu berhak atas pengembalian dana atau pesanan baru. [`docs/deployment.md`](../deployment.id.md) menjelaskan cara menemukannya.
- **Jangkauannya sekitar 90 hari ke belakang.** Job retensi menghapus sesi 90 hari setelah sesi itu kedaluwarsa.
- **Operator yang menjalankan job dengan tangan** memberi job ini `DATABASE_URL` milik peran web.
- Uji hak commerce milik worker ([`docs/pengujian.md`](../pengujian.id.md)) tidak lagi mencantumkan job ini sebagai celah yang diketahui.

## Catatan implementasi: issue #683

- `CAP-683-02`: pembayaran yang webhook-nya hilang dibukukan tanpa campur tangan orang, login apa pun yang dipakai job lain.
- `REQ-683-04`: job terjadwal membukukan pembayaran seperti itu pada deployment dengan peran database terpisah (`TST-683-04`: `commerce-payment-gateway.integration.test.ts` menjalankan job sebagai proses sendiri dengan kedua login).
- `REQ-683-05`: compose dan runner host memberi job login peran web (`TST-683-05`: `tests/compose-produksi.test.mjs` dan `jobs-app-role-exceptions.test.ts`).
- `REQ-683-06`: pengecualian yang mengutip keputusan repositori ini diperiksa terhadap ADR repositori ini (`TST-683-06`: `jobs-app-role-exceptions.test.ts`).
