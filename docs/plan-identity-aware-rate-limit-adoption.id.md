🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](plan-identity-aware-rate-limit-adoption.md)

<!-- i18n-source-hash: sha256:807f2608a40e99d657a622445b009d67dd5204320db19913d49efe321108df3a -->

# Rencana: mengadopsi rate limiting sadar-identitas dari upstream, beserta regresi profilnya (issue #600)

Ini rencana, bukan adopsi. Tidak ada runtime yang berubah: tidak ada perubahan di bawah `apps/cms/src/**`, tidak ada migrasi, tidak ada tambalan pada limiter, tidak ada gerbang baru dan tidak ada ADR baru. Dokumen ini mencatat apa yang harus benar sebelum template ini mengambil pekerjaan rate limit dari upstream, bagaimana cara mengambilnya, apa yang harus diuji saat itu, dan apa yang belum diketahui. [Issue #600](https://github.com/ahliweb/awcms-one/issues/600) sendiri menyatakannya: "no changes to runtime now".

**Sejak 23 Desember 2026** koreksinya dan limiter sadar-identitas yang pertama sudah ada di sini, dibawa sinkron AWCMS v11.0.0. [Bagian 11](#11-catatan-sinkron-awcms-v1100-23-desember-2026) mencatat apa yang tiba dan apa yang ditunjukkan kasus-kasus regresinya.

Setiap pernyataan diberi tanda:

- **observed** (teramati) - dibaca dari berkas, keluaran perintah atau issue pada tanggal yang disebut, oleh penulis dokumen ini;
- **assumed** (diasumsikan) - disimpulkan dari yang teramati, tidak diperiksa dengan menjalankan apa pun;
- **unknown** (belum diketahui) - tidak terbaca atau belum diputuskan. Tidak ada yang bertanda unknown diisi dengan tebakan.

**Tidak ada isi dokumen ini yang dijalankan terhadap deployment, database atau Redis.** Tidak ada hasil leg local-CI, suite tes atau UAT yang dilaporkan di sini, karena tidak ada yang dijalankan untuk dokumen ini.

## 1. Baseline yang disematkan

Dibaca pada **2 Desember 2026**.

| Apa | Nilai | Tanda |
| --- | --- | --- |
| Repositori ini, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` | observed |
| Revisi upstream yang tertanam di `apps/cms` (`ahliweb/awcms`) | `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8`, di-commit di upstream 30 November 2026 17.37 UTC | observed |
| Versi AWCMS revisi itu | v10.12.0 (`apps/cms/package.json`) | observed |
| Tag rilis upstream v10.12.0 | `765e52c7aca35e91a57ed24fc04a035176a32c95`; revisi yang tertanam lebih baru daripada tag itu dan bukan rilis bertag | observed |
| `main` upstream saat dibaca | `c0311993ff796ee6e29dfca82d1bc137fedcf333` (1 Desember 2026 23.17 UTC), 73 commit di depan revisi yang tertanam, masih versi 10.12.0 di `package.json`-nya | observed |
| `apps/cms/src/lib/security/rate-limit.ts` di repositori ini | identik byte demi byte dengan berkas upstream pada revisi yang tertanam (`cmp` terhadap berkas yang diambil pada SHA itu) | observed |

### 1.1 Empat issue upstream, sebagaimana dibaca pada 2 Desember 2026

| Issue upstream | Status | Apa yang benar-benar ada | Ada di revisi yang tertanam? |
| --- | --- | --- | --- |
| [ahliweb/awcms#1503](https://github.com/ahliweb/awcms/issues/1503) - jumlah instance efektif adalah replika x `APP_PROCESS_COUNT`; di atas 1 gagal tertutup tanpa Redis | **closed, completed**, 1 Desember 2026 | Diimplementasikan oleh PR upstream #1567, di-merge sebagai `ed2e66edeab23f0deecea92ea5bfce198ef20245` | **Tidak** (observed: revisi yang tertanam 39 commit di belakang merge itu) |
| [ahliweb/awcms#1540](https://github.com/ahliweb/awcms/issues/1540) - siklus hidup counter bersama dan atomisitas refund | **open** | PR upstream #1557 ("bounded counter lifetime and non-minting refunds") sudah di-merge sebagai `f4199f81666182b68b99f144e3af998661b61a57`. Issue tetap terbuka untuk suite Redis nyata di CI (PR upstream #1702, open) dan uji dua proses. Komentar pemilik 30 November 2026 menerima refund yang tidak idempoten per tagihan sebagai deviasi terdokumentasi. | **Tidak** (observed: 26 commit di belakang merge itu) |
| [ahliweb/awcms#1541](https://github.com/ahliweb/awcms/issues/1541) - admission multi-dimensi sadar-identitas dan kontrak kebijakan | **closed, completed**, 1 Desember 2026, **hanya sebagai hasil riset dan spesifikasi** | Dua dokumen di-merge oleh PR upstream #1587 (`99b3d57464b11d3267588a683e51b080263d969b`): [identity-aware-resource-admission-research.md](https://github.com/ahliweb/awcms/blob/99b3d57464b11d3267588a683e51b080263d969b/docs/awcms/identity-aware-resource-admission-research.md) dan [resource-admission-specification.md](https://github.com/ahliweb/awcms/blob/99b3d57464b11d3267588a683e51b080263d969b/docs/awcms/resource-admission-specification.md). Kepala spesifikasi itu sendiri berbunyi: versi 0.1.0, "PROPOSED specification, pre-Gate 9. Not an accepted ADR, not an implemented feature". Komentar penutupnya menyatakan setiap tindak lanjut implementasi menjadi issue kecil tersendiri setelah Gate 9. | **Tidak** (observed: 56 commit di belakang merge itu) |
| [ahliweb/awcms#1508](https://github.com/ahliweb/awcms/issues/1508) - koherensi dua proses, kegagalan dan pengukuran skala untuk `awcms` ADR-0172 | **open** | Tidak ada pull request tertaut dan tidak ada komentar | tidak berlaku |

Tiga konsekuensi, semuanya observed:

1. **Tidak satu pun dari keempatnya ada di repositori ini hari ini.** Revisi yang tertanam mendahului setiap merge di atas.
2. **Tidak ada rilis upstream yang memuat salah satunya.** Tag upstream terbaru adalah v10.12.0, yang lebih tua daripada revisi yang tertanam.
3. **Bagian sadar-identitas belum punya implementasi maupun ADR yang diterima di upstream.** Penutupan #1541 menghasilkan dokumen. `docs/adr/` upstream pada revisi `main` di atas berakhir di `awcms` ADR-0176 dan tidak memuat ADR tentang admission sadar-identitas; ADR diterima yang relevan adalah `awcms` ADR-0066 upstream (rate limiting bersama) dan `awcms` ADR-0172 (lebih dari satu proses per node).

Jadi judul rencana ini menyebut pekerjaan yang, untuk separuh sadar-identitasnya, **masih menunggu upstream**. Bagian 3 menyebut persis apa yang ditunggu.

Dua komentar pemilik di issue #600 (1 Desember 2026) mencatat #1541 masih terbuka dan mendaftar enam pemanggil `commerce`. Keduanya digantikan dokumen ini: #1541 ditutup belakangan pada hari yang sama sebagai spesifikasi, dan inventaris pemanggil di bagian 2 lebih besar.

## 2. Inventaris: pemanggil limiter dan idempotency di `commerce`

Diambil dari tree pada baseline, dengan `grep` atas `apps/cms/src/modules/commerce/**` dan `apps/cms/src/pages/api/v1/commerce/**` untuk impor `lib/security/rate-limit` dan untuk `checkRateLimit`, `checkSharedRateLimit`, `refundSharedRateLimit`, `resolveClientIp`, `declaredInstanceCount`, `requireIdempotencyKey`, `computeRequestHash`, `RATE_LIMITED` dan `Retry-After`. Hitungan di bawah adalah hitungan berkas yang cocok; kolom kunci bucket adalah template literal sebagaimana tertulis di sumber.

### 2.1 Permukaan yang diandalkan para pemanggil

`apps/cms/src/lib/security/rate-limit.ts` pada revisi yang tertanam mengekspor (observed): tipe `RateLimitConfig` (`maxAttempts`, `windowMs`) dan `RateLimitResult` (`allowed`, atau `retryAfterSec`); `checkRateLimit(key, config, now?)`; `checkSharedRateLimit(key, config, now?, deps?)`; `refundSharedRateLimit(key, config, now?, deps?)`; `resolveClientIp(request, clientAddress)`; `selectForwardedEntry`; `DEFAULT_TRUSTED_PROXY_HOP_COUNT`; `declaredInstanceCount(env?)`; dan tiga seam tes.

Dibandingkan dengan berkas yang sama di `main` upstream `c0311993` (observed, dengan membaca keduanya): daftar ekspornya dua belas nama yang sama, daftar parameter kelima fungsi di atas tidak berubah, dan kedua tipenya identik. Berkasnya tumbuh dari 492 menjadi 576 baris, jadi perilaku di dalam fungsi-fungsi itu berubah (pekerjaan #1540 dan #1503). **Assumed**: dua perubahan yang sudah di-merge itu tidak memerlukan suntingan sumber `commerce`, karena tidak ada signature yang bergeser. Ini belum diverifikasi dengan typecheck terhadap revisi itu.

Perilaku pada revisi yang tertanam yang diandalkan rencana regresi (observed, dari berkasnya):

- Satu limiter fixed-window dengan kunci berupa string yang dibangun pemanggil. Tidak ada parameter identitas, tenant atau kebijakan.
- `checkSharedRateLimit` menghitung di Redis bila Redis dikonfigurasi dan jatuh ke map in-process bila tidak.
- Bila Redis dikonfigurasi tetapi gagal, ia **mengizinkan** permintaan (fail open), dengan timeout perintah 250 ms. Berkasnya menyatakan ini disengaja.
- Kunci Redis dibangun dengan namespace `rate-limit` dan scope `global`: limiter tidak meneruskan tenant ke pembangun kunci, jadi pemisahan tenant hanya ada bila pemanggil memasukkan tenant ke dalam kuncinya.
- `resolveClientIp` membaca `X-Forwarded-For` hanya bila `TRUSTED_PROXY_ENABLED=true`, dihitung dari kanan sebanyak `TRUSTED_PROXY_HOP_COUNT`; selain itu ia mengembalikan alamat socket.

### 2.2 Pemanggil limiter di modul `commerce` (enam berkas, observed)

| Berkas di bawah `apps/cms/src/modules/commerce/application/` | Memakai | Kunci bucket |
| --- | --- | --- |
| `segment-http.ts` | `checkRateLimit` (satu-satunya panggilan in-process di `commerce`) | dibangun pemanggil |
| `stored-value-tender.ts` | `checkSharedRateLimit` | `stored-value-lookup:${tenantId}:${actorTenantUserId}` |
| `booking-pos.ts` | `checkSharedRateLimit` (tiga panggilan), `refundSharedRateLimit` (satu-satunya refund di `commerce`) | dibangun pemanggil |
| `customer-push-http.ts` | `checkSharedRateLimit` (lima panggilan), `resolveClientIp` | `${scope}:${clientIp}` dan `commerce:push:{subscribe,revoke,preferences}:account:${…}` |
| `public-commerce-preflight.ts` | `checkSharedRateLimit`, `resolveClientIp` | `${limiterKey}:${clientIp}` (preflight CORS setiap rute commerce publik) |
| `crm-lead-link-http.ts` | hanya `resolveClientIp` | tidak ada |

### 2.3 Pemanggil limiter di antara rute `commerce` (empat puluh berkas, observed)

Komentar inventaris pemilik di issue #600 hanya mendaftar enam berkas modul. Berkas rute di bawah `apps/cms/src/pages/api/v1/commerce/` juga mengimpor limiter secara langsung: **40 dari 224 berkas rute direktori itu**, 37 di antaranya di bawah `storefront/`. Tiga puluh delapan memanggil `checkSharedRateLimit` (47 titik panggil) dan tiga puluh delapan memanggil `resolveClientIp`; tidak ada yang memanggil `checkRateLimit`, `refundSharedRateLimit` atau `declaredInstanceCount`. Inilah daftar yang diperiksa ulang ketika sebuah signature bergeser.

| Berkas rute di bawah `apps/cms/src/pages/api/v1/commerce/` | Dimensi di kunci bucket |
| --- | --- |
| `products/import.ts`, `products/export.csv.ts` | tidak ada: hanya `resolveClientIp`, tanpa bucket |
| `webhooks/[provider]/[endpointToken].ts` | IP klien |
| `storefront/cart/quote.ts`, `storefront/reviews/index.ts`, `storefront/document-links/[token].ts`, `storefront/products/[productId]/download.ts` | IP klien |
| `storefront/orders/index.ts` | IP klien, lalu nomor telepon |
| `storefront/orders/[orderCode]/index.ts`, `storefront/orders/[orderCode]/cancel.ts`, `storefront/orders/[orderCode]/payment-confirmations.ts`, `storefront/orders/[orderCode]/payment-gateway/sessions.ts` | IP klien |
| `storefront/booking/availability.ts`, `storefront/booking/offerings.ts`, `storefront/booking/quote.ts`, `storefront/booking/reservations/[orderCode].ts`, `storefront/booking/reservations/[orderCode]/cancellation-quote.ts` | IP klien |
| `storefront/booking/reservations/index.ts` | IP klien, lalu nomor telepon |
| `storefront/booking/reservations/[orderCode]/cancel.ts` | IP klien, nomor telepon, nomor telepon dengan pesanan |
| `storefront/account/otp/request.ts`, `storefront/account/otp/verify.ts` | IP klien |
| `storefront/account/addresses/index.ts`, `storefront/account/addresses/[id].ts`, `storefront/account/addresses/[id]/default.ts` | IP klien |
| `storefront/account/affiliate/index.ts`, `storefront/account/affiliate/commissions.ts` | IP klien |
| `storefront/account/conversations/index.ts`, `storefront/account/conversations/[id]/messages.ts` | IP klien, lalu id akun pelanggan |
| `storefront/account/conversations/[id]/index.ts` | IP klien |
| `storefront/account/entitlements/index.ts`, `storefront/account/entitlements/check.ts`, `storefront/account/loyalty/index.ts`, `storefront/account/reviews/index.ts` | IP klien |
| `storefront/account/orders/index.ts`, `storefront/account/orders/[orderCode].ts` | IP klien |
| `storefront/account/wishlist/index.ts`, `storefront/account/wishlist/[productId].ts` | IP klien |
| `storefront/account/privacy/otp.ts` | IP klien, lalu id akun pelanggan |
| `storefront/account/privacy/export.ts`, `storefront/account/privacy/erasure.ts` | hanya id akun pelanggan |

Yang ditunjukkan inventaris (observed kecuali ditandai lain):

- **Sebagian besar bucket `commerce` berkunci IP klien saja**, termasuk rute yang sudah memegang sesi pelanggan terverifikasi (pembacaan `storefront/account/**`). Itulah paparan NAT bersama yang digambarkan spesifikasi upstream untuk rutenya sendiri: banyak pembeli di balik satu alamat berbagi satu jatah.
- **Hanya satu bucket `commerce` yang memuat tenant** (`stored-value-lookup`). Bucket berkunci IP dan berkunci telepon tidak memuat tenant, dan limiter tidak menambahkannya. **Assumed** dari string kuncinya: pada deployment yang melayani lebih dari satu tenant, bucket itu dipakai bersama lintas tenant untuk alamat atau nomor telepon yang sama. Apakah itu disengaja **unknown**; tidak diputuskan di tempat mana pun yang bisa dibaca dokumen ini.
- Id akun pelanggan dipakai sebagai bucket kedua di enam tempat (kiriman percakapan, rute privasi, rute push). Itulah pola yang akan digeneralisasi oleh dimensi identitas.
- `commerce` tidak pernah memanggil `declaredInstanceCount`, fungsi yang ditulis ulang upstream #1503.
- `refundSharedRateLimit` punya tepat satu pemanggil `commerce`, `booking-pos.ts`. PR upstream #1557 mengubah semantik refund, jadi berkas itulah yang dibaca pertama setelah sinkron yang membawanya.

### 2.4 Batas yang dibaca modul ini dari environment (observed)

Semua ada di `apps/cms/.env.example`, semuanya default berkomentar, tidak satu pun rahasia: `COMMERCE_WEBHOOK_RATE_LIMIT_MAX`, `COMMERCE_WEBHOOK_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_STOREFRONT_RATE_LIMIT_MAX`, `COMMERCE_STOREFRONT_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_MAX_PER_PHONE`, `COMMERCE_ORDER_CREATE_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_EMAIL`, `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_WINDOW_SEC`, `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP`, `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_WINDOW_SEC` dan `COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX`. Bentuk deployment dibaca dari `APP_INSTANCE_COUNT`, `REDIS_ENABLED`, `REDIS_URL`, `TRUSTED_PROXY_ENABLED` dan `TRUSTED_PROXY_HOP_COUNT`, yang milik upstream.

Ini default template. Produk turunan yang butuh batas checkout atau provider yang berbeda mengaturnya di deployment-nya sendiri (bagian 6).

### 2.5 Pemanggil idempotency (observed)

- `computeRequestHash` milik upstream (`apps/cms/src/modules/_shared/idempotency.ts`). Ia dipanggil di 26 berkas modul `commerce` dan 11 berkas rute `commerce`.
- `requireIdempotencyKey` **bukan** ekspor upstream: `commerce` mendeklarasikannya empat kali, di `expense-http.ts`, `register-http.ts`, `documents-http.ts` dan `booking-adapter-http.ts` (semuanya di bawah `apps/cms/src/modules/commerce/application/`), dan 44 berkas rute memakai salah satunya.
- Tiga berkas modul membaca header itu secara literal (`customer-subject-http.ts`, `register-http.ts`, `storefront-idempotency-http.ts`), begitu pula 17 berkas rute.
- `apps/cms/tests/support/commerce-contract-parity-exemptions.ts` memuat **satu** entri, dibaca dari berkasnya: `missing429: ["POST /api/v1/commerce/quotations/{id}/convert"]`; tiga daftar lainnya (`retryAfterUndeclared`, `keyUndeclared`, `keyUnread`) kosong. [Issue #557](https://github.com/ahliweb/awcms-one/issues/557) sudah ditutup (30 November 2026). Issue itu mengadopsi `429`, `Retry-After` dan `Idempotency-Key` yang dideklarasikan di kontrak dan fixture; ia tidak mengubah perilaku batas mana pun, dan rencana ini tidak membukanya kembali.

Kebijakan sadar-identitas menyentuh idempotency di satu tempat saja (**assumed**, dari spesifikasi upstream, yang mencantumkan "idempotency" di antara hal yang harus didefinisikan sebuah kebijakan): apakah permintaan ulang dengan kunci yang sama ditagih lagi. Hari ini sebuah replay ditagih oleh setiap bucket IP di atas, karena bucket diperiksa sebelum kunci dibaca. Itu perilaku yang dipatok di regresi (bagian 5, kasus R5), bukan diubah di sini.

## 3. Apa yang ditunggu adopsi

Adopsi punya dua separuh dengan kesiapan berbeda.

**Separuh A: koreksi yang sudah di-merge di upstream** (#1503 dan bagian #1540 yang sudah di-merge). Keduanya kode di `main` upstream, bukan di tag rilis. Keduanya tiba bersama sinkron subtree biasa berikutnya, apa pun alasannya. Rencana ini menambah satu syarat pada sinkron itu: pemeriksaan bagian 5 yang berlaku untuk limiter hari ini (R1 sampai R4 dan R6) dijalankan di dalamnya, karena itulah sinkron pertama yang mengubah perilaku counter bersama di bawah pemanggil `commerce`.

**Separuh B: admission sadar-identitas** (pokok #1541). Ia menunggu semua hal berikut, yang hari ini belum ada satu pun (observed pada 2 Desember 2026):

1. **ADR upstream yang diterima** untuk admission sadar-identitas. Hari ini yang ada adalah spesifikasi usulan versi 0.1.0, yang menyebut dirinya pre-Gate 9.
2. **Issue implementasi** upstream, dibuka setelah Gate 9 upstream, beserta kodenya yang sudah di-merge. Nomornya unknown karena belum ada.
3. **Tag rilis** upstream yang memuat kode itu, dan commit immutable yang ditunjuknya. Rencana ini menyematkan commit, tidak pernah branch.
4. **Pengukuran dua proses** upstream (#1508), karena itu acceptance upstream sendiri untuk menjalankan lebih dari satu proses, dan limiter bersama baru bermakna di sana.
5. **Gate 9** repositori ini sendiri (Definition of Ready) untuk satu issue sinkron dan implementasi yang berlingkup jelas. Definition of Done issue meminta issue itu "after Gate 9"; issue itu tidak dibuat oleh rencana ini, karena ia akan menyebut kontrak yang belum diterbitkan upstream.

Sampai butir 1 sampai 3 ada, keadaan jujurnya: **template ini merencanakan adopsi dan tidak mengadopsi apa pun yang sadar-identitas.** Perubahan `commerce` yang mendahului spesifikasi (misalnya menambah argumen identitas rancangan sendiri) akan menjadi kebijakan lokal yang kelak bisa dibantah upstream.

## 4. Cara mengadopsinya: satu aturan, tanpa fork

**Limiter bersama tidak di-fork, tidak ditambal dan tidak dibungkus dengan limiter kedua di repositori ini.** `apps/cms/src/lib/security/rate-limit.ts` adalah berkas upstream dan tetap identik byte demi byte dengan revisi yang disinkronkan, seperti hari ini (bagian 1). Berkas itu tidak ada di daftar divergensi lokal di [`AGENTS.md`](../AGENTS.md), dan rencana ini tidak menambah entri ke daftar itu. Yang dimiliki repositori ini adalah pemanggil `commerce` di bagian 2: bucket mana yang diminta sebuah rute, dan dengan kunci apa.

`AGENTS.md` ("What is, and is not, this repo's to edit") menyatakan aturan yang diikuti (dikutip dari sumber berbahasa Inggris, yang otoritatif):

> Changes that belong upstream — a fix to `awcms` shared infrastructure, a change to a module `awcms` itself owns — should be made there and pulled in via the sync above, not patched locally in a way that a future `git subtree pull` will conflict with or silently overwrite.

dan aturan template-only-nya ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)) menambahkan: "do not use a consumer request as a reason to create another local divergence."

Mekanismenya adalah perintah sinkron yang terdokumentasi, `git subtree pull --prefix=apps/cms awcms main`, dan pull request-nya di-merge dengan **merge commit**. `AGENTS.md` ("The one rule that protects every future sync"):

> **A pull request that syncs `apps/cms/` from upstream (a `git subtree pull`) must be merged with a MERGE COMMIT — never squashed, never rebased.**
>
> This is not a style preference; it is a mechanical trap. `git subtree pull` works by finding the merge base between this repo's history and upstream's, and replaying upstream's commits on top of it. Squashing that pull collapses every one of those upstream commits into one synthetic commit that git did not create through a merge — which destroys the merge base the _next_ `git subtree pull` needs to find. Every future sync after that then conflicts against history git can no longer line up, and the damage is not obvious at the time: the squashed PR merges cleanly, CI is green, and the break only surfaces the next time someone tries to pull from upstream, far from the commit that caused it.

Ringkasnya dalam bahasa Indonesia: `git subtree pull` mencari merge base antara riwayat repositori ini dan riwayat upstream; squash melebur semua commit upstream menjadi satu commit sintetis sehingga merge base untuk sinkron berikutnya hilang, dan kerusakannya baru terlihat pada sinkron berikutnya, jauh dari commit penyebabnya.

Pengaturan merge repositori ini sudah menolak squash dan rebase, sebagaimana dicatat bagian yang sama.

Urutan sinkron adopsi, ketika bagian 3 mengizinkannya:

1. Catat commit upstream tujuan sinkron dan tag rilis yang memuatnya, di baris "Last sync" `AGENTS.md`, seperti setiap sinkron.
2. `git subtree pull --prefix=apps/cms awcms main`, lalu `bun install` di root sebelum pemformatan apa pun.
3. Jalankan `typecheck` di `apps/cms` lebih dulu. Signature limiter yang bergeser terlihat di sana dalam hitungan detik, di setiap berkas bagian 2.
4. Bila ada signature yang bergeser, sunting hanya pemanggil `commerce`. Untuk tiap pemanggil, putuskan apa arti identitas di titik itu: rute akun storefront memegang sesi pelanggan (bearer `cs_` dari [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)), rute POS memegang sesi staf, dan webhook atau rute storefront anonim tidak memegang keduanya. Rute tanpa identitas terverifikasi tidak boleh meneruskan identitas yang diklaim (nomor telepon dari body, header tenant) seolah-olah terverifikasi.
5. Regenerasi, jangan merge dengan tangan, artefak yang disentuh sinkron: bundle OpenAPI, paket fixture kontrak (`api:fixtures:generate`), inventaris hasil generasi. Bekukan ulang consumer contract storefront (`tests/fixtures/storefront-consumer-contract.json`) hanya bila bentuk operasi yang dikonsumsi bergeser, dan sebutkan alasannya.
6. Pastikan `apps/cms/src/lib/security/rate-limit.ts` identik byte demi byte dengan milik upstream pada commit yang disinkronkan, dan `apps/cms/tests/support/commerce-contract-parity-exemptions.ts` tidak bertambah.
7. Tulis changeset dan catatan upgrade konsumen (bagian 7.3) di pull request yang sama.

Menurut alur pengembangan produk di `AGENTS.md`, perubahan pemanggil pada langkah 4 adalah pekerjaan langkah 11.2 (backend) atas kontrak yang sudah harus digambarkan langkah 8. Respons baru yang bisa diterima pembeli (misalnya `503` untuk dependensi yang tidak tersedia, yang dibahas spesifikasi upstream) adalah perubahan kontrak lebih dulu.

## 5. Rencana regresi sintetis (spesifikasi saja)

Ini spesifikasi uji. Tidak ada kode tes yang ditambahkan rencana ini, dan tidak satu pun kasus ini pernah dijalankan. Tiap kasus menyebut lapisan tempatnya, supaya issue implementasi bisa menempatkannya; bila perilakunya sudah milik upstream, kasusnya milik upstream dan repositori ini hanya memakai hasilnya.

Penyiapan bersama untuk setiap kasus: tenant sintetis, alamat sintetis dari rentang dokumentasi, nomor telepon dan alamat e-mail sintetis dari domain placeholder, batas rendah yang diatur lewat variabel bagian 2.4 supaya sebuah kasus butuh sedikit permintaan, dan jam yang diinjeksi bila limiter menerimanya (`now`). Tanpa data pelanggan nyata, tanpa ambang produksi.

### R1. NAT bersama: banyak klien di balik satu alamat

- **Given** deployment dengan `TRUSTED_PROXY_ENABLED=true` dan `TRUSTED_PROXY_HOP_COUNT` yang benar, serta dua puluh pembeli sintetis yang semuanya datang dari satu alamat klien,
- **When** masing-masing mengirim permintaan ke rute anonim berkunci IP (cart quote) dan ke rute akun berkunci IP (daftar pesanan) dengan sesi pelanggan sah miliknya sendiri,
- **Then, pada revisi yang tertanam (mematok perilaku hari ini)**, kedua puluhnya berbagi satu jatah per rute, permintaan setelah batas adalah `429 RATE_LIMITED` dengan `Retry-After`, dan pembeli dari alamat kedua tidak terdampak.
- **Then, setelah adopsi sadar-identitas**, pembeli terautentikasi tidak ditolak hanya karena pembeli lain di balik alamat yang sama menghabiskan jatah bersama, sementara rute anonim tetap terbatas per alamat dan agregat untuk alamat itu tetap terbatas.
- **And** permintaan yang memalsukan `X-Forwarded-For` dengan entri tambahan di sisi kiri dihitung di bawah alamat yang sama seperti sebelumnya (tes `rate-limit-trusted-proxy` upstream memiliki aritmetikanya; kasus ini memeriksa satu rute `commerce` dari ujung ke ujung).

Lapisan: integrasi `apps/cms`, satu rute anonim dan satu rute akun.

### R2. Isolasi tenant

- **Given** dua tenant sintetis di satu deployment, masing-masing dengan origin storefront, dan satu alamat klien yang berbelanja di keduanya,
- **When** alamat itu menghabiskan sebuah bucket di tenant A,
- **Then** kasus mencatat apakah tenant B ditolak. Pada revisi yang tertanam, string kuncinya memprediksi ya, untuk bucket berkunci IP dan berkunci telepon (bagian 2.3). Kasus ini ada untuk mengubah prediksi itu menjadi pengamatan dan untuk memegang apa pun yang kemudian diputuskan kebijakan upstream.
- **And** tidak ada respons, baris log atau kunci yang membuka pengenal tenant A kepada tenant B; row-level security tidak terpengaruh hasil limiter apa pun: permintaan yang diizinkan tetap hanya membaca baris tenant-nya sendiri.
- **And** satu-satunya bucket berkunci tenant (`stored-value-lookup`) tetap terpisah per tenant dan per aktor.

Lapisan: integrasi `apps/cms` terhadap PostgreSQL yang sudah dimigrasi di bawah RLS.

### R3. `429`, `Retry-After` dan retry

- **Given** rute yang batasnya diatur N,
- **When** klien mengirim N + 1 permintaan dalam satu jendela,
- **Then** yang terakhir adalah `429` dengan kode error `RATE_LIMITED` dan `Retry-After` paling sedikit 1 detik dan tidak lebih dari jendelanya, dan header CORS yang dibutuhkan browser untuk membacanya ada pada panggilan storefront lintas origin.
- **When** klien menunggu `Retry-After` detik lalu mencoba lagi,
- **Then** percobaan ulang itu diterima.
- **And** dokumen OpenAPI mendeklarasikan `429` dan `Retry-After` itu untuk operasinya, yang sudah diperiksa secara statis oleh `apps/cms/tests/openapi-rate-limit-and-idempotency-declared.test.ts`, dan fixture tempat storefront diuji punya bentuk yang dideklarasikan (ADR-0058 D3: stub tidak boleh mengarang `429` yang tidak dideklarasikan).
- **And, di storefront**, pembeli yang mendapat `429` pada formulir yang memutasi melihat pesan, penjaga single-flight melepas formulirnya, dan tidak ada yang mencoba ulang sendiri dalam loop.

Lapisan: tes kontrak dan integrasi `apps/cms`; tes unit storefront untuk penanganan di klien.

### R4. Redis padam

- **Given** deployment dengan `REDIS_ENABLED=true` dan `REDIS_URL` yang berhenti menjawab (koneksi ditolak pada satu run, menggantung melewati timeout perintah pada run lain),
- **When** permintaan mencapai rute yang memanggil `checkSharedRateLimit`,
- **Then, pada revisi yang tertanam**, tiap permintaan **diizinkan** dan tidak menambah latensi lebih dari timeout perintah, checkout dan verifikasi OTP tetap selesai, dan keadaan terdegradasi dilaporkan oleh `security:readiness`.
- **And** kontrol yang tidak bergantung pada Redis tetap berlaku: ledger idempotency di PostgreSQL dan lockout per identitas yang disebut upstream sebagai kontrol pengganti untuk jalur login-nya sendiri. Alur `commerce` mana yang punya kontrol setara yang independen dari Redis (verifikasi OTP yang paling penting) ditetapkan saat kasusnya ditulis; itu tidak dibaca untuk rencana ini.
- **When** Redis kembali,
- **Then** penghitungan berlanjut tanpa restart, dan tidak ada kunci counter yang tertinggal tanpa masa kedaluwarsa (pokok upstream #1540).
- **Setelah adopsi sadar-identitas**, kasus ini dibaca ulang terhadap kelas kegagalan yang diterima upstream: bucket mana yang tetap fail open, mana yang menjawab `503`, dan tidak ada rute `commerce` yang mengubah pemadaman menjadi penolakan yang tidak diminta kebijakan upstream.

Lapisan: integrasi `apps/cms` dengan klien palsu untuk revisi yang tertanam, seperti tes `shared-rate-limit` upstream sendiri; Redis nyata adalah suite upstream (#1540, PR #1702).

### R5. Replay idempoten di bawah batas

- **Given** operasi storefront yang memutasi dan menerima `Idempotency-Key`, dengan batas N,
- **When** klien mengulang satu permintaan dengan satu kunci lebih dari N kali,
- **Then** replay di dalam batas mengembalikan hasil pertama dan tidak membuat apa pun dua kali, dan kasus mencatat apakah replay di luar batas ditolak (pada revisi yang tertanam diperkirakan ya, karena bucket diperiksa lebih dulu).
- **And** replay yang ditolak membiarkan hasil pertama yang tersimpan tetap utuh, sehingga percobaan ulang setelah `Retry-After` tetap mengembalikannya.

Lapisan: integrasi `apps/cms`, di samping `commerce-storefront-idempotency`.

### R6. Terdistribusi: lebih dari satu proses atau replika

- **Given** dua proses aplikasi yang berbagi satu Redis dan satu batas N,
- **When** N + 1 permintaan untuk satu bucket dibagi ke keduanya,
- **Then** tepat permintaan di luar N yang ditolak, proses mana pun yang menerimanya.
- **Given** jumlah instance efektif di atas 1 dan tanpa Redis,
- **Then** `config:validate` menolak konfigurasinya (upstream #1503), sehingga batas yang berlipat tidak bisa ter-deploy diam-diam.
- **And** permintaan bersamaan di batas jendela tidak meloloskan lebih dari batas yang dinyatakan upstream untuk algoritmenya.

Lapisan: **milik upstream**. Tes dua proses nyata milik ahliweb/awcms#1503 dan #1508, dan suite Redis nyata milik #1540. Repositori ini tidak membangun harness kedua; ia memeriksa bahwa tes upstream tiba bersama sinkron dan lulus di dalam `local-ci/check-cms`, dan menambah satu bucket `commerce` ke kasus di repositori ini hanya bila tes upstream tidak menguji kunci buatan pemanggil dengan dua dimensi.

### R7. Tiga profil build dan storefront statis

- **Given** storefront yang dibangun dengan `SITE_PROFILE=toko`, `berita` dan `landing`,
- **When** build tiap profil dan run browsernya selesai terhadap backend yang sudah disinkronkan,
- **Then** `toko` tetap menyelesaikan checkout dan alur akun tanpa `429` tak terduga pada run normal; `berita` dan `landing`, yang tidak mengirim halaman commerce, tidak mengirim permintaan ke rute `commerce`; dan operasi yang dipanggil browser yang memang dipakai tiap profil (misalnya langganan buletin) menangani `429` seperti digambarkan R3. Daftar persis operasi itu per profil diambil dari consumer contract storefront yang dibekukan saat kasusnya ditulis, bukan dari kalimat ini.
- **And** storefront tetap statis: tidak ada profil yang mendapat rute server, cookie sesi atau limiter sendiri, dan build tetap berhasil ketika backend menjawab `429` untuk pembacaan saat build (build harus gagal dengan lantang atau memakai fallback yang terdokumentasi, tidak pernah menerbitkan halaman yang dibangun dari body error).

Lapisan: tes profil storefront sendiri serta leg `local-ci/check-*` dan `local-ci/e2e-*`.

### R8. `template:init`

- **Given** checkout sekali pakai dan `bun run template:init` untuk tiap profil,
- **When** selesai,
- **Then** tidak ada yang berubah di bawah `apps/cms/**` (aturan yang dinyatakan `AGENTS.md` untuk setiap flag), berkas limiter tetap identik byte demi byte dengan milik upstream, tidak ada variabel batas yang ditulis ulang ke nilai konsumen, dan suite root tree turunan itu sendiri lulus.

Lapisan: leg `local-ci/template-*`.

### 5.1 Dua bentuk deployment, keduanya wajib

Setiap kasus dari R1 sampai R5 dispesifikasikan untuk **satu proses tanpa Redis** (penghitungan in-process) dan untuk **Redis bersama**. Keduanya melewati jalur kode berbeda di fungsi yang sama. Observed: `compose.yaml` dan `compose.production.yaml` repositori ini tidak mendefinisikan layanan Redis, jadi bentuk Redis bersama bukan sesuatu yang disediakan jalur compose template ini hari ini; bagaimana host CI tepercaya menyediakannya untuk kasus-kasus ini unknown (bagian 9).

## 6. Siapa memiliki apa

| Urusan | Pemilik | Dasar |
| --- | --- | --- |
| Limiter, algoritmenya, masa hidup kunci, kelas kegagalan, skema kebijakan | `ahliweb/awcms` (upstream) | `AGENTS.md`: "Generic AWCMS foundation still follows upstream ownership." |
| Bucket mana yang diminta tiap rute `commerce`, batas default yang netral, kasus regresi bagian 5 | template ini | `AGENTS.md`: "Only reusable template capabilities belong here." |
| Kuota checkout sebuah produk, kontrak rate provider pembayaran atau kurir, kuota per pelanggan atau per paket | repositori produk turunan | ADR-0024; "Promotion is explicit": implementasi khusus konsumen tetap di repo konsumen |
| Tenant produksi, domain, rahasia, Redis produksi dan ACL-nya | repositori produk turunan | `AGENTS.md`: "No consumer runtime tenancy here." |
| User acceptance testing | repositori produk turunan | dikutip di bawah |

Soal UAT rencana ini tidak membuat aturan baru; `AGENTS.md` sudah menyatakannya:

> **UAT is not run in this repository** (owner decision, 2026-11-19): `awcms`, `awcms-astro` and `awcms-one` are upstream (this one a template), so UAT (step 14 of the development flow) is run in each implementing or derived project repository

Jadi tidak ada kriteria penerimaan adopsi yang berbunyi "UAT lulus di sini". Produk turunan yang menyetel batas untuk trafik nyatanya menjalankan penerimaan itu di repositorinya sendiri, dengan data dan ambangnya sendiri. Tidak ada isi rencana ini yang menetapkan ambang produksi.

Tidak ada kebijakan kuota khusus konsumen yang ditambahkan ke template ini. Bila produk turunan butuh batas yang tidak bisa dinyatakan variabel netral bagian 2.4, itu adalah kodenya sendiri di repositorinya sendiri, atau kapabilitas reusable yang diusulkan ke upstream; bukan cabang limiter bersama di sini.

## 7. Rollout, rollback dan panduan upgrade konsumen

### 7.1 Rollout

1. **Sinkron, tanpa efek.** Sinkron bagian 4 mendarat dengan bentuk deployment default tidak berubah: satu proses, Redis tidak diwajibkan, batas default yang sama. Deployment yang tidak mengubah variabel apa pun hanya melihat perilaku counter yang dikoreksi.
2. **Amati sebelum menegakkan**, bila upstream mengirim mode shadow. Spesifikasi upstream meminta definisi "rollout shadow/rollback"; apakah implementasinya menyediakannya unknown. Bila ya, bucket identitas baru berjalan dalam mode shadow di deployment referensi lebih dulu dan jumlah yang-akan-ditolak dibaca sebelum ia menolak siapa pun. Bila tidak, bucket baru mulai dengan batas yang tidak lebih rendah daripada batas efektif hari ini.
3. **Aktifkan per pemanggil**, dalam commit terpisah bila praktis: rute akun lebih dulu (identitas terverifikasi tersedia), rute anonim berikutnya, webhook terakhir.
4. **Rilis** sebagai rilis template biasa dengan changeset-nya; catatan rilis memuat catatan upgrade 7.3.

### 7.2 Rollback

- **Tingkat deployment, pilihan pertama.** Kembalikan nilai variabel sebelumnya (atau tinggalkan mode shadow). Tidak ada kode yang bergerak.
- **Tingkat pemanggil.** Revert commit pemanggil `commerce`. Itu commit biasa di kode milik repositori ini.
- **Tingkat sinkron, pilihan terakhir.** Revert isi sinkron dengan `git revert -m 1 <merge-commit>`; jangan pernah menghapus, men-squash atau menulis ulang merge commit-nya, dengan alasan yang dikutip di bagian 4. **Assumed, tidak dilatih di sini:** setelah revert semacam itu `git subtree pull` berikutnya tetap menemukan merge base-nya, tetapi git menganggap commit upstream yang di-revert sudah ter-merge, sehingga mengambilnya lagi memerlukan revert atas revert itu sendiri. Ini harus dilatih di clone sekali pakai sebelum diandalkan, dan itulah sebabnya dua tingkat di atas didahulukan.
- **Kunci counter.** #1540 upstream meminta rollback yang "compatible with old keys or an explicit TTL drain". Apakah deployment yang di-rollback harus menunggu satu jendela sampai kunci kedaluwarsa adalah jawaban yang harus diberikan upstream; di sini unknown.
- **Migrasi.** Tidak ada yang diperkirakan untuk limiter (hari ini ia tidak menyimpan apa pun di PostgreSQL). Bila kebijakan upstream menambah satu, migrasi itu hanya maju seperti setiap migrasi yang sudah diterapkan, dan rollback-nya bersifat perilaku.

### 7.3 Panduan upgrade untuk produk turunan

Produk turunan memiliki backend-nya sendiri (ADR-0024) dan mengadopsi perbaikan template "with its own migration/regression plan", menurut jadwalnya sendiri. Untuk perubahan ini rencana itu sebaiknya mencakup:

1. **Nyatakan bentuk deployment.** Satu proses tanpa Redis tetap bekerja. Lebih dari satu replika atau proses mewajibkan Redis; setelah upstream #1503 konfigurasinya ditolak alih-alih diam-diam melipatgandakan setiap batas. Produk yang sudah menjalankan beberapa replika tanpa Redis harus menyediakannya sebelum upgrade.
2. **Nyatakan rantai proxy.** `TRUSTED_PROXY_ENABLED` dan `TRUSTED_PROXY_HOP_COUNT` harus cocok dengan rantai yang sebenarnya, atau setiap pembeli dihitung sebagai proxy.
3. **Tinjau setiap variabel batas** bagian 2.4 terhadap trafik nyata. Default template adalah placeholder netral, bukan rekomendasi untuk sebuah produk.
4. **Periksa ulang pemanggil milik produk sendiri.** Modul mana pun yang ditambahkan produk dan memanggil limiter berada pada posisi yang sama dengan `commerce` di bagian 2; produk membuat inventarisnya sendiri.
5. **Simpan kuota konsumen di produk.** Batas checkout, provider dan per paket tetap di konfigurasi dan kode produk.
6. **Jalankan kasus bagian 5 yang berlaku, ditambah UAT, di repositori produk**, terhadap staging dan Redis miliknya sendiri.
7. **Tangani `429` di setiap klien** yang dikirim produk (storefront, aplikasi persona): patuhi `Retry-After`, jangan mencoba ulang dalam loop, pertahankan `Idempotency-Key` yang sama pada mutasi yang dicoba ulang.

Produk turunan tidak boleh bergantung pada deployment referensi repositori ini untuk semua itu (`AGENTS.md`: "No cross-repo runtime dependency on this repository").

## 8. Gerbang yang berlaku

Pull request adopsi memerlukan dua belas konteks wajib `local-ci/*` hijau pada head SHA persisnya, diposting oleh `bun run ci:pr -- <pr-number>`. Dari `AGENTS.md`, konteks itu adalah:

| Konteks | Yang dicakupnya untuk perubahan ini |
| --- | --- |
| `local-ci/check-toko` | `bun test` root (yang mencakup gerbang fixture-terhadap-skema dan `tests/storefront-consumer-contract.test.mjs`), gerbang `audit:*`, typecheck storefront dan tes profil di bawah `toko` |
| `local-ci/check-berita` | typecheck storefront dan tes profil di bawah `berita` |
| `local-ci/check-landing` | typecheck storefront dan tes profil di bawah `landing` |
| `local-ci/check-cms` | rantai `bun run check` milik `apps/cms` (typecheck, gerbang kontrak, tes deklarasi `429` dan `Idempotency-Key`, gerbang kesegaran fixture) dan suite integrasinya terhadap PostgreSQL sementara; kasus R1 sampai R6 mendarat di sini |
| `local-ci/template-toko` | `template:init` untuk `toko` di checkout sekali pakai (R8) |
| `local-ci/template-berita` | sama untuk `berita` |
| `local-ci/template-landing` | sama untuk `landing` |
| `local-ci/template-root` | leg template keempat |
| `local-ci/e2e-toko` | run browser `toko`, termasuk checkout (R7) |
| `local-ci/e2e-berita` | run browser `berita` |
| `local-ci/e2e-landing` | run browser `landing` |
| `local-ci/security` | SAST, pemindaian rahasia dan `bun audit` atas tree yang disinkronkan |

Tidak ada pemeriksaan wajib lain dan tidak ada run GitHub Actions yang perlu ditunggu. Pull request yang menambahkan **dokumen ini** hanya mengubah dokumentasi; gerbang yang dijalankan untuknya adalah `bun run audit:dokumen`, `bun run audit:translation` dan `bun run audit:data-pribadi`, dan hasilnya dinyatakan di pull request itu, bukan di sini.

Leg berat tidak muat di mesin kerja kontributor; tempatnya di runner tepercaya, yang belum melakukan dispatch ([issue #613](https://github.com/ahliweb/awcms-one/issues/613), open). Adopsi tidak bisa disebut terverifikasi sebelum dua belas konteks itu terposting untuk head SHA-nya.

## 9. Yang masih belum diketahui

1. **Kontrak sadar-identitas itu sendiri.** Belum ada ADR upstream yang diterima, belum ada implementasi, belum ada rilis. Apakah `checkSharedRateLimit` mendapat parameter, muncul fungsi saudara, atau kebijakan pindah ke deklarasi per rute, unknown; begitu pula jumlah berkas `commerce` yang disunting sebuah adopsi (antara nol dan 46 berkas bagian 2).
2. **Issue implementasi dan nomor rilis upstream.** Belum dibuat atau dipotong. Dokumen ini tidak mengarang keduanya.
3. **Hasil upstream #1508** (pengukuran dua proses) dan bagian #1540 yang masih terbuka (Redis nyata di CI upstream, PR #1702).
4. **Apakah berbagi bucket IP atau telepon lintas tenant memang disengaja** untuk `commerce` (bagian 2.3, R2). Itu diprediksi dari string kunci dan belum dijalankan.
5. **Apakah upstream mengirim mode shadow**, dan apa yang dilakukan deployment yang di-rollback terhadap kunci counter berbentuk baru.
6. **Apakah permintaan idempoten yang diulang semestinya ditagih** di bawah kebijakan baru (R5).
7. **Bagaimana Redis bersama disediakan untuk `local-ci/check-cms`** di host tepercaya untuk bentuk Redis bersama bagian 5.1; berkas compose repositori ini tidak mendefinisikannya. Upstream memilih menambah layanan Redis ber-ACL ke CI-nya sendiri; keputusan itu milik upstream dan tidak berpindah dengan sendirinya.
8. **Apakah perubahan upstream yang sudah di-merge (#1557, #1567) memerlukan suntingan `commerce`.** Diasumsikan tidak, dari signature yang identik; belum terverifikasi sampai sebuah sinkron di-typecheck dan diuji. `booking-pos.ts`, satu-satunya pemanggil refund, adalah berkas yang paling mungkin terdampak.
9. **Apakah rollback tingkat sinkron di 7.2 berperilaku seperti diasumsikan.** Belum dilatih.
10. **Kapan runner tepercaya memposting dua belas konteks itu** (issue #613).
11. **Keadaan [issue #420](https://github.com/ahliweb/awcms-one/issues/420) terkait pekerjaan ini.** Itu tracker terbuka perubahan upstream yang dibutuhkan repositori ini; apakah entri untuk limiter sadar-identitas layak ada di sana adalah keputusan pemilik dan tidak ditambahkan oleh rencana ini.
12. **Alur `commerce` mana yang mempertahankan kontrol yang independen dari Redis** ketika limiter bersama fail open (R4).

## 10. Rujukan

- [Issue #600](https://github.com/ahliweb/awcms-one/issues/600) (rencana ini), [#557](https://github.com/ahliweb/awcms-one/issues/557) (`429` dan idempotency yang dideklarasikan di kontrak, ditutup), [#420](https://github.com/ahliweb/awcms-one/issues/420) (tracker upstream), [#613](https://github.com/ahliweb/awcms-one/issues/613) (runner tepercaya).
- Upstream: [ahliweb/awcms#1540](https://github.com/ahliweb/awcms/issues/1540), [#1541](https://github.com/ahliweb/awcms/issues/1541), [#1503](https://github.com/ahliweb/awcms/issues/1503), [#1508](https://github.com/ahliweb/awcms/issues/1508); `awcms` ADR-0066 dan `awcms` ADR-0172 upstream.
- [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (kepemilikan template-only), [ADR-0058](adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.md) (celah kontrak generik dilaporkan ke upstream), [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md) (sesi bearer pelanggan), [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md) (profil dan `template:init`).
- [`AGENTS.md`](../AGENTS.md), [`status.md`](status.md), [`template.md`](template.md), [`pengujian.md`](pengujian.md).
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) (kode status 429); [OWASP API Security 2023, API4 Unrestricted Resource Consumption](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/).

## 11. Catatan: sinkron AWCMS v11.0.0 (23 Desember 2026)

Bagian 1 sampai 9 tetap seperti ditulis pada 2 Desember 2026. Bagian ini mencatat apa yang dibawa sinkron ke upstream `dbe53752` dan apa yang ditunjukkan kasus-kasus bagian 5.

### 11.1 Apa yang tiba

- **Koreksinya (separuh A).** #1503 dan #1540 ada di revisi yang disinkronkan, dan upstream sudah menutup keduanya. `rate-limit.ts` tetap berkas upstream, byte demi byte. Satu berkas `commerce` berubah: `booking-pos.ts` menyebut saat penagihan ketika mengembalikan satu unit, karena jendela hitungnya kini bagian dari kunci.
- **Limiter sadar-identitas yang pertama (separuh B).** Upstream menerima `awcms` ADR-0193 pada 17 Desember 2026, dan limiternya ada di revisi ini: pabrik rute menghitung penulisan tiap anggota staf, dan tiap kredensial mesin, secara terpisah. Butir 3 sampai 5 bagian 3 belum terpenuhi. Limiter itu tetap ikut karena menjadi bagian dari pabrik rute upstream, dan ia tidak mengubah jawaban apa pun: ia mulai dalam mode `report`, yang mencatat apa yang akan ditolaknya (`ROUTE_RATE_LIMIT_MODE`). Rute storefront tidak tercakup dan tetap dihitung seperti di bagian 2.3.
- **Tanpa daftar pengecualian.** Setiap penulisan staf di kontrak `commerce` kini mendeklarasikan `429` limiter itu. Berkas pengecualian yang disebut di bagian 2.5 dan 4 dihapus.
- **Belum ada:** tag rilis upstream (yang terbaru v10.12.0) dan penerimaan #1508, yang masih terbuka walaupun tes dua prosesnya ada di revisi ini.

### 11.2 Apa yang ditunjukkan kasus-kasusnya

`apps/cms/tests/integration/commerce-rate-limits.integration.test.ts` menjalankan handler rute yang sebenarnya terhadap PostgreSQL yang sudah dimigrasi. R1 sampai R3 berjalan dua kali, dihitung di dalam proses dan dihitung di Redis. Redis-nya tiruan kecil di dalam tes, supaya bisa macet dan kembali.

- **R1, satu alamat: sesuai prediksi.** Dua puluh pembeli di balik satu alamat berbagi satu jatah per rute. Permintaan berikutnya ditolak, juga pada daftar pesanan pembeli yang sudah masuk. Entri yang ditambahkan klien ke `X-Forwarded-For` tidak mengubah apa pun, dan alamat kedua tidak terdampak. Klien IPv6 dihitung menurut jaringan `/64`-nya, sama seperti di inti: kuncinya melewati `rateLimitKeyForIp`.
- **R2, dua toko: jatahnya dipakai bersama.** Alamat yang menghabiskannya di satu toko ditolak di toko berikutnya. Penolakan itu tidak menyebut apa pun tentang toko pertama, dan permintaan yang diterima hanya membaca tokonya sendiri. Apakah jatah itu memang semestinya dipakai bersama masih belum diputuskan. Pencarian kartu hadiah dan saldo toko tetap terpisah per anggota staf (`apps/cms/tests/integration/commerce-stored-value.integration.test.ts`).
- **R3, waktu tunggu: benar.** `Retry-After` berada di dalam jendelanya dan percobaan sesudahnya diterima. Pada run pertama, penolakan dari rute storefront tidak membawa header CORS sehingga browser tidak bisa membacanya. Cacat itu lebih tua dari sinkron ini; [issue #695](https://github.com/ahliweb/awcms-one/issues/695) memperbaikinya, dan `apps/cms/tests/commerce-storefront-early-answers.test.ts` menjaganya untuk setiap rute storefront.
- **R4, Redis padam: toko tetap buka.** Saat Redis menolak koneksi, keranjang, pesanan, dan proses masuk tetap selesai. Saat Redis macet, permintaan lolos setelah timeout perintah, dan penghitungan berlanjut ketika Redis menjawab lagi. Kode sekali pakai punya penghitung percobaan sendiri di PostgreSQL, jadi penebakan tetap berakhir. Satu kalimat R4 keliru: `security:readiness` tidak memeriksa Redis; `bun run redis:health` di `apps/cms` yang melaporkan pemadamannya.
- **R6, dua proses: tes upstream.** `shared-rate-limit-redis`, `rate-limit-effective-instances`, dan `two-process-coherence` lolos terhadap Redis 8.12.2 sungguhan dengan aturan akses dari pipeline upstream. `local-ci/check-cms` tidak punya Redis dan melewati kasus Redis-nya.
- **R5, R7, dan R8 tidak termasuk catatan ini.** R7 dan R8 berjalan di leg storefront dan template pada setiap pull request. R5 belum punya tes.

### 11.3 Apa yang masih terbuka

- Jatah tersendiri untuk pembeli yang sudah masuk memerlukan issue berlingkup jelas setelah Gate 9 (bagian 3, butir 5).
- Belum ada rute `commerce` yang menyebut kelas batasnya. Karena itu pengiriman kampanye dihitung sebagai penulisan biasa (120 per menit), bukan penulisan yang berbiaya (10 per menit). Tentukan kelasnya sebelum menyetel `ROUTE_RATE_LIMIT_MODE=enforce`.
- Dari bagian 9, butir 4 (teramati, R2), 5 (mode `report`), 8 (satu suntingan), dan 12 (proses masuk, R4) sudah terjawab. Butir 1 dan 2 terjawab untuk rute staf saja.
