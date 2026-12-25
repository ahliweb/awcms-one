🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0072-an-order-locks-every-limited-count-before-it-writes.md)

<!-- i18n-source-hash: sha256:85e9c221faaf5f1114ef098acfede8febb80d8851cb9fe07ed49b2eae5fa7390 -->

# ADR-0072 — Pesanan mengunci setiap hitungan yang terbatas sebelum menulis, selalu dalam urutan yang sama

- **Status:** Diusulkan
- **Tanggal:** 24 Desember 2026
- **Pengambil keputusan:** diusulkan dalam pull request pelaksananya untuk ditinjau ahliweb; D8 adalah keputusan ahliweb tanggal 25 Desember 2026.
- **Terkait:** issue [#740](https://github.com/ahliweb/awcms-one/issues/740); [ADR-0036](0036-bundles-are-component-stocked-products-sold-as-one-line.id.md) D6 (aturannya untuk bundle pada mode `counter` menjadi aturan setiap pesanan); [ADR-0038](0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.id.md) (ledger inventori, yang tetap menjaga stok pada mode `ledger`); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.id.md) D4 (kunci pada baris pesanan); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.id.md) (retur).

## Konteks

Sebuah pesanan mengambil dari paling banyak tiga jenis hitungan yang terbatas: stok produk atau varian, kuota flash sale, dan kuota voucher.

Keranjang membaca hitungan itu tanpa menguncinya. Pesanan lalu mengubahnya satu per satu menurut urutan baris keranjang, setelah baris pertamanya sendiri tertulis. Dua hal yang bertemu pada saat yang sama bisa berangkat dari hitungan yang sama. Pemeriksaan milik basis data (`stock >= 0`) hanya bisa menjawab dengan galat, jadi pembeli yang datang kedua membaca tentang masalah di server, bukan tentang produk yang habis. Dua pesanan dengan produk yang sama dalam urutan berbeda saling menunggu sampai PostgreSQL mengakhiri salah satunya.

Mengembalikan hitungan punya kelemahan yang sama. Pembatalan membaca status pesanan tanpa menguncinya, jadi dua perubahan atas satu pesanan bisa sama-sama mengembalikan unitnya.

## Keputusan

### D1 — Kunci, periksa sekali lagi, baru tulis

Pesanan baru dan penjualan di kasir lebih dulu menghitung keranjang seperti sebelumnya. Bila keranjangnya bisa dipesan, setiap hitungan yang diambilnya dikunci dan dibandingkan dengan yang dibutuhkan pesanan. Bila salah satunya tidak lagi cukup, jawabannya adalah jawaban yang sudah ada untuk keranjang yang berubah (`409 CART_CHANGED` dengan quote baru), dan belum ada apa pun yang tertulis.

Yang dibandingkan hanya hitungannya. Harga, waktu, dan pengiriman tetap seperti yang dibaca saat keranjang dihitung.

### D2 — Satu urutan kunci untuk semua

1. pesanannya, bila sudah ada, dan untuk booking baris milik Booking;
2. produk, lalu varian, lalu produk dalam flash sale, masing-masing menurut id menaik;
3. voucher;
4. pelanggan yang baru, lalu rekeningnya: poin, kartu hadiah, kredit toko.

Pesanan baru, penjualan di kasir, pembatalan, kedaluwarsa, dan retur semuanya mengikuti urutan itu. Retur mengunci unit yang kembali ke rak sebelum merencanakan pengembalian dananya, karena rencana itu mengunci kartu hadiah. Impor katalog juga mengunci produk lama yang diubahnya menurut id menaik (ADR-0027).

Kuncinya `FOR NO KEY UPDATE`: baris lain masih boleh merujuk produk yang terkunci, jadi baris pesanan baru di tempat lain tidak menunggu.

Pada mode `ledger`, stok tidak ikut dikunci di sini. Ledger inventori mengunci dan memeriksa saldonya sendiri saat penjualan diposting, dan penolakan di sana membatalkan seluruh pesanan (ADR-0038). Flash sale dan voucher dikunci pada kedua mode. Pesanan booking hanya mengunci flash sale yang menjadi asal harganya (D8): kapasitasnya milik Booking, dan ia tidak membawa voucher.

### D3 — Baris yang berbagi hitungan dihitung bersama

Satu keranjang bisa mengambil dari satu hitungan lebih dari sekali: produk yang sama pada dua baris, atau sebuah produk sendirian dan juga di dalam bundle. Kini setiap baris melihat apa yang diambil baris sebelumnya, di keranjang maupun di pesanan. Untuk flash sale, jumlah yang ditampilkan sebagai tersedia adalah yang lebih kecil dari sisa kuota dan stok.

### D4 — Kode voucher punya satu bentuk

Spasi di ujung kode dibuang dan kodenya ditulis dengan huruf besar di mana pun voucher dicari, disimpan pada pesanan, atau dihitung. Pesanan menyimpan kodenya hanya bila voucher itu berlaku, jadi kode pada pesanan berarti satu pemakaian sudah dihitung. Membatalkan pesanan seperti itu mengembalikan pemakaiannya.

### D5 — Perubahan status mengunci pesanannya lebih dulu

Yang kedua dari dua perubahan melihat status yang ditinggalkan yang pertama. Sebuah pesanan dibatalkan satu kali atau kedaluwarsa satu kali, dan unitnya kembali satu kali. Kedaluwarsa yang datang kedua tidak melakukan apa-apa, dan pemanggilnya diberi tahu.

Pembatalan setelah retur hanya mengembalikan unit yang belum ditangani retur mana pun. Unit yang diretur sudah dikembalikan ke rak oleh returnya, atau disisihkan karena rusak atau untuk diperiksa. Pajak dan laporan penjualan sejak dulu menghitungnya begitu.

### D6 — Job kedaluwarsa memberi setiap pesanan transaksinya sendiri

Job mendaftar yang sudah jatuh tempo, lalu mengambil pesanannya satu per satu. Pesanan yang sedang dikerjakan pihak lain dibiarkan kepada mereka. Bila ledger inventori menolak salah satunya, atau salah satunya berakhir dengan galat, pesanan itu tetap seperti semula untuk putaran berikutnya dan job berlanjut. Putaran itu lalu berakhir sebagai gagal, dan log menyebut pesanannya. Hanya basis data yang tidak menerima pekerjaan yang langsung mengakhiri putarannya. Putaran yang kehabisan waktu berhenti sebelum pesanan berikutnya dan menyerahkan sisanya kepada putaran berikutnya. Dulu job memegang kunci atas produk dari semua pesanan yang terdaftar sampai yang terakhir selesai.

Satu putaran membuat paling banyak 500 pesanan sebuah toko kedaluwarsa, mulai dari yang terlama. Pesanan yang tidak bisa kedaluwarsa dicoba sekali di setiap putaran dan tidak masuk hitungan 500 itu, sehingga putarannya berlanjut ke pesanan sesudahnya. Bila ikut dihitung, 500 pesanan semacam itu akan menghalangi semua pesanan sesudahnya.

### D7 — Suntingan menulis stok hanya bila menyebutnya

Basis data mempertahankan hitungan yang dimilikinya bila suntingan produk atau varian tidak menyebut stok. Formulir produk mengirim stok hanya bila seseorang mengubah angkanya, jadi menyimpan halaman yang dibuka lebih awal tidak menghapus penjualan sejak saat itu.

### D8 — Booking mendapat harga flash sale untuk semua malamnya, atau tidak sama sekali

Kuota flash sale membatasi harga sebuah booking, bukan booking itu sendiri. Selama sisa kuotanya mencukupi setiap malam, booking itu mendapat harga flash sale dan mengambil malamnya dari kuota. Bila tidak cukup, seluruh booking memakai harga biasa dan tidak mengambil apa pun. Harga tidak pernah dibagi antarmalam. Satu slot waktu dihitung satu.

Harga booking dihitung lebih dulu, lalu tempatnya ditahan di Booking, dan baru setelah itu flash sale dikunci. Itulah urutan yang dipakai pembatalan dan perubahan tanggal atas baris yang sama. Bila orang lain mengambil kuotanya selagi tempat ditahan, penahanan itu dibatalkan dan harganya dihitung sekali lagi. Bila harganya hilang untuk kedua kali, jawabannya `409 CART_CHANGED`.

Malam tambahan setelah perubahan tanggal dihitung dengan cara yang sama, tersendiri.

## Alternatif

- **Kurangi hanya bila sisanya cukup** (`UPDATE … WHERE stock >= n`) dan lihat jumlah baris yang berubah. Itu mencegah hitungan turun di bawah nol, tetapi barisnya tetap dikunci menurut urutan keranjang, dan saat itu pesanannya sudah setengah tertulis.
- **Hitung ulang seluruh keranjang di bawah kunci**, seperti yang dilakukan ADR-0036 untuk bundle. Penghitungan itu membaca jauh lebih banyak daripada hitungannya, dan selama itu semua yang lain menunggu produk tersebut.
- **Coba lagi setelah deadlock.** Itu menyembunyikan masalahnya dan membuat saat yang ramai makin lambat.
- **Transaksi `SERIALIZABLE`.** Setiap pemanggil harus mengulang pekerjaannya setelah konflik, di setiap jalur yang menyentuh pesanan.
- **Tolak booking begitu kuotanya habis.** Kamar yang masih bebas akan tetap kosong padahal tamunya boleh mengambilnya dengan harga biasa.

## Konsekuensi

- **Satu sampai tiga perintah lebih banyak per pesanan.** 35 alih-alih 34 untuk tiga produk, 41 alih-alih 38 dengan flash sale dan voucher. Selisih waktunya lebih kecil daripada variasinya (24 Desember 2026, kode lama dan baru bergantian, PostgreSQL 18.7 di server yang sibuk: median 456 ms dibanding 410 ms, dan 491 ms dibanding 700 ms).
- **Pembeli yang bertemu tidak lagi gagal.** Delapan orang pada saat yang sama, masing-masing dengan tiga dari lima produk yang sama: kode lama mengakhiri 42 dari 96 pesanan dengan deadlock, kode baru tidak satu pun. Kedelapannya selesai dalam 4,3 detik alih-alih 6,8 detik.
- **Job kedaluwarsa lebih lama, tetapi tidak menghalangi.** 150 pesanan yang jatuh tempo butuh 95 detik alih-alih 35 detik. Pembeli yang memesan pada saat itu dulu menunggu sampai 28 detik, sekarang paling lama 4 detik.
- **Voucher atau produk yang ada di banyak keranjang sekaligus adalah antrean.** Setiap pesanan menunggu yang sebelumnya selesai. Dulu juga begitu, hanya belakangan di dalam pesanannya.
- **`voucherCode` pada pesanan bernilai `null` bila voucher tidak berlaku.** Pesanan dari sebelumnya tetap menyimpan kode yang dimilikinya. Keranjang menampilkan kode voucher dengan huruf besar.
- **Angka stok yang diketik seseorang tetap menggantikan hitungannya,** juga bila ada unit yang terjual sejak halamannya dibuka. Formulir tidak bisa tahu berapa yang dimaksud. Langkah berikutnya bisa mengirim angka awalnya dan menolak bila tidak cocok.
- **Voucher yang berakhir di antara keranjang dan pesanan** tetap menghasilkan pesanan tanpa potongan, karena permintaannya tidak menyebut total yang dilihat pembeli.
- **Dua penantian masih bisa berakhir dengan deadlock, seperti sebelumnya.** Pada mode `ledger`, pesanan mengambil rekening sebelum ledger, sedangkan pembatalan sebaliknya. Pengembalian dana yang mengembalikan poin pada pesanan yang dibayar dengan kartu hadiah mengambil kartu itu sebelum poinnya, sedangkan penjualan mengambil poin lebih dulu. Keduanya membutuhkan pelanggan yang sama di dua tempat pada saat yang sama. PostgreSQL lalu mengakhiri salah satunya. Tidak ada yang terhitung dua kali, dan permintaannya bisa dikirim lagi.
- **Sebuah booking bisa lebih mahal daripada yang ditampilkan halamannya.** Permintaannya tidak menyebut harga, jadi server tidak bisa tahu apa yang dilihat pembeli. Storefront membandingkan total penahanan dengan total yang tadi ditampilkannya dan menyebut keduanya sebelum pembeli membayar. Penahanan yang tidak dibayar berakhir sendiri.

## Catatan implementasi: issue #740

- `CAP-740-01`: siapa pun yang datang kedua pada hitungan yang terbatas diberi tahu, dan sebuah hitungan tidak pernah diambil atau dikembalikan dua kali.
- `REQ-740-01`: dua pesanan, atau dua penjualan di kasir, untuk unit terakhir berakhir dengan satu pesanan dan satu keranjang yang berubah (`TST-740-01`: `commerce-order-counts.integration.test.ts`, "stock"; `commerce-order-counts-domain.test.ts`).
- `REQ-740-02`: pesanan, pembatalan, dan retur yang berbagi produk selesai dalam urutan baris apa pun (`TST-740-02`: `commerce-order-counts.integration.test.ts`, "stock" dan "giving counts back").
- `REQ-740-03`: baris dalam satu keranjang yang berbagi hitungan dihitung bersama (`TST-740-03`: `commerce-orders-domain.test.ts`, "one count, several lines").
- `REQ-740-04`: kuota flash sale dan voucher dihitung di bawah kunci yang sama, bagaimana pun kodenya diketik (`TST-740-04`: `commerce-order-counts.integration.test.ts`, "quotas").
- `REQ-740-05`: sebuah pesanan dibatalkan atau kedaluwarsa satu kali, dan mengembalikan hitungannya satu kali, setelah retur hanya sisanya (`TST-740-05`: `commerce-order-counts.integration.test.ts`, "giving counts back").
- `REQ-740-06`: job kedaluwarsa memegang hitungan dari satu pesanan pada satu waktu (`TST-740-06`: `commerce-order-counts.integration.test.ts`, "the expiry job finishes one order before it takes the products of the next").
- `REQ-740-07`: penjualan, retur, dan pelanggan yang baru bagi keduanya selesai bila mereka bertemu (`TST-740-07`: `commerce-order-counts.integration.test.ts`, "what else an order touches").
- `REQ-740-08`: menyimpan produk mempertahankan unit yang terjual sejak halamannya dibuka (`TST-740-08`: `commerce-row-edit.test.ts`, `commerce-order-counts.integration.test.ts`, `admin-commerce-product-stock.e2e.ts`).
- `REQ-740-09`: pesanan yang tidak bisa kedaluwarsa tidak merugikan pesanan sesudahnya, dan putarannya tidak berakhir sebagai sukses (`TST-740-09`: `commerce-order-counts.integration.test.ts`, "an order that cannot expire"; `commerce-inventory-adapter.integration.test.ts` untuk penolakan ledger inventori).
- `REQ-740-10`: tidak ada yang melaporkan pesanan sebagai kedaluwarsa padahal ia tetap terbuka (`TST-740-10`: `commerce-payment-unknown-outcomes.integration.test.ts`, "K4").
- `REQ-740-11`: booking mendapat harga flash sale hanya selama kuotanya mencukupi seluruhnya, juga bila dua booking bertemu, dan pembeli diberi tahu bila harganya berubah (`TST-740-11`: `commerce-orders-domain.test.ts`; `commerce-booking-hold-to-order.integration.test.ts`, "a flash sale"; `commerce-booking-reschedule.integration.test.ts` dan `commerce-booking-storefront-reads.integration.test.ts`, "flash price"; `booking.e2e.ts`, "a price that moved between the summary and the hold").
