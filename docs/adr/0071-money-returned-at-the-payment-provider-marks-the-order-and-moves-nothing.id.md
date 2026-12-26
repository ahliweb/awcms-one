🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md)

<!-- i18n-source-hash: sha256:08e93989fca9a8d000b0032bd579f9c4983d331f65e8cb9bcb374874424d4ba2 -->

# ADR-0071 — Uang yang dikembalikan di penyedia pembayaran menandai pesanan untuk ditinjau dan tidak menggerakkan apa pun

- **Status:** Diterima
- **Tanggal:** 23 Desember 2026, diperluas pada 24 Desember 2026 (D7 dan D8)
- **Pengambil keputusan:** ahliweb, pemilik. Dipilih pada 23 Desember 2026 lewat dialog pilihan baku: "Tandai untuk ditinjau (Disarankan)". Menurut uraian opsinya, pesanan muncul sebagai perlu perhatian di layar admin, lalu staf memutuskan membatalkan pesanan atau mencatat pengembaliannya, dan catatan uang tidak berubah sendiri. Dua opsi lain adalah membukukan pengembaliannya otomatis dan membiarkan keadaan seperti semula. Pada 24 Desember 2026 pemilik menambahkan "Chargeback dan pembatalan (Disarankan)": pesanan juga ditandai bila bank menarik uangnya karena pembeli menyengketakan pembayarannya (D7), dan bila pembayaran dibatalkan di Midtrans sesudah tercatat lunas di sini (D8). Catatan uang tetap tidak berubah sendiri. Opsi lain pada hari itu adalah chargeback saja dan pengembalian dana saja.
- **Terkait:** issue [#712](https://github.com/ahliweb/awcms-one/issues/712); issue [#113](https://github.com/ahliweb/awcms-one/issues/113) dan [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.id.md) (webhook-nya, dan aturan bahwa pengembalian dana yang dilaporkan tidak pernah mengubah pesanan); [ADR-0025](0025-payments-are-an-allocation-ledger-separate-from-order-status.id.md) (buku besar pembayaran); [ADR-0033](0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.id.md) (retur dan pengembalian dana); [ADR-0055](0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.id.md) (data milik pembeli sendiri); [ADR-0069](0069-access-to-a-purchased-download-follows-the-orders-money.id.md) (akses ke unduhan yang dibeli)

## Konteks

Sebuah pembayaran bisa dikembalikan tanpa sistem ini, misalnya di dasbor penyedia sendiri. Penyedia lalu memberi tahu webhook.

Issue #113 memutuskan bahwa laporan semacam itu tidak pernah mengubah pesanan: alasan pengembaliannya tidak diketahui di sini, dan stok, poin, serta komisi tidak seharusnya bergerak karena pesan yang belum dibaca siapa pun. Keputusan itu mengandalkan laporannya tercatat, sehingga pemilik toko bisa membacanya dan bertindak.

Laporannya tidak tercatat. Webhook mengenali pemberitahuan yang diulang dari pesanan dan kode statusnya, dan Midtrans mengirim kode `200` untuk pembayaran maupun untuk pengembaliannya. Karena itu pemberitahuan pengembalian dana tampak seperti pemberitahuan pembayaran yang datang lagi, lalu dibuang: tidak ada peristiwa pembayaran, tidak ada perubahan pada sesi pembayaran, tidak ada pesan. Pesanannya tetap `paid`, dan staf hanya bisa mengetahui pengembalian itu dari penyedia, atau dengan menekan "Cek status" pada pesanan itu.

## Keputusan

### D1 — Laporan membuka tanda dan tidak menggerakkan apa pun

Tanda itu satu baris tersendiri (`awcms_commerce_money_back_notices`): pembayaran yang mana, apa yang dilaporkan penyedia (dikembalikan seluruhnya atau sebagian, chargeback, pembatalan), jumlahnya, kapan dilaporkan, dan apakah webhook atau cek status yang memberi tahu. Status pesanan, pembayarannya, stok, poin, komisi, dan unduhan tetap seperti semula.

### D2 — Hanya kabar baru yang membuka tanda

Satu pengembalian dana dilaporkan beberapa kali. Penyedia mengulang pemberitahuan yang tidak dijawab, mengirim pemberitahuan kedua saat bank mengonfirmasi, dan menjawab hal yang sama setiap kali ditanya. Karena itu sebuah laporan dibandingkan dengan:

- **tanda yang sudah tercatat untuk pembayaran yang sama.** Penyedia menyebut total yang sudah kembali sejauh ini. Total yang tidak lebih besar daripada yang sudah diketahui berarti pengembalian yang sama, atau pemberitahuan lama yang terlambat. Total yang lebih besar berarti pengembalian lain dan membuka tanda lain.
- **yang dikembalikan sistem ini lewat pembayaran itu.** Yaitu setiap pembalikan yang sudah dibukukan, dan pengembalian yang masih diproses penyedia. Pengembalian yang diperintahkan dari sini tidak membuka tanda. Kredit toko tidak dihitung: ia mengeluarkan pembayaran dari pembukuan di sini, tetapi tidak ada uang yang bergerak di penyedia.

Laporan tanpa jumlah membuka tanda satu kali. Bila laporan berikutnya menyebut jumlahnya, tanda yang masih terbuka dilengkapi.

Bagian yang lebih besar daripada pembayarannya bertentangan dengan dirinya sendiri, jadi jumlahnya dianggap tidak diketahui. Kode status sebuah pemberitahuan bukan syarat untuk membuka tanda: contoh pemberitahuan pengembalian dana dari Midtrans memakai `200`, tetapi dokumentasinya tidak menyatakan aturan, dan tanda yang tidak muncul lebih merugikan daripada satu tanda yang berlebih.

Pemberitahuan saja membuka paling banyak 20 tanda sekaligus pada satu pembayaran, dengan chargeback dihitung terpisah dari pengembalian dana dan pembatalan. Penyedia tidak menandatangani jenis maupun jumlah yang kembali. Orang yang tahu alamat pemberitahuannya dan memegang satu pemberitahuan asli karena itu bisa membuka satu tanda untuk setiap jumlah, dan seseorang harus menutupnya satu per satu. Jawaban cek status tidak dibatasi.

### D3 — Pemberitahuan tentang uang yang kembali punya kunci peristiwa sendiri

Kuncinya juga memuat jenis, total, dan apakah bank sudah mengonfirmasi. Semua pemberitahuan lain tetap memakai kunci lamanya, sehingga pemberitahuan yang diulang sesudah upgrade tetap dikenali. Pembatalan punya kunci semacam itu bila menyangkut pembayaran yang tercatat, dan bila percobaan yang berakhir sebelumnya sudah memakai kunci biasanya (D8).

Dalam contoh Midtrans, percobaan yang berakhir berkode 202 dan yang masih terbuka berkode 201. Namun satu contoh, yaitu pembayaran DANA atau ShopeePay yang masih terbuka, berkode 200, kode milik pembayaran yang berhasil. Karena itu pemberitahuan tentang percobaan yang belum dibayar tetapi berkode 200 dihitung dengan kode 201 atau 202. Kalau tidak, pemberitahuan itu menghabiskan kunci milik pembayaran, dan pembayarannya dibuang sebagai ulangan.

Pemberitahuan tentang pengembalian dana atau chargeback tidak mengubah sesi pembayaran yang di sini belum tercatat lunas. Ia membuka tandanya, dan job terjadwal tetap menanyakan kepada penyedia pembayaran yang masih terbuka.

### D4 — Seseorang menutup tandanya dan menyebutkan alasannya

Menutup memerlukan alasan 1 sampai 500 karakter dan izin `commerce.orders.update`, yang juga mencakup pembatalan pesanan. Itu terjadi satu kali: tanda yang sudah ditutup tidak bisa diubah, dibuka, atau ditutup lagi, dan basis data juga menolaknya.

Menutup berarti seseorang sudah melihatnya. Ia tidak membatalkan, mengembalikan, atau membukukan apa pun, dan tidak menanyakan apakah pengembaliannya sudah dicatat, karena ada alasan yang sah untuk tidak mencatatnya. Layarnya menampilkan jumlah yang dilaporkan penyedia di samping jumlah yang tercatat di sini. Untuk chargeback hanya yang pertama, karena tidak ada pengembalian dana yang menutupnya (D7).

### D5 — Staf melihatnya di tempat mereka biasa bekerja

- Dasbor menghitung pesanan yang punya tanda terbuka di bawah "Perlu perhatian" dan menautkannya.
- Daftar pesanan punya saringan untuk pesanan itu beserta jumlahnya, dan menandai masing-masing di setiap tampilan.
- Pesanannya sendiri memuat tandanya, yang terbuka lebih dulu, dengan tombol untuk menutupnya.

Tidak ada e-mail dan tidak ada pesan push.

### D6 — Tanda yang terbuka tidak pernah kedaluwarsa

Job retensi menghapus tanda yang sudah ditutup setelah sepuluh tahun secara bawaan, sama seperti pemberitahuan pembayaran asalnya, dan tidak pernah menghapus yang terbuka. Ekspor data milik pembeli sendiri memuat tanda pada pesanannya beserta alasannya. Alasan berupa teks bebas dari penyedia tidak disimpan, karena bisa menyebut nama pembeli.

### D7 — Chargeback membuka tandanya sendiri

Penyedia juga melaporkan chargeback, yaitu ketika bank menarik uangnya kembali karena pembeli membantah pembayarannya. Chargeback juga membuka tanda. Bank menarik uang itu di luar pengembalian dana yang dibuat toko, jadi baik pengembalian yang tercatat di sini maupun tanda sebuah pengembalian tidak mencakup chargeback. Opsi 23 Desember hanya menyebut pengembalian dana; pemilik menambahkan chargeback pada 24 Desember.

### D8 — Pembayaran yang dibatalkan sesudah tercatat juga membuka tanda

Midtrans bisa mengakhiri pembayaran yang sudah dilaporkannya lunas. Ia mengirim `cancel` bila pembayaran kartu ditarik kembali sebelum settlement, dan dalam kasus yang jarang `deny` untuk beberapa transfer bank dan Indomaret, beberapa menit sesudah settlement. Dua kata yang sama mengakhiri percobaan yang tidak dibayar siapa pun. Satu halaman pembayaran menerima beberapa percobaan di bawah satu rujukan, dan kartu yang ditolak sebelum kartu lain membayar adalah penjualan biasa.

Karena itu sebuah pembatalan hanya membuka tanda bila menyangkut pembayaran yang tercatat:

- **Pembayarannya tercatat di sini.** Sesinya berstatus `paid`, atau `refunded` sesudah laporan sebelumnya.
- **Transaksi yang dibatalkan adalah yang membayar.** Midtrans memberi setiap transaksi sebuah nomor, `transaction_id`. Nomor pembayaran yang tercatat dibaca dari jawaban terakhir yang disimpan sesinya. Nomor yang tidak ada di salah satu pihak dianggap sama, karena tanda yang tidak muncul lebih merugikan daripada satu tanda yang berlebih.

Setiap pembatalan lain mengakhiri sebuah percobaan, seperti sebelumnya.

Tandanya menyebut jumlah pembayarannya. Ia dibandingkan dengan tanda sebelumnya dan dengan pengembalian yang tercatat di sini seperti pengembalian seluruh pembayaran (D2). Sesi pembayarannya menjadi `refunded`, dan tidak ada hal lain yang berubah.

Kedua pemberitahuan bisa tiba dalam urutan mana pun. Bila pembatalannya tiba lebih dulu, pembayarannya tetap dicatat ketika pemberitahuannya sendiri tiba, lalu ditandai. Di sini hanya dua nomor yang diketahui dan sama yang dihitung, karena tanpa itu percobaan yang ditolak sebelum percobaan yang berhasil akan tampak sama. Pesanan yang sudah kedaluwarsa karena pembatalan yang tiba lebih dulu tetap kedaluwarsa. Dua pemberitahuan yang tiba pada saat yang sama diproses bergantian, karena webhook mengunci sesi pembayarannya ketika membacanya.

Setiap percobaan yang berakhir pada satu halaman pembayaran punya kunci biasa yang sama. Karena itu, sesudah percobaan yang ditolak, pembatalan yang tiba lebih dulu tampak seperti ulangan. Ia lalu tidak mengubah apa pun, tetapi disimpan dengan kunci yang memuat nomor transaksinya. Ketika pembayarannya tiba, nomornya dibandingkan dengan pemberitahuan yang tercatat maupun dengan jawaban terakhir yang disimpan sesinya.

## Yang dipertimbangkan

1. **Tandai pesanannya, dan biarkan seseorang memutuskan (D1).** Disarankan.
2. **Bukukan pengembaliannya otomatis.**
3. **Biarkan seperti semula.**

- **Kelebihan dan kekurangan:** opsi 1 meminta satu keputusan orang untuk setiap pengembalian. Opsi 2 tidak meminta apa pun, tetapi pengembalian sebagian tidak menyebut barang mana yang kembali, dan laporan yang keliru mengubah catatan uang sebelum dibaca siapa pun. Opsi 3 membiarkan pengembalian itu tidak terlihat.
- **Keamanan:** Midtrans menandatangani pesanan, kode status, dan jumlah pembayaran semula, tetapi tidak menandatangani status transaksi, nomor transaksi, maupun jumlah yang dikembalikan. Laporan yang kata-katanya tidak dicakup tanda tangan boleh meminta seseorang melihat, tetapi tidak seharusnya membukukan uang.
- **Performa dan skalabilitas:** satu pemberitahuan pengembalian dana memerlukan beberapa pembacaan dan penulisan pendek pada satu pesanan, di bawah kunci pesanan yang memang sudah diambil jalur pembayaran. Pemberitahuan lain bekerja seperti sebelumnya, kecuali bahwa sesi pembayarannya dikunci ketika dibaca, dan bahwa sebuah pembayaran dibandingkan dengan pemberitahuan sebelumnya pada pesanannya. Daftar pesanan menghitung tanda terbuka dari pesanan yang ditampilkannya.
- **Pemeliharaan dan jangka panjang:** aturannya satu fungsi murni yang dipakai webhook dan cek status. Tandanya bisa saja berupa penanda di pesanan, tetapi penanda tidak mengenal jumlah, pengembalian kedua, maupun siapa yang menutupnya. Peristiwa pembayaran tidak bisa memuatnya: isinya satu baris per pemberitahuan, dan barisnya tidak bisa diubah. Nomor pembayaran yang tercatat (D8) tidak punya kolom sendiri: jawaban yang disimpan sesinya sudah memuatnya, juga untuk pembayaran yang tercatat sebelum upgrade.
- **Kompatibilitas:** satu tabel baru, satu rute baru, satu bidang baru pada pesanan dan satu pada daftar pesanan. Dua pembacaan lama berubah, dan keduanya kini membuat sesi pembayarannya menjadi `refunded`: chargeback yang dilaporkan, yang dulu dibaca sebagai pembayaran yang masih terbuka, dan pembatalan pembayaran yang tercatat, yang dulu ditolak sebagai langkah mundur dan hanya ada di peristiwa pembayaran dan log audit.
- **Operasional:** tidak ada pengaturan baru dan tidak ada job baru.
- **Aksesibilitas dan UI/UX:** tandanya menyebutkan dengan kata apa yang terjadi, di daftar maupun di pesanannya, dan tidak pernah hanya dengan warna. **SEO:** tidak terpengaruh.

## Konsekuensi

- **Laporan dari sebelum upgrade tidak membuka tanda dengan sendirinya.** Pemberitahuan pengembalian dana dibuang, dan pembatalan pembayaran yang tercatat hanya ada di peristiwa pembayaran dan log audit. "Cek status" pada pesanan bertanya kepada penyedia tentang pembayaran terbarunya dan membuka tandanya. Bandingkan daftar pengembalian dana, chargeback, dan pembayaran yang dibatalkan dari penyedia dengan pesanannya satu kali sesudah upgrade. Pesanan yang dibayar bertahap juga punya pembayaran yang lebih lama, dan yang itu harus dicari di penyedia.
- **Pemberitahuan tentang pembayaran DANA atau ShopeePay yang masih terbuka, yang tercatat sebelum upgrade, tetap memegang kunci pembayaran itu (D3).** Pemberitahuan pembayarannya sendiri lalu sekali lagi dibuang sebagai ulangan, dan job terjadwal mencatat pembayarannya ketika bertanya kepada penyedia.
- **Tidak ada yang menanyakan pembayaran yang sudah tercatat secara terjadwal.** `commerce:payments:reconcile` hanya bertanya tentang sesi pembayaran yang masih terbuka. Bila pemberitahuan tentang uang yang kembali tidak pernah tiba, "Cek status" adalah cara mengetahuinya.
- **Tanda yang datang bersama pemberitahuan adalah klaim sampai penyedia memastikannya.** Bila penyedia tidak mengenalnya, ada orang lain yang tahu alamat pemberitahuannya, dan alamat itu harus diganti. Langkahnya ada di [`docs/cms.md`](../cms.id.md). Pemberitahuan semacam itu juga membuat sesi pembayaran pesanan yang lunas menjadi `refunded`, dan tidak ada yang mengembalikannya. Staf melihat status itu, dan tidak ada hal lain yang bergantung padanya.
- **Bila pemberitahuan pembayarannya sendiri hilang, tandanya berada pada pesanan yang belum lunas.** Staf mencatat pembayarannya lebih dulu, atau membatalkan pesanannya.
- **Pembalikan yang dibukukan di sini untuk uang yang dikirim lewat jalan lain menyembunyikan pengembalian yang sama besar di penyedia,** karena keduanya tidak bisa dibedakan. Dengan cara yang sama, laporan tanpa jumlah dianggap sudah diketahui begitu ada pengembalian lewat pembayaran itu yang tercatat di sini.
- **Selama pengembalian yang diperintahkan dari sini masih berjalan, pemberitahuan tentang pembayaran yang sama dihitung sebagai milik sistem ini.** Bila panggilan itu kemudian gagal, konfirmasi dari bank atau cek status membuka tandanya.
- **Pengembalian sebagian kedua yang tidak menyebut jumlah tidak terlihat** bila yang pertama sudah tercatat. Laporan berikutnya yang menyebut totalnya membuka tandanya. Hal yang sama berlaku untuk chargeback sebagian, dan Midtrans tidak mendokumentasikan bidang apa yang dibawanya.
- **Midtrans tidak menuliskan bahwa setiap percobaan pada satu halaman pembayaran punya nomor sendiri,** hanya bahwa `transaction_id` milik transaksi yang bersangkutan. Bila dua percobaan memakai nomor yang sama, percobaan yang ditolak akan membuka satu tanda yang berlebih, dan seseorang akan menutupnya. Midtrans juga tidak menyebut percobaan mana yang digambarkan sebuah cek status.
- **Pembayaran yang dimasukkan dengan tangan tidak punya rujukan penyedia,** sehingga pengembalian yang dicatat padanya tidak dihitung sebagai tercatat di sini. Tandanya lalu menampilkan jumlah yang lebih kecil daripada yang dibukukan, dan seseorang harus membandingkannya.
- **Unduhan yang dibeli tetap terbuka sampai staf bertindak.** Akses mengikuti pesanan dan uangnya yang tercatat (ADR-0069), dan sebuah tanda tidak mengubah keduanya.
- Untuk mencatat pengembaliannya, staf mencatat retur dan menyelesaikan pengembalian dananya di luar sistem, atau mencatat pembalikan pada pembayarannya. Keduanya sudah ada, dan keduanya tidak memanggil penyedia. Pembayaran yang dibatalkan dicatat sebagai pembalikan.

## Catatan implementasi: issue #712

- `CAP-712-01`: staf mengetahui uang yang dikembalikan di penyedia pembayaran dan memutuskan apa yang dilakukan dengan pesanannya.
- `REQ-712-01`: pemberitahuan pengembalian dana tercatat dan tidak dianggap ulangan pemberitahuan pembayaran (`TST-712-01`: `commerce-money-back-webhook-key.test.ts`).
- `REQ-712-02`: setiap pengembalian membuka satu tanda, berapa kali dan dalam urutan apa pun dilaporkan, dan pengembalian yang dibukukan di sini tidak membuka tanda (`TST-712-02`: `commerce-money-back-notice.test.ts`, `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-03`: sebuah laporan tidak mengubah pesanan, pembayaran, poin, maupun komisi (`TST-712-03`: `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-04`: tanda ditutup satu kali, dengan alasan, oleh staf tenant yang sama yang boleh mengubah pesanan (`TST-712-04`: `commerce-money-back-routes.integration.test.ts`).
- `REQ-712-05`: tanda yang terbuka tidak pernah dihapus, dan yang tertutup tidak pernah berubah (`TST-712-05`: `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-06`: staf menemukan tandanya di dasbor, di daftar pesanan, dan pada pesanannya, lalu menutupnya dengan papan ketik, dalam bahasa Inggris dan Indonesia, juga di ponsel (`TST-712-06`: `admin-commerce-money-back.e2e.ts`).
- `REQ-712-07`: pembayaran yang dibatalkan atau ditolak penyedia sesudah tercatat membuka satu tanda, dalam urutan mana pun kedua pemberitahuan tiba, dan akhir dari percobaan lain tidak membuka tanda (`TST-712-07`: `commerce-money-back-notice.test.ts`, `commerce-money-back-webhook-key.test.ts`, `commerce-money-back-notices.integration.test.ts`).
- `REQ-712-08`: pembatalan yang tiba sebelum pembayarannya tidak hilang bila percobaan sebelumnya pada halaman pembayaran yang sama ditolak (`TST-712-08`: `commerce-money-back-notices.integration.test.ts`).
