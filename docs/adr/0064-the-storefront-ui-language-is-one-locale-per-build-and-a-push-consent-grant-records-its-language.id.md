🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md)

<!-- i18n-source-hash: sha256:931454cd607a3f4a5f45d1fba90de3daf1f2a619264acd3a1de9a4b60e819f91 -->

# ADR-0064 — Bahasa antarmuka storefront adalah satu locale per build, dan persetujuan push pelanggan mencatat bahasa teks yang ditampilkan

- **Status:** Diterima
- **Tanggal:** 22 Desember 2026
- **Pengambil keputusan:** ahliweb. Pemilik memilih D1 (satu bahasa per build), D6 (kolom bahasa dengan versi per bahasa), dan D9 (notifikasi ditulis dalam bahasa persetujuan) lewat dialog pilihan baku pada 22 Desember 2026; ketiga pilihan dicatat di issue #634. D2 sampai D5, D7, dan D8 adalah rancangan yang mengikuti dua pilihan pertama.
- **Terkait:** issue [#634](https://github.com/ahliweb/awcms-one/issues/634) (keputusan ini dan implementasi pertamanya); [ADR-0002](0002-static-output-with-build-time-fetch-for-the-storefront.id.md) dan [ADR-0050](0050-lynxjs-for-separate-persona-apps-astro-stays-for-admin-and-public-profiles.id.md) (storefront tetap statis); [ADR-0018](0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.id.md) (`SITE_PROFILE`, mekanisme saat build yang disalin ADR ini); [ADR-0048](0048-customer-web-push-identity-subscription-and-cross-origin-contract.id.md) (Web Push pelanggan: teks persetujuan berversi, Q8 dan D8; D9 mengamandemen langkah 7 bagian 5.4-nya); [ADR-0055](0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.id.md) (ekspor data pembeli); [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.id.md) (repositori ini adalah template)

## Konteks

`apps/storefront` hanya berbahasa Indonesia, secara sengaja. `BaseLayout.astro` menulis `<html lang="id">` dan `og:locale` `id_ID` sebagai literal, selusin berkas meneruskan `"id-ID"` ke `Intl`, dan teks antarmuka berada di dalam halaman, komponen, dan skrip. Pemindaian heuristik pada 22 Desember 2026 menemukan kira-kira 700 string antarmuka berbahasa Indonesia di sekitar 100 berkas sumber; angka itu taksiran, bukan hitungan.

Kini ada dua hal yang memerlukan lebih dari satu bahasa:

- **Aplikasi turunan di pasar non-Indonesia** tidak bisa memakai template tanpa menulis ulang teks di tempat, berkas demi berkas, dan setiap pembaruan template sesudahnya berkonflik dengan suntingan itu.
- **Teks persetujuan push pelanggan.** ADR-0048 Q8 menjanjikan redaksi "Bahasa Indonesia lebih dulu, lalu Inggris". Issue #431 merilis teks Indonesia dan menyisakan yang Inggris, karena satu paragraf Inggris di satu halaman situs berbahasa Indonesia akan menjadi satu-satunya dari jenisnya dan akan melenceng.

Catatan persetujuan adalah bagian masalahnya. `awcms_commerce_push_preferences.consent_text_version` menyimpan redaksi mana yang disetujui pembeli, server menerima tepat satu versi, dan persetujuan pada versi lama berhenti berlaku. Tidak ada yang menyimpan bahasanya, karena hanya ada satu.

Satu hal sudah ada: teks notifikasinya sendiri punya bentuk Inggris dan Indonesia di server (`CUSTOMER_PUSH_TEXT_CATALOGUE`). Bentuk itu dulu dipilih dari locale bawaan tenant, dan D9 mengubahnya.

## Keputusan

### D1 — Satu locale antarmuka per build

`SITE_LOCALE` memilih bahasa antarmuka storefront saat build. Nilainya `id` (bawaan) dan `en`. `apps/storefront/src/config/locale.ts` membacanya seperti `apps/storefront/src/config/profil.ts` membaca `SITE_PROFILE`, dan nilai tak dikenal menggagalkan build. Ia bukan variabel `PUBLIC_` dan tidak ada kode browser yang membacanya.

Satu build punya satu bahasa. Tidak ada pohon `/en/`, tidak ada pemilih bahasa, tidak ada `hreflang`, dan tidak ada sitemap kedua. Operator yang ingin dua bahasa menjalankan dua build di dua origin; ADR ini tidak menautkannya.

### D2 — Katalog bertipe, diresolusi lewat alias saat build

Teks antarmuka pindah ke `apps/storefront/src/i18n/<locale>/`, satu modul per permukaan. Katalog `id` adalah sumber: bentuknya adalah tipe yang harus dipenuhi setiap locale lain, dan nilainya adalah string seperti sekarang.

Kode mengimpor katalog aktif lewat alias `@i18n/catalog`, yang diarahkan sebuah integrasi Astro ke direktori locale aktif. Ini teknik yang sudah dipakai `@profil/beranda`, dengan alasan yang sama: hanya satu bahasa yang ada di graf modul, sehingga tidak ada halaman dan skrip yang membawa teks yang tidak ditampilkannya. Skrip klien mendapat string dan tag locale `Intl` dari katalog, tidak pernah dari environment.

`astro check` memberi tipe alias itu dari katalog `id`. Sebuah tes menahan setiap locale pada kunci yang sama dengan `id`, tanpa nilai kosong.

### D3 — Atribut bahasa tetap benar selama cakupan masih sebagian

Teks pindah ke katalog satu permukaan demi satu, sehingga build `en` adalah situs campuran bahasa sampai setiap permukaan dipindah. Atribut bahasa menyatakan apa yang benar-benar ada di halaman:

- Halaman menyatakan dirinya terjemahan bila seluruh teks antarmukanya sendiri berasal dari katalog. `BaseLayout` menulis `<html lang>` dan `og:locale` dari locale situs untuk halaman terjemahan, dan `id` untuk halaman lain.
- Bagian yang bahasanya berbeda dari halamannya membawa `lang` sendiri. Saat ini itu adalah header, footer, dan panel aksesibilitas bersama pada halaman terjemahan di build `en`, yang masih berbahasa Indonesia.
- Pada build bawaan tidak ada yang berbeda, sehingga tidak ada atribut yang ditambahkan.

Teks yang berasal dari CMS (nama toko, produk, isi halaman) adalah konten operator. Template tidak menerjemahkannya, dan operator yang membangun dengan `SITE_LOCALE=en` diharapkan menjaga konten itu dalam bahasa Inggris.

### D4 — Permukaan terjemahan pertama adalah pengaturan notifikasi pelanggan

Halaman `/akun/notifikasi`, skripnya, alur push yang dipanggilnya, dan teks cadangan pekerja push pindah ke katalog dan mendapat bentuk Inggris. Setiap permukaan lain tetap berbahasa Indonesia di setiap build, dan [`docs/status.md`](../status.id.md) menyatakannya.

### D5 — Format

Permukaan terjemahan pada build `en` memformat tanggal dan angka dengan `en-ID`: kata-kata Inggris dengan konvensi regional Indonesia. Mata uang tetap Rupiah, karena modul commerce memberi harga dalam satu mata uang, sehingga sebuah harga terbaca sama di kedua build satu toko. Locale build tidak pernah mengubah zona waktu: tiap permukaan tetap memakai zona yang dipakainya pada build `id`, yaitu zona pembeli sendiri untuk waktu di daftar perangkat.

### D6 — Persetujuan mencatat bahasanya, dan tiap bahasa punya versinya sendiri

- **Penyimpanan.** Migrasi `1071` menambah `consent_text_locale` ke `awcms_commerce_push_preferences`: `text NOT NULL DEFAULT 'id'`, dengan CHECK yang mengizinkan `id` dan `en`. Bawaan itu pernyataan yang benar tentang setiap baris yang ada dan tentang pemanggil mana pun yang tidak menyebut bahasa, karena hanya teks Indonesia yang ada sebelum kolom ini.
- **Versi.** Tiap bahasa punya versi berlaku sendiri: Indonesia tetap `draft-2026-10`, tidak berubah satu byte pun, dan Inggris `draft-2026-12`. Karena itu perbaikan pada satu bahasa tidak mengakhiri persetujuan yang dibuat pada bahasa lain.
- **Keberlakuan.** Persetujuan berlaku bila versinya adalah versi berlaku bahasanya sendiri. Menyalakan lagi sebuah tujuan pada bahasa atau versi berbeda adalah persetujuan baru, dengan waktu baru dan kejadian audit baru.
- **API, hanya aditif.** Kapabilitas mendapat `consentTextVersions` (versi berlaku tiap bahasa) dan tetap membawa `consentTextVersion` (yang Indonesia). Permintaan berlangganan dan preferensi menerima `textLocale` opsional; tanpanya bahasanya `id`. Preferensi mendapat `consentTextLocale`, yang juga ditulis ke kejadian audit dan ke ekspor data pembeli.
- **Penolakan.** `textLocale` tak dikenal, atau `textVersion` yang bukan versi berlaku bahasa yang dinyatakan, adalah galat validasi dan tidak ada yang disimpan.

Kedua teks tetap draf. Tinjauan penasihat hukum, untuk tiap bahasa yang dibangun sebuah deployment, tetap gerbang produksi flag `customerPush` (ADR-0048 D8), di repositori produk turunan sendiri (ADR-0024).

### D7 — Build lama dan baru tetap bekerja bersama

- Build storefront yang dibuat sebelum ADR ini tidak mengirim `textLocale` dan membaca `consentTextVersion`. Backend baru memperlakukannya sebagai Indonesia, sesuai yang ditampilkannya.
- Build `id` baru yang bertemu backend tanpa `consentTextVersions` memakai `consentTextVersion` dan tidak mengirim `textLocale`.
- Build `en` baru yang bertemu backend semacam itu tidak punya versi Inggris untuk ditampilkan. Ia tidak mendaftar dan memberi tahu pembeli bahwa notifikasi tidak tersedia.
- Backend yang dikembalikan ke rilis sebelum ADR ini mengabaikan kolom bahasa. Ia memperlakukan persetujuan Inggris sebagai tidak diberikan dan berhenti mengirim ke sana. Pembeli yang lalu menyalakan lagi tujuan itu, yang hanya dimungkinkan halaman Indonesia, mendapat versi Indonesia yang tersimpan di samping `en` yang lama. Setelah maju lagi ke rilis baru, pasangan itu tidak berlaku, sehingga pengiriman kepada pembeli itu tetap mati sampai barisnya dikoreksi atau ia menyalakan tujuan itu sekali lagi. [Panduan deployment](../deployment.id.md) memuat pernyataan yang mengoreksi baris semacam itu.

### D8 — Profil, `template:init`, dan CI

- `SITE_LOCALE` dan `SITE_PROFILE` independen. Profil apa pun bisa dibangun dengan locale apa pun; saat ini hanya `toko` yang punya permukaan terjemahan.
- `template:init` tidak menulis locale. Repositori turunan mulai di `id` dan mengubahnya dengan tangan; daftar periksa pasca-init menyebutnya.
- Dua belas leg `local-ci/*` tetap membangun locale bawaan. Katalog `en` ditahan oleh unit test dan oleh satu build-smoke di dalam leg check yang sudah ada. Tidak ada konteks wajib yang ditambahkan.
- `apps/storefront/Dockerfile` dan `compose.production.yaml` meneruskan `SITE_LOCALE` ke build seperti `SITE_PROFILE`.

### D9 — Notifikasi ditulis dalam bahasa persetujuan

Konsumen fan-out memilih bentuk teks notifikasi dari `consent_text_locale` pada baris preferensi tujuan itu, yang memang sudah dibacanya untuk memeriksa persetujuan. Ia tidak lagi membaca locale bawaan tenant. Ini mengamandemen langkah 7 ADR-0048 bagian 5.4.

- Pelanggan disapa dalam bahasa teks persetujuan yang disetujuinya. Tiap teks persetujuan memberi contoh judul layar kunci dalam bahasanya sendiri ("Pesanan Anda ada pembaruan", "Your order has an update"), dan contoh itulah judul yang tiba.
- Dua build untuk satu toko, satu per bahasa, masing-masing mendapat bahasanya sendiri. Preferensi milik akun, bukan milik perangkat, sehingga pelanggan yang menyetujui lagi di build lain disapa dalam bahasa persetujuan terakhir di semua perangkatnya.
- Semua persetujuan yang dibuat sebelum migrasi `1071` tercatat `id`. Tenant yang locale bawaannya Indonesia, yaitu nilai bawaan kolomnya, tidak mengalami perubahan. Tenant dengan locale bawaan lain dulu mengirim teks Inggris kepada pelanggan yang menyetujui teks persetujuan Indonesia; kini ia mengirim teks Indonesia.
- Teks ditulis ke baris outbox saat baris itu diantrekan. Baris yang diantrekan sebelum sebuah deployment tetap memakai teks yang sudah dimilikinya.

## Yang dipertimbangkan

### Mekanisme (D1)

Tiga bentuk: **(a)** satu locale per build (dipilih); **(b)** beberapa locale dalam satu build, dengan pohon `/en/`, `hreflang`, dan sitemap per bahasa; **(c)** satu build yang membawa semua katalog dan menukar teks di browser.

- **Kelebihan dan kekurangan.** (a) adalah perubahan terkecil dan membuat operator dwibahasa punya dua situs tanpa tautan. (b) memberi satu situs dwibahasa dan menggandakan setiap halaman. (c) tidak perlu build ulang, dan membiarkan HTML berbahasa Indonesia bagi perayap atau pembaca tanpa JavaScript.
- **Keamanan.** (a) tidak menambah masukan runtime: locale adalah konstanta build, dan CSP tidak berubah. (b) menggandakan rute yang aturan `noindex` dan robots-nya harus tetap benar. (c) harus membaca pilihan tersimpan sebelum paint pertama, yang tidak diizinkan CSP (`script-src 'self'`, tanpa skrip inline), sehingga pertukarannya datang terlambat.
- **Performa.** (a) mengirim satu katalog. (b) kira-kira menggandakan waktu build dan keluaran. (c) mengirim semua katalog ke setiap pengunjung.
- **Kemudahan perawatan.** (a) adalah satu katalog per locale, bertipe terhadap `id`. (b) menambah duplikasi rute, `hreflang`, dan sitemap per locale di atas katalog yang sama. (c) menambah kode penukar teks untuk setiap string.
- **Skalabilitas.** Pada (a) locale baru adalah satu direktori dan satu entri di konfigurasi. Pada (b) setiap locale menggandakan halaman. Pada (c) setiap locale menambah byte bagi semua orang.
- **Aksesibilitas.** Pada (a) bahasa halaman diketahui saat build, sehingga `lang` benar di HTML; cakupan sebagian memerlukan aturan per bagian pada D3. (b) sama, per pohon. (c) mengubah `lang` setelah dimuat, sehingga pembaca layar bisa mulai dengan suara yang salah.
- **SEO.** (a) adalah satu bahasa di satu origin: tautan kanonik, sitemap, dan robots tidak berubah. (b) adalah jawaban yang tepat untuk situs dwibahasa, dan satu-satunya yang punya `hreflang`. (c) hanya terindeks dalam bahasa Indonesia.
- **UI/UX.** (a) tanpa pemilih bahasa; pengunjung mendapat bahasa deployment. (b) dan (c) memerlukannya.
- **Kompatibilitas.** (a) tidak mengubah URL (ADR-0005) dan menjaga keluaran statis (ADR-0002). (b) menambah bentuk URL yang harus dipelajari pengalihan legacy dan server statis. (c) tidak mengubah URL.
- **Kompleksitas operasional.** (a) adalah satu argumen build tambahan; dua bahasa berarti dua container storefront. (b) adalah satu deployment yang memerlukan konten CMS dalam dua bahasa, yang tidak dimiliki model konten. (c) tidak menambah apa pun.
- **Jangka panjang.** (a) tidak menutup pintu bagi (b): katalog adalah yang dibutuhkan (b) lebih dulu, dan ADR berikutnya bisa menambah routing di atasnya. (c) tidak menuju ke mana pun.

Ditolak: (b) untuk saat ini, karena ia memerlukan konten CMS dwibahasa yang tidak ada dan bentuk URL baru, untuk kebutuhan yang belum dinyatakan produk turunan mana pun; (c), karena ia tidak bisa dibuat benar bagi pembaca tanpa JavaScript atau di bawah CSP aplikasi ini.

### Catatan persetujuan (D6)

Tiga bentuk: **(a)** kolom bahasa dan versi per bahasa (dipilih); **(b)** bahasa di dalam string versi, tanpa migrasi; **(c)** kolom bahasa dan satu versi yang dipakai bersama kedua bahasa.

- **Bukti.** (a) dan (c) menyatakan bahasa di baris, kejadian audit, dan ekspor. (b) membiarkannya tersirat lewat aturan penamaan, dan daftar versi lama harus tetap ada di kode selama masih ada baris yang menyebutnya.
- **Persetujuan ulang.** Pada (a) perbaikan satu bahasa hanya mengakhiri persetujuan bahasa itu. Pada (c) ia mengakhiri milik semua orang. (b) berperilaku seperti (a).
- **Biaya.** (a) dan (c) memerlukan satu migrasi aditif dan tiga field API aditif. (b) tidak memerlukan keduanya.
- **Kompatibilitas.** Ketiganya menjaga build storefront lama tetap bekerja; (a) dan (c) melakukannya lewat bawaan kolom.

Ditolak: (b), karena bukti persetujuan harus bisa dibaca dari catatannya sendiri; (c), karena ia menjadikan perbaikan ejaan pada satu bahasa sebagai peristiwa privasi bagi pembaca bahasa lain.

### Bahasa teks notifikasi (D9)

Dua sumber: **(a)** bahasa persetujuan (dipilih); **(b)** locale bawaan tenant, seperti sebelumnya, dengan kewajiban terdokumentasi bagi operator untuk menyamakannya dengan locale build.

- **Kebenaran teks persetujuan.** Pada (a), contoh yang ditampilkan teks persetujuan adalah judul yang tiba. Pada (b), itu hanya benar selama operator menjaga dua setelan tetap sama, dan `awcms_tenants.default_locale` berbawaan `id`, sehingga build Inggris akan mengirim notifikasi Indonesia sampai seseorang mengubah setelan kedua.
- **Dua build untuk satu toko.** (a) melayani kedua bahasa. (b) melayani satu bahasa per tenant.
- **Biaya.** (a) adalah satu baris yang berubah di konsumen yang memang sudah memegang baris itu. (b) tidak berbiaya.
- **Deployment yang sudah ada.** (a) mengubah bahasa bagi tenant yang locale bawaannya bukan Indonesia. (b) tidak mengubah apa pun.

Ditolak: (b), karena halaman tempat pelanggan menyetujui akan menggambarkan teks yang secara bawaan tidak dikirim server.

## Catatan implementasi: issue #634

Tiga irisan membangun ADR ini: bahasa persetujuan di `apps/cms`, mekanisme locale dan permukaan terjemahan pertama di `apps/storefront`, dan integrasi keduanya. Bila pekerjaan itu mengambil pilihan yang dibiarkan terbuka oleh keputusan, menemukan sesuatu, atau berhenti sebelum tuntas, hal itu dicatat di sini.

**Pilihan yang dibiarkan terbuka oleh keputusan**

- **Katalog Indonesia menentukan bentuknya.** `apps/storefront/src/i18n/id/` memegang kunci dan tipenya, dan `apps/storefront/src/i18n/en/` harus memenuhinya. `i18n-catalog.test.ts` membandingkan kunci dan parameter fungsi tiap bahasa dengan milik bahasa Indonesia, sehingga kunci yang hanya ada di satu bahasa menggagalkan uji dan pemeriksaan tipe.
- **Alias, bukan sakelar saat runtime.** `apps/storefront/integrations/locale.mjs` mengarahkan `@i18n/catalog` ke katalog build itu, dan `apps/storefront/tsconfig.json` memetakannya ke `id` untuk pemeriksa tipe. Tiga tempat mengimpor katalog Indonesia lewat path, masing-masing disengaja: `apps/storefront/src/lib/push-pelanggan.ts` mengambil tipe pesan galat darinya, proses keluar di `/akun` belum diterjemahkan dan menampilkan pesan galat Indonesia, dan rute yang menerbitkan worker push memerlukan literal Indonesia yang digantinya.
- **Sumber worker tidak disunting per bahasa.** `sw-notifikasi.js` tetap satu berkas yang sudah ditinjau. Rute yang menerbitkannya mengganti dua literal cadangannya dengan milik katalog, dan build gagal kecuali tiap literal muncul tepat satu kali.
- **`textLocale` hanya dikirim ke backend yang menerbitkan `consentTextVersions`.** Karena itu build `id` baru mengirim ke backend lama persis apa yang dikirim build sebelumnya (D7).
- **Halaman yang bahasanya tidak punya versi di backend menyembunyikan opt-in dan mempertahankan daftar perangkat,** sehingga pelanggan tetap bisa menghapus perangkat.

**Yang ditemukan pekerjaan ini**

- **Pencabutan bisa gagal karena versinya.** Permintaan yang hanya mematikan tujuan diperiksa `textVersion`-nya sebatas tipe. Nilai kosong atau terlalu panjang melanggar CHECK kolom dan dijawab dengan galat server, dan string lain apa pun disimpan serta ditulis ke event audit. Versi yang dikirim bersama pencabutan kini harus berbentuk benar, dan versi usang tetap diterima. Cacat ini lebih tua daripada ADR ini.
- **Bahasa notifikasi tidak mengikuti teks persetujuan.** Temuan itu melahirkan D9.
- **Tiap versi ditulis di tiga tempat:** katalog storefront, stub push, dan konstanta CMS. Uji kini menjaga ketiganya sama, dan menjaga contoh layar kunci tiap teks persetujuan sama dengan judul server dalam bahasa itu.
- **Sebuah impor bisa mengubah urutan stylesheet halaman.** Astro mengurutkan tautan stylesheet sebuah halaman menurut posisi tiap impor di dalam pengimpornya. Impor katalog semula menjadi impor pertama `apps/storefront/src/layouts/BaseLayout.astro`, sehingga stylesheet dasar tertaut setelah `toko.css` di 121 halaman build bawaan (60 dari 108 di `toko`, 61 dari 69 di `berita`), sementara setiap berkas CSS tetap identik byte demi byte. Impor itu kini berada di urutan terakhir, tempat ia tidak menggeser impor lain.
- **Catatan footer menyebut bahasa dokumen yang salah.** Footer diakhiri dengan catatan `Bahasa Indonesia · html lang="id"`. Pada halaman terjemahan build `en`, dokumennya `<html lang="en">`, sehingga di sana catatan itu kini berbunyi `Bahasa Indonesia · lang="id"`, yaitu atribut yang dibawa footer sendiri pada halaman itu.

**Yang tidak ditutup**

- Pada tampilan "aktif", halaman menampilkan teks persetujuan dan versi bahasanya sendiri, juga bila persetujuan tersimpan dibuat di bawah bahasa lain. Itu memerlukan satu akun yang dipakai di dua build. Catatan server tetap menyimpan bahasa yang sebenarnya.
- Run peramban untuk build `en` adalah bukti yang dicatat di pull request, bukan leg CI (D8).
- Setiap tautan di halaman terjemahan menuju halaman yang masih berbahasa Indonesia: pesanan, kotak pesan, masuk, daftar, halaman akun, dan panduan pasang. Tautan itu tidak membawa penanda bahasa.
- Tinjauan penasihat hukum atas kedua teks dan UAT perangkat fisik tetap menjadi urusan produk turunan (ADR-0048 D8, ADR-0024).

**Identitas kebutuhan**

- `CAP-634-01`: sebuah build storefront punya satu bahasa antarmuka, dipilih saat build.
- `REQ-634-01`: `SITE_LOCALE` menerima `id` dan `en`, berbawaan `id`, dan menggagalkan build untuk nilai lain (`TST-634-01`: `locale-config.test.ts`).
- `REQ-634-02`: build bawaan tidak berubah (`TST-634-02`: `locale-build-smoke.test.ts` dan tiga leg profil).
- `REQ-634-03`: tiap bahasa punya semua kunci katalog, dengan parameter yang sama dan tanpa teks kosong (`TST-634-03`: `i18n-catalog.test.ts`).
- `REQ-634-04`: build `en` merender `/akun/notifikasi` dalam bahasa Inggris dengan atribut bahasa yang jujur (`TST-634-04`: `locale-build-smoke.test.ts`, `push-localize-worker.test.ts`).
- `REQ-634-05`: persetujuan mencatat bahasa dan versi teks yang ditampilkan, dan tiap bahasa punya versi berlakunya sendiri (`TST-634-05`: `commerce-customer-push.test.ts`, tiga berkas integrasi `commerce-customer-push*`, `push-locale.test.ts`).
- `REQ-634-06`: build dan backend lama dan baru tetap bekerja bersama (`TST-634-06`: `push-locale.test.ts`, berkas integrasi rute).
- `REQ-634-07`: notifikasi ditulis dalam bahasa persetujuan (`TST-634-07`: `commerce-customer-push-fanout.test.ts` dan berkas integrasinya).
- `REQ-634-08`: versi yang dikirim bersama pencabutan boleh usang tetapi tidak boleh cacat bentuk (`TST-634-08`: `commerce-customer-push.test.ts`, berkas integrasi rute).

## Konsekuensi

- Build bawaan tidak berubah: rute, teks, dan atribut bahasa yang sama. Buktinya adalah perbandingan HTML hasil build sebelum dan sesudah, dengan nama aset ber-hash dikesampingkan.
- Build `en` ada dan jujur bahwa ia sebagian: satu permukaan berbahasa Inggris, sisanya Indonesia dan ditandai demikian.
- Aturan "setiap string yang menghadap pengguna berbahasa Indonesia" berubah menjadi "string tinggal di katalog, dan bentuk `id`-nya adalah bawaan". [`docs/ui-ux.md`](../ui-ux.id.md) dan skill storefront membawa aturan baru itu. Permukaan yang belum dipindah tetap memuat teks Indonesia di tempatnya.
- Kontrak push bertambah tiga field, dan satu migrasi skema ditambahkan. Keduanya aditif.
- Notifikasi ditulis dalam bahasa persetujuan (D9), dan locale bawaan tenant tidak lagi memilihnya. Tenant yang locale bawaannya bukan Indonesia kini mengirim teks Indonesia kepada pelanggan yang menyetujui teks persetujuan Indonesia.
- Memindahkan permukaan sisanya, menerjemahkan header dan footer bersama, run end-to-end `en` di CI, admin CMS, konten seed, dan beberapa bahasa dalam satu build semuanya di luar ADR ini.
