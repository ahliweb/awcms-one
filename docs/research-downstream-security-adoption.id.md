🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](research-downstream-security-adoption.md)

<!-- i18n-source-hash: sha256:6de4f6b8cb3aeedd1d934de54f4ee8193f1a2a66ee59e32ca7f311ad99c92e4c -->

# Adopsi keamanan hilir dan kontrak regresi penyalahgunaan sesi

- Versi: 0.1.0
- Tanggal: 2026-12-02
- Status: dokumen riset **usulan** (proposed), bukan perubahan normatif dan bukan implementasi. Dokumen ini tidak memutuskan apa pun, tidak mengubah ADR, dan tidak menambah perubahan runtime, migrasi, maupun deployment. Setiap disposisi dan setiap uji di bawah adalah usulan.
- Issue terkait: [#595](https://github.com/ahliweb/awcms-one/issues/595)
- Dependensi yang disebut issue: [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405), [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482), lokal [#420](https://github.com/ahliweb/awcms-one/issues/420)

## 1. Baseline

Seluruh isi dokumen ini dibaca terhadap revisi di bawah. Sebuah klaim hanya semutakhir tabel ini.

**Sejak itu:** sinkronisasi v11.0.0 mengganti garis objek privat pada baris O13 sampai O19 dengan milik upstream sendiri (`awcms` ADR-0186). Kedua migrasinya kini `sql/890` dan `sql/891`, dan dua berkas uji yang disebut baris E8 sudah tidak ada; endpoint unduhan `media_library` diuji oleh `apps/cms/tests/integration/media-private-download.integration.test.ts` milik upstream.

| Butir | Nilai |
| --- | --- |
| Repo ini, `main` | `73da2a40eb60a36a2a7c956f3267ff94e883a002` |
| Subtree upstream yang tertanam di `apps/cms` | `ahliweb/awcms` pada `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` |
| Versi AWCMS revisi itu | v10.12.0 |
| Merge commit yang membawanya masuk | `1b46d2a57` (PR #610) |
| `main` upstream pada tanggal baca | `c0311993ff796ee6e29dfca82d1bc137fedcf333`, 73 commit di depan embed (GitHub compare API) |
| Tanggal baca | 2026-12-02 |

Jadi embed ini **tertinggal 73 commit upstream** pada hari dokumen ini ditulis. Pekerjaan upstream yang mendarat dalam commit-commit itu tidak ada di repo ini dan ditandai demikian di setiap tempat yang relevan di bawah.

### Cara membaca tanda bukti

- **observed**: berkas yang disebut pada baris itu dibuka dan dibaca pada baseline di atas, atau issue-nya dibaca lewat GitHub CLI pada tanggal baca.
- **assumed**: disimpulkan dari komentar, nama, atau berkas tetangga; tidak dibaca dari awal sampai akhir.
- **unknown**: belum dipastikan. Barisnya menyebut alasannya.

Tidak ada yang dijalankan untuk dokumen ini. Tidak ada uji, build, migrasi, atau leg CI yang dijalankan untuk menghasilkannya, jadi tidak ada baris yang merupakan hasil uji.

### Pengenal

Issue meminta pengenal REQ, THR, dan PERM yang nyata dikonfirmasi dan tidak ada yang dikarang. Pencarian di `docs/`, `AGENTS.md`, dan dokumentasi upstream yang tertanam **tidak menemukan pengenal berbentuk REQ-n, THR-n, atau PERM-n** di repo ini. Karena itu dokumen ini tidak mengutip satu pun. Satu-satunya pengenal izin yang dipakai adalah kunci izin nyata yang dibaca dari kode (`media_library.media.download`).

### Asal-usul

Sebuah evaluasi diposting sebagai komentar di issue #595 pada 2026-12-02. Dokumen ini menurunkan ulang evaluasi itu dari kode pada baseline, mempertahankan yang terbukti, dan mencatat apa yang berubah setelah pembacaan ulang:

- **ahliweb/awcms#1482 lebih sempit daripada "modul yang dinonaktifkan atau izin yang dicabut".** Issue itu adalah invalidasi lintas-proses untuk cache **kebijakan** ABAC (kebijakan deny baru, kebijakan allow yang dinonaktifkan). Apakah status aktif modul atau perubahan peran di-cache per proses adalah pertanyaan terpisah, ditandai `unknown` di bagian 4.
- **Sesi pelanggan tidak punya jalur "keluar dari semua perangkat" dan pemblokiran tidak mengakhiri sesi.** Keduanya dibaca dari kode di bagian 3 dan tidak ada di komentar itu.
- **Upstream sudah punya matriks containment sesi staf** (ahliweb/awcms#1531, di-merge di upstream pada 2026-12-01). Matriks itu tidak ada di embed ini. Mengikuti tinjauan kontrol yang tercatat di issue (2026-11-27, "keep this deliverable thin"), dokumen ini merujuknya untuk sesi staf dan tidak menulis matriks kedua.

Komentar itu juga menyimpulkan bahwa PR dokumentasi tidak diperlukan. Berkas ini ada karena sesudahnya pekerjaan ini diminta sebagai dokumen; dipertahankan atau tidaknya adalah keputusan pemilik saat review.

## 2. Keadaan kontrak upstream pada tanggal baca

| Butir upstream | Keadaan (dibaca 2026-12-02) | Ada di embed ini? | Tanda |
| --- | --- | --- | --- |
| [ahliweb/awcms#1405](https://github.com/ahliweb/awcms/issues/1405): passkey (WebAuthn) di `identity-access` | **OPEN** | Sebagian. Lihat tiga baris berikut | observed |
| ADR-0168 upstream `awcms` (passkey sebagai faktor milik principal yang menghasilkan `aal2`) | "Accepted with amendments (22 November 2026)", sebagaimana baris statusnya sendiri | Ya, sebagai dokumen di bawah `apps/cms/docs/adr/` | observed |
| Slice S1, verifier murni (`apps/cms/src/modules/identity-access/domain/webauthn-verifier.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cbor.ts`, `apps/cms/src/modules/identity-access/domain/webauthn-cose.ts`) | Sudah di-merge di upstream (PR ahliweb/awcms#1456) | Ya, dan **dikirim mati**: README modul menyatakan tanpa endpoint, tanpa migrasi, tanpa UI, dan tanpa konfigurasi, dan pencarian di `apps/cms/src` serta `apps/cms/.env.example` tidak menemukan pembaca `AUTH_PASSKEY_ENABLED` | observed |
| Slice S3 dan seterusnya (endpoint registrasi, pengelolaan, upacara autentikasi, pencabutan) | Diblokir. Catatan pemilik 2026-12-02 di #1405 menyebut gerbang G3 (uji diferensial di luar repo) belum tercatat, jadi S3 tetap diblokir | Tidak | observed (komentar issue) |
| Migrasi skema passkey di upstream | Matriks containment upstream mengutip migrasi bernomor 442 dan 443. Migrasi upstream tertinggi di embed adalah `sql/432` | Tidak | assumed (dikutip dokumen upstream, tidak dibaca) |
| [ahliweb/awcms#1482](https://github.com/ahliweb/awcms/issues/1482): invalidasi cache kebijakan ABAC bersifat per proses | **CLOSED** 2026-11-30 oleh PR ahliweb/awcms#1487 | Ya: `apps/cms/sql/432_awcms_abac_policy_version_counter.sql` dan `apps/cms/tests/integration/abac-policy-cache-cross-process.integration.test.ts` | observed |
| ahliweb/awcms#1531: matriks bukti containment penyalahgunaan sesi pasca-autentikasi | CLOSED 2026-12-01 oleh PR ahliweb/awcms#1588 (merge commit `fd9313715038a530f1d1b5bf572fb73ca01ece61`) | **Tidak.** Mendarat setelah `c8beaf22` | observed |
| ahliweb/awcms#1641 sampai #1644: lockout mengakhiri sesi hidup, batas waktu tidak aktif, audit revoke-all swalayan, mengakhiri sesi di semua tenant | Keempatnya OPEN | Tidak | observed (judul dan status saja) |
| ahliweb/awcms#1508: pengukuran koherensi dua proses untuk ADR-0172 upstream `awcms` | OPEN | Tidak | observed (judul dan status saja) |
| Lokal [#420](https://github.com/ahliweb/awcms-one/issues/420): pelacak perubahan upstream yang dibutuhkan repo ini | OPEN. Badannya tidak memuat butir sesi maupun passkey | n/a | observed |

**Akibatnya.** Hari ini belum ada kontrak passkey atau pencabutan sesi yang dirilis untuk diadopsi. Yang bisa dihasilkan dokumen ini adalah kontrak kesiapan: daftar tempat perubahan identitas upstream akan bertemu override template, dan kasus regresi yang harus tetap berlaku sebelum dan sesudahnya.

## 3. Batas identitas dan sesi di repo ini

### 3.1 Permukaan

| Permukaan | Kredensial | Pemilik kode sesi | Tanda |
| --- | --- | --- | --- |
| Layar admin dan API staf | Sesi staf di `awcms_sessions`, atau machine credential | Upstream (`identity-access`) | observed untuk pencabutan (`apps/cms/src/modules/identity-access/application/session-revocation.ts`); sisanya assumed |
| API publik storefront (operasi `security: []`: quote keranjang, checkout tamu, permintaan dan verifikasi OTP, booking, sesi gateway, webhook) | Tidak ada | Repo ini (`commerce`) | observed (baris registri) |
| API akun storefront (operasi `customerBearer`) | Sesi bearer pelanggan, token `cs_` | Repo ini (`commerce`) | observed |
| Objek media privat di R2 | Presigned GET berumur pendek yang diterbitkan setelah salah satu dari dua kredensial di atas diotorisasi | Modul upstream `media_library`, dengan garis lokal (issue #268) | observed untuk keberadaan route dan header route staf; isinya assumed |

Jadi template ini menjalankan **dua jenis sesi dengan dua siklus hidup terpisah**. [ADR-0016](adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.id.md) D1 menjadikan pelanggan sebuah baris `commerce` dan tidak pernah principal; D3 menjadikan sesinya token bearer opak (`cs_` ditambah 32 byte acak, hanya digest `sha256:` yang disimpan di `awcms_commerce_customer_sessions`), dikirim sebagai `Authorization: Bearer`, disimpan di `localStorage`, dengan TTL geser 30 hari, dan tanpa `Access-Control-Allow-Credentials`.

### 3.2 Override template dan kode milik template di jalur autentikasi

"Override" berarti berkas yang juga dimiliki upstream dan diubah repo ini. "Milik sendiri" berarti berkas yang hanya ada di repo ini.

| # | Path | Jenis | Apa yang dilakukan dan alasannya | Tanda |
| --- | --- | --- | --- | --- |
| O1 | `apps/cms/src/middleware.ts` | override | Pada cabang "tidak ada body yang di-parse sebelum autentikasi", endpoint yang terdaftar sebagai customer-bearer diarahkan ke `refuseUnauthenticatedCustomerBody`; selebihnya ke `refuseUnauthenticatedApiBody` milik upstream. Tanpa cabang ini pemeriksaan staf menolak setiap pembeli | observed |
| O2 | `apps/cms/src/lib/security/api-body-auth-boundary.ts` | override | Menambah `CUSTOMER_BEARER_BODY_ENDPOINTS` (18 baris) dan `isCustomerBearerBodyEndpoint`, di samping `SESSION_FREE_BODY_ENDPOINTS` milik upstream, yang memuat 13 baris `commerce` di antara 51 barisnya (12 operasi storefront dan satu webhook penyedia). Kedua daftar saling lepas, dijaga oleh uji | observed (baris dihitung dari berkas) |
| O3 | `apps/cms/src/lib/auth/customer-bearer-body-authentication.ts` | milik sendiri, di direktori upstream | Pemeriksaan pra-body. Menentukan tenant seperti handler storefront, mewajibkan sesi pelanggan yang hidup, dan selain itu menjawab `401 UNAUTHENTICATED` dengan header CORS storefront. Hanya baca: tidak memperpanjang sesi | observed |
| O4 | `apps/cms/src/modules/commerce/application/customer-session-auth.ts` | milik sendiri | `findLiveCustomerSession` (baca) dan `requireCustomerSession` (baca, lalu sentuhan TTL geser). Sengaja mengembalikan akun yang diblokir sebagai terautentikasi; tiap route memutuskan apa yang boleh dilakukan akun yang diblokir | observed |
| O5 | `apps/cms/src/modules/commerce/domain/customer-session-token.ts` | milik sendiri | Pembuatan token, hashing `sha256:`, dan pemeriksaan bentuk awalan-dan-panjang. Sengaja implementasi terpisah dari modul token staf | observed |
| O6 | `apps/cms/src/modules/commerce/application/customer-account-store.ts` | milik sendiri | Penerbitan sesi, pencarian (`revoked_at IS NULL`, `expires_at` di masa depan, predikat tenant di atas RLS), sentuhan, `revokeSession`, `revokeAllSessions`, dan pembersihan baris yang kedaluwarsa atau sudah lama dicabut | observed (hanya fungsi sesi) |
| O7 | `apps/cms/src/pages/api/v1/commerce/storefront/account/logout.ts` | milik sendiri | Satu-satunya pemanggil `revokeSession` | observed (lewat pencarian) |
| O8 | `apps/cms/src/modules/commerce/application/customer-directory.ts` | milik sendiri | Memblokir pelanggan mencabut perangkat push pelanggan itu dalam transaksi yang sama. **Tidak** mencabut sesi pelanggan | observed |
| O9 | `apps/cms/src/modules/commerce/application/customer-subject-erasure.ts` | milik sendiri | Penghapusan data menghapus setiap baris sesi akun ([ADR-0055](adr/0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.id.md)) | observed (pernyataan delete-nya) |
| O10 | `apps/cms/src/modules/commerce/application/public-commerce-tenant.ts` | milik sendiri | Penentuan tenant untuk permintaan storefront lintas-origin (Origin lebih dulu, lalu host) | assumed (dijelaskan pemanggilnya, tidak dibaca) |
| O11 | `apps/cms/src/modules/commerce/domain/commerce-cors.ts` | milik sendiri | CORS storefront: tidak pernah `*`, tidak pernah credentials | assumed (komentar header dibaca, kodenya tidak) |
| O12 | `apps/storefront/src/lib/akun-sesi.ts`, `apps/storefront/src/lib/akun-klien.ts` | milik sendiri (storefront) | Sisi klien sesi: token di `localStorage`, dihapus pada `401 UNAUTHENTICATED` | observed (komentar header berkas kedua) |
| O13 | `apps/cms/src/modules/media-library/domain/media-r2-public-config.ts` | override | `NEWS_MEDIA_R2_MAX_PRESIGNED_DOWNLOAD_TTL_SECONDS` bernilai 900 | observed |
| O14 | `apps/cms/src/modules/media-library/domain/media-r2-config.ts` | override | `boundPresignedDownloadTtlSeconds` menjepit TTL yang diminta di antara 1 detik dan maksimum itu | observed |
| O15 | `apps/cms/src/modules/media-library/application/media-reference-safety.ts`, `apps/cms/src/modules/media-library/application/media-library-port-adapter.ts` | override | Objek PRIVATE tidak pernah menjadi rujukan publik permanen | assumed (dari `AGENTS.md` dan nama uji unitnya, berkas tidak dibaca) |
| O16 | `apps/cms/src/pages/api/v1/media/objects/[id]/download-url.ts` | milik sendiri, di direktori upstream | Penerbitan presigned GET untuk staf: sesi tenant, lalu izin `media_library.media.download`, lalu URL; setiap keputusan penerbitan atas objek nyata diaudit, id yang tidak dikenal dijawab 404 biasa | observed (header dan guard) |
| O17 | `apps/cms/src/pages/api/v1/commerce/storefront/products/[productId]/download.ts` | milik sendiri | Penerbitan untuk pelanggan, digerbangi entitlement dan bukan RBAC | assumed (dijelaskan header O16, tidak dibaca) |
| O18 | `apps/cms/src/pages/api/v1/commerce/expenses/[id]/receipt-url.ts` | milik sendiri | Pemanggil ketiga penjepit TTL | unknown (ditemukan lewat pencarian, tidak dibaca) |
| O19 | `apps/cms/sql/880_awcms_news_media_objects_visibility.sql`, `apps/cms/sql/881_awcms_media_library_media_download_permission.sql` | milik sendiri, di pita `880` repo ini | Kolom visibility dan izin download | assumed (keberadaan diperiksa, isi tidak dibaca) |

Sengaja tidak masuk tabel ini: override yang menyentuh **otorisasi** tetapi bukan autentikasi atau sesi (aksi `import` pada union access-control, guard feature-toggle issue #118, grant kolom worker, peran database job terjadwal). `AGENTS.md` mendaftarnya di bawah "Known local divergences". Semuanya di luar cakupan dokumen ini dan tidak ada yang dibaca untuknya.

### 3.3 Apa yang terjadi pada sesi pelanggan hari ini ketika sebuah principal "dicabut"

Dibaca dari O4, O6, O7, O8, dan O9. Ini perilaku saat ini, bukan persyaratan.

| Peristiwa | Akibat pada sesi pelanggan | Tanda |
| --- | --- | --- |
| Pembeli logout | Sesi yang satu itu mendapat `revoked_at`; pencarian berikutnya tidak menemukannya | observed |
| Sesi melewati `expires_at` | Pencarian tidak menemukannya | observed |
| Akun dihapus atas permintaan subjek data | Setiap baris sesi akun itu dihapus | observed |
| Staf memblokir pelanggan | **Tidak ada sesi yang dicabut.** Sesi tetap terautentikasi; guard mengembalikan akun berstatus `blocked` dan tiap route menjawab sendiri (helper push menjawab `403 ACCOUNT_BLOCKED`, dan komentar guard menyebut route profil juga demikian; logout sengaja diizinkan) | observed untuk guard, direktori, dan helper push; **unknown** untuk seluruh route |
| "Keluar dari semua perangkat" | **Tidak ada untuk pelanggan.** `revokeAllSessions` didefinisikan dan tidak punya pemanggil di `apps/cms/src` | observed (lewat pencarian) |
| Sesi dicabut sementara instance aplikasi lain melayani permintaan berikutnya | Pencarian adalah satu pembacaan database per permintaan tanpa cache di dua fungsi yang dibaca, jadi instance yang berbagi database melihat pencabutan pada permintaan berikutnya | observed di kode; **tidak** diverifikasi dengan dua proses |
| Permintaan sedang berjalan saat sesi dicabut | Tidak diinterupsi | assumed |

Tumpang-tindih sudah diperiksa, seperti diminta tinjauan kontrol. Issue #430 (open) adalah pekerjaan perangkat push yang membuat pemblokiran mencabut perangkat. Issue #570 (closed 2026-11-30) membuat tiga panggilan storefront lagi menghapus sesi tersimpan pada 401 akibat bearer basi. Tidak satu pun mencakup pengakhiran sesi pelanggan yang diblokir atau "keluar dari semua perangkat" untuk pelanggan. Dokumen ini tidak membuka issue perbaikan: perubahan kode membutuhkan issue sendiri dan Gate 9.

## 4. Pemetaan kontrak upstream ke template ini dan ke produk turunan

Tiap baris adalah tempat perubahan identitas upstream bertemu sesuatu di bagian 3. "Produk turunan" adalah repo yang dibuat dari template ini dan memiliki backend-nya sendiri ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.id.md)).

| # | Perubahan upstream | Tempat bertemu template | Risiko kompatibilitas | Tanda |
| --- | --- | --- | --- | --- |
| K1 | Pencabutan passkey dan "keluar dari semua perangkat" bekerja pada sesi staf dan pada principal (`awcms` ADR-0168) | O4 sampai O9: sesi pelanggan adalah tabel lain dan pelanggan bukan principal | Pencabutan upstream tidak pernah menjangkau sesi pelanggan, dan memang tidak seharusnya: administrator yang kehilangan perangkat tidak boleh membuat pembeli ter-logout. Risikonya adalah pembaca yang mengira satu pencabutan mencakup keduanya | observed untuk kedua tabel; bentuk API pencabutan yang belum dirilis **unknown** |
| K2 | `awcms` ADR-0168 amandemen A5: permukaan autentikasi hanya dilayani di host `APP_URL`, host lain mendapat 301, endpoint passkey menolak `Origin` lain | O3, O10, O11: storefront adalah origin lain dan memanggil API OTP serta akun pelanggan di host CMS | Bila aturan host diimplementasikan sebagai redirect menyeluruh, panggilan storefront lintas-origin bisa ter-redirect atau ditolak. A5 hanya menyebut `/login`, `/admin/*`, dan endpoint passkey | **unknown** (slice pelaksananya belum tertulis di embed ini) |
| K3 | Endpoint passkey baru tanpa sesi ("session-less options require an explicit tenant and a per-source bucket") | O1, O2 | Baris baru di berkas registri yang sama dan mungkin cabang baru di titik panggil middleware yang sama: konflik merge tekstual dengan O1 dan O2 | assumed |
| K4 | `awcms_sessions` mendapat kolom baru dan nilai `origin_auth` keenam | `commerce` | Rendah. `commerce` punya tabel sendiri; dua berkas sumber `commerce` menyebut `awcms_sessions`, setidaknya satu hanya dalam komentar | assumed (pencarian saja) |
| K5 | `awcms` ADR-0168 memperkirakan entri baru di `security:readiness`, pemeriksaan cakupan env, pemeriksaan data-lifecycle, dan pemeriksaan subject-data | Registri bersama tempat baris `commerce` sudah berdampingan dengan milik upstream | Merge keep-both, aturan yang sudah dinyatakan `AGENTS.md` untuk berkas-berkas itu; koma yang hilang atau baris yang terbuang menggagalkan gerbang, tidak lolos ke rilis | assumed |
| K6 | Layar baru di bawah `/admin/account` | Anggaran aset klien di `apps/cms/scripts/client-asset-budget.ts` | Anggaran diukur ulang saat sync, tidak pernah dijumlahkan | assumed |
| K7 | `AUTH_PASSKEY_ENABLED`, default `false`; RP ID adalah host `APP_URL` | Produk turunan | Tiap produk turunan punya RP ID sendiri, jadi kredensial tidak pernah berpindah antarproduk, sejalan dengan ADR-0024. Produk yang kemudian mengganti host admin akan membuat passkey terdaftarnya tak terpakai | assumed (dari pernyataan `awcms` ADR-0168 bahwa kredensial terikat pada satu RP ID) |
| K8 | Variabel lingkungan baru untuk passkey | `bun run template:init` tidak pernah menyentuh `apps/cms/**`; produk turunan mengisinya di lingkungannya sendiri | Variabel mana saja, dan apakah ada rahasia yang harus diklasifikasi allow-list jobs | **unknown** |
| K9 | Penghitung versi kebijakan ABAC (`sql/432`, sudah diadopsi) | `commerce` mengotorisasi route staf lewat evaluator upstream | Tidak ditemukan. `AGENTS.md` mencatat tidak ada migrasi atau sumber `commerce` yang menulis `awcms_abac_policies` | observed untuk migrasi dan ujinya; klaim `commerce` assumed |
| K10 | Cache per-proses selain cache kebijakan (status aktif modul, keanggotaan peran) | Jumlah proses lebih dari satu | Apakah perubahan di satu proses terlihat oleh proses lain | **unknown** (ahliweb/awcms#1508 masih open) |
| K11 | Perpindahan autentikasi pelanggan ke cookie atau CORS ber-credentials di masa depan | ADR-0016 D3 | Tidak ada yang dibaca yang mengusulkannya. Bila diusulkan, itu amandemen ADR, bukan resolusi merge | observed (ketiadaan pada yang dibaca) |
| K12 | Tindak lanjut containment sesi staf (ahliweb/awcms#1641 sampai #1644) | Tidak ada di `commerce` | Datang lewat subtree sync. Sesi pelanggan tidak otomatis mendapat satu pun | observed (judul) |

### Uji negatif dan bukti rilis yang dibutuhkan produk turunan

Usulan, untuk adopsi subtree sync yang membawa perubahan identitas. Bukan gerbang hari ini.

1. Uji registri `apps/cms/tests/customer-bearer-body-boundary.test.ts` dan `apps/cms/tests/customer-bearer-named-routes.test.ts` hijau pada pohon hasil merge: inilah bukti yang sudah ada bahwa O1 dan O2 selamat dari merge.
2. Kasus-kasus bagian 6 hijau di CI produk itu sendiri, dengan flag passkey mati dan, setelah ada, hidup.
3. Perintah yang diberikan `AGENTS.md` untuk daftar divergensi, dijalankan untuk O1, O2, O13, O14, dan O15, dengan keluarannya disimpan bersama PR sync.
4. Pernyataan di PR sync tentang revisi upstream yang diadopsi dan jarak yang tersisa ke `main` upstream, beserta tanggalnya.
5. Catatan UAT produk itu sendiri untuk perjalanan pendaftaran dan masuk (bagian 7). Template tidak menyediakannya.

## 5. Matriks bukti

Pemilik adalah salah satu dari: **upstream** (`ahliweb/awcms`), **template** (repo ini), **konsumen** (produk turunan). Disposisi adalah salah satu dari: **reuse** (cakupan yang ada atau artefak upstream sudah cukup), **extend** (cakupan yang ada perlu kasus tambahan), **defer** (menunggu kontrak upstream atau keputusan pemilik).

| # | Sumber dan versi | Risiko | Pemilik | Issue yang ada | Disposisi usulan | Uji | Gerbang yang berlaku | Tanda |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | ahliweb/awcms#1405, belum dirilis selain slice S1 | Kontrak pencabutan dan pendaftaran belum tetap, jadi belum ada yang bisa diadopsi | upstream | ahliweb/awcms#1405; lokal #420 sebagai pelacak | defer | P2 | belum ada | unknown (bentuk kontrak) |
| E2 | `awcms` ADR-0168 A5, sebagaimana tertanam pada `c8beaf22` | Aturan host bertemu storefront lintas-origin (K2) | upstream mengimplementasikan, template memverifikasi | tidak ada | defer; ajukan pertanyaannya ke upstream sebelum S3 mendarat, bukan sesudahnya | C1, C11 | `local-ci/check-cms` setelah ada | unknown |
| E3 | O1 dan O2 pada `73da2a40e` | Merge membuang atau menggandakan cabang customer-bearer: pembeli terkunci, atau body di-parse sebelum autentikasi | template | tidak ada yang open | reuse | `apps/cms/tests/customer-bearer-body-boundary.test.ts`, `apps/cms/tests/customer-bearer-named-routes.test.ts` | `local-ci/check-cms` | observed (ujinya ada; tidak dijalankan di sini) |
| E4 | O4 dan O6 pada `73da2a40e` | Token pelanggan yang dicabut, kedaluwarsa, atau milik tenant lain diterima | template | tidak ada yang open | extend | C1 sampai C6; `apps/cms/tests/integration/commerce-customer-auth.integration.test.ts` yang ada punya kasus logout dan kasus tenant | `local-ci/check-cms` (suite ber-DB) | observed (nama uji) |
| E5 | O8 pada `73da2a40e` | Pelanggan yang diblokir tetap punya sesi hidup; apa yang kemudian diizinkan tiap route tidak diaudit | template | tidak ada (#430 hanya mencakup perangkat push) | defer ke keputusan pemilik; lalu extend | C7 | Gate 9 sebelum ada kode | celah observed; perilaku yang diharapkan unknown |
| E6 | O6 pada `73da2a40e` | Tidak ada "keluar dari semua perangkat" untuk pelanggan, jadi pembeli tidak bisa mengakhiri sesi curian yang tidak dapat dijangkaunya | template | tidak ada | defer ke keputusan pemilik | C8 | Gate 9 sebelum ada kode | celah observed |
| E7 | O3, O10, O11 | Penolakan tanpa header CORS tidak terbaca browser, sehingga storefront tidak pernah menghapus token tersimpannya | template | #570 (closed) | reuse dan extend | C1, L1 | `local-ci/check-cms`; `local-ci/e2e-toko` untuk sisi klien | assumed |
| E8 | O13 sampai O19 (garis issue #268) | Objek privat dilayani lewat URL permanen, presigned URL melebihi 900 detik, atau objek milik tenant lain | template (kandidat diusulkan ke upstream) | #268 (closed) | extend | M1 sampai M8; yang ada: `apps/cms/tests/media-r2-client.test.ts`, `apps/cms/tests/media-visibility.test.ts`, `apps/cms/tests/integration/media-object-download-url-route.integration.test.ts`, `apps/cms/tests/integration/commerce-protected-media-download.integration.test.ts` | `local-ci/check-cms` | observed (nama uji); pencarian nama **tidak menemukan kasus lintas-tenant** di dua suite route download |
| E9 | ahliweb/awcms#1482 pada `c8beaf22` (`sql/432`) | Allow basi di proses lain | upstream, sudah diadopsi | ahliweb/awcms#1482 (closed) | reuse | P1 | `local-ci/check-cms` (suite ber-DB) | observed (ujinya ada; tidak dijalankan di sini) |
| E10 | ahliweb/awcms#1508, open | State per-proses lain saat proses lebih dari satu (K10) | upstream | ahliweb/awcms#1508 | defer | tidak ada yang diusulkan di sini | belum ada | unknown |
| E11 | ahliweb/awcms#1531 pada `fd931371`, tidak tertanam | Celah containment sesi staf yang ditemukan upstream (lockout, tidak aktif, audit revoke-all, revoke-all lintas-tenant) | upstream | ahliweb/awcms#1641 sampai #1644 | reuse matriks upstream; tidak ada matriks kedua di sini | S1 | CI upstream, lalu `local-ci/check-cms` setelah sync | observed (kerangka dan judul baris dokumen upstream) |
| E12 | ADR-0016 D3 | Perubahan transport sesi pelanggan | template | tidak ada | reuse (ADR-nya adalah kontrolnya) | L1 menegaskan tanpa `Set-Cookie` dan tanpa CORS ber-credentials | `local-ci/check-cms` | observed |
| E13 | Jarak subtree, 73 commit pada 2026-12-02 | Keputusan adopsi dibuat terhadap embed yang basi | template | #420; #566 juga mencakup adopsi subtree | reuse: nyatakan jaraknya di setiap PR sync. Salah satu dari #566 dan issue ini sebaiknya memiliki inventaris adopsi; itu keputusan pemilik | tidak ada | review | observed |

## 6. Matriks regresi sintetis khusus CI (spesifikasi, bukan kode uji)

Tidak ada satu pun di bawah yang menjadi uji karena dokumen ini, dan tidak ada yang dijalankan. Aturan untuk setiap kasus:

- **Sintetis saja.** Principal, pelanggan, tenant, token, objek, dan nilai lingkungan dibuat oleh uji dan dibuang bersama databasenya. Tidak ada orang nyata, nomor telepon, alamat e-mail, atau nilai produksi. Kolom kontak memakai domain placeholder yang dicadangkan.
- **CI saja.** Kasus berjalan terhadap PostgreSQL sekali pakai milik leg `local-ci/check-cms`. Tidak ada sistem produksi, tidak ada database pengembangan bersama, tidak ada penyadapan lalu lintas nyata.
- **Kriteria lulus.** Nol tindakan terlarang yang berhasil. Sebuah kasus lulus hanya bila penolakannya adalah yang dinyatakan **dan** pemeriksaan kebocoran L1 berlaku untuk respons itu.

### L1: pemeriksaan kebocoran, diterapkan pada setiap penolakan di bawah

Given rahasia lingkungan CI diisi string sentinel sintetis yang unik (connection string database, access key id dan secret R2, kunci penyedia apa pun), dan uji memegang token mentah yang disajikannya,
when sebuah permintaan ditolak,
then status, header, dan body respons tidak memuat satu pun dari: token yang disajikan, string berawalan `cs_` apa pun, digest token `sha256:` apa pun, string sentinel apa pun, presigned URL atau parameter query tanda tangan, stack trace atau potongan SQL; respons tidak membawa `Set-Cookie` maupun `Access-Control-Allow-Credentials`; dan tidak ada baris audit atau log yang ditulis selama permintaan itu yang memuat token mentah.

### Sesi pelanggan (`customerBearer`)

| # | Given | When | Then (penolakan yang diharapkan) |
| --- | --- | --- | --- |
| C1 | pelanggan sintetis di tenant A dengan sesi hidup, lalu logout (barisnya punya `revoked_at`) | tiap dari 18 operasi di `CUSTOMER_BEARER_BODY_ENDPOINTS` dipanggil dengan token lama dan body yang valid | `401 UNAUTHENTICATED` dengan header CORS storefront untuk origin yang diizinkan; handler tidak tercapai dan tidak ada baris yang ditulis; L1 berlaku |
| C2 | pelanggan yang sama, sesi melewati `expires_at` (uji memasok jamnya) | seperti C1 | seperti C1 |
| C3 | sesi hidup milik tenant A | token disajikan di origin tenant B, ke operasi mana pun dari C1 | `401 UNAUTHENTICATED`; tidak ada apa pun milik tenant A yang terungkap, termasuk ada-tidaknya token itu; L1 berlaku |
| C4 | nilai bearer dengan awalan salah, panjang salah, atau kosong | seperti C1 | `401 UNAUTHENTICATED`, amplop yang sama dengan C1; L1 berlaku |
| C5 | cookie sesi staf sintetis tanpa token bearer; secara terpisah, token `cs_` yang hidup | cookie dikirim ke operasi customer-bearer; token `cs_` dikirim ke endpoint body staf | yang pertama `401 UNAUTHENTICATED`; yang kedua ditolak pemeriksaan staf (`401`); tidak ada jenis kredensial yang memenuhi gerbang jenis lainnya; L1 berlaku |
| C6 | pelanggan sintetis yang akunnya sudah dihapus | operasi `customerBearer` apa pun dengan token yang terbit sebelum penghapusan | `401 UNAUTHENTICATED`; L1 berlaku |
| C7 | pelanggan sintetis yang diblokir staf saat memegang sesi hidup | tiap operasi `customerBearer` yang mengubah data, kecuali logout | **Penolakan yang diharapkan belum diputuskan.** Hari ini sesi tetap terautentikasi dan tiap route menjawab sendiri (bagian 3.3). Usulan untuk pemilik: `403 ACCOUNT_BLOCKED` pada semuanya, dengan logout tetap berhasil; alternatifnya mencabut sesi saat pemblokiran, yang mengubah C7 menjadi C1. Sebelum diputuskan, kasus ini mencatat perilaku saat ini per route dan gagal pada `2xx` apa pun selain logout |
| C8 | pelanggan sintetis dengan dua sesi hidup | "keluar dari semua perangkat" | **Operasi itu tidak ada.** Ditunda. Bila sudah ada: kedua token menjawab seperti C1 mulai permintaan berikutnya, di setiap instance |
| C9 | dua proses aplikasi pada satu database; sesi dicabut lewat proses 1 | permintaan berikutnya dengan token itu sampai ke proses 2 | `401 UNAUTHENTICATED` pada permintaan itu. Batas usulan: permintaan berikutnya, tanpa jendela waktu, karena pencariannya tidak di-cache. Belum diverifikasi |
| C10 | token yang dicabut atau kedaluwarsa | tiap operasi `customerBearer` berupa `GET` (tidak dicakup batas body) | `401 UNAUTHENTICATED` dari guard milik handler; L1 berlaku |
| C11 | flag passkey mati, lalu hidup (setelah flag itu punya pembaca) | C1 sampai C6 dan C10 diulang | hasil identik. Fitur autentikasi sisi staf tidak mengubah apa pun bagi pembeli |

### Media privat di R2

| # | Given | When | Then (penolakan yang diharapkan) |
| --- | --- | --- | --- |
| M1 | objek PRIVATE milik tenant A; pengguna staf sintetis tenant B yang memegang `media_library.media.download` di B | B meminta URL download staf untuk id objek milik A | `404`, jawaban yang sama dengan id tak dikenal; tanpa URL, tanpa petunjuk bahwa id itu ada di tempat lain; L1 berlaku |
| M2 | pengguna staf tenant A tanpa izin download | URL download staf sebuah objek di A | `403`; tidak pernah URL; keputusannya diaudit; L1 berlaku |
| M3 | pelanggan sintetis tenant A tanpa entitlement atas produk itu | operasi download pelanggan | ditolak; tidak pernah URL; L1 berlaku |
| M4 | pelanggan sintetis tenant B yang berhak atas sebuah produk di B | operasi download pelanggan untuk id produk milik tenant A, di origin B dan di origin A | ditolak di keduanya; tidak pernah URL; L1 berlaku |
| M5 | objek PRIVATE | jalur kode apa pun yang menghasilkan rujukan publik permanen | tidak ada yang dihasilkan; pemeriksaan keamanan rujukan menolaknya |
| M6 | TTL presigned-GET yang dikonfigurasi atau diminta di atas maksimum | URL diterbitkan untuk pemanggil yang berwenang | masa berlakunya paling lama 900 detik |
| M7 | pelanggan berhak yang entitlement-nya kemudian dicabut | permintaan download berikutnya | ditolak pada permintaan itu, tanpa jendela cache; L1 berlaku |
| M8 | pelanggan berhak yang sesinya kemudian dicabut (C1) atau kedaluwarsa (C2) | operasi download pelanggan | `401 UNAUTHENTICATED` sebelum hasil pencarian entitlement apa pun terungkap; L1 berlaku |
| M9 | URL yang diterbitkan secara sah sebelum pencabutan | dipakai dalam TTL-nya | **Masih berfungsi.** Presigned URL tidak dapat ditarik kembali. Ini risiko residual yang dinyatakan, dibatasi oleh M6, bukan kasus penolakan |

### Sesi staf dan kebijakan (milik upstream)

| # | Given | When | Then |
| --- | --- | --- | --- |
| S1 | principal staf sintetis yang sesinya dicabut, atau yang dinonaktifkan | panggilan API admin apa pun | Pakai ulang matriks upstream (ahliweb/awcms#1531) dan uji yang ada `apps/cms/tests/integration/deactivation-revokes-sessions.integration.test.ts`. Tidak ada kasus template yang ditambahkan. L1 satu-satunya tambahan template, dan hanya bila kasus upstream belum menegaskannya (**unknown**) |
| P1 | deny ABAC dibuat, atau allow dinonaktifkan, lewat proses A | otorisasi berikutnya di proses B | Pakai ulang `apps/cms/tests/integration/abac-policy-cache-cross-process.integration.test.ts` |
| P2 | kasus negatif passkey (replay, origin salah, RP ID salah, user verification tidak ada, kredensial dicabut, kredensial principal lain, lintas-tenant) | n/a | Ditunda ke slice S3 upstream. Terdaftar di ahliweb/awcms#1405; tidak dispesifikasikan ulang di sini |

### Keterlacakan ke acceptance criteria issue

| Acceptance criterion #595 | Tempat dipenuhi |
| --- | --- |
| Given revisi kontrak keamanan upstream, when mengevaluasi adopsi, then setiap override template yang relevan dan risiko kompatibilitas didokumentasikan dengan bukti | Bagian 3.2 (O1 sampai O19), bagian 4 (K1 sampai K12), bagian 5 |
| Given principal sintetis yang dicabut atau permintaan media lintas-tenant, when menspesifikasikan regresi, then penolakan yang diharapkan dan tidak adanya kebocoran rahasia dinyatakan eksplisit | C1 sampai C6, C9, C10, S1 untuk principal; M1, M4 untuk media lintas-tenant; L1 untuk kebocoran. C7 dan C8 menyatakan terbuka bahwa penolakan yang diharapkan belum diputuskan |
| Given rilis hilir, when menetapkan kepemilikan validasi, then CI upstream dan UAT hilir tetap terpisah | Bagian 7 |

## 7. Siapa memvalidasi apa

Bagian ini tidak menambah aturan. `AGENTS.md` sudah menetapkan pembagiannya, pada butir "Issue follows code ownership" (kutipan dari sumber berbahasa Inggris):

> **UAT is not run in this repository** (owner decision, 2026-11-19): `awcms`, `awcms-astro` and `awcms-one` are upstream (this one a template), so UAT (step 14 of the development flow) is run in each implementing or derived project repository

| Kegiatan | CI upstream (`ahliweb/awcms`) | CI template (repo ini, `local-ci/*`) | Produk turunan |
| --- | --- | --- | --- |
| Sesi staf, verifier passkey, upacara, dan pencabutan: kasus positif dan negatif | Memiliki | Menjalankannya ulang sebagai bagian `local-ci/check-cms` setelah subtree sync | Menjalankannya ulang di CI-nya sendiri setelah mengadopsi rilis template |
| Sesi bearer pelanggan: C1 sampai C11 | n/a | Akan memilikinya, bila diterima | Menjalankannya ulang; menambah kasus untuk route akunnya sendiri |
| Media privat: M1 sampai M8 | Memiliki modulnya; garis objek privat bersifat lokal sampai di-upstream-kan | Akan memilikinya, bila diterima | Menjalankannya ulang terhadap konfigurasi bucket-nya sendiri, dengan objek sintetis |
| Pemeriksaan kebocoran L1 | Unknown apakah ditegaskan | Akan memilikinya untuk route milik template | Menjalankannya ulang |
| UAT: pendaftaran, masuk, pemulihan perangkat hilang, pengalaman pembeli yang diblokir, dengan perangkat nyata dan pengguna nyata | **Tidak dijalankan** | **Tidak dijalankan** | **Memilikinya**, sesuai jadwalnya sendiri, dengan buktinya sendiri |
| Go/No-Go (gerbang 15) untuk rilis yang menyalakan passkey | n/a | n/a | Memilikinya |
| Konfigurasi produksi: `APP_URL`, RP ID, flag passkey, kredensial R2 dan kebijakan bucket | n/a | n/a | Memilikinya (ADR-0024) |

CI template yang hijau adalah bukti penolakan dan tidak adanya kebocoran untuk kasus sintetis. Itu bukan bukti bahwa orang nyata dapat mendaftar, masuk, atau memulihkan akun, dan tidak boleh dikutip sebagai UAT.

## 8. Penilaian keamanan, privasi, dan aksesibilitas

- **Keamanan.** Dokumen ini tidak mengubah jalur kode apa pun. Dokumen ini menyebut dua celah yang teramati pada sesi pelanggan (E5, E6) dan satu celah cakupan (E8); masing-masing butuh issue sendiri dan Gate 9 sebelum ada perubahan. Tidak ada Gate 9 atau Gate 15 yang dilewati.
- **Privasi.** Tidak ada data pribadi dan tidak ada rahasia di sini. Kasus yang diusulkan hanya memakai principal sintetis dan nilai sentinel. Undang-undang yang dirujuk issue (UU 27/2022) tidak dibaca untuk dokumen ini dan tidak ada pasalnya yang dikutip.
- **Aksesibilitas.** Tidak ada layar yang berubah. Bila C7 diputuskan sebagai penolakan, storefront harus memberi tahu pembeli yang diblokir dengan teks yang diumumkan pembaca layar, dan layar pendaftaran passkey upstream membawa status izin dan persetujuannya sendiri; keduanya milik implementasi masing-masing.
- **Performa.** Tidak ada yang diukur. Batas "permintaan berikutnya" pada C9 berbiaya satu pembacaan berindeks per permintaan, yang memang sudah dilakukan kode; ambang batas harus diukur dan disetujui bila implementasi menyusul.

## 9. Risiko residual dan ketidakpastian

1. **Tidak ada yang dijalankan di sini.** Setiap "uji yang ada" dikutip lewat berkas dan nama ujinya. Hijau-tidaknya pada baseline tidak diperiksa untuk dokumen ini.
2. **Kontrak upstream belum dirilis.** Bagian 4 dan 6 ditulis terhadap `awcms` ADR-0168 sebagaimana tertanam dan terhadap teks issue. Slice S3 bisa berbeda, dan `main` upstream sudah 73 commit melewati embed.
3. **Pencurian token bearer tetap ada.** ADR-0016 D3 menerima bahwa skrip yang berjalan di origin storefront dapat membaca token dari `localStorage`. Tanpa "keluar dari semua perangkat" untuk pelanggan (E6), pembeli yang tidak dapat menjangkau sesi curian hanya bisa menunggu kedaluwarsanya, yang bergeser 30 hari selama pencuri terus memakainya. Staf dapat memblokir akun, tetapi pemblokiran tidak mengakhiri sesi (E5).
4. **Presigned URL bertahan melewati pencabutan** hingga 900 detik (M9).
5. **Permintaan yang sedang berjalan** tidak diinterupsi oleh pencabutan, untuk kedua jenis sesi.
6. **Jawaban route demi route untuk pelanggan yang diblokir tidak diaudit.** Enam berkas route di bawah API akun storefront (salah satunya permintaan OTP anonim) tidak memuat kata "blocked"; setidaknya sebagian mendelegasikan ke helper yang memeriksanya. Jawaban lengkapnya unknown.
7. **Perilaku lintas-proses dibaca, bukan diuji.** C9 adalah kesimpulan dari pencarian yang tidak di-cache.

### Semua yang ditandai unknown, di satu tempat

| Unknown | Mengapa unknown |
| --- | --- |
| Bentuk API pencabutan dan "keluar dari semua perangkat" milik upstream untuk passkey | Slice S3 diblokir di upstream dan tidak ada di embed |
| Apakah aturan host A5 pada `awcms` ADR-0168 memengaruhi panggilan API storefront lintas-origin (K2) | A5 hanya menyebut permukaan admin dan passkey; belum ada implementasi untuk dibaca |
| Variabel lingkungan apa yang ditambahkan passkey, dan apakah ada yang berupa rahasia (K8) | Tidak ada di embed |
| Apakah status aktif modul atau keanggotaan peran di-cache per proses (K10) | Tidak dibaca; ahliweb/awcms#1508 masih open |
| Apakah uji sesi staf upstream menegaskan tidak adanya kebocoran rahasia (S1) | Uji upstream tidak dibaca untuk ini |
| Apa yang dilakukan setiap route akun storefront untuk pelanggan yang diblokir (C7) | Tidak diaudit route demi route |
| Apa yang diotorisasi `apps/cms/src/pages/api/v1/commerce/expenses/[id]/receipt-url.ts` sebelum menerbitkan URL (O18) | Ditemukan lewat pencarian, tidak dibaca |
| Apakah kasus download lintas-tenant M1 dan M4 sudah tercakup dengan nama lain | Pencarian nama tidak menemukannya di dua suite route download; suite itu tidak dibaca seluruhnya |
| Pengenal REQ, THR, dan PERM | Tidak ada di repo ini (bagian 1) |
| Isi rujukan yang didaftar issue (NIST SP 800-63B-4, UU 27/2022) | Tidak dibaca untuk dokumen ini; tidak ada yang dikutip darinya |

## Changelog

- 0.1.0 (2026-12-02): versi pertama, untuk issue #595.
