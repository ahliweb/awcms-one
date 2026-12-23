🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0065-the-commerce-whatsapp-legacy-path-is-removed-in-v0-24-0-and-its-tables-are-dropped-only-when-empty.md)

<!-- i18n-source-hash: sha256:e6fd3c9a29e16ff39d3591b662e09c16698194ac7f5659f2a9cec052cd65044c -->

# ADR-0065 — Jalur legacy WhatsApp commerce dihapus di v0.24.0, dan kedua tabelnya dihapus oleh migrasi yang menolak berjalan kecuali keduanya kosong

- **Status:** Diterima
- **Tanggal:** 22 Desember 2026
- **Pengambil keputusan:** ahliweb. Pemilik membuat empat pilihan lewat dialog pilihan baku pada 22 Desember 2026, semuanya tercatat di issue #394: penghapusan dikerjakan sekarang untuk v0.24.0 (D1), kedua tabel dan kolom mode dihapus di v0.24.0 (D6), deployment yang tidak pernah memakai jalur itu boleh menunjukkan hal tersebut sebagai pengganti `mode: upstream` (D8), dan celah Meta dicatat, tidak ditutup (D9). D2 sampai D5, D7 dan D10 adalah desain yang mengikuti pilihan itu, begitu pula langkah 3 di D6.
- **Terkait:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394) (penghapusannya, fase 4); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (router mode dan cutover terjaga yang diakhiri ADR ini, serta celah yang tetap berlaku); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (D2 lima kondisi akhir, D4 buktinya, D5 yang dikerjakan produk turunan); [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) (tanggalnya: v0.24.0 dan v0.25.0); ADR-0133 upstream bagian 6 di `apps/cms/docs/adr/`; [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (produk turunan memiliki tenant dan runtime-nya sendiri); [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md) D5 (outbox milik commerce yang dihapus ADR ini untuk WhatsApp); issue [#675](https://github.com/ahliweb/awcms-one/issues/675) (identitas template penyedia Meta); issue [#676](https://github.com/ahliweb/awcms-one/issues/676) (rute alias dihapus di v0.25.0)

## Konteks

ADR-0133 `awcms` upstream bagian 6 menyatakan bahwa begitu kelima kondisi akhirnya terpenuhi, adapter kompatibilitas WhatsApp commerce dan jalur legacy "dihapus, bukan dibiarkan dorman". [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) D1 menetapkan rilis penghapusan paling lambat v0.24.0, dan alias serta penghapusan tabel paling lambat v0.25.0.

Issue #394 dibuat dengan kalimat "jangan dimulai sampai setiap kondisi terpenuhi". Kalimat itu tidak mungkin dipenuhi: kondisi 4 dan 5 serta separuh kondisi 1 adalah hasil penghapusan itu sendiri, sedangkan kondisi 2 dan 3 adalah fakta tentang tenant yang dimiliki produk turunan ([ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) D4). Pekerjaan ini tidak dimulai melewati dua batas akhir. Pada 22 Desember 2026 pemilik memutuskan penghapusan dikerjakan sekarang, dan yang menunggu bukti adalah rilisnya, bukan pekerjaannya.

Enam fakta dari pohon kode pada tanggal itu membentuk desainnya. Masing-masing dibaca dari kode, bukan dari laporan.

1. **Flip tidak bisa dijalankan bila WhatsApp tidak pernah dipakai.** Flip ke `upstream` ditolak kecuali kanal upstream sudah dikonfigurasi: flag menyala, modul `whatsapp_delivery` aktif untuk tenant itu, kunci hash penerima terbaca dan penyedia sudah diisi. `--force` hanya melewati penghalang drain pada rollback ke `legacy`. Deployment yang tidak pernah mengirim pesan WhatsApp commerce dan tidak punya kanal upstream tidak bisa menghasilkan `mode: upstream`.
2. **Job purge tidak bisa dipercepat, dan melewati tenant yang tidak aktif.** `commerce:whatsapp:purge` tidak punya opsi retensi. Job itu menghapus percobaan kirim yang lebih tua dari 30 hari dan pesan terminal (`sent`, `failed`) yang pembaruan terakhirnya lebih tua dari 90 hari dan tidak lagi punya percobaan kirim, dan hanya mendatangi tenant berstatus `active`. Setelah pesan legacy terakhir sebuah tenant, tabel masih menyimpan barisnya sampai 90 hari, dan job itu tidak pernah menghapus baris milik tenant yang sudah tidak aktif.
3. **Perintah bukti ikut dihapus bersama jalurnya.** `commerce:whatsapp:cutover --status` adalah catatan yang diminta ADR-0054 D4. Perintah itu ada sejak v0.17.0 dan hilang di v0.24.0, jadi bukti harus diambil di rilis v0.23.x, sebelum naik versi.
4. **Flag storefront mengabaikan mode.** `whatsappOtpEnabled` di pengaturan toko publik, yang dibaca halaman masuk dan daftar saat build, dihitung hanya dari lingkungan penyedia legacy. Tenant bermode `upstream` yang deployment-nya sudah mengosongkan variabel legacy kehilangan pilihan WhatsApp di build storefront berikutnya, walaupun server tetap akan mengirim.
5. **Hanya jalur legacy yang menyebut template Meta.** Dengan `WHATSAPP_PROVIDER=meta` setiap pesan commerce di jalur upstream gagal secara terminal, karena keempat template `commerce.*` tidak membawa identitas template penyedia (celah yang sudah dikenal di ADR-0047; cutover memberi peringatan `META_PROVIDER_TEMPLATE_MISSING`). Pengirim legacy mengambil nama template OTP pelanggan dari `COMMERCE_META_WA_OTP_TEMPLATE`. Ujinya berjalan terhadap server tiruan lokal, dan repositori ini tidak mencatat satu pun pengiriman lewat Meta sendiri. [Dokumentasi Meta](https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates/copy-code-button-authentication-templates), dibaca 22 Desember 2026, menaruh kode dari template autentikasi bertombol salin kode dua kali di dalam permintaan, yaitu di isi pesan dan di tombolnya. Pengirim legacy dan adapter upstream sama-sama hanya mengirim isi pesan. Upstream v11.0.0 tidak mengubah hal ini.
6. **Satu dari empat pemanggil tidak ada.** Kondisi 1 menyebut OTP pelanggan, pesanan dibayar, kampanye dan pengiriman dokumen. Template `commerce.order_paid` terdaftar dan tidak ada yang mengirimnya. Pengirim yang ada berjumlah tiga.

## Keputusan

**D1 — Penghapusan dikerjakan sekarang dan dirilis di v0.24.0; yang menunggu bukti adalah rilisnya, bukan pekerjaannya** (keputusan pemilik). Perintah di issue #394 untuk menunggu setiap kondisi diganti dengan urutan ini:

1. Pull request penghapusan dibuka sebagai draf dan membawa bukti kondisi 1, 4 dan 5, yang merupakan hasilnya sendiri.
2. Pull request itu di-merge ketika juga membawa bukti kondisi 2 dan 3 dalam bentuk yang diterima D8. Produk turunan yang dikenal dan belum memberi pernyataan pada saat itu disebut di pull request sebagai **tidak tercakup**, seperti yang sudah diatur ADR-0054 D4.
3. v0.24.0 diberi tag setelah merge itu, tidak pernah sebelumnya.

Sampai saat itu hanya rilis patch yang dibuat. Rilis minor tanpa penghapusan akan menjadi v0.24.0 dan melewati batas akhir, dan ADR-0054 D6 menjawab kelalaian itu dengan ADR penundaan ketiga sebelum tag. Perubahan yang butuh bump `minor` boleh di-merge dan menunggu v0.24.0.

**D2 — Apa yang dihapus, dan apa yang tetap.** Dihapus dalam satu perubahan:

- outbox legacy: penulis, dispatcher, purge dan direktori pesannya, serta tiga pengirim legacy (Fonnte, Meta Cloud dan `log`) dengan port, resolver dan konfigurasinya;
- dua job terjadwal `commerce:whatsapp:dispatch` dan `commerce:whatsapp:purge`, dengan barisnya di berkas job hasil generator;
- layar admin `/admin/commerce-whatsapp` dan entri sidebarnya. `/admin/whatsapp` milik upstream adalah layar untuk satu antrean yang tersisa; path admin tidak mendapat alias, karena kondisi 4 hanya memintanya untuk path API;
- mode: router, pembaca mode, flip terjaga, perintah `commerce:whatsapp:cutover`, dan dua kolom yang menyimpan mode (D6);
- sepuluh variabel lingkungan yang hanya dibaca jalur legacy: `COMMERCE_WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_WHATSAPP_SEND_TIMEOUT_MS`, `COMMERCE_WHATSAPP_SEND_MAX_RETRIES`, `COMMERCE_FONNTE_TOKEN`, `COMMERCE_FONNTE_API_BASE_URL`, `COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, `COMMERCE_META_WA_OTP_TEMPLATE` dan `COMMERCE_META_WA_API_BASE_URL`;
- setiap baris registri yang menyebut jalur legacy: deskriptor siklus hidup data dan data subjek untuk kedua tabel, grant worker di matriks kesiapan, entri register penyedia untuk pengirim legacy Meta dan Fonnte, dan entri rahasia berlingkup job.

Tetap: keempat template `commerce.*` dan pendaftarannya ke `whatsapp_delivery`; kode enqueue dan status upstream; adapter kanal OTP, kini dengan satu jalur; kolom `phone_normalized` di `awcms_commerce_customer_otps`, yang ditambahkan oleh migrasi yang sama dengan pembuat outbox. Migrasi yang sudah diterapkan `sql/925`, `sql/965`, `sql/1013`, `sql/1027` dan `sql/1028` tidak disunting.

**D3 — Satu antrean dan satu pintu masuk.** Setiap pengirim commerce memasukkan pesan lewat port upstream melalui satu fungsi commerce, dan tidak ada berkas commerce yang menyebut tabel atau penyedia WhatsApp miliknya sendiri. `apps/cms/tests/commerce-whatsapp-upstream-boundary.test.ts` tetap menahan ketiga pengirim (OTP pelanggan, kampanye, pengiriman dokumen) pada fungsi itu, dan allowlist berkas legacy-nya kosong, yaitu separuh kondisi 1 yang hanya bisa dipenuhi oleh penghapusan. Template `commerce.order_paid` tetap terdaftar; pengirim yang kelak ditulis untuknya memanggil fungsi yang sama. Tidak ada yang ditinggalkan sebagai penerus kosong: router dengan satu cabang adalah adapter dorman yang dilarang kondisi akhir upstream.

**D4 — Ketersediaan berasal dari kanal upstream, per tenant, dan masuk lewat WhatsApp adalah pilihan tenant sendiri.** "WhatsApp tersedia untuk tenant ini" berarti kedua hal ini terpenuhi:

- kanalnya menyala: `WHATSAPP_ENABLED` terisi, kunci hash penerima terbaca, dan modul `whatsapp_delivery` aktif untuk tenant itu;
- pengirim yang akan dipilih antrean bisa membawa pesan commerce. Tenant yang kebijakan pengirim tingkat tenant-nya menyebut nomor bawaan milik sendiri hanya mengirim lewat nomor itu, yang dihitung selama deployment mengizinkan nomor semacam itu (`CHANNEL_ACCOUNTS_ENABLED`). Tenant lain mengirim lewat `WHATSAPP_PROVIDER` milik deployment.

Penyedia milik deployment dihitung bila dikenal dan bisa mengirim template commerce. `log` hanya dihitung di luar produksi (`APP_ENV`, yang diatur kedua image produksi), sehingga storefront produksi tidak pernah menawarkan kanal yang hanya menulis satu baris log. Meta belum dihitung sampai issue #675 selesai (D9). Aturan ini membaca deklarasi template, jadi identitas Meta dideklarasikan paling akhir, setelah kode masuk terbukti sampai lewat Meta. Nomor milik tenant tidak dinilai di sini. Apakah nomor itu bisa mengirim pada saat ini adalah jawaban antrean untuk setiap pesan, sedangkan storefront membaca jawaban ini saat build, dan keadaan sesaat akan ikut membeku di sana.

**Masuk lewat WhatsApp juga butuh sakelar milik tenant sendiri**, yaitu fitur commerce `waSignIn`, yang bawaannya mati. Jalur yang dihapus memegang satu-satunya sakelar milik commerce sendiri: `COMMERCE_WHATSAPP_ENABLED` dan mode. Tanpa pengganti, tenant yang menyalakan `whatsapp_delivery` untuk modul lain akan mulai menawarkan masuk lewat WhatsApp hanya karena naik versi. Nomor telepon sebuah akun pelanggan diketik saat pendaftaran dan tidak pernah diverifikasi ([ADR-0016](0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md) D6), jadi cara masuk ini memercayai siapa pun yang memegang nomornya. Naik versi tidak membukanya bagi tenant yang tidak pernah memilihnya. Migrasi menyalakan sakelar itu untuk setiap tenant yang modenya `upstream` (D6).

Tiga tempat memakai jawaban ini:

- permintaan OTP, yang tetap menjawab `409 CHANNEL_UNAVAILABLE` sebelum menerbitkan baris OTP, kini juga ketika sakelar tenant mati;
- `whatsappOtpEnabled` di pengaturan toko publik, yang jawabannya sama dengan permintaan OTP serta nama dan tipenya tetap. Ini memperbaiki fakta konteks nomor 4. Storefront dibangun ulang untuk mengambil nilai yang berubah, seperti sebelumnya;
- permintaan pengiriman dokumen, yang memberi `409` yang sama sebelum mencatat pengiriman yang tidak akan dikirim dispatcher mana pun. Permintaan ini punya sakelarnya sendiri, `documentDelivery`, dan tidak menanyakan sakelar masuk.

Flip memeriksa kanal satu kali, ketika sebuah tenant berpindah, dan hanya memberi peringatan tentang Meta. Tanpa flip, kanal diperiksa di tempat yang membutuhkannya, pada setiap permintaan.

**D5 — Tiga operasi API tetap menjawab selama satu rilis minor lagi, lalu dihapus** (kondisi 4; ADR-0054 D4: "dihapus di rilis minor berikutnya, tidak pernah di rilis yang sama").

- `GET /api/v1/commerce/whatsapp/messages` menjawab `308` dengan `Location: /api/v1/whatsapp/diagnostics`, yaitu tampilan upstream untuk satu antrean itu. Query string tidak diteruskan: tampilan upstream tidak dihalamankan dengan kursor dan punya filternya sendiri. Jawabannya berupa redirect, bukan handler kedua di path lama, karena tampilan upstream mencakup pesan setiap modul di bawah izinnya sendiri (`whatsapp_delivery.messages.read`), dan menyajikannya di bawah `commerce.whatsapp.read` akan memperluas apa yang diberikan izin itu.
- `GET` dan `POST /api/v1/commerce/whatsapp/mode` menjawab `410 Gone` dengan kode galat `WHATSAPP_MODE_REMOVED`. Upstream tidak punya mode untuk dituju. Nilai tetap "mode: upstream" dalam bentuk respons lama akan harus mengarang angka antrean yang diwajibkan bentuk itu.
- Ketiganya mempertahankan penjaganya, sehingga pemanggil yang sebelumnya bisa mencapainya mendapat jawaban baru dan tidak ada pemanggil lain yang bisa. Ketiganya ditandai `deprecated` di dokumen OpenAPI dengan respons baru yang dideklarasikan.
- v0.25.0 menghapus ketiga operasi itu dan tiga kunci izin yang hanya ditegakkan olehnya (`commerce.whatsapp.read`, `commerce.whatsapp_mode.read`, `commerce.whatsapp_mode.manage`). Issue #676 melacaknya.

**D6 — Satu migrasi menghapus kedua tabel dan kolom mode, dan menolak berjalan kecuali kedua tabel kosong** (keputusan pemilik: di v0.24.0, bukan v0.25.0). Migrasinya adalah `sql/1072`. Urutannya:

1. **Penjaga.** Migrasi menghitung setiap baris `awcms_commerce_whatsapp_messages` dan `awcms_commerce_whatsapp_delivery_attempts`, untuk setiap tenant. Bila salah satunya berisi baris, migrasi melempar galat dan membatalkan semuanya. Seluruh berkas adalah satu pernyataan, jadi ini juga berlaku ketika tidak ada transaksi yang membungkusnya, misalnya dengan `psql -f`. Pesannya memberi jumlah baris per status dan menyebut ADR ini. Pesan itu tidak pernah mencetak nomor telepon atau isi pesan.
2. **Hitungan harus melihat setiap tenant, siapa pun peran yang menjalankannya.** Kedua tabel berada di bawah `FORCE ROW LEVEL SECURITY`. Migrasi mencabut `FORCE` pada kedua tabel di dalam transaksinya sendiri, pola yang dipakai `sql/103` dan `sql/244` untuk pekerjaan lintas tenant, sehingga peran pemilik membaca semua baris. Peran yang bukan pemilik tabel dan tidak melewati row-level security gagal pada pernyataan itu, dan tidak ada yang dihapus. Hitungan nol yang diam-diam di bawah kebijakan tenant adalah kegagalan yang dicegah langkah ini.
3. **Pilihan tenant dibawa serta.** Untuk setiap tenant yang `whatsapp_mode`-nya `upstream`, migrasi menyalakan fitur `waSignIn` di pengaturan commerce tenant itu dan mempertahankan setiap pengaturan lain. Ini saat terakhir pilihan lama masih bisa dibaca. Tenant yang masih bermode `legacy` mendapat bawaannya, yaitu mati; administrator dapat menyalakannya di pengaturan commerce.
4. **Penghapusan.** Tabel percobaan kirim, lalu tabel pesan (indeks, kebijakan dan grant ikut terhapus), lalu `whatsapp_mode` dan `whatsapp_mode_changed_at` dari `awcms_commerce_store_settings`. Setiap pernyataan idempoten, seperti `sql/099` milik upstream, sehingga run kedua tidak mengubah apa pun.

Penjaga ini lebih ketat daripada kondisi 2 dan 3 bila dibaca harfiah. Kondisi 3 terpenuhi ketika jendela retensi sudah lewat, baik job sudah berjalan maupun belum; penjaga juga menolak baris yang sekadar sudah lewat retensi. Itu disengaja. Deployment yang masih menyimpan baris mengetahui sesuatu yang tidak diketahui migrasi ini, dan ia dihentikan, bukan dibersihkan diam-diam. Migrasi ini tidak menghapus baris apa pun dalam keadaan apa pun.

**Ini adalah keputusan kelas-pemulihan** (kondisi 5). Tidak ada migrasi `down`. Cadangan pra-migrasi yang diambil skrip deploy adalah jalur pemulihannya, dan tabel yang dikembalikannya kosong karena penjaga. Yang dibutuhkan untuk kembali ke v0.23.x adalah skema lama: kode v0.23.x membaca kolom mode dan kedua tabel, jadi setelah migrasi ini rollback aplikasi berarti memulihkan cadangan itu, yang kehilangan setiap penulisan sesudahnya. Skrip deploy memang sudah menolak me-rollback aplikasi sendiri begitu sebuah migrasi diterapkan pada percobaan yang sama.

**D7 — Dua penghenti mekanis berdiri di depan naik versi.** ADR-0061 D5 tidak menambah gerbang pada nomor versi, dan ADR ini juga tidak. Kedua penghenti ini memeriksa fakta deployment itu sendiri, yaitu hal yang dibicarakan kondisi 2 dan 3:

- **Penjaga migrasi di D6**, pada basis data: naik versi tidak bisa menghapus tabel yang masih berisi baris legacy.
- **Preflight deploy**, pada lingkungan, sebelum cadangan dan migrasi: `commerce:deploy:preflight` gagal ketika `COMMERCE_WHATSAPP_ENABLED` bernilai `true` dan commerce tidak akan bisa mengirim sesudahnya, karena deployment itu mengharapkan WhatsApp: `WHATSAPP_ENABLED` tidak menyala, penyedia milik deployment tidak bisa mengirim template commerce (Meta, D9), atau di produksi penyedianya `log`, yang tidak mengirim apa pun. Ketika variabel yang sudah dihapus masih terisi dan tidak ada yang akan rusak, pemeriksaan lolos dan menyebut variabel yang harus dihapus, hanya namanya. Pemeriksaan lamanya atas penyedia legacy diganti dengan pemeriksaan yang sama atas kanal upstream. Di sana, `log` di produksi hanya gagal selama nomor milik tenant tidak dinyalakan (`CHANNEL_ACCOUNTS_ENABLED`): bila dinyalakan, `log` adalah setelan deployment yang tidak mengirim apa pun sendiri.

Tidak satu pun dari keduanya melihat deployment yang jalur legacy-nya menyala tetapi menganggur cukup lama sampai purge mengosongkan tabel, dengan flag yang kemudian dihapus dengan tangan. Kasus itulah yang ditangani pernyataan di D8.

**D8 — Apa yang diserahkan produk turunan, dan dalam bentuk apa** (bentuk (b) adalah keputusan pemilik). Pekerjaannya milik produk itu sendiri, di repositori dan issue-nya sendiri (ADR-0024). Bukti diambil di v0.23.x.

- **(a) Produk memakai jalur legacy.** Produk mem-flip setiap tenant seperti dijelaskan ADR-0054 D5, lalu membiarkan purge terjadwal berjalan sampai kedua tabel kosong. Pernyataannya berisi pemilik, tanggal dan, untuk setiap tenant, catatan `--status` dengan `mode: upstream` dan `queues.legacy.nonTerminal: 0`, ditambah run purge yang mengosongkan tabel. Baris yang tidak bisa dijangkau job (tenant yang sudah tidak aktif, baris yang tertahan non-terminal) adalah keputusan produk itu atas datanya sendiri; migrasi template ini tidak memutuskannya untuk mereka.
- **(b) Produk tidak pernah memakai jalur legacy.** Flip tidak bisa dijalankan di sana (fakta konteks nomor 1). Pernyataannya berisi pemilik, tanggal dan, untuk setiap tenant, catatan `--status` dengan `channel.legacyEnabled: false` dan tanpa baris di antrean legacy (`queues.legacy.countsByStatus` kosong). Ini membaca kondisi 2 menurut tujuannya, yaitu tidak ada tenant yang masih bergantung pada antrean legacy. Teks upstream tidak disunting; bila upstream membaca kondisinya sendiri secara berbeda, paragraf ini ditinjau ulang.
- **(c) Produk belum mengadopsi v0.24.0.** Produk disebut di pull request sebagai tidak tercakup. Produk mem-flip sebelum mengadopsi rilis itu, atau tetap di rilis terakhir yang membawa jalur itu (ADR-0054 D5).
- **Deployment referensi** memberikan `--status`-nya sendiri, dari operator repositori ini.

Produk di rilis yang lebih tua dari v0.17.0 tidak punya perintah `--status`. Produk itu dapat menyatakan dua fakta yang sama dari (b) berdasarkan lingkungannya (hanya nama variabel) dan hitungan baris kedua tabel. Cukup atau tidaknya sebuah pernyataan diputuskan pemilik ketika pull request di-merge; agent tidak mencatat pernyataan yang tidak diterima pemilik.

**D9 — Meta adalah celah yang dicatat, bukan penghalang penghapusan** (keputusan pemilik). Deployment yang mengirim WhatsApp commerce lewat Meta Cloud API tidak tercakup penghapusan ini: deployment itu tetap di v0.23.x sampai issue #675 selesai. Identitas untuk template `commerce.*` saja tidak cukup di sana: upstream mengirim pesan `security` hanya dengan template berkategori autentikasi di Meta, dan adapternya tidak mengirim komponen tombol template seperti itu (fakta konteks 5). Deployment yang memakai Meta hanya untuk modul lain boleh naik versi. Di sana WhatsApp commerce mati secara terlihat (D4): storefront tidak menawarkan masuk lewat WhatsApp dan permintaan menjawab `409`, sedangkan pesan yang diantrekan hanya akan gagal. Aturan ini tidak melihat tenant yang nomor bawaannya sendiri adalah nomor Meta. Antrean menolak sebagian besar pesan commerce tenant seperti itu, seperti dijelaskan runbook staging di [`docs/deployment.md`](../deployment.md), sampai issue yang sama selesai. Celah lain yang sudah dikenal di ADR-0047 tidak berubah dan tidak ditutup di sini: persetujuan pemasaran tidak dijembatani ke penyimpanan persetujuan upstream, sehingga kampanye melewati penerima yang tidak punya persetujuan upstream yang diberikan; variabel hanya satu baris dan dibatasi 1.000 karakter; batas lajunya adalah milik antrean upstream.

**D10 — Rilisnya.** Changeset penghapusan ini `bump: minor`. Perubahan ini memutus kontrak publik (tiga perintah, tiga jawaban API, sepuluh variabel, dua tabel), yang oleh aturan changeset disebut `major`; di `0.x` sebuah pemutusan dirilis dalam rilis minor, seperti penghapusan dataset BPS di v0.22.0, dan ADR-0061 D1 menamai rilis ini v0.24.0. Naik ke `1.0.0` adalah keputusan yang belum dibuat siapa pun. Entri changelog v0.24.0:

- mengumumkan masa alias di D5 dan akhirnya di v0.25.0;
- memberi langkah secara berurutan: sebelum naik versi, di v0.23.x, kosongkan kedua tabel dan ambil bukti; setelah migrasi, hapus sepuluh variabel dari lingkungan CMS dan jobs dan pasang crontab baru, yang tidak lagi memuat kedua job;
- menyebut deployment mana yang tidak tercakup (D8 (c), D9) dan bahwa mereka tetap di v0.23.x;
- menyebut bahwa masuk lewat WhatsApp kini adalah sakelar di pengaturan commerce: menyala untuk tenant yang bermode `upstream`, mati untuk setiap tenant lain;
- menyebut bahwa storefront dibangun ulang setelah naik versi bila `whatsappOtpEnabled` berubah.

Sampai sebuah deployment naik versi, tenant bermode `upstream` membiarkan variabel legacy-nya terisi, atau build storefront berikutnya menyembunyikan pilihan WhatsApp (fakta konteks nomor 4). Issue #394 memuat catatan itu untuk operator di v0.23.x.

## Catatan implementasi: issue #394

Bila pekerjaan ini mengambil pilihan yang dibiarkan terbuka oleh keputusan, menemukan sesuatu, atau berhenti di suatu batas, hal itu dicatat di sini.

**Pilihan yang dibiarkan terbuka oleh keputusan**

- **Fungsi pengirim mempertahankan namanya.** `enqueueUpstreamWhatsappMessage` (`whatsapp-upstream-enqueue.ts`) adalah satu-satunya fungsi pada D3. Yang hilang hanya router di atasnya.
- **Sakelar masuk adalah fitur commerce biasa.** `waSignIn` disimpan dari bagian Fitur di pengaturan commerce, dengan izin dan kejadian audit yang sudah dimiliki bagian itu. Namanya tidak boleh memuat `whatsapp`: rute pengaturan bersama menolak kunci yang terbaca seperti data pribadi atau rahasia, dan karena bagian itu mengirim semua sakelar sekaligus, tidak satu pun sakelar bisa disimpan. Nilai yang ditulis migrasi (D6) tidak meninggalkan kejadian audit; migrasi itu sendiri menjadi catatannya.
- **Preflight bertanya ke fungsi milik `whatsapp_delivery` sendiri** apakah kunci hash terbaca dan penyedia terkonfigurasi. Ia tidak mengirim apa pun.

**Yang ditemukan selama pekerjaan**

- **Meta tidak bisa membawa satu pun pesan commerce, dan sebuah tenant bisa punya nomor sendiri.** Bentuk pertama D4 hanya bertanya apakah kanal terkonfigurasi. Bentuk itu akan menawarkan kode masuk di Meta yang tidak pernah sampai. Menilai setiap tenant dari penyedia milik deployment akan mematikan tenant yang nomornya sendiri bekerja hari ini. Syarat pengirim pada D4 menjawab keduanya.
- **Naik versi itu sendiri akan membuka masuk lewat WhatsApp** bagi tenant yang memakai `whatsapp_delivery` untuk modul lain. Temuan itu melahirkan sakelar tadi dan langkah 3 di D6.
- **Sebuah pustaka gate membaca migrasi menurut urutan teks.** `deriveTableRlsStates` menaruh `1072_` sebelum `925_`, sehingga tabel yang dihapus migrasi empat digit tampak seolah dibuat lagi oleh berkas yang lebih awal. Kini ia memakai urutan milik runner migrasi. Hulu masih memakai urutan teks; perbaikan ini kandidat untuk diusulkan ke sana.
- **Aturan ketersediaan yang pertama bisa menjanjikan hal yang ditolak antrean.** Ketika `CHANNEL_ACCOUNTS_ENABLED` mati, antrean menolak nomor milik tenant yang memilikinya dan tidak memilih pengirim lain, sedangkan D4 tetap menjawab ya. Tinjauan independen menemukannya. D4 kini juga menanyakan variabel itu.
- **Pemeriksaan produksi membaca variabel yang tidak diatur image.** Penjaga commerce terhadap adapter `log`-nya membaca `NODE_ENV`; image mengatur `APP_ENV`. Satu fungsi kini menjawab untuk kedua penjaga (`domain/deployment-environment.ts`).
- **Kode WhatsApp tidak lagi bisa dibaca dari log pengembangan.** Adapter `log` milik commerce yang dihapus mencetak kodenya. Milik hulu hanya mencetak nomor tersamar dan nama template. Adapter `log` untuk kanal email masih mencetak kodenya di lingkungan pengembangan.

**Yang tidak diselesaikan di sini**

- Tiga operasi pada D5 dan tiga kunci izin yang menjaganya tetap ada sampai v0.25.0 (issue #676).
- WhatsApp commerce lewat Meta, baik untuk penyedia milik deployment maupun nomor Meta milik tenant sendiri (issue #675).
- Nomor telepon akun pelanggan tetap belum diverifikasi (ADR-0016 D6). Sakelar itu menentukan siapa yang menawarkan cara masuk ini; ia tidak membuktikan siapa yang memegang nomornya.
- Dokumen yang dikirim lewat outbox yang dihapus tidak menampilkan status pengiriman di riwayatnya, karena baris antreannya sudah dibersihkan sebelum naik versi.
- Pernyataan pada D8 diberikan oleh pemilik, bukan oleh pekerjaan ini.

**Identitas kebutuhan**

- `CAP-394-01`: commerce mengirim WhatsApp lewat satu antrean.
- `REQ-394-01`: satu fungsi yang mengirim, dan commerce tidak punya tabel atau penyedia WhatsApp sendiri (`TST-394-01`: `commerce-whatsapp-upstream-boundary.test.ts`).
- `REQ-394-02`: satu jawaban ketersediaan per tenant, dengan syarat pengirim pada D4 (`TST-394-02`: `commerce-whatsapp-channel-availability.test.ts`, `commerce-whatsapp-removed-routes.integration.test.ts`).
- `REQ-394-03`: migrasi menolak selama masih ada tenant yang punya baris legacy, menghapus kedua tabel bila kosong, dan bisa dijalankan dua kali (`TST-394-03`: `commerce-whatsapp-legacy-drop.integration.test.ts`).
- `REQ-394-04`: tiga operasi lama menjawab `308` atau `410` di balik penjaganya (`TST-394-04`: `commerce-whatsapp-removed-routes.integration.test.ts`).
- `REQ-394-05`: preflight menghentikan deployment yang flag lamanya masih menyala dan tidak akan bisa mengirim sesudah upgrade (`TST-394-05`: `commerce-deploy-preflight.test.ts`).
- `REQ-394-06`: naik versi tidak menyalakan masuk lewat WhatsApp bagi tenant yang tidak memilihnya, dan mempertahankannya bagi yang memilih (`TST-394-06`: `commerce-feature-toggles.test.ts`, `commerce-whatsapp-legacy-drop.integration.test.ts`).

## Konsekuensi

- Outbox WhatsApp kedua keluar dari pohon kode: satu antrean, satu dispatcher, satu job retensi, satu layar admin, satu set kredensial penyedia. Allowlist uji batas kosong.
- Naik versi tidak menghapus baris legacy apa pun: migrasi menghapus kedua tabel hanya ketika keduanya tidak berisi apa-apa.
- Masuk lewat WhatsApp menjadi pilihan setiap tenant di pengaturan commerce-nya. Tenant yang bermode `upstream` mempertahankannya. Setiap tenant lain mendapatinya mati setelah naik versi, juga bila tenant itu memakai `whatsapp_delivery` untuk modul lain.
- Pengiriman dokumen mengikuti kanal. Tenant dengan fitur `documentDelivery` menyala dan kanal WhatsApp yang bekerja bisa mengirim dokumen lewat WhatsApp setelah naik versi, juga bila WhatsApp commerce tidak pernah dikonfigurasi di sana.
- Kampanye WhatsApp tetap tidak menanyakan apakah kanal tersedia. Pada penyedia yang tidak bisa membawanya, pesannya diantrekan lalu gagal, dan `/admin/whatsapp` menampilkannya.
- Naik versi tidak seketika bagi deployment yang memakai jalur itu. Setelah pesan legacy terakhirnya, deployment menunggu sampai 90 hari untuk purge, kecuali pemiliknya memutuskan lain atas datanya sendiri. Ini kondisi 3 yang bekerja sebagaimana tertulis, kini ditegakkan migrasi, bukan diingat.
- Antara migrasi dan mulainya container baru, kode v0.23.x berjalan di atas skema baru: enqueue WhatsApp, reset pengaturan toko dan kedua job legacy gagal selama jendela itu. Skrip deploy menjalankan kedua langkah berurutan langsung, yang membuat jendelanya pendek; operator menaikkan versi pada jam sepi.
- Crontab host dipasang dengan tangan. Crontab lama terus memanggil dua perintah yang sudah tidak ada; keduanya gagal dengan jelas sampai berkas baru dipasang.
- Me-rollback aplikasi ke v0.23.x setelah migrasi membutuhkan cadangan pra-migrasi. Tidak ada jalur yang didukung yang mempertahankan penulisan sesudahnya.
- Rilis minor menunggu pernyataan. Sampai penghapusan di-merge, hanya rilis patch yang dibuat; perubahan yang butuh bump minor boleh di-merge dan menunggu.
- Deployment Meta tidak punya jalur naik versi sampai issue #675 selesai.
- Perintah bukti hilang setelah naik versi. Deployment yang naik versi tanpa mengambil catatannya tidak bisa mengambilnya kemudian; penjaga migrasi tetap membuktikan bahwa tabelnya kosong.
- ADR-0047, ADR-0054, ADR-0061 dan ADR-0017 mendapat catatan yang menunjuk ke sini. Teksnya dipertahankan sebagaimana diputuskan. ADR-0133 milik `awcms` upstream tidak disunting.

## Alternatif yang ditolak

- **Penundaan ketiga** (ADR-0054 D6). Pemilik memilih penghapusan. Tanggal ketiga juga akan harus menjawab apakah template masih membawa jalur itu.
- **Mempertahankan tabel kosong dan kolom mode sampai v0.25.0.** Ini membuat rollback aplikasi tetap mungkin selama satu rilis lagi, tetapi deskriptor siklus hidup dan job purge harus ikut bertahan, dan kondisi 1 baru terpenuhi di v0.25.0. Pemilik memilih satu rilis.
- **Membiarkan migrasi melakukan purge.** Menghapus baris yang sudah lewat retensi di dalam migrasi akan menghemat satu run job bagi operator, tetapi juga menghapus tanpa catatan audit yang ditulis job itu dan memutuskan bagi sebuah deployment apa arti baris sisanya.
- **Hanya menolak baris non-terminal.** Ini memenuhi kondisi 2 dan menghapus baris terminal yang masih di dalam jendela retensinya, yang dilarang kondisi 3.
- **Tanpa sakelar untuk masuk, hanya jawaban kanal.** Kodenya lebih sedikit. Akibatnya, naik versi bisa membuka jalur masuk yang memercayai nomor telepon yang belum diverifikasi, dan tenant tidak punya cara menahannya selain mematikan kanal untuk setiap modul.
- **Mempertahankan `COMMERCE_WHATSAPP_ENABLED` sebagai sakelar itu.** Satu lingkungan melayani banyak tenant, dan variabel itu akan menjaga flag legacy tetap hidup dengan arti baru.
- **Menyajikan handler upstream di path lama.** Alias sejati akan memperlihatkan pesan WhatsApp setiap modul kepada pemegang izin khusus commerce.
- **Gerbang pada nomor versi.** Sudah ditolak dua kali (ADR-0054 D7, ADR-0061 D5), dengan alasan yang sama: gerbang itu menyandikan tanggal untuk kedua kalinya. Dua penghenti di D7 menguji fakta, bukan angka.
