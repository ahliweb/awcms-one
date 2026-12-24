🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0069-access-to-a-purchased-download-follows-the-orders-money.md)

<!-- i18n-source-hash: sha256:fc9f0b3bc74b90170d0d1579ea60185b7ccf5e1ea85fa99031572f33722831b3 -->

# ADR-0069 — Akses ke unduhan yang dibeli mengikuti uang pesanannya

- **Status:** Diterima
- **Tanggal:** 23 Desember 2026
- **Pengambil keputusan:** ahliweb, pemilik. Dipilih pada 23 Desember 2026 lewat dialog pilihan baku: "Ikuti uangnya (Disarankan)". Akses terbuka saat pesanan lunas, dan tertutup saat pesanan dibatalkan atau uangnya dikembalikan penuh. Untuk pengembalian dana sebagian dan untuk retur, administrator yang memutuskan, seperti sebelumnya. Dua opsi lainnya dijelaskan di "Yang ditimbang".
- **Terkait:** issue [#267](https://github.com/ahliweb/awcms-one/issues/267) dan [#268](https://github.com/ahliweb/awcms-one/issues/268) (hak akses dan unduhan privat); issue [#683](https://github.com/ahliweb/awcms-one/issues/683) (perintah yang menambahkan hak akses yang belum ada); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.id.md) (buku besar pembayaran, dan pesanan yang dilepas saat uang mukanya dibayar); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.id.md) (retur dan pengembalian dana); [ADR-0041](0041-gateway-deposit-sessions-and-mixed-tenders-on-one-order.id.md) D7 (peristiwa untuk pesanan dengan uang muka yang sudah lunas)

## Konteks

Sebuah produk bisa membawa satu berkas privat. Saat pelanggan memintanya, server mencari hak akses, yaitu baris yang menyatakan produk apa dibeli pada pesanan mana, lalu menjawab dengan tautan yang berfungsi beberapa menit.

Baris-baris ini dirancang ketika pesanan hanya bisa sudah dibayar atau belum. Pekerjaan berikutnya menambahkan uang muka dan pengembalian dana, dan unduhannya tidak ikut:

- `order.paid` datang segera setelah pesanan boleh diproses, dan untuk pesanan dengan uang muka itu berarti saat uang mukanya dibayar. Barisnya ditambahkan pada saat itu, sehingga pelanggan memegang seluruh berkas dengan sebagian harga.
- Setelah itu tidak ada yang memeriksa pesanannya lagi. Sesudah pembatalan atau pengembalian dana penuh, pelanggan masih bisa mengambil berkasnya.

Hanya administrator yang bisa mengakhiri akses, satu baris setiap kali, dan tidak ada yang memberi tahu mereka bahwa ada alasan untuk itu.

## Keputusan

### D1 — Akses dihitung saat diminta

Arti barisnya tetap: pelanggan ini membeli produk ini pada pesanan ini. Apakah itu memberi akses sekarang dijawab dari baris dan pesanannya bersama-sama, setiap kali. Unduhan, rute pemeriksaan, dan kedua daftar memakai satu syarat SQL di `apps/cms/src/modules/commerce/application/commerce-entitlement-directory.ts`, dan sebuah uji gagal bila berkas lain membuat kueri ke tabel itu.

Tidak ada yang perlu ditulis pada hak aksesnya saat pesanan dibatalkan atau dananya dikembalikan, dan tidak ada job yang harus berjalan lebih dulu. Begitu pembatalan atau pengembalian dananya tercatat, permintaan berikutnya ditolak.

### D2 — Harga penuh yang membukanya

Akses membutuhkan pesanan yang lunas. Uang muka tidak membuka apa pun. Consumer yang menambahkan baris kini juga mendengar `order.settled`, peristiwa milik pesanan dengan uang muka yang pembayaran terakhirnya sudah masuk.

### D3 — Pembatalan atau pengembalian dana penuh menutupnya

Dikembalikan penuh berarti buku besar pembayaran tidak lagi memegang uang apa pun untuk pesanan itu. Tidak ada bedanya apakah uangnya kembali ke rekening pelanggan atau menjadi kredit toko, atau apakah staf membalik pembayarannya secara manual. Setelah itu hanya harga penuh yang membuka akses lagi, bukan bagian pertamanya.

Yang menentukan adalah apa yang tercatat di buku besar. Pengembalian dana atau chargeback yang dilakukan di penyedia pembayaran, di luar sistem ini, tidak mengubah pesanan maupun buku besarnya (keputusan issue [#113](https://github.com/ahliweb/awcms-one/issues/113)). Admin juga tidak menampilkannya: pemberitahuan pengembalian dana dari Midtrans membawa ID pesanan dan kode status yang sama dengan pemberitahuan pembayarannya, dan versi ini membuangnya sebagai ulangan (issue [#712](https://github.com/ahliweb/awcms-one/issues/712)). Akses tetap terbuka sampai staf membatalkan pesanannya atau mencatat pembalikannya lewat `POST /api/v1/commerce/orders/{id}/payments/{paymentId}/reversals`. Apakah pemberitahuan seperti itu perlu berbuat lebih adalah keputusan tersendiri.

Pengembalian dana sebagian tidak mengubah apa pun, begitu pula retur yang tidak mengembalikan uang. Apa arti retur seperti itu bagi berkasnya adalah urusan toko. Administrator bisa mencabut hak aksesnya.

### D4 — Pencabutan oleh administrator bersifat final

Hanya itu yang mengubah status tersimpan. Pencabutan berlaku untuk pesanan itu apa pun yang terjadi pada uangnya kemudian, dan boleh juga diberikan pada baris yang sudah ditutup oleh pesanannya. Bila pelanggan membeli produk itu lagi, itu pesanan baru dengan barisnya sendiri.

Pencabutan bertahan selama barisnya ada. Job retensi menghapus baris yang dicabut sepuluh tahun kemudian secara bawaan, dan paling cepat setelah satu tahun. Sejak itu perintah backfill, atau pengiriman lama yang diputar ulang, bisa menambahkan baris baru untuk pesanan yang sama.

### D5 — Daftar menampilkan jawaban yang sama

`status` adalah apa yang dimiliki pelanggan sekarang, dan `revokedAt` adalah saat aksesnya berakhir. Setelah pengembalian dana penuh, itu waktu pembalikan yang terbaru; bila ada lebih dari satu alasan, yang paling awal yang dipakai. Baris yang pesanannya masih berutang tidak dimuat dalam daftar. Rilis sebelumnya menambahkan baris seperti itu saat uang muka dibayar, dan baris itu mulai berlaku ketika sisanya dibayar.

### D6 — Langsung berlaku untuk pesanan yang sudah ada

Tidak ada migrasi. Proses yang mencatat pembayaran terakhir sebuah pesanan dengan uang muka juga menentukan consumer mana yang mendengarnya, sehingga server diperbarui sebelum job atau bersamaan dengannya. [`docs/deployment.md`](../deployment.id.md) menjelaskan apa yang dijalankan bila job lebih dulu diperbarui, apa yang tertutup saat upgrade, dan cara menemukan pesanan dengan uang muka di antaranya.

## Yang ditimbang

1. **Ikuti uangnya.** Dipilih.
2. **Ikuti uangnya, dan tutup akses ke satu produk saat returnya diterima.**
3. **Biarkan seperti sekarang** dan jelaskan perilakunya di dokumentasi.

- **Kelebihan dan kekurangan:** opsi 1 mencakup setiap keadaan ketika buku besar pembayaran tidak memegang uang apa pun untuk pesanan itu, tanpa data baru. Opsi 2 juga mencakup satu produk yang diretur di antara beberapa, dan membutuhkan aturan untuk baris yang hanya sebagian unitnya kembali. Opsi 3 tidak memerlukan apa pun dan membiarkan kerugiannya di pihak toko. Tidak satu pun dari ketiganya melihat pengembalian dana yang hanya diketahui penyedia pembayaran (D3).
- **Keamanan:** opsi 1 dan 2 menutup celah otorisasi, karena pelanggan bisa menyimpan apa yang belum dibayarnya. Satu syarat di satu tempat membuatnya bisa diperiksa.
- **Cara aturan diterapkan** adalah pilihan tersendiri: dihitung pada setiap pembacaan (D1), atau membiarkan consumer peristiwa pembatalan dan pengembalian dana mengubah status tersimpan. Dengan peristiwa, akses baru tertutup setelah job berjalan, dan tetap terbuka bila job berhenti atau sebuah peristiwa terlewat. Baris yang sudah ada perlu diperbaiki, dan pengembalian dana penuh yang disusul pembayaran baru memerlukan jalan kembali.
- **Performa dan skalabilitas:** setiap baris memerlukan satu pencarian tambahan, yaitu pesanannya lewat kunci primer. Buku besar pembayaran hanya dibaca untuk pesanan yang masih berutang atau yang sebagian uangnya sudah dikembalikan. Diukur dengan 100.000 hak akses dalam satu toko: pemeriksaan sebelum unduhan butuh 0,3 ms (sebelum keputusan ini 0,2 ms), begitu juga satu halaman daftar milik pelanggan sendiri. Satu halaman daftar administrator butuh 0,5 sampai 0,7 detik (sebelumnya paling lama 0,1 detik), karena pesanan setiap baris dicari dulu sebelum baris-baris itu diurutkan. Indeks pada urutannya tidak mengubah hal itu, jadi tidak ada indeks baru. Tidak ada layar yang memakai daftar itu.
- **Perawatan dan jangka panjang:** tidak ada tabel, kolom, atau job baru. Cara baru untuk membayar atau mengembalikan dana tidak memerlukan apa pun di sini selama ia menulis ke buku besar pembayaran, seperti yang diminta ADR-0025.
- **Kompatibilitas:** bentuk API tetap. Untuk klien yang menyimpan jawabannya, ada dua hal baru: hak akses bisa menjadi `revoked` tanpa pencabutan, dan setelah pengembalian dana penuh ia bisa menjadi `active` lagi.
- **Operasional:** administrator tidak perlu lagi mengingat untuk mencabut setelah pembatalan, atau setelah pengembalian dana penuh yang tercatat di sini. Untuk upgrade, urutan pembaruannya penting (D6).
- **Aksesibilitas, SEO, dan UI/UX:** tidak terpengaruh. Belum ada layar yang menampilkan hak akses, dan unduhan yang ditolak tetap dijawab `403 ENTITLEMENT_REQUIRED`.

## Konsekuensi

- Pelanggan yang membuka berkas dengan uang muka kehilangan akses saat upgrade, sampai sisanya dibayar.
- Tautan yang diterbitkan sebelum akses berakhir berfungsi sampai kedaluwarsa, lima menit secara bawaan dan paling lama lima belas. Berkas yang sudah diunduh tidak terjangkau.
- Pembayaran yang masuk untuk pesanan yang dibatalkan atau kedaluwarsa tidak membuka apa pun. Pesanannya tetap tertutup (ADR-0067), dan seseorang memutuskan tentang uangnya.
- Bila sebuah pesanan dikembalikan penuh sebelum job sempat menambahkan barisnya, lalu dibayar penuh lagi, tidak ada peristiwa yang datang untuknya. `commerce:entitlements:backfill` menemukannya.
- Pesanan yang ongkos kirimnya ditahan toko dihitung dikembalikan sebagian, walaupun harga produknya sudah kembali. Aksesnya tetap ada sampai administrator mencabutnya.
- Job retensi menghapus pembayaran setelah sepuluh tahun secara bawaan, dan paling cepat setelah lima tahun. Sejak saat itu tidak ada lagi yang menunjukkan bahwa pesanan yang dananya dikembalikan sebagian pernah lunas, dan aksesnya berakhir.
- Buku besar mengurutkan catatannya menurut waktu mulai transaksinya. Bila pembayaran dan pembalikan satu pesanan berjalan bersamaan, urutannya bisa terbaca terbalik, dan pesanan yang dananya dikembalikan penuh bisa dihitung dikembalikan sebagian. Ini jarang terjadi, dan tempat memperbaikinya adalah buku besar itu.
- Salinan data yang bisa diminta pelanggan (ADR-0055) menampilkan status tersimpan pada barisnya. Status itu hanya menyatakan apakah administrator mencabutnya. Pesanan dalam salinan yang sama menyatakan selebihnya.
- Kepala berkas `sql/936` masih menjelaskan rancangan pertama. Migrasi yang sudah diterapkan tidak disunting.

## Catatan implementasi

- `CAP-267-01`: pelanggan bisa mengunduh apa yang sudah dibayarnya, dan hanya itu.
- `REQ-267-01`: uang muka tidak membuka apa pun, dan pembayaran terakhir membuka akses (`TST-267-01`: "a deposit opens nothing, the rest of the money does", dan pendaftaran consumer di `domain-event-runtime-consumer-registry.test.ts`).
- `REQ-267-02`: pengembalian dana penuh menutup akses dan yang sebagian tidak; setelah pengembalian penuh hanya harga penuh yang membukanya (`TST-267-02`: "a partial refund closes nothing, a full refund does, and then only the full price opens again", "an order paid twice stays open when one payment goes back, and closes with the other", dan "access to a purchased download ends when the whole price becomes store credit" di `commerce-returns.integration.test.ts`).
- `REQ-267-03`: pembatalan menutup akses, dan permintaan unduhan berikutnya ditolak (`TST-267-03`: "canceling the order closes, although no money went back" dan "an order that costs nothing opens without a payment, and canceling it closes"; lewat rute unduhannya sendiri, "the link is given until the order is canceled, then the answer is 403 without one" dan "the link is given until all the money goes back, then the answer is 403 without one" di `commerce-protected-media-download-route.integration.test.ts`).
- `REQ-267-04`: pencabutan oleh administrator bertahan apa pun yang terjadi pada uangnya (`TST-267-04`: "an administrator's revoke outlasts a refund and a new payment").
- `REQ-267-05`: baris yang ditambahkan rilis sebelumnya saat uang muka mengikuti aturan ini tanpa migrasi (`TST-267-05`: "access that an earlier release gave at the deposit waits for the rest of the money").
- `REQ-267-06`: daftar, saringan statusnya, dan backfill memberi jawaban yang sama dengan unduhan (`TST-267-06`: "the admin list filters and pages by the access an order gives now", dan kasus backfill "adds for an order that was partly refunded, not for one that has paid only its deposit").
- `REQ-267-07`: hanya dua berkas yang membuat kueri ke tabel itu (`TST-267-07`: `commerce-entitlement-domain.test.ts`).

Kasus basis data tanpa nama berkas ada di `commerce-entitlement-directory.integration.test.ts`. Kasus-kasus itu membayar, membalik, dan membatalkan lewat fungsi milik modulnya sendiri.
