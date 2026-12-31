🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](README.md)

<!-- i18n-source-hash: sha256:c968daffdf46d1d9944f00f62f094735d0c7d49ad27943856cbe48a593735cfd -->

# `commerce`

Kategori produk (hierarkis, self-referencing) dan produk (dengan gambar dan
varian), tenant-scoped, di-port dari skema MySQL legacy
`commerce_bj_mart.{categories,products}` — ditambah, sejak Issue #26,
**permukaan pemasaran** yang menjalankan beranda dan promosi BjekMart: flash
sale, voucher, slider, testimoni, popup promo, dan satu dokumen pengaturan
toko per tenant — dan, sejak Issue #29, **pelanggan, order, dan review**:
guest checkout yang tak pernah mewajibkan akun, cart quote yang menghitung
ulang harga di sisi server, pelacakan dan pembatalan order lewat `orderCode`

- nomor telepon, konfirmasi pembayaran manual, dan review yang ditinggalkan
  dari order yang sudah selesai — dan, sejak epic #32 (issue #86–#93),
  **akun pelanggan, login OTP/sesi bearer, permukaan akun swa-layanan**
  (alamat tersimpan, wishlist tersinkron, riwayat pesanan, ulasan) **dan
  program afiliasi** yang dirancang dari nol sesuai
  [ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.id.md).
  Issue #4 (bagian dari epic #1) mengirimkan
  inti katalog; Issue #23 (bagian dari epic #21) membawanya ke paritas model
  produk penuh dengan skema legacy; Issue #26 (epic yang sama) menambahkan
  tabel pemasaran; Issue #29 (epic yang sama) menambahkan pelanggan, order,
  dan permukaan checkout storefront anonim; epic #32 menambahkan akun
  pelanggan dan afiliasi di atas baris pelanggan yang sama itu.

| Aspek      | Nilai                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Key / type | `commerce` · `domain`, `isCore: false`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Tabel      | `awcms_commerce_categories`, `awcms_commerce_products` (`sql/901`, diperluas `sql/904`), `awcms_commerce_product_images`, `awcms_commerce_product_variants` (`sql/905`); `awcms_commerce_flash_sales`, `awcms_commerce_flash_sale_products`, `awcms_commerce_vouchers`, `awcms_commerce_sliders`, `awcms_commerce_testimonials`, `awcms_commerce_popups` (`sql/909`), `awcms_commerce_store_settings` (`sql/910`); `awcms_commerce_customers`, `awcms_commerce_customer_addresses`, `awcms_commerce_orders`, `awcms_commerce_order_items`, `awcms_commerce_order_events`, `awcms_commerce_payment_confirmations`, `awcms_commerce_reviews`, `awcms_commerce_wishlists` (`sql/913`); `awcms_commerce_customer_accounts`, `awcms_commerce_customer_otps`, `awcms_commerce_customer_sessions` (`sql/917`-`918`); baris `derived.commerce_customer_otp` di `awcms_email_templates`, di-seed per tenant yang ada (`sql/919`); `awcms_commerce_affiliates`, `awcms_commerce_affiliate_commissions`, plus `orders.affiliate_id`/`store_settings.affiliate_commission_rate` (`sql/921`); `awcms_commerce_whatsapp_messages`, `awcms_commerce_whatsapp_delivery_attempts`, plus `awcms_commerce_customer_otps.phone_normalized` (`sql/925`); `awcms_commerce_conversations`, `awcms_commerce_messages` (`sql/927`); `awcms_commerce_customer_accounts.marketing_consent_at`, `awcms_commerce_campaigns`, `awcms_commerce_campaign_recipients` (`sql/929`); `awcms_commerce_payment_gateway_sessions`, `awcms_commerce_payment_events`, `awcms_commerce_webhook_endpoints`, plus `orders.gateway_provider`/`orders.gateway_ref` (`sql/926`); `payment_events.outcome` diperlebar dengan `amount_mismatch` (`sql/934`); `awcms_commerce_sales_daily`, `awcms_commerce_sales_by_product`, `awcms_commerce_sales_by_category` (`sql/933`, Issue #117 — proyeksi reporting turunan) |
| Permission | `categories.{read,create,update,delete,restore}`, `products.{read,create,update,delete,restore}` (`sql/902`, `sql/906`); `{flash_sales,vouchers,sliders,testimonials,popups}.{read,create,update,delete}`, `settings.{read,update}` (`sql/911`); `orders.{read,update}`, `customers.{read,update}`, `reviews.{read,update,delete}` (`sql/914`, dengan sengaja tanpa create/delete untuk orders atau customers — lihat "Pelanggan, order, dan review" di bawah); `affiliates.{read,update}`, `affiliate_commissions.{read,update}` (`sql/922`, alasan sama tanpa create/delete); `whatsapp.read` (`sql/925`, hanya diagnostik); `conversations.{read,update}` (`sql/928`, alasan sama tanpa create/delete); `campaigns.{read,update,send}` (`sql/930` — `send` dipisah dari `update`, satu-satunya aksi yang benar-benar menjangkau inbox/telepon nyata); `webhook_endpoints.update` (`sql/926`, menggerbangi list/create/revoke sekaligus) — 50 total                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| API        | `/api/v1/commerce/{categories,products,flash-sales,vouchers,sliders,testimonials,popups,store-settings,orders,customers,reviews,affiliates,affiliates/{id},affiliate-commissions,affiliate-commissions/{id}/{approve,pay,void},whatsapp/messages}` (sisi pemilik); `/api/v1/commerce/storefront/{cart/quote,orders,reviews}` (sisi anonim, `orders`/`reviews` juga menerima `customerBearer` OPSIONAL, Issue #91); `/api/v1/commerce/storefront/account/{otp/request,otp/verify,me,logout}` (OTP anonim + `customerBearer`, Issue #89; `otp/request`/`otp/verify` mendapat `via`/`phone`, Issue #108; `me` mendapat `marketingConsent`, Issue #114); `/api/v1/commerce/storefront/account/{addresses,addresses/{id},addresses/{id}/default,wishlist,wishlist/{productId},orders,orders/{orderCode},reviews,affiliate,affiliate/commissions,conversations,conversations/{id},conversations/{id}/messages}` (`customerBearer`, Issue #91/#92/#111); `/api/v1/commerce/{conversations,conversations/{id},conversations/{id}/messages}` (sisi pemilik, Issue #111); `/api/v1/commerce/{campaigns,campaigns/{id},campaigns/{id}/{preview,send,cancel}}` (sisi pemilik, Issue #114); `/api/v1/reports/commerce/{sales-daily,sales-by-product,sales-by-category}` (`reporting.dashboard.read`, Issue #117) (`openapi/modules/commerce.openapi.yaml`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Event      | `commerce.product.{created,updated,status_changed}`; `commerce.flash_sale.{started,ended}` (Issue #26, dipancarkan job tick); `commerce.order.{created,paid,status_changed,cancelled,expired}`, `commerce.voucher.redeemed`, `commerce.review.published` (Issue #29)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Depends on | `tenant_admin`, `identity_access`, `domain_event_runtime`, `media_library` (gambar produk, slider, avatar testimoni, gambar popup, dan logo/favicon toko semuanya di-resolve lewat `MediaLibraryPort`), `module_management` (resolver tenant storefront anonim memeriksa modul ini aktif untuk tenant tersebut sebelum menjawab), `profile_identity` (penyamaran e-mail/telepon), `email` (Issue #89 — adapter `email` pada channel OTP pelanggan mengantre ke outbox `email` sendiri; dispatcher WhatsApp Issue #108 juga memakai ulang fungsi backoff murni `email/domain/email-retry.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Job        | `commerce:flash-sales:tick` (`scripts/commerce-flash-sales-tick.ts`, tiap 5 menit — menyimpan status turunan tiap sale dan memancarkan dua event flash sale); `commerce:orders:expire` (`scripts/commerce-orders-expire.ts`, tiap 5 menit — mengekspirasi order belum-bayar yang melewati jendela terkonfigurasi toko, me-restock lini pesanannya, dan memancarkan `commerce.order.expired`); `commerce:whatsapp:dispatch`/`commerce:whatsapp:purge` (Issue #108 — job drain/retensi milik outbox WhatsApp sendiri); `commerce:loyalty:expire`/`commerce:loyalty:reconcile` (Issue #289 — kedaluwarsa poin tiap jam; reconcile saldo harian hanya-baca)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Migrasi modul ini bernama `<nomor>_awcms_commerce_….sql`, dan yang baru mengambil nomor berikutnya di atas semua berkas di `sql/` ([ADR-0066](../../../../../docs/adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.id.md) di awcms-one).** Nama yang menyatakan pemilik sebuah berkas: sejak AWCMS v11.0.0 nomor upstream dan nomor modul ini berselang. `tests/migration-lineage.test.ts` menjaga kedua aturan itu. Enam belas migrasi pertama bernomor 153 sampai 168 dan bertemu milik upstream sendiri (issue #72, [ADR-0015](../../../../../docs/adr/0015-commerce-migrations-live-in-the-reserved-9xx-range.id.md)); kini keenam belasnya adalah `sql/901_awcms_commerce_schema.sql` sampai `sql/916_awcms_commerce_orders_expire_worker_write_grants.sql`, dan basis data yang bermigrasi sebelum penggantian nama itu menjalankan `bun run db:commerce:renumber` sekali, sebelum `bun run db:migrate` berikutnya (`scripts/commerce-migrations-renumber.ts`).

## Apa yang ditambahkan Issue #23, dan apa yang masih peningkatan berikutnya

Irisan Issue #4 mengambil inti katalog (`categoryId`, `type`, `sku`, `name`,
`slug`, `description`, `digitalNote`, `price`, `discountPercent`, `stock`,
`status`, `label`, `labelColor`) dan menunda sisa field tabel `products`
legacy. Issue #23 mengirimkan setiap field yang ditunda itu:

- **Harga bertingkat & biaya**: `priceLevel2/3/4` (string `numeric(14,2)`
  nullable), `costPrice` (bentuk sama, **admin-only** — lihat di bawah).
- **Inventori & pengiriman**: `minPurchase` (`>= 1`), `weightGrams`,
  `allowDp`, `allowFreeShipping`.
- **Merchandising**: `isFeatured`, `isRecommended` — flag eksplisit yang
  menggantikan heuristik ad-hoc `featuredProducts`/`recommendedProducts`
  milik BjekMart; `manualRating`/`manualSoldCount`, diekspos di DTO sebagai
  `averageRating`/`soldCount` — review dan hitungan lini order sungguhan
  milik Issue #29 TIDAK mengalir balik ke kedua kolom ini; keduanya tetap
  nilai seed yang dimasukkan merchant, dan merekonsiliasikannya dengan
  aktivitas sungguhan adalah peningkatan berikutnya.
- **Asuransi**: `withInsurance`, `insuranceRequired`, `insuranceFee`.
- **Promo banner**: `promoBannerShow` plus title/subtitle/badge/icon/color.
- **Size chart**: `sizeChartType` (`none`/`image`/`table`),
  `sizeChartMediaId` (wajib saat `image`), `sizeChartDetails` (`jsonb`, wajib
  saat `table`) — aturan cross-field-nya hidup di `reconcileSizeChart` milik
  `domain/size-chart.ts`, dipanggil dari validator create (terhadap nilai
  yang sudah di-default) maupun `updateProduct` (terhadap baris yang
  DIGABUNG dengan patch), dan dicerminkan sebagai `CHECK` kasar di
  `sql/904`. `sizeChartMediaId` diperiksa sebelum ditulis — lihat "Gambar
  dan varian" di bawah.
- **Form intake service**: `serviceForm` (`jsonb`,
  `domain/service-form-validation.ts`) — array deskriptor field
  `{id, type, label, required, options}` untuk form booking sebuah produk
  `type: "service"`. Divalidasi bentuknya, disimpan apa adanya; tak ada yang
  me-render-nya di sisi server.
- **Langganan / digital**: `subscriptionPeriod`
  (`day`/`week`/`month`/`year`, secara deskriptif terkait `type:
"subscription"` tapi tidak divalidasi silang — kolom BjekMart sendiri
  membawa nilai yang independen dari `type`), `downloadLink`.
- **Atribut varian**: `variantAttributes` (`jsonb`,
  `domain/variant-attributes-validation.ts`) — kumpulan grup atribut/opsi
  yang DIDEKLARASIKAN merchant (mis. `[{name: "Size", options: [{name:
"M"}, {name: "L"}]}]`). Metadata deskriptif, bukan constraint yang
  ditegakkan terhadap baris varian sungguhan.
- **Restore**: `restoredAt` di kedua tabel — lihat "Restore" di bawah.

**`costPrice` tidak pernah sampai ke response publik.**
`application/product-directory.ts` menjaga dua mapper atas baris yang sama:
`toRecord` (DTO publik `ProductRecord`/`CommerceProduct` — tanpa
`costPrice`) dan `toAdminRecord` (`ProductAdminRecord`, `costPrice`
disertakan) — hanya dipakai oleh fetch milik
`src/pages/admin/commerce.astro` sendiri. Sistem tipe yang membuat janji
itu, bukan konvensi yang harus diingat setiap rute.

## Uang adalah `numeric(14,2)`, dan melintasi wire sebagai string

Prinsip tak berubah dari Issue #4, kini mencakup lebih banyak kolom:
`price`, `priceLevel2/3/4`, `costPrice`, `insuranceFee`, dan `finalPrice`
yang dihitung semuanya `numeric(14,2)`, tak pernah float — `Bun.SQL`
mengembalikan masing-masing sebagai STRING, dan tak ada kode di modul ini
yang mem-parsingnya menjadi `number`. `finalPrice` (`price` setelah dipotong
`discountPercent`) dihitung di sisi server di
`domain/price-calculation.ts`, seluruhnya dalam satuan SEN via `BigInt` —
`"19.10"` pada diskon 10% menjadi `"17.19"`, tak pernah
`17.189999999999998`. `discountPercent`, `stock`, `minPurchase`,
`weightGrams`, dan `manualSoldCount` adalah `integer` biasa: bukan uang, dan
eksak di floating point.

## Dua sumbu independen: `status` dan soft delete

Tak berubah dari Issue #4. Status siklus hidup produk (`draft` →
`active`/`archived`, `active` ⇄ `inactive`, keduanya → `archived`,
`archived` → `draft` saja — `LEGAL_TRANSITIONS` milik
`domain/product-status.ts`) dan apakah baris itu soft-deleted (`deleted_at`)
dengan sengaja dipisah. Menarik produk dari penjualan tanpa kehilangan
recordnya adalah `status = 'inactive'`; menghapusnya dari tampilan katalog
tenant adalah `deleted_at`. Masih tak ada endpoint transisi-status khusus —
`status` melintas lewat `PATCH /api/v1/commerce/products/{id}` yang sama
dengan field lain, diperiksa `updateProduct` sebelum tulisan apa pun.

## Hierarki, dan ongkos re-parenting

Tak berubah: `parentId` self-referencing dan hanya ditetapkan saat pembuatan
(`CreateCategoryInput`); `UpdateCategoryInput` sama sekali tidak
membawanya. Memindahkan kategori ke parent baru karena itu adalah "hapus
lalu buat ulang", keterbatasan yang sama yang diterima
`office-directory.ts` untuk `parentOfficeId`. Kategori yang `parentId`-nya
menyebut baris tenant lain, id yang tidak ada, atau yang sudah soft-deleted
ditolak secara identik (400, `ParentCategoryNotFoundError`) — ketiga
penyebabnya sengaja tak terbedakan (bentuk yang sama dengan
GHSA-r7cx-c4jh-cvvw). `products.categoryId` mendapat perlakuan sama, dan tak
seperti parent kategori, ia BISA ditetapkan ulang lewat update.

## Restore (Issue #23)

Kedua tabel kini punya kolom `restored_at timestamptz` (milik kategori
tidak ada di tabel kolom Issue #23 sendiri, yang hanya mendaftarkannya
untuk produk — ditambahkan di sini demi simetri: endpoint restore kategori
butuh fakta "kapan" yang sama, dan `awcms_offices` adalah preseden modul ini
untuk kedua tabel). Tak seperti offices, kedua tabel tidak mendapat
`deleted_by`/`delete_reason`/`restored_by` — tabel modul ini sama sekali
tidak membawa kolom actor-stamp (pilihan asli Issue #4, tak berubah); SIAPA
yang me-restore sebuah baris adalah `actorTenantUserId` milik log audit
sendiri.

`POST /api/v1/commerce/{categories,products}/{id}/restore` mengikuti bentuk
`office-directory.ts`: 404 saat id sedang tidak soft-deleted (aman-idempoten
— restore berulang adalah 404, tak pernah duplikat), 409 saat baris hidup
lain sudah memakai slug yang sama (kategori, produk) atau sku yang sama
(produk). `restore` adalah permission-nya SENDIRI di kedua activity code —
tak seperti `offices/[id]/restore.ts` yang memakai ulang `.update`, supaya
kebijakan masa depan bisa memberikan salah satu tanpa yang lain; lihat
header `domain/commerce-permissions.ts`.

## Domain event: hanya produk, tiga event — tak berubah

Kategori masih tidak mempublikasikan apa pun. Produk masih mempublikasikan
persis tiga yang didefinisikan Issue #4
(`created`/`updated`/`status_changed`) — Issue #23 tidak menambah tipe event
baru, dan CRUD gambar/varian juga tidak mempublikasikan event (pilihan yang
sama "soft delete/perubahan sub-resource adalah fakta log audit, bukan
event katalog" yang sudah diambil delete milik kategori sendiri). Satu
`PATCH` yang mengubah field biasa maupun `status` sekaligus tetap
mempublikasikan keduanya secara independen.

## Kredensial mesin mengisi katalog dan tidak lebih

Kredensial mesin kelas tulis ([ADR-0092](../../../docs/adr/0092-machine-credentials-may-write.md)) boleh membuat dan mengubah produk, varian, nilai atribut, gambar, dan kategori. Kesepuluh rute itu mendeklarasikan `machineWrite: { admit: "<alasan>" }`. Setiap rute `commerce` lain yang guard-nya `create` atau `update` mendeklarasikan `"refuse"` dan menjawab `403`, walaupun izinnya ada di cakupan kredensial itu: penjualan, uang, pengaturan, dan izin, tetapi juga berkas di balik produk berbayar dan penghapusan gambar atau varian. Impor katalog tetap di luar jangkauan, karena guard-nya aksi `import`, yang tidak pernah diberikan inti AWCMS kepada kredensial mesin. Kredensial baca-saja, misalnya token build storefront, tidak terpengaruh.

`tests/commerce-machine-write.test.ts` mendaftar rute yang terbuka (keputusan pemilik 23 Desember 2026, issue #647). Membuka satu rute lagi adalah keputusan tersendiri.

## Job purge menelusuri setiap tenant

`commerce:customer-auth:purge`, `commerce:shipping-rates:purge`, `commerce:whatsapp:purge`, dan `commerce:customer-push:maintenance` memakai `fetchRetentionTenants`: data pribadi tenant yang ditangguhkan atau tidak aktif juga melewati jendela retensinya. Job pengiriman, kedaluwarsa, dan rekonsiliasi tetap hanya menelusuri tenant aktif.

## Job terjadwal melanjutkan setelah satu tenant gagal

Setiap job terjadwal modul ini melayani semua tenant dalam satu run, lewat `iterateTenantsForJob` (`scripts/lib/commerce-tenant-loop.ts`, di atas `iterateTenantsInBatches` milik inti). Bila giliran satu tenant melempar galat, tenant lain tetap mendapat gilirannya: log menyebut tenant itu beserta pesan yang sudah disamarkan, ringkasan menghitungnya di `failedTenants`, dan proses keluar dengan 1. Job baru memakai fungsi yang sama. `tests/integration/commerce-scheduled-jobs-failed-tenant.integration.test.ts` menjalankan setiap job yang deskriptornya berjadwal cron dan menggagalkan satu dari tiga tenant. Perintah yang dijalankan operator dengan tangan tetap berhenti pada galat pertama.

## Keunikan

`(tenant_id, slug)` tetap unik per tabel di antara baris HIDUP; produk
tambahan menegakkan `(tenant_id, sku)`. **Baru di Issue #23**: `sku` sebuah
varian, saat ditetapkan, harus unik terhadap BAIK
`awcms_commerce_products` MAUPUN `awcms_commerce_product_variants` di
tenant tersebut — indeks unik parsial satu-tabel tidak bisa menyatakan
aturan lintas-tabel itu, jadi `checkVariantSkuAvailable` milik
`application/product-variant-directory.ts` memeriksa kedua tabel SEBELUM
setiap INSERT/UPDATE (urutan krusial, aturan yang sama dengan setiap
pemeriksaan keberadaan sebelum-tulis lain di modul ini), dan indeks unik
parsial DB pada `awcms_commerce_product_variants` sendiri tetap menjadi
jaring pengaman race satu-tabel. Benturan muncul sebagai `409
VARIANT_SKU_ALREADY_EXISTS`.

## Savepoint untuk error pernyataan yang ditangkap

**Pernyataan yang errornya ditangkap di dalam transaksi dijalankan dalam savepoint.** Pernyataan yang gagal (pelanggaran unik yang diubah menjadi `409`, `23514` dari trigger yang diubah menjadi `400`, tabrakan kode pesanan yang diulang dengan kandidat lain) membatalkan transaksi PostgreSQL tempatnya berjalan; bila handler lalu mengembalikan respons seperti biasa, transaksi di-commit, PostgreSQL menjawab `COMMIT` itu dengan `ROLLBACK`, dan semua penulisan sebelumnya dalam transaksi yang sama hilang. Bun 1.4.2 menganggapnya sukses begitu saja (handler melaporkan sukses untuk penulisan yang hilang); Bun 1.4.3 melempar `ERR_POSTGRES_COMMIT_ROLLED_BACK`. `tx.savepoint(async (sp) => ...)` membatasi pembatalan itu pada pernyataannya saja: jalankan pernyataan pada `sp`, tangkap `Bun.SQL.PostgresError` di luarnya, dan transaksi luar tetap dapat dipakai (fungsi yang melakukannya menerima `tx: Bun.TransactionSQL`; pembantu yang dipanggil dari dalam savepoint menerima `sp as Bun.TransactionSQL`). Pernyataan yang errornya selalu merambat keluar dari callback transaksi tidak memerlukan savepoint (seluruh transaksi memang di-rollback). `bun run db:transaction-swallow:check` milik upstream menolak bentuk lain; catch rute yang hanya memetakan error aplikasi membawa penanda `// tx-swallow-ok: <alasan>`. `tests/integration/commerce-caught-error-savepoints.integration.test.ts` mengunci perilakunya.

## `Idempotency-Key` diklaim sebelum pekerjaan dimulai

**Alur di balik `Idempotency-Key` memanggil `claimIdempotencyKey` (`application/idempotency-claim.ts`) sebelum penulisan pertamanya, tidak pernah `findIdempotencyRecord` saja.** Klaim itu mengantre pada kunci lalu membaca jawaban yang tersimpan, sehingga dua permintaan yang sama dan tumpang tindih berjalan bergantian, dan yang kedua memutar ulang jawaban yang pertama. Pencarian biasa membiarkan keduanya mengerjakan hal yang sama. **Rute staf tidak pernah menjawab `IdempotencyRaceLostError`**: jawaban meng-commit transaksi, termasuk pekerjaan pihak yang kalah. `withTenant` yang membatalkan lalu memutar ulang. Checkout etalase berjalan di atas `withTenantOrThrow`, yang melempar ulang galatnya, sehingga rutenya menjalankan permintaan itu sekali lagi. Dua rute hanya mencari kunci, karena bertanya ke penyedia pembayaran selagi transaksinya terbuka. `tests/commerce-idempotency-claim.test.ts` menyebut keduanya beserta alasannya dan gagal bila ada yang ketiga; `tests/integration/commerce-idempotency-race.integration.test.ts` mengirim permintaannya pada saat yang sama.

## Layar mempertahankan kunci sampai permintaannya berhasil (Issue #699)

**Layar commerce mengirim permintaan yang membawa `Idempotency-Key` lewat `commerceSend` (`lib/ui/commerce-send-client.ts`), tidak pernah dengan kunci yang dibuatnya di penangan klik.** Selama sebuah permintaan belum berhasil, setiap tekanan tombol mengirim isi yang sama dengan kunci yang sama, sehingga tekanan setelah jawaban yang hilang mendapat hasil yang pertama. Keberhasilan mengakhirinya: dua penjualan yang sama berturut-turut adalah dua penjualan. Penolakan tidak mengakhirinya, karena bisa datang setelah jawaban yang hilang. Permintaan yang diubah adalah permintaan lain dengan kuncinya sendiri.

Kasir lebih ketat: satu keranjang punya satu kunci, sehingga keranjang yang diubah setelah jawaban hilang ditolak (`409 IDEMPOTENCY_CONFLICT`) dan tidak terjual dua kali. Bila isi permintaan memuat nilai dari jam, berikan yang diketik operator sebagai `sameAs`; formulir penawaran melakukannya. Ingatan ini bertahan selama halamannya terbuka.

**Lebih dari dua menit setelah permintaan yang tidak terjawab, pengirim bertanya dulu.** Di halaman yang tetap terbuka, kata-kata yang sama bisa berarti tindakan baru: setoran tunai kedua dengan jumlah yang sama. Dengan kunci yang dipertahankan, server menjawab dengan hasil yang pertama, dan layar melaporkan sesuatu sebagai tersimpan padahal tidak. Karena itu pengirim membuka `CommerceConfirmDialog` dengan "Kirim lagi sebagai permintaan baru?". Ya mengirimnya dengan kunci baru; tidak berarti tidak ada yang dikirim dan jawabannya `NOT_SENT`. Halaman yang mengirim tanpa merender dialog itu menggagalkan uji di bawah.

`tests/commerce-admin-request-keys.test.ts` mendaftar sumber yang mengisi header itu sendiri, masing-masing dengan alasannya, dan gagal bila ada yang lain. `tests/e2e/admin-commerce-lost-answer.e2e.ts` menghilangkan jawabannya di browser sungguhan dan menghitung apa yang tersimpan.

**Bila tidak ada jawaban, layar tidak mengatakan penyimpanannya gagal (Issue #706).** Layar mengatakan bahwa perubahannya mungkin sudah tersimpan dan menekan lagi itu aman. `commerceFailureText` memilih kalimat itu, atau "Tidak ada yang dikirim" setelah Batal pada pertanyaan di atas, atau selain itu kalimat milik layar; `commerceMutateAndReload` adalah `mutateAndReload` dengan pilihan tersebut. Kedua kalimat adalah atribut data `CommerceConfirmDialog`. Permintaan tanpa kunci mempertahankan kalimatnya sendiri, karena tekanan kedua tidak dijanjikan aman untuknya. `tests/commerce-admin-request-keys.test.ts` memeriksa setiap penangan yang mengirim lewat pengirim ini. Checkout kasir dan front desk mempertahankan kalimatnya sendiri; menahan dan melanjutkan penjualan di kasir menampilkan kedua kalimat bersama itu.

## Gambar dan varian (Issue #23)

`awcms_commerce_product_images` (`media_object_id NOT NULL` — baris ITU
SENDIRI adalah referensinya) dan `awcms_commerce_product_variants` dimiliki
sebuah produk dan diedit melaluinya:
`POST/PATCH/DELETE /api/v1/commerce/products/{id}/images` (`+ /{imageId}`)
dan `.../variants` (`+ /{variantId}`), semuanya ber-gate pada
`products.update` — sub-resource dari mengedit sebuah produk, bukan
resource dengan audiensnya sendiri.

`mediaObjectId` sebuah gambar produk DIPERIKSA keberadaan
hidup/terverifikasi/tenant-yang-sama sebelum insert —
`MediaLibraryPort.isMediaReferenceSafe`, kapabilitas yang sama yang
dikonsumsi `blog_content`, disuntikkan di rute (pola composition-root: rute
mengimpor `mediaLibraryPortAdapter` dan menyerahkannya ke `application/`).
Response `GET` (list/detail/by-slug)
me-resolve setiap `mediaObjectId` gambar (dan `imageMediaObjectId` opsional
milik sebuah varian) menjadi `publicUrl`/`imageUrl` dalam SATU panggilan
`resolveMediaReferences` yang di-batch per response — tak pernah N+1 —
lewat `attachProductRelations` milik `product-directory.ts`.

Baris yang BOLEH menyebut gambar diperiksa dengan aturan yang sama sebelum
ditulis (Issue #722): varian (`imageMediaObjectId`), tabel ukuran
(`sizeChartMediaId`), testimoni, popup, dan pengaturan toko (logo, favicon,
gambar QRIS). `assertStoreImageReference`
(`application/store-image-reference.ts`) melempar galat, dan rute menjawab
`400 VALIDATION_ERROR` beserta field-nya. Fungsi itu memanggil
`isMediaReferenceSafeForTenant`, query di balik port tadi, karena ia hanya perlu
baris registry-nya. Gambar yang sudah tersimpan tidak diperiksa ulang, sehingga
teksnya tetap bisa diedit setelah gambarnya dihapus. Di belakangnya ada foreign
key: sejak `sql/1080` kunci itu menyebut `tenant_id`, sehingga database sendiri
menolak gambar milik tenant lain. Pengaturan toko berupa satu dokumen JSON dan
tidak punya kunci seperti itu.

### Apa yang masih TIDAK diperiksa

- **Keyset pagination tetap terbatas pada `sort=newest`.**
  `?sort=price_asc`/`price_desc`/`name` mengembalikan satu halaman terbatas
  (`PRODUCT_LIST_LIMIT` = 100, `nextCursor: null`) alih-alih walk keyset
  yang diurutkan kolom kedua — lihat header `domain/product-sort.ts`.
- **`price_level_n <= price` tidak ditegakkan** — BjekMart membiarkan harga
  distributor melebihi harga eceran, jadi modul ini tidak
  mempertanyakannya.

## Permukaan pemasaran (Issue #26)

Enam keluarga resource, satu per layar admin, semuanya mengikuti konvensi
katalog (RLS `FORCE`, soft delete lewat `deleted_at`, uang sebagai string
`numeric(14,2)`, daftar pemilik ber-keyset, event audit pada tiap mutasi)
dan masing-masing punya **read model publik** — endpoint yang dipakai
`apps/storefront` (di `ahliweb/awcms-one`) untuk membangun berandanya,
dijaga permission `read` keluarganya dan hanya mengembalikan apa yang boleh
dilihat pembeli:

| Keluarga        | Rute pemilik                                                        | Read model publik                       | Yang disembunyikan read model                                                                        |
| --------------- | ------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Flash sale      | `/flash-sales`, `/{id}`, `/{id}/products`, `/{id}/products/{rowId}` | `GET /flash-sales/active`               | sale draft dan yang sudah berakhir; `status` DITURUNKAN dari jendela (`domain/flash-sale-status.ts`) |
| Voucher         | `/vouchers`, `/{id}`, `POST /vouchers/validate`                     | `GET /vouchers/public`                  | kode non-publik, yang nonaktif, kuota habis — kode privat tetap BERLAKU bila diketik                 |
| Slider          | `/sliders`, `/{id}`                                                 | `GET /sliders/active`                   | baris nonaktif, baris di luar jendelanya; id media menjadi URL ter-resolve                           |
| Testimoni       | `/testimonials`, `/{id}`                                            | `GET /testimonials/active`              | baris nonaktif                                                                                       |
| Popup           | `/popups`, `/{id}`                                                  | `GET /popups/active` (satu atau `null`) | paling banyak SATU aktif per tenant — partial unique index (`sql/909`), bukan konvensi               |
| Pengaturan toko | `GET`/`PUT`/`DELETE /store-settings`                                | `GET /store-settings/public`            | nomor dan pemilik rekening bank, id media QRIS, aturan diskon level pelanggan                        |

**Aritmetika voucher eksak** (`domain/voucher-arithmetic.ts`): sen bulat,
pembulatan setengah ke atas, persentase dibatasi `maxDiscount`,
`free_shipping` berupa flag bukan nominal; `POST /vouchers/validate` tetap
BACA. **Voucher hanya membayar barang** (keputusan pemilik 25 Desember 2026):
potongannya tidak pernah lebih besar dari subtotal, jadi sisa nilai voucher
tidak membayar ongkos kirim, asuransi, atau pajak. Penebusan kini milik order
yang memakai kodenya (Issue #29):
`application/cart-quote-service.ts` dan `application/order-directory.ts`
sama-sama memanggil `evaluateVoucher` YANG SAMA yang dijelaskan bagian ini,
dan hanya pembuatan order yang menambah `used_count` - setelah ia mengunci
voucher itu dan memeriksa kuotanya sekali lagi (ADR-0072). Order yang dibuat
sejak itu menyimpan kodenya hanya bila voucher itu berlaku, jadi kodenya berarti
satu pemakaian sudah dihitung, dan pembatalan mengembalikan pemakaian itu.
**Status flash sale diturunkan**, tidak
pernah dipercaya dari kolom: editor menyetel
`draft`/`scheduled` dan `commerce:flash-sales:tick` menyimpan apa yang
disiratkan `now()`, memancarkan `commerce.flash_sale.{started,ended}` pada
transisi dan tidak pernah dua kali.

**Perubahan diperiksa bersama kolom yang tersimpan** (Issue #750,
`domain/record-change.ts`). `PATCH` boleh mengirim satu ujung jendela waktu
saja, atau salah satu dari jenis, nilai, dan batas sebuah voucher; hasilnya
harus tetap memenuhi aturan pembuatan. Bila tidak, jawabannya
`400 VALIDATION_ERROR` dan tidak ada yang disimpan. Voucher yang sudah
melanggarnya tetap bisa dinonaktifkan, karena perubahan yang tidak menyentuh
ketiganya membiarkannya apa adanya. Flash sale berakhir yang jendelanya
terbuka lagi, atau masih akan datang, kembali ke `scheduled`, status awal
yang dipakai job tick untuk memulainya.

**Formulir edit hanya mengirim yang diubah orangnya** (Issue #749,
`src/lib/ui/commerce-row-edit.ts`). Orang lain, atau sebuah pesanan, bisa
sudah mengubah isian lainnya sejak halaman dimuat, dan sebuah isian tidak
selalu bisa memuat seluruh nilai tersimpan: isian tanggal dan jam tidak punya
detik, dan daftar pilihan bisa berakhir sebelum pilihan yang tersimpan. Waktu
flash sale ditampilkan menurut jam peramban, sama seperti cara peramban
membaca isian itu kembali.

**Perubahan mengunci barisnya sebelum membacanya**
(`application/record-lock.ts`). Fungsi pembaruan membaca baris yang
tersimpan, melengkapi yang tidak dikirim permintaan, lalu menulis semuanya.
Tanpa kunci itu, perubahan yang belakangan dari dua perubahan pada saat yang
sama akan mengembalikan nilai yang baru saja diganti oleh yang lain. Fungsi
`update…` baru yang bekerja seperti ini memanggil `lockRecordForChange` lebih
dulu; yang juga menulis stok mengambil kunci mode stok sebelumnya
(`lockInventoryModeShared`), sesuai urutan job inventori.

**Pengaturan toko adalah satu dokumen `jsonb` berversi per tenant**
(`domain/store-settings-validation.ts`, kunci tak dikenal ditolak, `PUT`
adalah penggantian penuh). `DELETE` berarti "reset ke bawaan": ia mencap
`deleted_at` alih-alih menghapus singleton (header `sql/910`), setiap pembaca
lalu menjawab dengan bawaan, dan `PUT` berikutnya menghapus capnya — itu pula
yang membuat baris ini menjawab pertanyaan retensi dengan kolom sungguhan,
bukan pengecualian. Proyeksi publik (`toPublicRecord` di
`application/store-settings-directory.ts`) adalah batas keamanan rekening
bank: hanya ada pada `GET` pemilik, dan event audit perubahan menyebut
BAGIAN yang berubah, tidak pernah nilainya.

**Uang di wire selalu dua desimal.** `Bun.SQL` mendekode `0.00` tersimpan
sebagai `"0"` lewat query berparameter dan `"0.00"` lewat query sederhana;
setiap `toRecord` di modul ini kini melewatkan uang lewat `normalizeMoney`
milik `domain/price-calculation.ts` agar kontrak tidak bergantung pada
protokol mana yang kebetulan melayani barisnya.

**Yang keluar dari DTO produk publik di issue ini:** `downloadLink` — aset
berbayar produk digital, kini di `ProductAdminRecord` di samping `costPrice`.
**Yang masuk:** `sizeChartImageUrl`, di-resolve lewat batch media yang sama
dengan `images[]`. Issue #29 pun, pada kenyataannya, tidak mengirimkan
`downloadLink` lewat jalur order — lihat "Apa yang tidak dilakukan Issue
#29" di bawah; ia tetap celah yang dicatat untuk #31, bukan forward
reference yang ditutup diam-diam.

## Pelanggan, order, dan review (Issue #29)

Guest checkout: pembeli tak pernah membuat akun, dan baris pelanggan
(`awcms_commerce_customers`, unik pada `(tenant_id, phone)` di antara baris
hidup) di-cari-atau-dibuat begitu order ditempatkan. `domain/phone-normalisation.ts`
mengubah apa pun yang dikirim form checkout menjadi E.164 atau menolaknya
secara langsung — nomor telepon, bukan sesi, adalah kredensial yang dipakai
storefront untuk setiap lookup berikutnya, sehingga nomor yang salah
diperlakukan sebagai "tidak terautentikasi", bukan "validation error"
(`maskPhone` adalah yang ditampilkan admin UI dan log, bukan nomor mentah).

**Permukaan publiknya sepenuhnya anonim**, di bawah
`/api/v1/commerce/storefront/{cart/quote,orders,reviews}`, tenant-resolved
dari Origin/Host request dengan cara yang sama seperti `newsletter` dan
bacaan publik pemasaran (`application/public-commerce-tenant.ts`
mencerminkan `newsletter`'s `public-newsletter-tenant.ts` file demi file) —
tak pernah header pemanggil, 404 netral untuk tenant yang tak bisa
di-resolve atau modul yang nonaktif, `Vary: Origin`, origin digemakan
kembali apa adanya dan tak pernah `*`, tanpa kredensial. Setiap POST
di-rate-limit per IP dan membaca body-nya lewat `readJsonBody`, tak pernah
`request.json()` mentah. Jawaban yang disusun rute di dalam `catch` di sekitar
`withPublicCommerceTenant` lewat `withPublicCommerceCors`: handler melempar
galat, jadi `corsHeaders` tidak pernah dikembalikan, dan tanpanya peramban
menahan penolakan itu dari halaman. Jawaban yang diberikan sebelum toko dicari
(`429`, `400`, `413`, `404` untuk nomor telepon atau token tautan yang tidak
mungkin ada) memakai `earlyRefusalHeaders` atau berasal dari `refuseLargeBody`:
isinya tanpa data toko, jadi halaman yang memanggil boleh membacanya.
Pengecualiannya `POST` yang tidak membutuhkan preflight, karena situs mana pun
bisa mengirimnya
([ADR-0007](../../../../../docs/adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.id.md),
amendemen untuk #695). Sesudah pencarian hanya `corsHeaders` yang benar.

- **`POST /storefront/cart/quote`** menghitung ulang harga cart dari state
  produk/varian/flash-sale/voucher sisi tenant — tak pernah mempercayai
  harga kiriman klien — lewat `quoteCart` milik `domain/cart-quote.ts`,
  dipanggil dari `application/cart-quote-service.ts`. Urutan aritmetikanya
  tetap: subtotal → diskon voucher → ongkir (dinolkan oleh flag
  `freeShipping` milik voucher atau ambang gratis-ongkir toko, hanya saat
  setiap lini mengizinkan gratis ongkir) → asuransi (`max(minFee, subtotal ×
ratePercent)`, dipaksa aktif saat ada lini yang mewajibkannya) → pajak
  (persentase dari `subtotal − discount`, tidak pernah kurang dari nol, pada mode `flat`; angka modul `tax` pada mode `engine`, ADR-0039) → total. `previousUnitPrice`
  selalu `null` dan line-diff `"price_changed"` tak pernah dipancarkan —
  tak ada harga yang diharapkan dari klien untuk dibandingkan dalam kontrak
  ini, celah yang didokumentasikan, bukan kelalaian (header
  `domain/cart-quote.ts`).
- **`POST /storefront/orders`** membuat order dari input quote yang sama,
  di dalam satu transaksi: keranjang di-quote, setiap hitungan yang diambilnya
  dikunci dan dibandingkan sekali lagi (`application/order-counts.ts`,
  [ADR-0072](../../../../../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.id.md);
  hitungan yang tidak lagi cukup dijawab `409 CART_CHANGED`), pelanggan
  di-cari-atau-dibuat, alamat disimpan, stok dan kuota flash-sale dikurangi,
  `used_count` voucher ditambah, `order_code` dicetak (`domain/order-code.ts`,
  `BJM-YYYYMMDD-XXXX`, mengecualikan `0/O/1/I`), dan `commerce.order.created`
  dipancarkan.
  Idempotensinya memakai store BERSAMA (`_shared/idempotency.ts`), bukan
  kolom khusus — dengan kunci `(tenantId, "commerce.orders.create",
idempotencyKey)` — sehingga submit yang diulang me-replay response
  pertama alih-alih membuat order kedua. Dua submit identik yang tumpang
  tindih mengantre pada kunci, dan yang kedua me-replay yang pertama.
- **`GET /storefront/orders/:orderCode`**, **`POST .../cancel`**, **`POST
.../payment-confirmations`**, **`POST /storefront/reviews`** semuanya
  memakai `orderCode` + nomor telepon sebagai pasangan kredensial, diperiksa
  terhadap `customer_id` milik order itu sendiri sebelum apa pun dibaca
  atau ditulis.
- **Upload bukti pembayaran adalah stub di peningkatan ini.** Kedua
  endpoint `.../payment-proof/upload-sessions` selalu menjawab `503
MEDIA_UNAVAILABLE` (header `application/order-directory.ts` menjelaskan
  alasannya: belum ada kontrak upload-media untuk pemanggil anonim
  tak-terautentikasi di `media_library`) — konfirmasi pembayaran manual
  tetap berfungsi tanpa foto, dan yang menyebut `proofMediaObjectId` ditolak
  dengan `400` (Issue #722); hanya jalur bukti-upload-pembeli yang ditunda,
  dicatat untuk #31.
- **Status order adalah state machine kecil** (`domain/order-status.ts`):
  `LEGAL_ORDER_STATUS_TRANSITIONS` ditambah `actorMayApplyOrderStatus`
  menentukan, per jenis aktor (customer vs. admin vs. system), transisi
  mana yang sah — customer hanya boleh membatalkan dari state yang masih
  bisa dibayar, admin menjalankan state pemenuhan, dan system (job expiry)
  hanya boleh meng-expire order belum-bayar yang melewati jendela
  terkonfigurasi toko (`store-settings.orders.expiryHours`, bawaan 24).
  Setiap transisi menambahkan baris `awcms_commerce_order_events`
  (append-only, tanpa `deleted_at`) alih-alih hanya memutasi kolom
  `status` milik order itu sendiri, sehingga riwayat lengkapnya tetap
  bertahan bahkan setelah order itu sendiri habis masa retensinya.
- **`commerce:orders:expire`** (`scripts/commerce-orders-expire.ts`, tiap
  5 menit) mendaftar order yang sudah melewati jendela expiry-nya dan memberi
  masing-masing transaksinya sendiri: status `expired`, lininya di-restock
  (termasuk kuota flash-sale), `commerce.order.expired` dipancarkan — jalur
  restock yang sama yang dipakai `cancelOrderByCustomer`, sehingga
  "cancelled" dan "expired" tak bisa berbeda dalam apa yang mereka
  kembalikan. Order yang berakhir dengan galat
  (`commerce.orders.expiry_failed` di log), atau yang restock-nya ditolak
  ledger inventori, dibiarkan untuk putaran berikutnya; yang lain tetap
  kedaluwarsa, dan putaran itu berakhir sebagai gagal. Satu putaran
  membuat paling banyak 500 order sebuah tenant kedaluwarsa, mulai dari yang
  terlama; order yang tidak bisa kedaluwarsa tidak ikut dihitung, sehingga
  tidak menahan yang sesudahnya (ADR-0072 D6).
- **Review** di-gate pada keharusan punya order YANG SUDAH SELESAI untuk
  produk tersebut: guest tak bisa me-review produk yang tak pernah
  dibelinya. `POST /storefront/reviews` mewajibkan pasangan kredensial di
  atas; layar admin `reviews` memoderasi (publish/reject) dan bisa
  hard-delete sebuah review, satu-satunya permukaan hard-delete yang
  dimiliki modul ini (`reviews.delete`, entitlement revoke-only).
- **Pelanggan guest tak bisa direpresentasikan secara jujur dalam kosakata
  subject-data milik `ADR-0094`** — `SubjectDataColumn.references` hanya
  menyebut konsep identitas sisi staf (`tenant_user`/`identity`/`profile`/
  `principal`), dan pelanggan phone-only tanpa akun bukan salah satunya.
  Kedelapan tabel baru dideklarasikan `unreachableBySubject: true` di
  `module.ts`, bentuk yang sama yang sudah dipakai `commerce.testimonials`
  untuk pengirim anonim — keterbatasan kosakata yang terdokumentasi, bukan
  keputusan privasi yang dibuat modul ini.

### Apa yang tidak dilakukan Issue #29

- **Tidak ada pengiriman produk digital.** `downloadLink` (Issue #23)
  masih tak pernah dikembalikan oleh endpoint order atau storefront mana
  pun. Issue #267 dan #268 menambahkan satu berkas privat per produk sebagai
  gantinya: lihat "Akses ke konten yang dibeli" di bawah.
- **Tidak ada akun pelanggan, login, atau riwayat order lintas-order.**
  Setiap lookup bersifat single-order, lewat `orderCode` + nomor telepon;
  tak ada daftar "order saya" untuk pembeli yang kembali di peningkatan
  ini.
- **`awcms_commerce_wishlists` mengirimkan skemanya tapi tanpa rute API.**
  Kata-kata issue-nya sendiri: "Wishlist tetap client-side di peningkatan
  ini (tanpa akun) — tanpa endpoint" — belum ada identitas pelanggan untuk
  menyimpannya. Tabelnya ada supaya peningkatan berikutnya yang membawa
  akun tak perlu migrasi sendiri.
- **Tidak ada permission admin `orders.create`/`orders.delete`/
  `customers.create`/`customers.delete`.** Tak ada rute admin yang membuat
  atau hard-delete order atau pelanggan, by design — order hanya pernah
  datang dari `POST /storefront/orders` milik storefront sendiri, dan
  baris pelanggan hanya dari find-or-create yang dilakukan pembuatan
  order.
- **Tidak ada test suite integrasi formal ber-gate `DATABASE_URL`** untuk
  pembuatan order, replay idempotensi double-submit, pemeriksaan
  kredensial nomor-telepon-salah, siklus expire-lalu-restock, atau
  isolasi RLS lintas-tenant pada tabel baru. Kelima hal itu dibuktikan
  secara manual terhadap instance Postgres sungguhan selama verifikasi
  issue ini sendiri (lihat bagian Verification milik PR-nya) alih-alih
  dikomit sebagai file `tests/integration/*.test.ts` — celah sungguhan
  dalam durabilitas test suite, ditandai di sini alih-alih dibiarkan
  implisit.

## Layar admin: delapan, CRUD penuh (Issue #23 dan #26); tiga lagi (Issue #29)

`/admin/commerce` (`src/pages/admin/commerce.astro`) — filter
(`categoryId`/`status`/`q`/`featured`/`recommended`), form buat yang
mencakup setiap field inti plus flag merchandising umum, edit inline
per-baris untuk field inti, editor "Advanced fields (JSON)" untuk ekor
panjang kolom paritas (harga bertingkat, asuransi, promo banner, size
chart, form service, langganan/digital, atribut varian — kompresi yang
disengaja: tiga puluh kontrol individual akan membanjiri layar, dan ini
menjaga setiap field tetap benar-benar bisa diedit tanpa itu), pemilih
gambar bersumber dari registry `media_library`, editor varian, transisi
status, soft delete, dan restore.

`/admin/commerce-categories` (baru) — CRUD kategori: buat dengan parent,
edit inline (name/slug — `parentId` hanya-saat-buat, lihat "Hierarki" di
atas), soft delete, restore.

Issue #26 menambahkan `/admin/commerce-flash-sales`, `-vouchers`, `-sliders`,
`-testimonials`, `-popup`, dan `-settings`, masing-masing daftar + form buat

- edit/hapus per baris terhadap rute pemiliknya (layar pengaturan adalah
  satu form dengan aksi "reset ke bawaan"). Issue #29 menambahkan
  `/admin/commerce-orders` (daftar + filter berdasarkan status, tampilan
  detail, transisi status, review konfirmasi-pembayaran), `-customers`
  (daftar, detail, edit), dan `-reviews` (daftar, moderasi, hapus) — tanpa
  form buat pada ketiganya, karena tak satu pun permission-nya mencakup
  `create`. Kesebelas layar sudah keluar dari `NOT_YET_SCREENED` milik
  `scripts/admin-screen-coverage-ledger.ts` — setiap satu dari 39 permission
  yang dideklarasikan diklaim salah satunya, dan
  `tests/admin-commerce-marketing-page-contract.test.ts` /
  `tests/admin-commerce-page-contract.test.ts` menuntut layar-layar baru itu
  pada sifat yang sama yang dipenuhi layar-layar sebelumnya.

### UI admin: primitive bersama (issue #171; commerce admin v2, epic #249)

Setiap layar di atas disusun di atas primitive bersama milik
`apps/cms/src/styles/admin.css` (`.admin-stat-card`, `.admin-status-pill`,
`.admin-segmented`, `.admin-bulk-bar`, `.admin-two-pane`, `.admin-toggle`,
`.admin-timeline`) bukan markup khusus-halaman — lihat tabel primitive milik
`.claude/skills/awcms-one-commerce/SKILL.md` sendiri untuk daftar lengkap dan
kapan memakai masing-masing. Gelombang kedua (epic #249) menambahkan EMPAT
komponen bersama milik-commerce lagi di bawah
`src/components/`/`src/lib/ui/`, masing-masing dengan docblock header-nya
sendiri:

- `CommerceConfirmDialog.astro` + `commerce-confirm-dialog-client.ts` — satu
  dialog konfirmasi aksesibel yang dipakai setiap aksi destruktif/perlu-jeda
  layar commerce sebagai ganti `window.confirm`, termasuk field catatan
  opsional (dipakai konsumsi perubahan status pesanan, issue #246).
- `commerce-admin-labels.ts` — `createCommerceLabels(t)`/`commerceLabel()`,
  satu peta label terjemahan untuk setiap enum commerce yang dirender layar
  admin, plus konstanta peta-nadanya.
- `CommerceSettingsSaveBar.astro` + `commerce-settings-save-bar-client.ts` —
  save bar selalu-dirender, tak-perlu-JS untuk formulir settings.
- `commerce-products-bulk-client.ts` — bar seleksi-massal daftar produk
  (issue #247), melakukan loop di atas endpoint per-item yang sudah ada
  bukan API massal baru.

Lihat bagian "Commerce admin v2" milik
[panduan authoring CMS](../../../../../docs/cms.id.md) awcms-one sendiri
untuk apa yang kini dilakukan setiap layar pengadopsi, dan
[dokumen desain UI/UX](../../../../../docs/ui-ux.id.md)-nya untuk rasionale
desain dan daftar yang dengan sengaja tidak diporting (ReasonPanel, menu
aksi baris, rute sampah terpisah, transisi status-pesanan massal, toast) —
keduanya dokumentasi akar milik awcms-one sendiri, di luar pohon modul ini.

## Akun pelanggan & afiliasi (epic #32 — ADR-0016)

`openapi/modules/commerce.openapi.yaml` mendokumentasikan seluruh permukaan
`/api/v1/commerce/storefront/account/*` (login/registrasi OTP, profil, alamat
tersimpan, wishlist, riwayat pesanan, ulasan, pendaftaran afiliasi) plus rute
sisi staf `/api/v1/commerce/affiliates*` — setiap satu sudah
diimplementasikan, mendarat lintas tiga gelombang (auth C2 issue #89, sumber
daya C3 issue #91, afiliasi C4 issue #92), dan `ROUTE_PARITY_EXEMPTIONS`
(`scripts/api-spec-check.ts`) kini KOSONG — setiap jalur yang didokumentasikan
#86 sebelum handler-nya kini punya satu. Empat keputusan arsitektur di balik
bentuknya — identitas tetap baris `commerce` yang tidak pernah ditautkan ke
`awcms_principals`, OTP e-mail sekarang dengan WhatsApp mendarat sebagai kanal login kedua (Issue #108, kontrak #106/ADR-0017 D5 — lihat di bawah), token
sesi `customerBearer` opaque yang disimpan di `localStorage`, dan aturan
binding baris tamu saat registrasi — plus rancangan program afiliasi sendiri
(D5) tercatat di
[ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.id.md)
di awcms-one.

### Auth (Issue #89, gelombang 2 — C2)

**Lapisan aplikasi** (`application/customer-auth.ts`): `requestCustomerOtp`
memvalidasi `{email, purpose, name?, phone?}` — `purpose: "register"`
menjalankan validator registrasi PENUH (`domain/
customer-account-validation.ts`) sebelum menerbitkan apa pun, sehingga
nama/telepon yang salah bentuk menjawab `400` sebelum e-mail pernah
terkirim — lalu selalu menerbitkan kode dan selalu meminta port
`CustomerOtpChannel` mengirimkannya, sehingga sebuah permintaan selalu
menjawab `200 {sent:true, expiresInSeconds}` yang sama apa pun yang
terjadi (aturan anti-enumerasi D2; tenant yang tak teresolusi membayar
latensi yang sama lewat `padUnresolvedCommerceTenantLatency`).
`verifyCustomerOtp` meruntuhkan SETIAP alasan kegagalan `consumeOtp`
(salah/kedaluwarsa/terpakai/habis) menjadi satu `401 OTP_INVALID`;
`purpose: "login"` tanpa akun yang cocok menjawab `404 ACCOUNT_NOT_FOUND`
(pengecualian yang diterima dan terdokumentasi — pemilik kotak surat sudah
menerima kodenya); `purpose: "register"` memeriksa nomor telepon terhadap
SETIAP akun yang SUDAH ADA (`findAccountByPhone`) sebelum memanggil
`createAccountForCustomer` yang sudah dikirim (#87), menjawab
`409 PHONE_ALREADY_REGISTERED` pada konflik. Akun yang diblokir tidak
pernah bisa verifikasi menjadi sesi (`403 ACCOUNT_BLOCKED`) tetapi TETAP
bisa logout — lihat header `application/customer-session-auth.ts` sendiri
untuk alasan keduanya sengaja berbeda.

**Pengiriman** (`domain/customer-otp-channel.ts` + `application/
customer-otp-channel-adapters.ts`): port `CustomerOtpChannel` dengan
adapter `email` (mengantre ke outbox `email`, di dalam transaksi YANG SAMA
dengan baris OTP, di bawah kategori turunan baru
`derived.commerce_customer_otp` — lihat dokumen deployment cms.md di root awcms-one)
dan adapter `log` (menulis baris log terstruktur YANG MENYERTAKAN kodenya —
satu-satunya tempat di basis kode ini yang melakukan itu — dipilih setiap
kali `EMAIL_PROVIDER=log` atau `EMAIL_ENABLED` bukan `"true"`, sehingga
dev/CI bekerja tanpa kredensial e-mail). `commerce` mendapat dependensi ke
`email` untuk ini (lihat `module.ts`), sama seperti `newsletter` yang sudah
bergantung padanya untuk e-mail konfirmasinya sendiri.

**Registrasi di proses `email:dispatch` (Issue #311, ADR-0164).** Ketiga kategori e-mail `derived.commerce_*` (`customer_otp`, `conversation_reply`, `campaign`) dideklarasikan di descriptor modul (`emailTemplateCategories`, dibangun dari daftar tanpa dependensi di `domain/email-template-categories.ts`), dan `email` me-resolve allow-list-nya dari descriptor terpasang di setiap proses yang memasang sumber extension-point: entri web dan setiap skrip dispatcher, termasuk `scripts/email-dispatch.ts` dan `scripts/commerce-campaigns-dispatch.ts`. Tidak ada lagi berkas milik upstream yang mengimpor berkas commerce demi efek sampingnya (divergensi `email-dispatch.ts` itu pensiun). Hanya kategori campaign yang `workerInsert`: dispatcher campaign meng-enqueue-nya sebagai `awcms_worker`, sehingga `sql/1064` menyemai barisnya di `awcms_email_worker_categories` (dan memulihkan guard berbasis tabel yang ditimpa `sql/1033` dengan badan hard-coded; lihat `AGENTS.md` root). Tambahkan setiap kategori `derived.commerce_*` baru hanya ke daftar di berkas itu; `tests/commerce-email-categories-dispatch.test.ts` memeriksanya dari proses baru.

**Sesi** (`application/customer-session-auth.ts`): `requireCustomerSession`
mem-parsing `Authorization: Bearer cs_…`, mencari baris hidup di
`awcms_commerce_customer_sessions` (`findSessionByTokenHash`), dan
menggeser TTL-nya (`touchSession`, paling banyak sekali per 5 menit) —
namespace sesi kelima yang independen dari `awcms_sessions` (lihat
`domain/customer-session-token.ts`), sehingga
`identity:session-readers:check` tidak punya urusan dengannya.

**Audit** (e-mail/telepon tersamar saja, tak pernah kode/token):
`commerce.customer.otp_requested`, `otp_verified`, `login_failed` (setiap
kegagalan verifikasi, apa pun alasannya — alasannya hanya ada di
`attributes.reason`), `account_registered`, `logout`.

### Sumber daya (Issue #91, gelombang 3 — C3)

Enam jalur `/api/v1/commerce/storefront/account/*` lagi mendarat:
`addresses` (`GET`/`POST`), `addresses/{id}` (`PATCH`/`DELETE`),
`addresses/{id}/default` (`POST`), `wishlist` (`GET`/`PUT`),
`wishlist/{productId}` (`DELETE`), `orders` (`GET`, keyset), `orders/
{orderCode}` (`GET`), dan `reviews` (`GET`) — semuanya dihapus dari
`ROUTE_PARITY_EXEMPTIONS` sesuai itu.

**Alamat** (`application/customer-account-resources.ts`,
`domain/address-validation.ts`'s `validateAccountAddressInput`): bentuk
alamat pengiriman yang sama yang divalidasi pembuatan order, DITAMBAH
`label` yang wajib dan `postalCode` yang wajib (bukan opsional) — alamat
YANG DISIMPAN selalu membawa keduanya, tidak seperti snapshot order
sekali pakai. Maksimal 10 alamat hidup per akun (`409
ADDRESS_LIMIT_REACHED`); alamat PERTAMA yang pernah disimpan otomatis
menjadi default; menghapus default mempromosikan yang paling baru dibuat
di antara yang tersisa. Persis satu default per pelanggan ditegakkan oleh
DATABASE, bukan sekadar dipercayakan ke kode aplikasi ini — indeks unik
parsial `sql/920` pada `(tenant_id, customer_id) WHERE is_default AND
deleted_at IS NULL` (duplikat mana pun yang mungkin ditinggalkan era
checkout tamu diturunkan menjadi satu penyintas oleh migrasi yang sama,
sebelum indeks dibuat).

**Wishlist** (berkas yang sama): `PUT` menggabung-union `{productIds}` ke
apa pun yang sudah dimiliki akun, maksimal 200 baris hidup, dan
mengembalikan daftar gabungan yang otoritatif; id yang bukan produk hidup
DI TENANT INI dilewati secara diam-diam (tidak pernah `400`) — penjagaan
skill `awcms-one-commerce` sendiri "FK telanjang tidak bisa mengisolasi
per tenant", diperiksa di sini pada lapisan aplikasi di dalam transaksi
yang sama yang berlingkup RLS. `GET` hanya menampilkan produk yang
dipublikasikan (`status = 'active'`), belum dihapus — produk yang
dimoderasi keluar dari status itu, atau dihapus lunak, langsung berhenti
muncul; baris wishlist-nya sendiri tidak tersentuh. `DELETE
/wishlist/{productId}` menghapus lunak dan idempoten (selalu `204`,
bahkan untuk produk yang belum pernah di-wishlist atau id yang salah
bentuk).

**Order** (`application/order-directory.ts`'s `listOrdersForAccount`/
`fetchOrderForAccount`): berpaginasi keyset (`cursor`, `limit` ≤ 50,
default 20), terbaru dulu, `created_at >= account.historyFrom` (ADR-0016
D4) ditegakkan DI DALAM query — tidak pernah sekadar di rute. `GET
/orders/{orderCode}` tidak perlu nomor telepon (bearer sudah membuktikan
kepemilikan); kepemilikan dan `historyFrom` KEDUANYA diperiksa di dalam
query yang sama, sehingga kode yang tidak dikenal, order akun lain, dan
yang lebih lama dari `historyFrom` semuanya menjawab `404` netral yang
identik. Keduanya memakai ulang `toPublicOrderRecord` per baris — bentuk
YANG SAMA yang dikembalikan `GET .../orders/{code}?phone=`, sesuai aturan
kontrak sendiri "bentuk item daftar yang sama dengan endpoint pelacakan
minus apa pun yang sensitif".

**Ulasan** (`application/review-directory.ts`'s `listReviewsForAccount`):
setiap ulasan yang akun ini sendiri kirimkan, status moderasi apa pun,
dengan nama produk dan kode order disematkan.

**Kedua rute anonim yang sudah ada kini menerima bearer OPSIONAL** —
`POST /storefront/orders` dan `POST /storefront/reviews`. Hadir dan valid:
pelanggan order/ulasan adalah baris pelanggan MILIK akun itu SENDIRI
(`accountCustomerId` milik `createOrderFromCart`/`createReview`), tidak
pernah pencarian `findOrCreateCustomerByPhone`/kecocokan telepon — nomor
telepon yang diketik tetap divalidasi bentuknya dan tetap menjadi kunci
rate limit per telepon. Hadir tetapi tidak valid/kedaluwarsa: `401
UNAUTHENTICATED`, eksplisit — storefront membaca ulang sesinya sendiri
tepat sebelum submit dan perlu diberi tahu secara jelas. Tidak hadir sama
sekali: jalur tamu tidak berubah. `POST .../orders` juga
menerima `affiliateCode` di body — divalidasi bentuknya (string, maksimal
50 karakter) dan, sejak Issue #92, diresolusi terhadap
`awcms_commerce_affiliates.code` (lihat bagian berikutnya).

**Siklus hidup data / data subjek**: `commerce.customer_addresses` dan
`commerce.wishlists` (array `subjectData` milik `module.ts`) tetap
`unreachableBySubject: true` — kosakata subjek registry ini adalah
`tenant_user_id`/`identity_id`/`profile_id`/`principal_id`, dan akun
pelanggan (ADR-0016 D1) dengan sengaja tidak membawa satu pun itu — tetapi
rationale-nya kini mencatat bahwa Issue #91 memberi pemilik akun jalur
SWALAYAN sungguhan ke baris miliknya sendiri (rute bearer di atas), yang
sebelum issue ini tidak ada.

### Afiliasi (Issue #92, gelombang 4 — C4)

Dua jalur terakhir yang tadinya hanya kontrak kini mendarat: `account/affiliate`
(`GET`/`POST`) dan `account/affiliate/commissions` (`GET`, keyset) — keduanya
dihapus dari `ROUTE_PARITY_EXEMPTIONS`, yang kini KOSONG (setiap jalur yang
didokumentasikan #86 lebih dulu dari handler-nya kini punya satu). Plus sisi
pemilik: `/api/v1/commerce/affiliates(/{id})` dan
`/api/v1/commerce/affiliate-commissions(/{id}/{approve,pay,void})`, digerbangi
permission baru `affiliates.{read,update}`/`affiliate_commissions.{read,update}`
(`sql/922`).

**Skema** (`sql/921`): `awcms_commerce_affiliates` — satu baris per pelanggan
yang bergabung, `code` (`domain/affiliate-code.ts`: 8 karakter, CSPRNG,
alfabet tanpa ambiguitas `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` — tanpa
`I`/`O`/`0`/`1`), `commission_rate` (SNAPSHOT yang disalin dari
`store_settings.affiliate_commission_rate` saat pendaftaran, tidak pernah
diturunkan ulang setelahnya), `status` (`active`/`suspended`).
`awcms_commerce_affiliate_commissions` — satu baris per pesanan yang pernah
menghasilkan komisi (`order_id` unik, selamanya), snapshot
`base_amount`/`rate`/`amount`, `status` (`pending → approved/void → paid`).
Plus `awcms_commerce_orders.affiliate_id` (FK nullable, diatur sekali saat
pesanan dibuat) dan `awcms_commerce_store_settings.affiliate_commission_rate`
(`numeric(5,2)` nullable, kolom nyata di luar blob jsonb settings — `null`
berarti program MATI).

**Domain** (`domain/affiliate-commission.ts`, murni): `computeCommissionBase`
(`subtotal − discount − voucher_discount`, dibatasi minimum nol, aritmetika
`BigInt` cent-integer lewat `toCents`/`fromCents` milik `price-calculation.ts`
— ADR-0003, tidak pernah float) dan `computeCommissionAmount` (`base × rate /
100`, dibulatkan ke sen). `shouldEarnCommission({affiliateCustomerId,
orderCustomerId, affiliateStatus})` bernilai `false` untuk referral diri
sendiri ATAU afiliasi yang ditangguhkan — dievaluasi DUA KALI:
`application/affiliate-directory.ts`'s `resolveAffiliateForOrder` hanya
menautkan kode `active` ke pesanan BARU (kode tak dikenal/ditangguhkan
diresolusi ke `null`, tidak pernah error validasi — referral yang buruk
tidak boleh menggagalkan checkout); `shouldEarnCommission` memeriksa ulang
kedua kondisi itu lagi, memakai status TERKINI afiliasi tersebut, tepat
saat pesanan mencapai `completed` — kode yang valid saat checkout bisa saja
milik afiliasi yang ditangguhkan sebelum pesanan selesai.

**Application** (`application/affiliate-directory.ts`): `enrolAffiliate`
idempoten (pelanggan yang sudah terdaftar mendapatkan baris miliknya
kembali, tidak pernah yang kedua) dan melempar
`AffiliateProgramDisabledError` (`409 AFFILIATE_PROGRAM_DISABLED`) saat
`store_settings.affiliate_commission_rate` bernilai `null`.
`fetchAccountAffiliate` mengembalikan `stats: {referredOrders,
pendingAmount, approvedAmount, paidAmount}`, dihitung langsung dari
`awcms_commerce_orders`/`_affiliate_commissions`, tidak pernah di-cache.
SATU-SATUNYA tempat komisi dibuat adalah `transitionOrderStatus` milik
`order-directory.ts`, pada transisi ke `completed` — memanggil
`recordAffiliateCommissionOnOrderCompleted` dalam transaksi YANG SAMA dengan
perubahan status; transisi `cancelled` memanggil
`voidAffiliateCommissionForOrder` (hook defensif: `completed` tidak punya
edge keluar pada graf `domain/order-status.ts` saat ini, jadi ini tidak bisa
terpicu hari ini, tapi menggunakan kembali penegakan yang sama begitu jalur
refund/cancel-setelah-completed di masa depan ditambahkan, alih-alih
menumbuhkan yang kedua). Moderasi komisi sisi pemilik adalah mesin status
kecil (`pending → approved → paid`, `pending|approved → void`, selain itu
berbentuk `409 INVALID_TRANSITION`), setiap transisi mewajibkan
`Idempotency-Key` (skill `awcms-idempotency`) dan event audit miliknya
sendiri.

**Paparan publik**: `GET .../store-settings/public` mengekspos
`affiliateProgramEnabled: boolean` SAJA — tarifnya sendiri tidak pernah
masuk ke bentuk itu, disiplin masking yang sama yang sudah diterapkan
`payment.manualBank`/`manualQris` pada detail bank. `GET
/api/v1/commerce/store-settings` yang owner-only dan `PUT`-nya JUSTRU
membawa `affiliateCommissionRate` (divalidasi 0–100, dua desimal,
nullable) — disimpan di kolomnya sendiri, bukan blob jsonb `settings`
(lihat header `sql/921` untuk alasannya).

**Layar admin**: `/admin/commerce-affiliates` — tabel afiliasi (kode,
pelanggan, tarif dengan kontrol edit inline, status, suspend/aktifkan) dan
tabel komisi (afiliasi, pesanan, jumlah, status, dapat difilter berdasarkan
status, tombol approve/pay/void), i18n `en`+`id`.
`/admin/commerce-settings` mendapat field tarif komisi.

## Provider eksternal — setiap keputusan D1–D10 kini sudah diimplementasikan (kontrak epic #33 wave 0 — ADR-0017, issue #106)

`openapi/modules/commerce.openapi.yaml` mendokumentasikan seluruh permukaan
provider-eksternal increment 5 SEBELUM ADA HANDLER APA PUN (issue #106);
setiap path yang dinamainya kini sudah punya handler. **D4 (tarif kurir),
D5 (WhatsApp), D6 (POS, issue #116), D7 (laporan penjualan), D8 (kotak
masuk), D9 (kampanye bergerbang consent), D10 (flag Fitur BjekMart + harga
bertingkat saat quote, issue #118), dan payment gateway secara PENUH (D2/D3
— pembuatan sesi, token webhook-endpoint, intake webhook, rekonsiliasi)
sudah DIIMPLEMENTASIKAN, bukan kontrak-saja; lihat bagian masing-masing di
bawah.** Setiap satu dari
sepuluh keputusan D1–D10 — mengapa port
hidup di dalam `commerce` alih-alih `integration_hub`, mengapa tenant
webhook diresolusi dari token opak alih-alih payload-nya, mengapa alur
gateway adalah redirect alih-alih embed, dan seterusnya — dicatat di
[ADR-0017](../../../../../docs/adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md)
di awcms-one.

`ROUTE_PARITY_EXEMPTIONS` (`scripts/api-spec-check.ts`) KOSONG lagi —
disiplin yang sudah dibuktikan #86/ADR-0016 untuk akun, dan yang diwajibkan
`AGENTS.md` awcms-one sebelum epik ditutup. Entri pengecualian milik tarif
kurir, WhatsApp, kotak masuk, kampanye, laporan penjualan, payment gateway
secara penuh (sesi maupun intake webhook/rekonsiliasi), dan akhirnya POS
masing-masing dihapus oleh issue anak yang mendaratkan handler-nya (#107,
#108, #111, #114, #117, #110, #113, #116) — D10 (#118) tidak pernah
menambah satu pun: setiap path yang disentuhnya
(`store-settings/public`, `cart/quote`, `orders`) sudah ada sebelumnya, dan
satu-satunya permukaan tulis barunya (bagian "Fitur") memakai ulang rute
generik `module_management` sendiri yang sudah terdokumentasi,
`PATCH /api/v1/tenant/modules/{moduleKey}/settings`.
Variabel env RajaOngkir (`COMMERCE_SHIPPING_RATE_PROVIDER`,
`COMMERCE_RAJAONGKIR_API_KEY`, …), variabel env WhatsApp
(`COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_FONNTE_TOKEN`,
`COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, …), dan
variabel env payment-gateway (`COMMERCE_PAYMENT_GATEWAY`,
`COMMERCE_MIDTRANS_SERVER_KEY`, `COMMERCE_MIDTRANS_IS_PRODUCTION`, …)
SUDAH dibaca/dideklarasikan/diperiksa, dan didokumentasikan di [panduan
deployment awcms-one](../../../../../docs/deployment.md) — lihat bagian
"Tarif kurir"/"Outbox WhatsApp"/"Payment gateway" di bawah.

## Tarif kurir: RajaOngkir, ter-cache (Issue #107, contract #106 D4)

`ShippingRateProvider` (`domain/shipping-rate-provider.ts`) adalah sebuah
port — `searchDestination(query)`, `getRates({originId, destinationId,
weightGrams, couriers})` — dibentuk seperti kontrak provider `email`:
`infrastructure/rajaongkir-provider.ts` (API v2 Komerce, `withTimeout` +
`getProviderCircuitBreaker("commerce-rajaongkir")`) dan
`infrastructure/log-shipping-rate-provider.ts` (fixture deterministik)
sama-sama mengimplementasikannya, di-resolve oleh
`infrastructure/shipping-rate-provider-resolver.ts` dari
`COMMERCE_SHIPPING_RATE_PROVIDER`.

**Cache** (`sql/924`, `application/shipping-rate-directory.ts`):
`awcms_commerce_courier_destinations` memetakan kode kecamatan
`idn_admin_regions` milik tenant ke id tujuan milik provider (di-resolve
sekali lewat pencarian nama, tanpa TTL); `awcms_commerce_shipping_rates`
meng-cache tarif per `(tenant, provider, asal, tujuan, bucket berat,
kurir, layanan)`, TTL 6 jam, dihapus setiap jam oleh
`commerce:shipping-rates:purge`. `computeWeightBucketGrams` milik
`domain/weight-bucket.ts` membulatkan total berat keranjang ke atas ke
kelipatan 100 g berikutnya, dilantaikan di 1000 g (berat minimum
tertagih RajaOngkir sendiri).

**Provider tidak pernah dipanggil di dalam transaksi database**
(ADR-0006/0010): `getCourierRates`/`resolveDestination` membaca cache
dalam satu transaksi pendek, memanggil provider tanpa transaksi terbuka
sama sekali, lalu menulis-balik dalam transaksi pendek kedua
(`ON CONFLICT ... DO UPDATE` — cache miss yang bersamaan hanya berarti
penulis terakhir yang menang).

**Quote**: `POST .../cart/quote` menerima `destination: {districtCode}`
opsional; dengan `shipping.courier.enabled`, provider yang dikonfigurasi,
dan sebuah destination, entri kurir pada `shippingOptions[]` adalah tarif
langsung per layanan (`{method:"courier", serviceId:"jne:REG", name,
cost, etd, available:true}`); jika tidak, satu placeholder
`available:false` dengan `note`. **Pembuatan pesanan** memvalidasi
pilihan `{method:"courier", serviceId}` terhadap tarif ter-cache yang
belum kedaluwarsa, dikunci dari `districtCode` milik alamat pengiriman
sendiri — tidak pernah panggilan provider langsung kedua di dalam
transaksi tulis `createOrderFromCart`; pilihan yang basi/tidak dikenal
menjawab `409 CART_CHANGED` yang sama seperti ketidakcocokan lainnya.

**Pengaturan**: `shipping.courier = {enabled, originDestinationId,
couriers[]}` (owner, `PUT /store-settings`) adalah sakelar on/off-nya,
asal RajaOngkir milik tenant sendiri, dan kode kurir mana yang di-quote.
`GET /api/v1/commerce/shipping/destinations?search=` (hanya owner,
`settings.update`) mendukung pemilih asal admin. `shipping.courierEnabled`
publik adalah turunan — `true` hanya saat `courier.enabled` DAN provider
dikonfigurasi, tidak pernah salinan mentah dari flag yang tersimpan.

## Outbox & OTP WhatsApp — SUDAH DIIMPLEMENTASIKAN (Issue #108, epic #33 — kontrak #106/ADR-0017 D5)

Outbox provider kedua, dimodelkan persis seperti `email` (ADR-0017 D1 —
setiap provider eksternal adalah port + adapter di dalam `commerce`): tabel
sendiri, job dispatcher, adapter `log` untuk dev/CI, pemanggilan provider
tidak pernah di dalam transaksi DB.

**Skema** (`sql/925`): `awcms_commerce_whatsapp_messages` (`queued ->
sending -> sent|failed`, lease klaim `attempts`/`next_attempt_at` — bentuk
identik dengan `awcms_email_messages`) dan
`awcms_commerce_whatsapp_delivery_attempts` (buku besar per-percobaan,
`UNIQUE (message_id, attempt_no)`). `to_phone` disimpan apa adanya — alasan
yang sama seperti header `sql/913` untuk `customers.phone`: adapter provider
tidak bisa mengirim pesan hanya dengan hash — berdampingan dengan
`to_phone_hash`/`to_phone_masked`. `sql/925` juga menambah kolom nullable
`phone_normalized` ke `awcms_commerce_customer_otps`, melonggarkan `NOT
NULL` milik `email_normalized` menjadi `CHECK` bahwa minimal satu identifier
ada.

**Domain**: `domain/whatsapp-provider.ts` (port `WhatsappProvider` —
`send`/`healthCheck`, mencerminkan `email-provider-contract.ts`), `domain/
whatsapp-templates.ts` (registry templat MODULE-LOCAL, in-code —
`commerce.customer_otp`/`commerce.order_paid`/`commerce.campaign`, rendering
`{{var}}` dengan allowlist variabel per templat; hanya `commerce.
customer_otp` yang tersambung ke pemanggil di issue ini — sengaja BUKAN
templat `email` yang berbasis DB dan bisa diedit per tenant, karena templat
WhatsApp juga tunduk pada proses persetujuan provider sendiri, mis.
`COMMERCE_META_WA_OTP_TEMPLATE` milik Meta).

**Infrastruktur** (`infrastructure/`): `fonnte-provider.ts` (`POST
{baseUrl}/send`, header `Authorization: <token>`, form `target`/`message`,
JSON `{status, reason?, id?}`), `meta-whatsapp-provider.ts` (Graph API `POST
/{phoneNumberId}/messages`, token `Bearer`, pesan TEMPLATE untuk OTP —
`{{1}}` diisi kode, nama templat dari `COMMERCE_META_WA_OTP_TEMPLATE` — atau
pesan TEKS bebas selainnya), `log-whatsapp-provider.ts` (baris log
terstruktur, SATU-SATUNYA tempat yang mencatat kode OTP apa adanya), dan
`whatsapp-provider-resolver.ts` (`COMMERCE_WHATSAPP_PROVIDER=fonnte|meta|log`,
menurun ke provider hasil-gagal yang bersih saat salah konfigurasi alih-alih
melempar error).

**Aplikasi**: `whatsapp-enqueue.ts` (`enqueueWhatsappMessage(tx, …)` — di
dalam transaksi milik PEMANGGIL sendiri, sama seperti enqueue alamat
langsung milik `email`), `whatsapp-dispatch.ts` (`dispatchWhatsappQueue`,
claim/send/finalize, lease, circuit breaker, backoff — `bun run
commerce:whatsapp:dispatch`, `1-59/2 * * * *`), `whatsapp-queue-purge.ts`
(retensi baris terminal — `bun run commerce:whatsapp:purge`, `7-59/15 * * *
*`), `whatsapp-message-directory.ts` (baca diagnostik berpaginasi keyset).
`COMMERCE_WHATSAPP_ENABLED=true` menggerbangi klaim, persis seperti
`EMAIL_ENABLED` menggerbangi dispatcher email.

**OTP sebagai `CustomerOtpChannel` ketiga** (`application/
whatsapp-otp-channel-adapter.ts`): `createWhatsappCustomerOtpChannel`
mengantre ke outbox di dalam transaksi YANG SAMA dengan baris OTP;
`createLogWhatsappCustomerOtpChannel` mencatat kode sebagai gantinya
(dev/CI). `resolveWhatsappCustomerOtpChannel`/`isWhatsappOtpChannelAvailable`
berbagi SATU gerbang, `COMMERCE_WHATSAPP_ENABLED === "true"` — kondisi yang
sama yang dipakai `dispatchWhatsappQueue` untuk memutuskan apakah akan
mengklaim apa pun sama sekali.

**Mode per tenant: `legacy` atau `upstream` (Issue #392, ADR-0133 bagian 6
fase 2, [ADR-0047](../../../../../docs/adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md)).**
`whatsapp-enqueue.ts` kini adalah router dengan signature yang sama: ia
membaca `awcms_commerce_store_settings.whatsapp_mode` (`sql/1027`, default
`legacy`; `application/whatsapp-mode.ts`, dibaca di bawah advisory lock
bersama) lalu memanggil `whatsapp-enqueue-legacy.ts` (fungsi persis seperti
semula) atau `whatsapp-upstream-enqueue.ts` (`WhatsappDeliveryPort.enqueue`
dalam transaksi pemanggil, ke antrean `whatsapp_delivery`). Tanpa dual write,
tanpa menyalin baris. `domain/whatsapp-upstream-templates.ts` memuat
empat template `commerce.*` yang dideklarasikan descriptor modul
(`whatsappTemplates`, ADR-0164) sehingga `whatsapp_delivery` me-resolve-nya di
setiap proses yang memasang sumber extension-point, dispatcher upstream
termasuk (OTP `security` dengan kedaluwarsa; pesanan dibayar dan dokumen
`transactional`; kampanye `marketing`). Pada mode `upstream`, penolakan kembali sebagai
`enqueued: false` beserta alasan, ketersediaan kanal menanyakan
`WHATSAPP_ENABLED` alih-alih `COMMERCE_WHATSAPP_ENABLED`, dan riwayat
pengiriman dokumen membaca antrean lewat correlation id. Dispatcher, purge,
dan layar admin di atas tetap ada untuk baris legacy.
`tests/commerce-whatsapp-upstream-boundary.test.ts` gagal jika berkas di jalur
upstream menyebut tabel, provider, atau dispatcher legacy.

**Flip terjaga (issue #393, ADR-0047 "Cutover").**
`application/whatsapp-mode-flip.ts` adalah SATU-SATUNYA penulis
`whatsapp_mode`: `flipWhatsappMode(tx, tenantId, actor, target, { reason,
expected?, acknowledgeWarnings?, dryRun? })`, dipanggil oleh `bun run
commerce:whatsapp:cutover` (`scripts/commerce-whatsapp-cutover.ts`; `--status`,
`--to`, `--reason`, `--dry-run`, `--ack-warnings`) dan `GET` / `POST
/api/v1/commerce/whatsapp/mode` (`commerce.whatsapp_mode.read` / `.manage`,
`sql/1028`; flip sungguhan butuh step-up dan `Idempotency-Key`). Di bawah lock
mode eksklusif ia menolak (`409`) selama antrean yang DITINGGALKAN memiliki
baris non-terminal (legacy: `queued`, `sending`; upstream, untuk flip balik:
juga `retry_wait`, dihitung lewat `summarizeWhatsappQueue` milik
`whatsapp_delivery` sendiri), selama antrean yang DIMASUKI tidak dapat
mengirim (flag mati, modul `whatsapp_delivery` mati untuk tenant, tidak ada
key ring hash penerima, tidak ada provider) dan, untuk flip ke `upstream`,
sampai celah yang diketahui ADR-0047 diakui. Penolakan hanya menulis audit
event percobaan yang ditolak; flip menulis mode dan satu audit event; dry run
tidak menulis apa pun. Setiap percobaan mengembalikan catatan bukti (jumlah
antrean per status, umur tertua, penghalang, peringatan, id audit event).
Aturannya sendiri adalah `domain/whatsapp-cutover.ts` yang murni.

Issue #449 (ADR-0047 D16/D17): rollback hanya menghitung baris non-terminal milik
COMMERCE sendiri di antrean upstream bersama (dibaca lewat pembacaan operator
berhalaman milik `whatsapp_delivery`; baris modul lain dilaporkan di
`queues.upstreamScope` dan tidak pernah memblokir; status yang melebihi satu
halaman menghitung sisanya sebagai milik commerce), dan punya override yang
diaudit, `force` / `--force` (hanya rollback; CLI juga butuh `--operator`): ia
melewati pemeriksaan pengurasan dan tidak ada yang lain, menulis
`whatsapp_mode.flip_forced` dengan jumlah yang dilewati, dan membiarkan baris
itu pada dispatcher upstream. Status dan bukti sama-sama membawa
`channelEnvironmentNotice`: fakta kanal dibaca dari proses yang menjawab (server
web untuk API), bukan dari dispatcher yang mengirim.

`POST .../account/otp/request` menerima `via?: "email"|"whatsapp"` (default
`email`). `via: "whatsapp"` mewajibkan `phone` (E.164 lewat `domain/
phone-normalisation.ts`), hanya pernah mendukung `purpose: "login"`
(kombinasi `register` adalah `400 VALIDATION_ERROR` — pendaftaran tetap
hanya OTP e-mail, tindak lanjut WhatsApp ADR-0016 D2 mendarat lebih sempit
dari kerangka "pelanggan tidak pernah perlu e-mail" milik ADR itu sendiri),
dan menjawab `409 CHANNEL_UNAVAILABLE` — diperiksa dan dijawab SEBELUM baris
OTP pernah diterbitkan — saat kanal nonaktif/tidak dikonfigurasi (fakta
konfigurasi, bukan oracle enumerasi baru: tidak bergantung pada apakah
telepon yang diberikan punya akun). `POST .../account/otp/verify` menerima
`phone` sebagai alternatif `email` (saling eksklusif; `identifierColumn`
memilih `phone_normalized` alih-alih `email_normalized` di `issueOtp`/
`consumeOtp` milik `customer-account-store.ts`), dan menyelesaikan akun
lewat `findAccountByPhone`, bukan `findAccountByEmail` — "login lewat
telepon" berarti akun yang baris PELANGGANnya membawa telepon itu.

**Pendaftaran dan login aman terhadap kirim ganda (Issue #513, ADR-0016).**
Kebenaran sisi server tidak pernah bergantung pada penjaga single-flight
storefront.

- `consumeOtp` adalah satu `UPDATE ... WHERE ... AND consumed_at IS NULL
RETURNING`: CTE `target` dibaca dari snapshot pernyataan dan tidak dijalankan
  ulang setelah menunggu kunci baris, sehingga tanpa predikat itu verifikasi
  yang mulai sebelum yang pertama commit juga "cocok" dengan baris yang sudah
  dikonsumsi (dua sesi dari satu kode - direproduksi oleh
  `apps/cms/tests/integration/commerce-customer-register-idempotency.integration.test.ts`).
  Kini yang kedua dari dua verifikasi serentak adalah `401 OTP_INVALID`.
- Pendaftaran diserialkan per e-mail dan per telepon dengan
  `pg_advisory_xact_lock` (`acquireCustomerAuthLock`, selalu e-mail lalu
  telepon, sehingga tanpa siklus). Pihak yang kalah menemukan akun pemenang
  yang sudah commit: e-mail yang sama adalah login (tidak pernah
  `PHONE_ALREADY_REGISTERED`), telepon milik akun e-mail lain adalah `409` yang
  sebenarnya. `createAccountForCustomer` juga menjalankan INSERT dalam
  savepoint dan melempar `CustomerAccountUniqueViolationError` bertipe saat
  kalah balapan unik, yang diselesaikan `verifyCustomerOtp` dengan cara yang
  sama (tidak pernah `500`).
- `POST .../account/otp/verify` menerima `Idempotency-Key` OPSIONAL
  (`[A-Za-z0-9_-]{16,128}`, selain itu `400 IDEMPOTENCY_KEY_INVALID`). Catatan
  berada di `awcms_idempotency_keys` bersama (scope
  `commerce.customer_otp_verify`, aktor anonim): `(tenant, HMAC kunci, HMAC
ringkasan tujuan+pengenal+kode, {outcome:"session_issued", accountId})` -
  tidak pernah kunci mentah, kode, token sesi, e-mail, atau telepon. Kunci sama
  - permintaan sama dalam 10 menit (`OTP_VERIFY_IDEMPOTENCY_TTL_SECONDS`, tidak
    pernah lebih lama dari umur kode itu sendiri) dijawab `200` dengan
    `data.replayed: true` dan sesi BARU untuk akun yang sama (akun terblokir
    tetap `403`); permintaan lain dengan kunci itu adalah `409
IDEMPOTENCY_CONFLICT`; catatan di luar jendela diabaikan. Hanya keberhasilan
    yang dicatat. Permintaan dengan satu kunci diserialkan oleh advisory lock,
    sehingga dua yang serentak menghasilkan satu akun, satu event
    `commerce.customer.account_registered`, dan sesi kedua yang berbeda; ulangan
    menulis satu event `commerce.customer.otp_verify_replayed`. Memerlukan
    `IDEMPOTENCY_HMAC_SECRET` di produksi seperti rute berkunci lainnya (tanpanya
    permintaan berkunci gagal tertutup); dengan kunci cadangan per proses,
    ulangan di instans lain hanyalah verifikasi biasa.
- `POST .../account/otp/request`: permintaan kedua untuk pendaftaran yang SAMA
  (pengenal, tujuan, dan untuk `register` nama+telepon) kurang dari
  `OTP_RESEND_WINDOW_SECONDS` (60, hitung mundur kirim-ulang storefront sendiri)
  setelah sebelumnya adalah sukses tanpa efek - bentuk respons sama, kode aktif
  tetap berlaku, tidak ada e-mail atau pesan WhatsApp kedua, tidak ada baris
  audit. Pemeriksaan berjalan di bawah advisory lock, sehingga dua permintaan
  serentak mengirim satu pesan. Batas laju tidak berubah dan menghitung setiap
  permintaan. Tidak ada kunci yang dibaca.

**Endpoint storefront bermutasi lainnya (Issue #513, unit kerja C)** memakai satu
kontrak `Idempotency-Key` opsional (bentuk yang ditetapkan unit B). Kode:
`domain/storefront-idempotency.ts` (cakupan, bentuk kunci, jendela),
`application/storefront-idempotency.ts` (eksekusi berkunci: advisory lock per
hash kunci, cari, bandingkan digest, simpan),
`application/storefront-idempotent-mutations.ts` (satu fungsi per rute, kode yang
sama yang dipanggil rute dan uji integrasi) dan
`application/storefront-idempotency-http.ts` (jawaban `400`/`409`). Tanpa
migrasi: baris berada di `awcms_idempotency_keys` bersama, satu `request_scope`
per rute (`commerce.storefront.*`), kunci disimpan hanya sebagai HMAC dari
`(cakupan, id akun yang masuk atau "-", kunci)`, permintaan sebagai digest HMAC
dari `(cakupan, id akun, kode order / id percakapan / telepon ternormalisasi /
isinya)`.

| Rute                                       | Kelas                                                                                                                               | Catatan          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `POST account/addresses`                   | ulangan membuat alamat kedua -> berkunci                                                                                            | badan `201` rute |
| `POST account/conversations`               | ulangan membuka utas kedua -> berkunci                                                                                              | badan `201`      |
| `POST account/conversations/{id}/messages` | ulangan mengirim dua kali -> berkunci                                                                                               | badan `201`      |
| `POST orders/{code}/payment-confirmations` | ulangan mencatat baris kedua -> berkunci                                                                                            | hanya penanda    |
| `POST orders/{code}/cancel`                | idempoten alami (order yang sudah `cancelled` dijawab `200`, baris order dikunci) + kunci opsional                                  | hanya penanda    |
| `POST reviews`                             | indeks unik mencegah duplikat, percobaan ulang dulu `409 REVIEW_NOT_ALLOWED` yang menyesatkan -> kunci opsional memutar ulang `201` | `{id}`           |

Kunci sama + permintaan sama dalam `STOREFRONT_IDEMPOTENCY_TTL_SECONDS` (1 jam)
diputar ulang dengan `data.replayed: true`; permintaan lain dengan kunci itu
adalah `409 IDEMPOTENCY_CONFLICT` (tidak pernah jawaban tersimpan, sehingga kunci
tidak bisa diputar ulang terhadap order, percakapan, atau telepon lain); header
salah bentuk adalah `400 IDEMPOTENCY_KEY_INVALID`. Hanya keberhasilan yang
dicatat. Pemutaran ulang percakapan atau pesan tidak memakai batas kirim per
akun, dan menulis satu event audit `commerce.storefront.idempotency_replayed`
(hanya cakupan, tidak pernah kunci). `createAccountAddress` juga mengambil
advisory lock per pelanggan (batas dan alamat utama pertama tetap benar saat
konkuren); pembatalan order mengunci barisnya (`FOR UPDATE`). Keenam rute
mencantumkan `idempotency-key` pada preflight lewat
`commerceIdempotentPreflightHeaders`. Memerlukan `IDEMPOTENCY_HMAC_SECRET` di
produksi seperti rute berkunci lainnya.

**Diagnostik pemilik**: `GET /api/v1/commerce/whatsapp/messages`
(`commerce.whatsapp.read`, berpaginasi keyset, telepon tersamar saja) plus
layar minimal `/admin/commerce-whatsapp` (filter status, tanpa aksi
create/update/delete atas outbox di issue ini).

## Kotak masuk komersial — SUDAH DIIMPLEMENTASIKAN (Issue #111, epic #33 — kontrak #106/ADR-0017 D8)

Percakapan milik akun pelanggan terverifikasi dengan toko — bukan
pelanggan guest checkout, yang tidak punya baris akun untuk digantungi
percakapan.

**Skema** (`sql/927`): `awcms_commerce_conversations` (`account_id NOT
NULL` FK ke `awcms_commerce_customer_accounts`, `subject` 1-150 karakter,
`status` `open|closed`, `last_message_at`, boolean `unread_for_store`/
`unread_for_customer`) dan `awcms_commerce_messages` (append-only, seperti
`awcms_commerce_order_events` — tanpa `deleted_at`/`updated_at`; `sender`
`customer|store`, `sender_tenant_user_id` diisi hanya untuk pesan toko,
`body` 1-4000 karakter). `last_message_at`/kedua flag `unread_for_*`
adalah DENORMALIZED, dijaga selaras dengan setiap penyisipan pesan di
dalam TRANSAKSI YANG SAMA — tidak pernah nilai turunan join saat baca.

**Aplikasi** (`application/conversation-directory.ts`): sisi pelanggan
(`listConversationsForAccount`, `openConversation`,
`fetchConversationForAccount` — menandai percakapan terbaca untuk
pelanggan, `postCustomerMessage` — berbentuk `409` `{kind:"closed"}`
begitu percakapan ditutup) dan sisi toko (`listConversationsForAdmin` —
bisa difilter `status`/`unreadForStore`, `fetchConversationForAdmin` —
menandai terbaca untuk toko, `postStoreReply` — secara implisit membuka
kembali percakapan yang tertutup DAN mengantre e-mail balasan dalam
transaksi yang sama, `setConversationStatus` — tutup/buka eksplisit tanpa
pesan). `ensureConversationReplyTemplate` men-seed templat e-mail
`derived.commerce_conversation_reply` otomatis saat pertama kali tak
ditemukan, pola identik yang sudah ditetapkan
`ensureCustomerOtpTemplate` milik `application/
customer-otp-channel-adapters.ts`.

**Rute**: `GET`/`POST /api/v1/commerce/storefront/account/conversations`,
`GET .../{id}` (bearer), `POST .../{id}/messages` (bearer, dibatasi laju
10/jam per akun lewat `COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX`); pemilik
`GET`/`PATCH /api/v1/commerce/conversations(/{id})`,
`POST .../{id}/messages` (`commerce.conversations.read|update`,
`Idempotency-Key` wajib pada balasan — satu-satunya mutasi berisiko tinggi
di permukaan ini, karena mengantre e-mail).

**Layar admin**: `/admin/commerce-inbox` — daftar percakapan dengan filter
status/belum-dibaca dan lencana belum-dibaca, tampilan percakapan (`?id=`),
formulir balasan (skrip klien mengirim `Idempotency-Key`), dan tombol
tutup/buka kembali.

**Data subjek**: kedua tabel `unreachableBySubject: true` di `module.ts`
— akun pelanggan pemilik tidak membawa id `tenant_user`/`identity`/
`profile`/`principal` (ADR-0016 D1), celah identik yang sudah didokumentasi
`commerce.customer_addresses`/`commerce.wishlists`; pemilik akun mencapai
percakapan miliknya sendiri lewat rute bearer di atas, di luar cakupan
mesin otomatis per-subjek repo ini menurut konstruksinya.

## Kampanye pelanggan — SUDAH DIIMPLEMENTASIKAN (Issue #114, epic #33 — kontrak #106/ADR-0017 D9)

Pengiriman massal e-mail/WhatsApp yang bergerbang consent, memakai KEMBALI
outbox yang sama yang sudah dipakai D5/D8 — tanpa mekanisme pengiriman
ketiga.

**Skema** (`sql/929`): `awcms_commerce_customer_accounts` mendapat kolom
`marketing_consent_at timestamptz` (nullable — non-null berarti setuju
pada saat itu); `awcms_commerce_campaigns` (`channel` `email|whatsapp`,
`subject`/`body`, `audience jsonb`, `status`
`draft|scheduled|sending|sent|cancelled`, `scheduled_at`/`sent_at`,
`recipient_count`) dan `awcms_commerce_campaign_recipients` (satu baris
per penerima yang terselesaikan, `UNIQUE (campaign_id, customer_id)`,
`address_masked` tidak pernah alamat mentah, `status`
`queued|enqueued|skipped`) — buku besar keteresumeannya/audit yang
diandalkan pengiriman parsial. Seed permission `sql/930`
(`commerce.campaigns.{read,update,send}`).

**Domain** (`domain/campaign-validation.ts`, `domain/campaign-content.ts`):
validasi bentuk audiens (`{levels[], hasAccount, lastOrderSince}`),
kewajiban `subject` bersyarat kanal (wajib untuk `email`, diabaikan untuk
`whatsapp`), dan rendering `{{name}}`/`{{storeName}}` yang di-allowlist —
placeholder yang tak dikenal dibiarkan sebagai literal, fail-closed.

**Aplikasi** (`application/campaign-directory.ts`): CRUD (`create` selalu
`draft`, `update` hanya selagi `draft`), `resolveCampaignAudiencePage`/
`countCampaignAudience` — tempat consent
(`marketing_consent_at IS NOT NULL`) dan syarat alamat-per-kanal
ditegakkan, keduanya dipanggang ke dalam klausa WHERE itu sendiri, tidak
pernah difilter belakangan; `sendCampaign` (pindah ke `scheduled`,
`scheduled_at = now()` untuk kirim seketika — penyebaran sesungguhnya
terjadi kemudian, pada giliran dispatcher sendiri) dan `cancelCampaign`
(menghentikan pengiriman lebih lanjut; penerima yang sudah dienqueue tidak
dibatalkan-kirim). Pengirim WhatsApp jalur lama membaca consent lagi sebelum
tiap pesan kampanye dan menolak pelanggan yang sudah mencabutnya, diblokir
atau dihapus (`application/whatsapp-dispatch.ts`).

**Dispatcher** (`application/campaign-dispatch.ts`, skrip
`commerce:campaigns:dispatch`, tiap 1-2 menit sebagai `awcms_worker`):
CLAIM (satu transaksi singkat, `FOR UPDATE SKIP LOCKED` atas kampanye yang
jatuh tempo/dilanjutkan) → PAGE (loop halaman 200 pelanggan yang belum
tercatat — `NOT EXISTS` milik resolver terhadap
`awcms_commerce_campaign_recipients` inilah yang membuatnya bisa
dilanjutkan tanpa kolom cursor terpisah; memeriksa ulang `status` hidup
kampanye sebelum tiap halaman, jadi `cancel` menghentikan pengiriman lebih
lanjut seketika) → FINALIZE (halaman kosong menandai kampanye `sent`,
`recipient_count` = total baris penerima). Penyebaran e-mail memanggil
`enqueueDirectAddressEmail` milik modul `email` sendiri terhadap templat
pass-through `derived.commerce_campaign` (di-seed otomatis saat pertama
tak ditemukan, pola sama yang ditetapkan
`ensureConversationReplyTemplate`) — `commerce` tidak pernah menulis
`awcms_email_messages` langsung (`modules:table-writes:check`). Penyebaran
WhatsApp memakai kunci templat `commerce.campaign` yang sudah dicadangkan
(`domain/whatsapp-templates.ts`).

**Rute**: pemilik `GET`/`POST /api/v1/commerce/campaigns`,
`GET`/`PATCH .../{id}`, `POST .../{id}/preview` (hanya hitungan, tidak
pernah daftar yang terselesaikan), `POST .../{id}/{send,cancel}`
(`Idempotency-Key` wajib, digerbang permission terpisah
`commerce.campaigns.send` — peran yang dipercaya menyusun/mengedit tidak
otomatis dipercaya mengirim/membatalkan). `GET`/`PATCH
/api/v1/commerce/storefront/account/me` mendapat `marketingConsent:
boolean` — hanya diubah oleh akun itu sendiri, diaudit pada pemberian
maupun pencabutan.

**Layar admin**: `/admin/commerce-campaigns` — daftar kampanye, formulir
buat-draf (kanal, subjek, pesan, centang level pelanggan), dan panel
detail/editor (`?id=`) dengan tombol pratinjau-audiens (hanya hitungan)
serta aksi kirim/batalkan (keduanya digerbang `window.confirm`).

## Payment gateway — pembuatan sesi (Issue #110, epic #33 — kontrak #106/ADR-0017 D2/D3)

`PaymentGatewayProvider` (`domain/payment-gateway-provider.ts`) adalah
sebuah port — `createSession`, `fetchStatus`, `verifyWebhook` — dibentuk
seperti `ShippingRateProvider`: `infrastructure/midtrans-provider.ts`
(Snap `POST /snap/v1/transactions`, `GET /v2/{orderId}/status`,
`withTimeout` + `getProviderCircuitBreaker("commerce-midtrans")`, base
URL sandbox/production lewat `COMMERCE_MIDTRANS_IS_PRODUCTION`) dan
`infrastructure/log-payment-gateway-provider.ts` (tanpa panggilan
jaringan; `redirectUrl` adalah `${COMMERCE_STOREFRONT_PUBLIC_URL}/
pesanan?kode=...&gateway=log`; `fetchStatus` menjawab `paid` begitu 60
detik nyata berlalu, lewat clock yang bisa disuntik dan timestamp yang
dilipat ke dalam `providerRef` — deterministik, tanpa sleep di test)
sama-sama mengimplementasikannya, di-resolve
`infrastructure/payment-gateway-provider-resolver.ts` dari
`COMMERCE_PAYMENT_GATEWAY` (`log` ditolak di luar non-production).

Setiap permintaan klien ini, juga klien RajaOngkir dan WhatsApp, lewat
`callProvider` di `infrastructure/provider-http.ts` (Issue #719):
`ssrfSafeFetch` milik inti tanpa mengikuti pengalihan, jawaban paling besar
1 MiB, dan satu batas waktu untuk seluruh panggilan. Klien penyedia baru
melakukan hal yang sama; `tests/outbound-fetch-gate.test.ts` menolak `fetch`
biasa.

**Skema** (`sql/926`): `awcms_commerce_payment_gateway_sessions` (satu
baris per percobaan hosted-checkout, `UNIQUE (provider, provider_ref)`),
`awcms_commerce_payment_events` (buku besar anti-replay D2, `UNIQUE
(tenant_id, provider, event_key)` — ditulis oleh rute intake webhook,
lihat "Payment gateway — intake webhook + rekonsiliasi" di bawah), `awcms_commerce_webhook_endpoints`
(token opak ter-hash per (tenant, provider)); `orders` mendapat
`gateway_provider`/`gateway_ref`. Fungsi `SECURITY DEFINER`
`awcms_resolve_commerce_webhook_endpoint(token_hash)` meniru pola
bootstrap `awcms_resolve_tenant_domain_lookup` persis.

**Application** (`application/payment-gateway-directory.ts`):
`createGatewaySession(sql, tenantId, orderCode, auth, provider,
providerKey)` — memvalidasi pesanan (`payment.method: "gateway"`,
`pending_payment`) dan mengecek sesi yang masih hidup dalam satu transaksi
pendek, memanggil provider tanpa transaksi terbuka, menyimpan dalam
transaksi pendek kedua (ADR-0006/0010, disiplin yang sama yang sudah
ditetapkan `getCourierRates` milik `shipping-rate-directory.ts`);
pembuatan ganda yang benar-benar bersamaan tertangkap constraint `UNIQUE
(provider, provider_ref)` dan mengambil-ulang pemenang, bukan 500. Auth
adalah `{phone}` atau bearer pelanggan, sesuai pola bearer opsional milik
`POST .../orders`; telepon salah, pesanan tak dikenal, atau bearer hidup
milik pemilik pesanan lain semuanya menjawab `404` netral yang sama
seperti rute pelacakan pesanan.

**Quote**: `paymentMethods[]` milik `POST .../cart/quote` mendapat
`{method: "gateway", available}` — `true` hanya saat
`payment.gateway.enabled` DAN provider dikonfigurasi.

**Rute**: `POST .../storefront/orders/{orderCode}/payment-gateway/sessions`
(anonim, dibatasi laju, `409 PAYMENT_NOT_APPLICABLE`, `503
GATEWAY_UNAVAILABLE`); owner `GET|POST /api/v1/commerce/webhook-endpoints`
(daftar tersamar; token mentah ditampilkan tepat sekali saat pembuatan,
di-hash saat disimpan — sengaja TIDAK ber-idempotency-key, alasan yang
sama yang diberikan `machine-credential-directory.ts` milik
`identity-access` untuk rute penerbitannya sendiri) dan `DELETE
.../webhook-endpoints/{id}` (cabut, idempoten); keduanya digerbangi
`commerce.webhook_endpoints.update`.

**Pengaturan**: `payment.gateway = {enabled}` (owner, `PUT
/store-settings`) adalah sakelar on/off-nya; `payment.gatewayEnabled`
publik diturunkan — `true` hanya saat `gateway.enabled` DAN provider
dikonfigurasi, tidak pernah salinan mentah flag tersimpan.
`/admin/commerce-settings` mendapat sakelar enable plus panel
webhook-endpoints.

## Payment gateway — intake webhook + rekonsiliasi SUDAH DIIMPLEMENTASIKAN (Issue #113, epic #33 — kontrak #106/ADR-0017 D2)

**Rute webhook** (`src/pages/api/v1/commerce/webhooks/[provider]/
[endpointToken].ts`, tipis sesuai `awcms-new-endpoint`; logikanya di
`application/payment-webhook-intake.ts`): publik, `POST`-saja, terdaftar
di daftar pengecualian `lib/security/api-body-auth-boundary.ts` (keluarga
yang sama dengan entri HMAC `/api/v1/sync/push`). Urutan gerbang:
pembacaan body (dibatasi ukuran) → `resolveWebhookEndpoint` (meng-hash
token, memanggil `awcms_resolve_commerce_webhook_endpoint` pada pool
client biasa, belum ada konteks tenant) → token tak dikenal/dicabut ATAU
segmen path `{provider}` tidak cocok ATAU tidak ada provider dikonfigurasi
— semuanya menjawab `404` netral YANG SAMA, dipadatkan ke latensi lantai
(`NEUTRAL_404_MIN_LATENCY_MS`) → `provider.verifyWebhook(...)` (signature
salah → `401`) → `applyVerifiedWebhookEvent`, SATU transaksi
`withTenantOrThrow`: `INSERT … ON CONFLICT (tenant_id, provider,
event_key) DO NOTHING` (0 baris → `{kind: "replay"}`, `200`, tidak ada yang
diterapkan; pembatalan transaksi berikutnya tetap disimpan dengan kunci yang
memuat nomornya, ADR-0071 D8) → penerapan sesuai pemetaan status. Rute ini
TIDAK PERNAH memanggil `fetchStatus` milik provider — itu tetap urusan
eksklusif job reconcile.

**Penjaga nominal** (`domain/payment-amount-guard.ts`, `sql/934`):
`gross_amount` yang dilaporkan provider harus sama dengan `total` pesanan
dalam sen bulat sebelum transisi pesanan APA PUN. Ketidakcocokan/nominal
tak terbaca mencatat peristiwa sebagai `outcome = 'amount_mismatch'`,
menulis entri audit, memindah sesi ke `failed` hanya pada kegagalan
terminal provider (selain itu dibiarkan `pending`), tidak pernah menandai
pesanan lunas, dan tetap menjawab `200`. Job reconcile menerapkan penjaga
yang sama pada `gross_amount` dari `fetchStatus`.

**`markOrderPaidBySystem`** (`application/order-directory.ts`) — aktor
`system`, menyetel `paid_at`/`payment_status`/`gateway_provider`/
`gateway_ref`, satu baris `order_events`, dan satu entri audit-log;
idempoten (sudah-`paid` atau status apa pun selain `pending_payment`
adalah no-op, tidak pernah error). `domain/order-status.ts` mendapat edge
`system` `pending_payment -> paid` di samping `-> expired` yang sudah ada.
**`paid -> refunded` sengaja TIDAK PERNAH diterapkan otomatis** — tidak
ada status pesanan `refunded` sama sekali; refund yang dilaporkan gateway
membuka tanda pada pesanan, dan seseorang yang memutuskan (Issue #712,
bagian berikutnya). Lihat header `order-status.ts` sendiri untuk alasan
lengkapnya.

**Job reconcile** `commerce:payments:reconcile`
(`scripts/commerce-payments-reconcile.ts`, terdaftar di `jobs` milik
`module.ts`, `*/2 * * * *`, work class `background_sync`): untuk setiap
tenant aktif, setiap sesi gateway yang masih `pending` lebih dari 2 menit
mendapat satu panggilan `provider.fetchStatus` TANPA transaksi terbuka
(timeout + circuit breaker hidup DI DALAM adapter itu sendiri); kegagalan
fetch cukup melewati sesi itu untuk tick ini. Sesi yang sudah lewat
`expires_at` mendapat satu panggilan `fetchStatus` TERAKHIR sebelum
di-expire (Isu #567, ADR-0059 D2, `domain/payment-expiry-decision.ts`):
fakta provider yang terminal (`paid`/`failed`/`refunded`) menempuh jalur
yang sama dengan webhook, provider yang memastikan tidak ada pembayaran
meng-expire sesi beserta order-nya seperti sebelumnya, dan probe yang tidak
mendapat jawaban meng-expire sesi — halaman pembayarannya mati — tetapi
membiarkan ORDER tetap `pending_payment`, karena tidak-diketahui bukan
`expired` dan klaim uangnya tidak dihancurkan atas pertanyaan yang tak
terjawab. Kejadian itu dihitung tersendiri sebagai `expiryProbeFailures`,
dan satu baris log menyebut setiap pesanannya. Probe yang ditahan circuit
breaker yang sedang terbuka tidak pernah dikirim: ia tidak mengubah apa
pun, dihitung sebagai `expiryDeferred`, dan run berikutnya yang bertanya
(Isu #683, awcms-one ADR-0067).
`application/payment-reconcile.ts` juga mengekspos
`reconcileOneOrderPaymentSession` — varian tercakup satu-pesanan milik
aksi admin "Cek status" (`POST /api/v1/commerce/orders/{id}/payment-
gateway/reconcile`, digerbangi `commerce.orders.update`,
`Idempotency-Key` wajib), tidak pernah batch penuh. Fungsi itu menjawab
hasil pengecekannya (`status`) dan, terpisah darinya, jawaban penyedia
sendiri (`providerStatus`, `null` bila tidak ada), yang oleh daftar pesanan
dijadikan satu kalimat (Isu #720). Job ini terhubung
sebagai `awcms_app`, seperti rute webhook, bukan sebagai `awcms_worker`
(Isu #683, awcms-one ADR-0067).

**Admin**: layar daftar pesanan (`/admin/commerce-orders` — modul ini
tidak punya halaman DETAIL pesanan terpisah) mendapat panel baca-saja
yang bisa diperluas per baris (status/provider/kedaluwarsa sesi gateway
plus daftar peristiwa pembayaran, lewat field `gateway` baru pada `GET
/api/v1/commerce/orders/{id}`) dan tombol "Cek status" di atas.

**Tes**: unit test mencakup urutan gerbang rute (publik/POST-saja, token
tak dikenal → 404 dipadatkan), kegagalan `verifyWebhook` → 401, dan
replay → 200 no-op, semuanya dengan provider tiruan; sebuah integration
test terhadap Postgres nyata yang sudah dimigrasikan mencakup jalur penuh
webhook-`paid`, replay-adalah-no-op, job reconcile dengan provider `log`,
dan isolasi RLS lintas-tenant milik token webhook-endpoint.

## Uang yang dikembalikan di penyedia pembayaran — tanda untuk ditinjau (Issue #712, awcms-one [ADR-0071](../../../../../docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md))

Pengembalian dana yang dibuat di dasbor penyedia sendiri, chargeback, dan
pembayaran yang dibatalkan sesudah tercatat di sini sampai ke rute webhook
atau aksi "Cek status" sebagai laporan. Laporan itu tidak menggerakkan apa
pun; ia membuka satu baris di `awcms_commerce_money_back_notices`
(`sql/1078`), dan staf yang memutuskan.

- `domain/midtrans-money-back.ts` membaca laporan dari body Midtrans,
  `domain/money-back-notice.ts` memutuskan apakah itu kabar baru (murni:
  dibandingkan dengan tanda yang sudah tercatat dan dengan yang dikembalikan
  sistem ini sendiri), dan `application/money-back-notices.ts` adalah
  satu-satunya penulis tabelnya.
- `domain/payment-cancellation.ts` memutuskan apakah transaksi yang
  dibatalkan atau ditolak adalah pembayaran yang tercatat: sesinya tercatat
  lunas, dan nomor transaksi dari penyedia adalah nomor dalam jawaban terakhir
  yang disimpan sesinya (`raw_status`, dibaca lewat
  `domain/provider-answer.ts`). Pembatalan lain adalah akhir sebuah percobaan.
- Pemanggil yang mengubah baris sesi melakukannya sebelum menulis tandanya.
  Webhook membiarkan baris itu selama pembayarannya belum tercatat di sini.
  Tanda mengambil kunci pesanan, yaitu kunci kedua di jalur pembayaran.
- `buildEventKey` di `infrastructure/midtrans-provider.ts` memberi
  pemberitahuan ini kunci sendiri. Pemberitahuan lain tetap memakai kunci lama,
  sehingga pemberitahuan yang diulang sesudah upgrade tetap dikenali. Sebuah
  pembatalan membawa kedua kunci, dan webhook hanya memakai kuncinya sendiri
  untuk pembayaran yang tercatat. Pemberitahuan tentang percobaan yang belum
  dibayar tetapi membawa kode 200 milik pembayaran memakai kunci dengan kode
  201 atau 202, supaya tidak menghabiskan kunci pembayarannya.
- Tanda ditutup satu kali, dengan alasan, oleh
  `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`
  (`commerce.orders.update`).

## Toggle fitur & harga bertingkat — SUDAH DIIMPLEMENTASIKAN (Issue #118, epic #33 C9 — kontrak #106/ADR-0017 D10, ADR-0016 D6)

Layar "Fitur" BjekMart adalah `settings.defaults.features` milik `module.ts`
sendiri — `{pos, inbox, campaigns, gateway, courier}`, setiap flag `true`
secara default (`DEFAULT_COMMERCE_FEATURES` milik
`domain/commerce-features.ts`) — dibaca/ditulis lewat layanan
pengaturan-tenant GENERIK milik `module_management`
(`fetchModuleSettingsView`/`updateModuleSettings`, `awcms_module_settings`),
kali pertama `commerce` mendeklarasikan kontrak `settings` sama sekali.
`resolveCommerceFeatures` me-resolve setiap flag secara INDEPENDEN terhadap
default (tidak pernah mengasumsikan seluruh objek `features` ada), yang
membuat flag keenam di masa depan bebas-migrasi untuk tenant yang sudah
menyimpan baris pengaturan — alasan yang sama yang sudah diberikan merge
dangkal tingkat-atas milik `module-settings.ts` sendiri untuk modul secara
keseluruhan, satu tingkat lebih dalam.

**Aturan 409-vs-404** (header `domain/commerce-features.ts` sendiri,
`requireCommerceFeatureForOwnerRoute`/`requireCommerceFeatureForPublicRoute`
milik `application/commerce-feature-gate.ts`): fitur nonaktif menjawab
`409 FEATURE_DISABLED` pada setiap rute pemilik yang TERAUTENTIKASI
(pemanggil sudah membuktikan siapa dirinya — konfigurasi tenant sendirilah
yang menghalanginya, dan mereka perlu melihat alasannya) dan `404` netral —
atau, pada satu-satunya rute yang sudah punya kode "tidak dapat dipakai
sekarang" tersendiri, `503 GATEWAY_UNAVAILABLE` yang sudah ada — pada
setiap rute PUBLIK/anonim (tidak pernah `409`, yang akan memberitahu
prober bahwa sebuah rute memang ada, aturan anti-oracle yang sama yang
sudah ditegakkan `public-commerce-tenant.ts` untuk tenant yang tak
ter-resolve).

**Yang di-gate**: kotak masuk (pemilik `/conversations*`, etalase
`/storefront/account/conversations*`), kampanye (pemilik `/campaigns*`),
gerbang (pemilik `/webhook-endpoints*`; etalase
`.../payment-gateway/sessions` dilipat ke 503 yang sudah ada; intake
PUBLIK `/webhooks/{provider}/{endpointToken}` menjawab 404 netral yang
sama seperti token tak dikenal), kurir (pemilik
`GET /shipping/destinations`). `pos` belum punya rute penegak — issue #116
memasang gate itu di cabangnya sendiri, secara paralel; flag-nya sudah ada
sekarang agar bentuk dokumen pengaturan tidak berubah lagi saat itu tiba.

**Menu toko dikelompokkan menurut jenis** (issue #647).
`domain/commerce-navigation.ts` mendaftar setiap tautan sidebar milik modul ini
dalam urutan tampilnya di menu, masing-masing dalam satu bagian: Ringkasan,
Katalog, Penjualan, Pelanggan dan program, Penjualan reservasi, Promosi, Pesan
dan ulasan, Impor dan ekspor, Toko online, Administrasi. Persediaan, pengadaan,
pajak, pemesanan, dan CRM berada di antaranya menurut `order` masing-masing.
Layar baru menambahkan tautannya ke berkas itu, lengkap dengan bagian dan ikon.
Labelnya masuk ke `SIDEBAR_LABELS` di `module-management/domain/sidebar-menu.ts`:
`label` pada entri akan mengalahkan nama yang diberikan toko untuk tautan itu di
editor menu. Bagian tanpa tautan yang terlihat tidak digambar.
`tests/commerce-sidebar-sections.test.ts` mengunci urutannya dan membuktikan
bahwa pengelompokan menampilkan dan menyembunyikan tautan yang persis sama
seperti sebelumnya.

Toko yang pernah menyimpan susunannya sendiri tetap memakai susunan itu.
Posisinya mengurutkan tautan di dalam bagian, dan sebuah bagian berada di tempat
tautan pertamanya. Menyimpan mencatat posisi 0 untuk setiap tautan yang isiannya
tidak disentuh, sehingga bagian pada menu seperti itu tampil menurut urutan abjad
kuncinya, bukan urutan di atas.

**Navigasi admin** menyembunyikan entri sidebar Kotak Masuk/Kampanye begitu
fiturnya nonaktif (`ModuleNavigationEntry.requiredFeature`, field baru dan
aditif pada kontrak entri-nav bersama; di-resolve per-request di
`AdminLayout.astro` dari panggilan `fetchCommerceFeatures` yang SAMA yang
dipakai rute — `sidebar-menu.ts`/`sidebar-menu-config.ts` milik
`module_management` sendiri tidak pernah mengimpor `commerce`, menjaga arah
ketergantungan modul satu-arah yang sudah ada).

**Pengaturan toko publik** (`GET .../store-settings/public`) —
`toPublicRecord` kini menerima dua parameter lagi, keduanya berdefault
sehingga setiap titik panggil sebelum-#118 (termasuk literal test) tetap
kompilasi dan menghitung jawaban yang SAMA seperti sebelumnya:
`shipping.courierEnabled`/`payment.gatewayEnabled` mendapat suku-DAN
TAMBAHAN `features.courier`/`features.gateway` (nama tak berubah, disiplin
masking yang sama), dan dua boolean tingkat-atas baru bergabung —
`inboxEnabled`/`campaignsEnabled` (flag mentah; keduanya tak punya toggle
pengaturan-toko sendiri untuk di-AND-kan) dan `whatsappOtpEnabled`
(`isWhatsappProviderConfigured` baru milik
`infrastructure/whatsapp-provider-resolver.ts` — BUKAN flag `features.*`,
karena Issue #108 tak pernah mendapat satu; `masuk.astro`/`daftar.astro`
milik `apps/storefront` sudah membaca kunci persis ini).

**Formulir pengaturan**: `/admin/commerce-settings` mendapat bagian "Fitur"
yang menulis lewat rute GENERIK `PATCH /api/v1/tenant/modules/commerce/settings`
— yaitu `updateModuleSettings`, diaudit di bawah
`module_management.settings_updated` dengan diff aman berupa nama-kunci
saja — di-gate pada `module_management.settings.update`, izin yang BERBEDA
dari `commerce.settings.update` milik layar ini sendiri (perbedaan yang
sama yang sudah ditarik bagian webhook-endpoints terhadap
`commerce.webhook_endpoints.update`). Klien selalu mengirim SELURUH objek
`features`: merge `updateModuleSettings` bersifat dangkal dan tingkat-atas,
sehingga patch parsial akan diam-diam menonaktifkan setiap flag yang belum
baru saja disentuh tenant.

**Harga bertingkat** (menutup catatan tertangguh
[ADR-0016](../../../../../docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)
D6 sendiri): `quoteCart` milik `domain/cart-quote.ts` menerima
`customerLevel` opsional (1–4); `resolveTierPrice` memilih `price_level_{n}`
untuk baris tanpa flash sale aktif dan tanpa override harga varian, jatuh
kembali ke `price` saat merchant tak pernah mengatur tingkat itu atau
levelnya 1/tidak ada — diterapkan SEBELUM `discountPercent` milik
`computeFinalPrice` sendiri, sehingga aturan diskon yang sama tetap berlaku
apa pun harga dasar yang menang. `POST .../storefront/cart/quote`
me-resolve level dari `Authorization: Bearer` OPSIONAL
(`requireCustomerSession`; hilang/tak valid tak pernah menggagalkan quote —
itu hanya berarti level 1). `createOrderFromCart` milik
`application/order-directory.ts` kini mengambil baris pelanggan milik akun
(saat `accountCustomerId` ada) SEBELUM re-quote internalnya, bukan sesudah,
sehingga level yang SAMA memberi harga pada quote yang sudah dilihat
pembeli maupun pesanan yang menjadi hasilnya — quote dan pesanan tak pernah
bisa berselisih. **Level di-snapshot pada pesanan hanya secara IMPLISIT**,
lewat harga satuan yang dipanggang ke `order_items.unit_price` saat
pembuatan; tidak ada kolom `orders.customer_level` terpisah (issue ini tak
perlu migrasi), dan perubahan level pelanggan di kemudian hari tak pernah
mengubah harga pesanan lampau secara retroaktif. Edit `level` di layar
admin pelanggan (`/admin/commerce-customers`, `commerce.customers.update`,
diaudit) sudah ada sejak Issue #29 — #118 tidak menambah permukaan
pengeditan pelanggan baru, hanya konsumen sisi quote/pesanan atas kolom
yang sama itu.

## Laporan penjualan — SUDAH DIIMPLEMENTASIKAN (Issue #117, epic #33 — kontrak #106/ADR-0017 D7)

Tiga proyeksi `cursor_table` yang disumbangkan modul ini ke mesin
`reporting` (Issue #753) dari `module.ts`-nya sendiri
(`reportingProjections`) — `commerce.sales_daily`,
`commerce.sales_by_product`, `commerce.sales_by_category` — di atas
`awcms_commerce_order_events`, log transisi status yang append-only. Mesin
tetap memegang kursor, kesegaran, run rebuild, rekonsiliasi, dan mesin
ekspornya; modul ini memasok deskriptor, aturan delta murni, dan sink yang
menulis tiga tabel miliknya sendiri (`sql/933`).

| Bagian | Di mana | Apa yang dilakukan |
| -------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aturan delta | `domain/sales-report-deltas.ts` (murni) | `resolveSalesDeltaDirection`: `-> paid` dari status yang belum terbayar adalah `+1`; `-> cancelled                                                                                                                                                                                                                                                                                                                                                                                                                                 | refunded` dari status terbayar (`paid | processing | shipped | completed`) adalah `-1`; selainnya `0`(pembuatan, langkah pemenuhan, pembatalan/kedaluwarsa yang belum pernah dibayar, refund setelah pembatalan).`computeSales{Daily,ByProduct,ByCategory}Delta(s)` mengubah satu snapshot pesanan + tanda + hari menjadi delta aditif dalam sen bilangan bulat (`bigint`, `toCents`); `formatCentsDelta`merender string`numeric(14,2)`BERTANDA. Hari =`paid_at`pesanan dalam`SALES_REPORT_TIME_ZONE` (`Asia/Jakarta`), sehingga pembalikan mendarat di baris hari yang sama dengan pembayarannya |
| Kunci | `domain/sales-report-keys.ts` | Kunci proyeksi, kunci stream bersama, kunci metrik skalar (`paid_events`), dan kunci kontrol rekonsiliasi |
| Sink + hook | `application/sales-report-projection.ts` | `applySales{Daily,ByProduct,ByCategory}Batch` (para `ProjectionDimensionalSink`): buang baris `0`, muat satu snapshot per pesanan (header + item hidup + kategori produk tiap item, LEFT JOIN), jalankan fungsi delta, upsert `ON CONFLICT DO UPDATE SET x = x + EXCLUDED.x`. Para `ProjectionDimensionalContract`: `resetForTenant` (reset rebuild), `readProjectionTotals` (`SUM()` atas tabel), `computeSourceTotals` (menyusuri seluruh aliran peristiwa lewat fungsi delta yang sama), `exportRows` (ekspor CSV/JSON tabular) |
| Validasi query | `domain/sales-report-query.ts` (murni) | `from`/`to` hari zona-laporan `YYYY-MM-DD` inklusif, bawaan 30 hari terakhir, paling banyak 366; `limit` 1–200, bawaan 20 |
| Pembacaan | `application/sales-report-directory.ts` | `listSalesDaily`, `listSalesByProduct` (tergabung, terlaris menurut bruto lebih dulu), `listSalesByCategory` (sentinel → `categoryId: null`) — dipakai rute dan layar sekaligus |
| Rute | `src/pages/api/v1/reports/commerce/{sales-daily,sales-by-product,sales-by-category}.ts` | `defineTenantRoute`, `reporting.dashboard.read`, work class `reporting`; dimiliki modul ini lewat `api.routes: ["/api/v1/reports/commerce"]` |
| Layar | `src/pages/admin/commerce-reports.astro` | Rentang tanggal (formulir GET), tiga tabel, panel kesegaran (`reporting.projections.read`), **Ekspor CSV** per proyeksi lewat `POST /api/v1/reports/exports/trigger` (`reporting.exports.export`), riwayat ekspor terbaru dengan tautan unduh (`reporting.exports.read`). Entri nav urutan 16, digerbangi `reporting.dashboard.read` |
| Uji | `tests/commerce-sales-report-domain.test.ts`, `tests/integration/commerce-sales-reports.integration.test.ts` | Aturan murni + pasangan registri; terhadap Postgres nyata: paid → baris, batal-setelah-bayar → dikurangkan di hari yang sama, rebuild identik byte-per-byte dengan live, rekonsiliasi tanpa selisih (dan tabel yang diutak-atik MEMANG ditandai), ekspor tabular, RLS |

**Satu-satunya perubahan mesin** (`MODULE_CONTRACT_VERSION` 4.1.0 → 4.2.0,
aditif): `ProjectionCursorStream.dimensional` (`selectColumns` +
`applyBatch`) dan `ProjectionDescriptor.dimensional` (empat hook). Worker
inkremental dan pass rebuild memanggil sink pada setiap batch yang diambil
di dalam transaksi yang sama, setelah advisory lock (tenant, proyeksi) dan
sebelum kursor maju; reset rebuild memanggil `resetForTenant` dalam
transaksi yang sama dengan reset kursor/metrik; rekonsiliasi menggabungkan
total kontrol berdimensi ke baris detailnya; pembuatan ekspor menulis baris
berdimensi alih-alih snapshot metrik skalar.
`reporting:projections:registry:check` memaksa pasangan itu dua arah. Tidak
ada deskriptor lama yang berubah.

**Mengapa `from_status` yang memutuskan "setelah peristiwa paid".** Graf
status (`domain/order-status.ts`) hanya membiarkan pesanan mencapai status
terbayar lewat `paid`, sehingga peristiwa yang MENINGGALKAN status terbayar,
secara konstruksi, adalah peristiwa setelah peristiwa paid — dapat diputuskan
dari satu baris yang ada di tangan, tanpa state per pesanan yang harus dibawa
antar-pass. `refunded` bukan status yang dipancarkan graf saat ini (refund
datang lewat `payment_status`), tetapi kontrak menamainya dan notifikasi
refund gateway mungkin mencatatnya, jadi ditangani persis seperti
`cancelled`; `cancelled -> refunded` tidak berkontribusi apa pun, sehingga
sebuah pesanan tak pernah dikurangkan dua kali.

**Keterbatasan yang diketahui — kategori adalah join hidup.**
`awcms_commerce_order_items` menyimpan snapshot nama produk tetapi bukan
kategorinya, sehingga atribusi per kategori membaca `products.category_id`
saat pemrosesan; mengubah kategori produk tidak memindahkan penjualan
lampau, dan rebuild mengatribusikannya ulang di bawah kategori baru. Total
kontrol rekonsiliasi tidak bergantung kategori, jadi ini perbedaan antara
dua rebuild, bukan selisih rekonsiliasi.

**Grant worker, retensi.** `awcms_worker` mendapat `SELECT, INSERT, UPDATE,
DELETE` pada ketiga tabel (`sql/933`, dicerminkan di `WORKER_ROLE_GRANTS`) —
upsert butuh UPDATE, purge data-lifecycle generik butuh DELETE; delete milik
reset rebuild sendiri berjalan sebagai `awcms_app` dalam transaksi rute API.
Retensi dijawab tiga deskriptor `dataLifecycle` di `module.ts` (kursor
`day`, 365–3650 hari, jendela yang sama dengan `commerce.order_events`:
baris yang lebih tua dari retensi sumbernya tak pernah bisa dibangun ulang
dan aman dipurge); data subjek oleh `NO_SUBJECT_DATA` di ledger skrip —
agregat turunan yang dapat dibangun ulang, tentang tidak seorang pun.

## Kasir (POS) — SUDAH DIIMPLEMENTASIKAN (Issue #116, epic #33 C7 — kontrak #106/ADR-0017 D6)

Kasir BjekMart sebagai satu jalur pembuatan pesanan lagi di atas tabel
pesanan, mesin quote, dan graf status yang SAMA — bukan buku penjualan
kedua. Anggota staf yang memegang `commerce.pos.create` mencatat penjualan
konter; pesanan dibuat SUDAH `paid`, dikaitkan ke pelanggan walk-in atau
pelanggan yang teridentifikasi lewat telepon, dan distempel `channel =
'pos'`.

| Bagian                  | Di mana                                                                                                                                 | Yang dilakukannya                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skema                   | `sql/931`, `sql/932`                                                                                                                    | `orders.channel text NOT NULL DEFAULT 'storefront' CHECK IN ('storefront','pos')`; `orders.pos_cashier_tenant_user_id uuid` (stempel biasa — BUKAN FK: catatan fiskal hidup lebih lama daripada akun staf); CHECK `payment_method` di-drop dan dibuat ulang dengan `cash` ditambahkan (alasan ia `text + CHECK`, bukan `ENUM`); `(tenant_id, channel, created_at DESC)` untuk pemindaian riwayat; indeks parsial `(tenant_id, pos_cashier_tenant_user_id, created_at DESC) WHERE … IS NOT NULL` untuk filter kasir; satu seed izin `commerce.pos.create`. Tanpa tabel baru, tanpa grant worker baru.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Domain                  | `domain/pos-order-validation.ts`, `domain/commerce-order-types.ts`, `domain/phone-normalisation.ts`                                     | `PaymentMethod` += `"cash"` (di-re-export oleh `packages/kontrak`); allow-list `order-request-validation.ts` milik storefront sengaja TIDAK diperlebar. `validateCreatePosOrderInput(body, headerIdempotencyKey)`: `lines[] {productId, variantId?, quantity 1..10000}`, `customer {name?, phone?}` opsional, `payment {method: cash\|manual_qris, amountTendered}` — `amountTendered` WAJIB untuk tunai sebagai STRING `numeric(14,2)` (angka JSON ditolak), dipaksa `null` untuk QRIS. `computeChange(amountTendered, total)` mengurangkan dalam sen `bigint`, mengembalikan string (ADR-0003), melempar `InsufficientTenderError` (membawa `shortfall`) saat pembayaran kurang. `POS_WALK_IN_CUSTOMER_SENTINEL_PHONE = "+620000000000"`, `POS_WALK_IN_CUSTOMER_NAME = "Pelanggan Walk-in"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Aplikasi                | `application/pos-directory.ts`                                                                                                          | `createPosOrder`, dalam satu savepoint: mengklaim kunci idempotensi (scope `commerce.pos.create`, hash terikat ke tenant user yang bertindak; ketidakcocokan → `IdempotencyPayloadMismatchError`) → pelanggan LEBIH DULU (tanpa telepon → sentinel walk-in; dengan telepon → pemilik nomor itu, `invalid_phone` bila tidak dapat dinormalisasi; `level` yang dikenal memberi harga quote, #118) → `buildCartQuote` (`self_pickup`, tanpa voucher/asuransi/alamat; hanya `canCheckout` yang memutuskan — tenant tanpa self-pickup tetap bisa berjualan di konter; pengaturan pajak toko berlaku) → hitungan dikunci lalu dibandingkan (ADR-0072) → pelanggan yang belum dikenal dibuat → sisipkan pesanan (`pending_payment`/`unpaid`/`channel pos`/stempel kasir) + item, kurangi stok/kuota flash sale, baris `order_events` awal beraktor `admin`, audit `commerce.pos.sale` (tanpa PII), `commerce.order.created` (`payload.channel: "pos"`) → `applyPosOrderPaidTransition` (`order-directory.ts`, `transitionOrderStatus` bersama dengan aktor `admin`: `paid_at`, `payment_status paid`, baris `order_events` kedua, audit `update`, `commerce.order.paid` — yang dikonsumsi proyeksi #117) → `saveIdempotencyRecord` atas body 201. `listPosOrders`: keyset, `channel = 'pos'`, `dateFrom`/`dateTo` inklusif, `cashierTenantUserId`, 50/halaman. |
| Pengecualian storefront | `application/order-directory.ts`                                                                                                        | `fetchOrderForTracking`, `listOrdersForAccount`, `fetchOrderForAccount` hanya melayani `channel = 'storefront'` (telepon sentinel terdokumentasi — menghormatinya pada pencarian pelacakan akan membuat setiap struk walk-in terbaca lewat kode pesanan); `createOrderFromCart` menolak telepon sentinel sebagai identitas pelanggan (`invalid_phone`). Daftar pesanan admin tetap tidak membedakan channel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Rute                    | `pages/api/v1/commerce/pos/orders/index.ts`                                                                                             | `defineTenantRoute`, kedua handler di-gate `requireCommerceFeatureForOwnerRoute(tx, tenantId, "pos")` (→ `409 FEATURE_DISABLED`). `GET` (`commerce.orders.read`): `?cursor&dateFrom&dateTo&cashier` (`YYYY-MM-DD` polos mencakup seluruh hari UTC; `cashier` harus UUID). `POST` (`commerce.pos.create`): header `Idempotency-Key` WAJIB (`400 IDEMPOTENCY_REQUIRED`), `readJsonBody`, → `201` record pesanan admin + `change`/`amountTendered`/`cashierTenantUserId`; `400 VALIDATION_ERROR` (termasuk telepon yang tidak dapat dinormalisasi), `409 IDEMPOTENCY_CONFLICT` / `CART_CHANGED` (`details.quote`) / `INSUFFICIENT_TENDER` (`details.shortfall`); penjualan yang ditolak tidak meninggalkan apa pun.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Layar admin             | `pages/admin/commerce-pos.astro`                                                                                                        | `loadAdminScreen`, entri salah-satu-dari `commerce.pos.create` (panel penjualan) / `commerce.orders.read` (tab riwayat, `?tab=history`); satu pemberitahuan "dimatikan" saat `features.pos` false. Penjualan baru: pencarian produk debounced atas `GET /api/v1/commerce/products?q=&status=active` milik owner yang sudah ada (varian ditampilkan satu per satu, stok habis dinonaktifkan), keranjang dengan kuantitas yang dapat diedit dan pratinjau subtotal dalam sen `bigint`, nama/telepon pelanggan opsional, tunai/QRIS dengan jumlah dibayar + kembalian langsung, catatan, kirim dengan satu `Idempotency-Key` per keranjang (issue #699), struk yang dapat dicetak (`commerce-print.css` mencetak `#pos-receipt` sendirian, selebar paling banyak 58 mm; `change` milik SERVER yang dicetak). Riwayat: tabel SSR, filter tanggal/kasir, tautan halaman berikutnya keyset. Setiap string klien berasal dari `t()` lewat atribut `data-*`; data katalog mencapai DOM hanya lewat `textContent`.                                                                                                                                                                                                                                                                                                                                               |
| Navigasi                | `module.ts`                                                                                                                             | `admin.layout.nav_commerce_pos` → `/admin/commerce-pos`, `requiredPermission: commerce.pos.create`, `requiredFeature: {moduleKey: "commerce", feature: "pos"}` (urutan 17).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Data subjek             | `module.ts` (deskriptor `commerce.orders`)                                                                                              | Bertambah `subjectColumns: [{column: "pos_cashier_tenant_user_id", references: "tenant_user"}]` (rencana subjek seorang staf menjangkau penjualan yang ia catat); erasure tetap `retain_under_obligation` (catatan fiskal; stempel me-resolve ke tidak siapa pun begitu identitas dianonimkan). Sisi PELANGGAN tetap tak terjangkau seperti sebelumnya.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Pengujian               | `tests/commerce-pos-domain.test.ts`, `tests/integration/commerce-pos.integration.test.ts`, `tests/admin-commerce-page-contract.test.ts` | Unit: setiap bentuk validasi, aritmetika kembalian berbasis string (termasuk kasus gagal IEEE-754 dan nominal dua belas digit), penolakan `cash` oleh storefront, round-trip sentinel. Integrasi (Postgres nyata): lunas seketika + stok berkurang + peristiwa/audit; riwayat vs. pengecualian jalur storefront; pemakaian ulang walk-in + harga per level; `cash`/sentinel storefront ditolak; replay idempoten, konflik payload/kasir, pembayaran kurang tidak menulis apa pun; `409 FEATURE_DISABLED`. Kontrak: halaman di-gate tepat pada dua kunci yang ditegakkan rute, mengirim dengan `Idempotency-Key`, tidak pernah menetapkan `innerHTML`, menghormati flag; entri nav mewajibkan fitur.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Yang sengaja TIDAK dilakukan POS (increment ini):** tanpa antrean
offline/`SyncIndicator` (bentuk POS LAN-first dok 14/15 — POS ini
online-saja, seperti setiap rute lain di sini), tanpa rekonsiliasi laci
kas/shift, tanpa refund dari layar POS (admin membatalkan/me-refund lewat
`/admin/commerce-orders` seperti pesanan mana pun), tanpa diskon per-baris
atau voucher di konter, tanpa struk e-mail/WhatsApp, tanpa
`commerce.pos.read` terpisah (riwayat memakai ulang `commerce.orders.read`
— kunci baca kedua tanpa sesuatu yang berbeda untuk ditegakkan adalah cacat
"izin tanpa kode penegak" yang diperingatkan header izin berkas ini).

## Ledger alokasi pembayaran — SUDAH DIIMPLEMENTASIKAN (Issue #285, epik #281 — [ADR-0025](../../../../../docs/adr/0025-payments-are-an-allocation-ledger-separate-from-order-status.id.md))

| Lapisan     | Berkas                                                                                                                                                                                                                             | Fungsinya                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skema       | `sql/940` (tabel, FK komposit, trigger append-only, `REVOKE DELETE`, `partially_paid`), `sql/941` (izin), `sql/942` (grant purge worker), `sql/943` (backfill)                                                                     | `awcms_commerce_payment_allocations`: append-only, RLS FORCE, `UNIQUE (tenant_id, source_key)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Domain      | `domain/payment-allocation.ts`                                                                                                                                                                                                     | Murni, persis-sen: `computeSettlement`, `derivePaymentStatus`, `releaseThresholdCents`, `planTenders` (non-tunai dulu, kembalian hanya dari leg tunai), validator request                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Application | `application/payment-allocation-directory.ts`, `application/payment-recording.ts`                                                                                                                                                  | `recordPaymentAllocation` (kunci baris pesanan `FOR NO KEY UPDATE`, pemeriksaan kelebihan bayar, insert, hitung ulang, callback rilis, audit, event), `recordPaymentReversal`, `openPendingGatewayAllocation` / `resolveGatewayAllocation` / `failPendingGatewayAllocation`, `fetchOrderPaymentSummary`, `listTenderMix`, `listOutstandingBalances`; `payment-recording.ts` menyusunnya dengan store idempotensi bersama untuk dua mutasi sisi-pemilik. `order-directory.ts` mengekspor `makeOrderRelease` (closure atas satu `transitionOrderStatus`-nya) dan mengalirkan jalur terima-konfirmasi / `markOrderPaidBySystem` lewat ledger; `pos-directory.ts` merencanakan tender dan menulis satu leg masing-masing |
| Rute        | `pages/api/v1/commerce/orders/[id]/payments/index.ts`, `.../payments/[paymentId]/reversals.ts`, `pages/api/v1/reports/commerce/{tender-mix,outstanding-balances}.ts`, penanganan `tenders[]`/`allowDue` pada rute POS              | Izin `commerce.payments.{read,create,revoke}`, `commerce.pos_due.create`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Event       | `awcms.commerce.payment.recorded`, `awcms.commerce.payment.reversed`                                                                                                                                                               | Pada agregat pesanan; terdaftar di `module.ts`, registri tipe-event, dan AsyncAPI                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Layar       | `/admin/commerce-pos` (baris tender terbagi, ringkasan langsung, struk per tender), `/admin/commerce-orders/{id}` (penyelesaian, ledger, catat pembayaran / pembalikan), `/admin/commerce-reports` (bauran tender, saldo terutang) |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tes         | `tests/commerce-payment-allocation-domain.test.ts`, `tests/integration/commerce-payment-allocations.integration.test.ts`                                                                                                           | Lihat [cms.id.md di akar](../../../../../docs/cms.id.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## Sesi deposit gateway — SUDAH DIIMPLEMENTASIKAN (Issue #379 — [ADR-0041](../../../../../docs/adr/0041-gateway-deposit-sessions-and-mixed-tenders-on-one-order.id.md))

Pesanan uang muka (`payment_method = 'dp'`, `dp_amount` di bawah total) dapat membayar uang muka, dan kemudian pelunasannya, lewat gateway maupun di kasir. Sesi hosted-checkout membawa `purpose` (`full`, `deposit`, `balance`) dan `expected_amount` yang dihitung server (`sql/1025`).

- **Di mana kodenya.** `domain/gateway-deposit.ts` (purpose mana yang diizinkan keadaan pesanan dan jumlah harapannya, dalam sen bulat — murni), `domain/payment-amount-guard.ts` (`checkSessionPaymentAmount`), `application/payment-gateway-directory.ts` (`createGatewaySession(..., purpose)`), `application/payment-webhook-intake.ts` (`guardPaymentAmount`, dipakai bersama rute webhook dan job reconcile), `application/payment-allocation-directory.ts` (`lockOrderAndReadSettledCents`, `resolveGatewayAllocation`, pemancaran `awcms.commerce.order.settled` di `finalizeSettlement`, bidang `settlement` yang sadar uang muka), `application/loyalty-ledger.ts` (gerbang uang muka pada `earnPointsForPaidOrder`), rute `pages/api/v1/commerce/storefront/orders/[orderCode]/payment-gateway/sessions.ts`.
- **Aturan yang harus dijaga perubahan.** Jumlah harapan dihitung di bawah kunci baris pesanan (`FOR NO KEY UPDATE`) dari ledger, dalam transaksi pendek pertama; provider dipanggil tanpa transaksi terbuka dan menerima persis angka itu; transaksi kedua memeriksa ulang di bawah kunci lalu menyisipkan sesi dan leg ledger pending-nya. Klien menyebut purpose dan tidak pernah jumlah (body yang menyebutnya adalah `400`). `purpose` dan `expected_amount` dibekukan trigger. Jalur `full` adalah jalur lama: diputuskan oleh kode yang ada sebelum issue ini, dan pesanan total-penuh tidak pernah bisa memperoleh sesi `deposit` atau `balance`. Penjaga adalah kesamaan sen bulat di kedua arah; sesi `full` juga diperiksa terhadap total pesanan, dan hasil "paid" yang tidak melaporkan jumlah tidak pernah mengkredit sesi `deposit`/`balance` (adapter dev `log`, yang tidak melaporkan, dikecualikan). Leg yang dicatat untuk sesi `deposit`/`balance` adalah `expected_amount` sesi di bawah kunci sumber `gateway:{provider}:{ref}` yang ada. Satu sesi hidup per pesanan: sesi hidup dipakai ulang hanya bila persis yang akan dibuat permintaan itu (selain itu `SESSION_IN_PROGRESS`).
- **Pemberian poin.** `order.paid` terpicu untuk pesanan uang muka pada saat uang muka. Karena itu `earnPointsForPaidOrder` memberi poin pada pesanan uang muka hanya bila ledger menunjukkan total lunas (uang muka saja mengembalikan `skipped: deposit_not_settled`), dengan versi program yang berlaku pada saat pelunasan dibaca dari ledger (`readOrderSettledAt`). `finalizeSettlement` memancarkan `awcms.commerce.order.settled` (hanya pesanan uang muka; muatan `orderId`, `orderCode`, `total`, `deposit`, `settledAt`) ketika status pembayaran tersimpan menjadi `paid`, dan consumer pemberi poin berlangganan padanya. Pesanan total-penuh tidak memancarkan peristiwa lunas dan memberi poin pada `order.paid` seperti semula.
- **Izin dan audit.** Tidak ada izin baru: rute sesi anonim seperti seluruh permukaan gateway etalase. Laporan yang tidak cocok diaudit seperti semula (`sessionPurpose` ditambahkan ke atribut untuk sesi non-`full`).
- **Uji.** `tests/commerce-gateway-deposit-domain.test.ts`, `tests/integration/commerce-gateway-deposit.integration.test.ts`.

## Register POS dan tutup kas — SUDAH DIIMPLEMENTASIKAN (Issue #284, epik #281 — [ADR-0028](../../../../../docs/adr/0028-pos-register-sessions-and-cash-up.md))

Enam tabel (`sql/970`: `awcms_commerce_registers`, `…_register_sessions`, `…_register_movements`, `…_register_close_requests`, `…_register_close_lines`, `…_register_corrections`), dua kolom stempel (`sql/971`: `register_session_id` pada `awcms_commerce_orders` dan `awcms_commerce_payment_allocations`), sepuluh izin (`sql/972`), grant purge worker (`sql/973`).

- **Di mana kodenya.** `domain/register.ts` (kosakata, validator, seharusnya / selisih / ambang / koreksi sen-eksak — murni), `domain/register-cash-up-csv.ts` (CSV yang menetralkan formula), `domain/register-lifecycle.ts` (enam deskriptor `dataLifecycle` dan `subjectData`), `application/register-directory.ts` (definisi), `application/register-session-directory.ts` (buka, mutasi, serah terima, gerbang POS, helper kunci), `application/register-cash-up.ts` (seharusnya, laporan, penutupan, keputusan, koreksi), `application/register-session-stamp.ts` (satu keputusan "apakah leg ini milik sebuah sesi?", dipakai penulis ledger pembayaran), `application/register-http.ts` (pipa `Idempotency-Key` / gerbang fitur / error yang dipakai bersama sepuluh rute).
- **Aturan yang harus dijaga perubahan.** Seharusnya DITURUNKAN dari leg ledger yang distempel + mutasi, tidak pernah disimpan sebagai total berjalan dan tidak pernah jendela waktu; setiap mutasi berlingkup sesi mengunci sesi terlebih dulu (`FOR SHARE` untuk penjualan / mutasi / leg yang distempel, `FOR NO KEY UPDATE` untuk serah terima / penutupan / persetujuan / koreksi) dan membaca store idempotensi setelah kunci; sesi yang sudah ditutup tidak dapat diubah (trigger) dan hanya dikoreksi lewat baris kompensasi; tutup kas hanya menulis tabel register, tidak pernah penjualan atau pembayaran; satu sesi aktif per register adalah indeks unik parsial yang ditopang kunci baris register; ambang persetujuan membandingkan selisih KOTOR dan pengaturan yang rusak kembali ke `0.00` yang ketat.
- **Flag fitur.** `features.register` (`domain/commerce-features.ts`) default MATI — satu-satunya flag yang demikian. Mati: rute owner menjawab `409 FEATURE_DISABLED`, penjualan POS tidak butuh register dan tidak distempel, dan menyebut `registerId` ditolak. Nyala: penjualan POS mensyaratkan `registerId` yang register-nya punya sesi `open` milik kasir yang bertindak (`PosRegisterSessionError`, dipetakan `pages/api/v1/commerce/pos/orders/index.ts`). Ambangnya adalah `cashUp.approvalThreshold` di pengaturan modul.
- **Izin.** `commerce.registers.{read,create,update}`, `commerce.register_sessions.{read,create,update,export}`, `commerce.register_cash_ups.{create,approve}`, `commerce.register_corrections.approve` — hanya verba `AccessAction` yang sudah ada; tidak ada yang tersirat dari `commerce.pos.create`.
- **Event.** `awcms.commerce.register_session.{opened,movement_recorded,closed,corrected}` pada agregat `commerce.register_session`; audit `register.*` / `register_session.*` (uang, tipe, id — tidak pernah teks bebas).
- **Layar.** `/admin/commerce-registers`, `/admin/commerce-registers/[id]`, banner register di `/admin/commerce-pos` (lihat panduan cms di root awcms-one, [panduan modul commerce](../../../../../docs/cms.id.md)).
- **Ditunda.** Angka "dicatat setelah penutupan" untuk aktivitas ledger terlambat, ambang per register, pemilih kasir untuk serah terima — lihat [ADR-0028](../../../../../docs/adr/0028-pos-register-sessions-and-cash-up.md).

## Siklus dokumen: penjualan tertahan, penawaran, perintah kerja, struk, dan faktur — SUDAH DIIMPLEMENTASIKAN (Issue #286, epik #281 — [ADR-0029](../../../../../docs/adr/0029-commerce-documents-are-separate-records-and-numbered-documents-are-immutable-order-snapshots.id.md))

Tujuh tabel (`sql/980`: `awcms_commerce_document_sequences`, `…_held_sales`, `…_quotations`, `…_quotation_versions`, `…_work_orders`, `…_work_order_events`, `…_documents`), tiga belas izin (`sql/981`), hak hapus untuk worker retensi (`sql/982`). Tidak ada kolom yang ditambahkan ke tabel yang sudah ada.

- **Di mana kodenya.** `domain/documents.ts` (kosakata, mesin status, validator, format penomoran, JSON kanonik + SHA-256, perbandingan sen yang tepat, kontrak render json/text/html — murni), `domain/documents-lifecycle.ts` (deskriptor `dataLifecycle` dan `subjectData`), `application/document-numbering.ts` (pengalokasi tanpa celah satu pernyataan), `application/held-sale-directory.ts`, `application/quotation-directory.ts` (buat / revisi / aksi / konversi), `application/work-order-directory.ts`, `application/document-directory.ts` (terbitkan / daftar / render), `application/documents-http.ts` (gerbang fitur dan pemeriksaan supervisor malas yang dipakai tiga belas rute).
- **Aturan yang harus dijaga perubahan.** Satu otoritas uang: uang dokumen adalah salinan yang diverifikasi trigger, penawaran dikonversi dengan memanggil `createPosOrder`, tidak pernah dengan menulis pesanan. Alokasikan nomor **paling akhir**, dan jangan pernah mengembalikan _respons_ gagal setelah mengalokasikan (`409` yang dikembalikan di-commit; hanya lemparan yang me-rollback) — batalkan-lalu-jawab memakai savepoint (`convertQuotation`). Versi penawaran, event perintah kerja, dan dokumen bersifat append-only: revisi atau koreksi adalah baris baru. Penjualan tertahan tidak mencadangkan stok dan tidak menyimpan harga. Id asing adalah `404` netral. Jangan pernah menyunting `awcms_commerce_document_sequences` dengan tangan.
- **Feature flag.** `features.documents` bawaannya MATI (flag kedua yang demikian, setelah `register`): rute pemilik menjawab `409 FEATURE_DISABLED` dan entri sidebar disembunyikan.
- **Izin.** `commerce.held_sales.{read,create,update,approve}`, `commerce.quotations.{read,create,update}`, `commerce.quotation_conversions.create`, `commerce.work_orders.{read,create,update}`, `commerce.documents.{read,create}` — hanya kata kerja `AccessAction` yang sudah ada; konversi juga membutuhkan `commerce.pos_due.create`.
- **Event.** `awcms.commerce.quotation.{accepted,converted}`, `awcms.commerce.work_order.status_changed`, `awcms.commerce.document.issued`; audit `held_sale.*`, `quotation.*`, `work_order.*`, `document.*` (id, nomor, status, jumlah — tidak pernah teks bebas).
- **Layar.** `/admin/commerce-documents` (empat tab) dan kontrol tahan / lanjutkan pada `/admin/commerce-pos` (lihat panduan cms di akar awcms-one, [panduan modul commerce](../../../../../docs/cms.id.md)).
- **Ditunda.** Faktur piutang (AR) dan nota kredit, pembatalan atau penggantian dokumen, struk per pembayaran, pengiriman digital dan PDF, tahun penomoran menurut zona waktu tenant, pemilih varian pada editor penawaran, referensi booking pada perintah kerja — lihat [ADR-0029](../../../../../docs/adr/0029-commerce-documents-are-separate-records-and-numbered-documents-are-immutable-order-snapshots.id.md).

## Buku besar poin loyalitas — SUDAH DIIMPLEMENTASIKAN (Issue #289, epic #281 — ADR-0026)

Program poin sebagai **buku besar** append-only, bukan kolom poin yang bisa
diubah pada pelanggan. Setiap perubahan saldo adalah satu baris
`awcms_commerce_loyalty_ledger`; `awcms_commerce_loyalty_accounts.balance`
adalah proyeksinya (`balance = SUM(points)`), dijaga dalam transaksi yang sama
dengan setiap insert di bawah kunci `FOR UPDATE` pada baris akun. Poin adalah
bilangan bulat (`bigint`, dibatasi ±10¹²) — bukan float, bukan uang, dan bukan
store credit atau nilai tersimpan (itu buku besar terpisah, #288). Seluruh
fitur berada di balik `features.loyalty`, default **MATI**.

| Bagian | Lokasi | Fungsinya |
| ------ | ------ | --------- |

## Penukaran poin loyalitas — SUDAH DIIMPLEMENTASIKAN (Issue #363 — [ADR-0043](../../../../../docs/adr/0043-loyalty-points-are-redeemed-as-a-server-priced-discount-line-written-with-the-ledger-debit.md))

Memakai poin pada pesanan, di balik **`features.loyaltyRedemption`** (bawaan
**MATI**, terlepas dari `features.loyalty`) dan nilai poin yang ditetapkan
tenant **tanpa nilai bawaan** (`awcms_commerce_loyalty_redemption_settings`).
Menutup butir penukaran yang ditunda ADR-0026.

| Bagian      | Lokasi                                                                                                                                                                                         | Fungsi                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skema       | `sql/1010`–`1012`                                                                                                                                                                              | Tabel pengaturan, `awcms_commerce_loyalty_redemptions` tulis-sekali, `orders.loyalty_discount`, jenis buku besar `restore`, CHECK poin-plus-deposit, hibah worker |
| Harga murni | `domain/loyalty-redemption.ts`                                                                                                                                                                 | `computeRedemptionDiscount` (sen bulat, batas barang, batas persen), `pointsToHaveRestored`, validator permintaan/pengaturan, kode galat stabil                   |
| Aplikasi    | `application/loyalty-redemption.ts`, `loyalty-redemption-http.ts`                                                                                                                              | `prepareRedemption` (sebelum baris pesanan), `commitRedemption` (sesudahnya), `restoreRedemptionForOrder` / `…ForRefund`, CRUD pengaturan, `fetchRedemptionTerms` |
| Pengawatan  | `order-directory.ts` (pesanan storefront, batal/kedaluwarsa), `pos-directory.ts`, `refund-settlement.ts`, `return-directory.ts`, `loyalty-ledger.ts` (dasar perolehan, pemindaian kedaluwarsa) | Masing-masing membaca atau menulis `loyalty_discount`                                                                                                             |
| Rute        | `loyalty/redemption-settings.ts`; `loyaltyRedemption` pada `storefront/orders` dan `pos/orders`                                                                                                | Pengaturan di bawah `loyalty.read`/`.manage`; POS juga perlu `loyalty_redemptions.create`                                                                         |
| Layar       | `admin/commerce-loyalty.astro` ("Nilai poin"), `admin/commerce-pos.astro` ("Pakai poin loyalitas")                                                                                             |                                                                                                                                                                   |
| Uji         | `tests/commerce-loyalty-redemption.test.ts`, `tests/integration/commerce-loyalty-redemption.integration.test.ts`                                                                               | Murni, dan Postgres sungguhan (pemutaran ulang, bentrok, saldo minus, paralel, manipulasi, batas, ongkos kirim/pajak, deposit, kepemilikan, RLS, pengembalian)    |

**Aturan yang perlu diketahui sebelum mengubah apa pun**

- Klien mengirim **hanya poin utuh**. Kunci lain di `loyaltyRedemption` adalah `400`; akun berasal dari sesi bearer (storefront) atau pelanggan yang dikaitkan ke penjualan (POS), tidak pernah dari permintaan.
- Penolakan ditemukan **sebelum** baris pesanan ada (`prepareRedemption` mengunci akun `FOR UPDATE` dan menahannya sampai akhir transaksi); `commitRedemption` berjalan setelah penyisipan dan tidak dapat gagal karena saldo. Jangan menambah penolakan di antara penyisipan dan komit.
- Poin membayar barang, bukan pajak: pajak tetap dihitung dari `subtotal − diskon voucher`. Ongkos kirim dan asuransi berada di luar dasar barang.
- Membatalkan atau mengedaluwarsakan pesanan mengembalikan dalam transaksi yang sama (`restore:order:<id>`); refund mengembalikan `floor(points × refund / total)` dikurangi yang sudah dikembalikan (`restore:refund:<id>`), dari uang tunai yang dibayar. `restore` adalah lot dengan kedaluwarsa tercepat yang dikonsumsi penukaran.
- Poin dan deposit yang dapat dikembalikan tidak pernah berbagi pesanan (`409` dan CHECK basis data). Dasar perolehan tidak memuat diskon poin.

## Perolehan loyalitas untuk pesanan booking — TERBUKTI (Issue #384 — ADR-0045, ADR-0041 D7)

Tanpa kode baru: pesanan asal booking adalah pesanan biasa dengan deposit, dan pemberi poin yang ada sudah benar. `earnPointsForPaidOrder` memberi poin pada pesanan deposit hanya setelah buku besar pembayaran menyatakan total lunas (pemicu `awcms.commerce.order.settled`), dengan kunci tetap `earn:order:<orderId>`; leg refund membalik lewat `reversal:refund:<refundId>` (ADR-0033 D9). `apps/cms/tests/integration/commerce-booking-loyalty.integration.test.ts` mengunci ini untuk pesanan hasil hold-to-order: deposit saja tidak memberi poin, pelunasan penuh memberi sekali, pemutaran ulang memberi sekali, refund membalik dengan baris kompensasi, dan poin tidak pernah digabung dengan deposit (permintaan booking tidak membawa poin; CHECK `sql/1010` menolak kombinasinya). Jenis retur `cancellation` booking (#381) akan menambah cakupan loyalitasnya sendiri.

## Barcode, label, input pemindai, dan pintasan kasir - TERIMPLEMENTASI (Issue #292, epic #281 - [ADR-0032](../../../../../docs/adr/0032-barcodes-are-a-derived-identifier-and-the-cashier-keyboard-layer-is-chord-only.md))

Dua kolom `barcode` nullable (`sql/975`: produk dan varian), dua izin (`commerce.barcodes.{read,update}`, `sql/976`), tanpa tabel baru.

- **Lokasi kode.** `domain/barcode.ts` (digit pemeriksa GTIN, kebijakan validasi, encoder Code 128 / EAN-13 / EAN-8, perender SVG, opsi label - murni), `domain/pos-scan.ts` (parsing kolom pindai dan `ScanBurstDetector`, diberi cap waktu eksplisit - murni), `domain/pos-shortcuts.ts` (kebijakan kombinasi, bentrok, pelapisan bawaan -> tenant -> pengguna - murni), `application/barcode-directory.ts` (lookup, katalog, penetapan, baris label), `application/barcode-http.ts` (guard, gerbang fitur, pengaturan pintasan tenant), rute di `pages/api/v1/commerce/barcodes/`, layar `pages/admin/commerce-labels.astro`, dan sisi klien `src/lib/ui/pos-keyboard-client.ts` (satu-satunya tempat skrip layar POS dijangkau: satu kait `addScanned`, sisanya id elemen).
- **Aturan yang harus dijaga perubahan.** Barcode adalah pengenal, bukan otoritas: otorisasi pemanggil terlebih dahulu. Simbologi tetap diturunkan. Keunikan adalah tugas database (indeks parsial + trigger lintas tabel); jangan ganti advisory lock berstrip dengan satu lock per kode (menghabiskan tabel kunci pada pemuatan massal). Lookup yang meleset adalah satu `404` netral. SVG label hanya berisi angka dan teks tenant di-escape, tidak pernah `set:html`. Pintasan adalah kombinasi - tidak pernah karakter polos, tidak pernah tombol yang dicadangkan peramban - dan detektor tidak pernah aktif di kolom teks.
- **Feature flag.** `features.barcode` bawaannya MATI (flag ketiga seperti itu, setelah `register` dan `documents`).
- **Ditunda.** Beberapa barcode per barang, barcode bundel kini adalah barcode milik produk bundel itu sendiri (#290), barcode dengan harga/berat tertanam, ekspor label PDF, simbologi lain, layar penyunting pintasan tingkat tenant, penyimpanan pintasan per pengguna di server.

## Pengiriman dokumen — TERIMPLEMENTASI (Issue #295, epic #281 — [ADR-0034](../../../../../docs/adr/0034-commercial-documents-are-delivered-through-the-existing-outboxes-as-transactional-messages-built-from-immutable-sources.md))

Satu tabel (`sql/965`: `awcms_commerce_document_deliveries`), tiga izin (`sql/966`), hak purge worker (`sql/967`). Tidak ada kolom yang ditambahkan ke tabel yang sudah ada; satu indeks parsial ditambahkan pada `awcms_commerce_whatsapp_messages` untuk join correlation-id.

- **Letak kodenya.** `domain/document-delivery.ts` (kosakata, validator permintaan, pembuat pesan murni, kontrak templat berversi, token tautan pribadi — murni), `application/document-delivery-directory.ts` (permintaan / riwayat / resolusi tautan), `application/documents-http.ts` (`requireDocumentDeliveryFeature`), rute `src/pages/api/v1/commerce/document-deliveries/index.ts` dan `src/pages/api/v1/commerce/storefront/document-links/[token].ts`, serta dialog admin `src/components/CommerceDeliveryDialog.astro` + `src/lib/ui/commerce-delivery-dialog-client.ts`.
- **Aturan yang harus dijaga perubahan.** Tidak ada antrean ketiga: antrekan ke outbox yang sudah ada milik saluran, jangan pernah memanggil penyedia. Susun pesan hanya dari sumber tersimpan (tidak ada pembacaan pesanan hidup — sebuah tes mengunci hal ini). Penerima disimpan tersamar; token tautan mentah tidak pernah disimpan, dikembalikan, atau dicatat. E-mail memakai kategori dasar `derived.transactional` (kategori turunan tak terlihat oleh proses `email:dispatch` yang terpisah). Mengubah daftar variabel atau redaksi salah satu templat menaikkan `DOCUMENT_DELIVERY_TEMPLATE_VERSION`. Baris permintaan append-only; kirim ulang adalah baris baru.
- **Feature flag.** `features.documentDelivery` bawaannya MATI dan juga mensyaratkan `documents`.
- **Izin.** `commerce.document_deliveries.{read,create}`, `commerce.document_delivery_overrides.create` — hanya kata kerja `AccessAction` yang ada.
- **Event.** `awcms.commerce.document.delivery_requested`; audit `document_delivery.{request,denied,link_opened,link_expired}` (id, nomor, saluran, status, penerima tersamar — tidak pernah alamat, nama, atau isi).
- **Env.** `COMMERCE_DOCUMENT_LINK_BASE_URL` (opsional; cadangan `APP_URL`).
- **Ditunda.** Kirim ulang atas permintaan pelanggan, PDF, push, pengiriman otomatis saat pembayaran/perubahan status, daftar berhenti WhatsApp, pencabutan tautan — lihat [ADR-0034](../../../../../docs/adr/0034-commercial-documents-are-delivered-through-the-existing-outboxes-as-transactional-messages-built-from-immutable-sources.md).
  | Skema | `sql/950`, `sql/951`, `sql/952` | `awcms_commerce_loyalty_programs` (aturan perolehan berversi dengan tanggal berlaku), `_accounts` (satu per pelanggan, `balance`/`version` hasil proyeksi), `_ledger` (append-only; jenis `earn`/`redeem`/`expire`/`adjustment`/`reversal`; `idempotency_key` unik per tenant; FK komposit `(tenant_id, id)`). RLS FORCE; `awcms_app` dicabut UPDATE/DELETE pada ledger dan trigger menolak setiap UPDATE. |
  | Domain | `domain/loyalty.ts`, `loyalty-earn.ts`, `loyalty-lots.ts`, `loyalty-validation.ts` | Tipe bilangan bulat dan aturan tanda; aturan perolehan dalam sen bulat dengan pembulatan FLOOR eksplisit; replay lot murni (alokasi yang paling cepat kedaluwarsa dulu) di balik kedaluwarsa dan pembatalan; validasi request. |
  | Ledger (satu-satunya penulis) | `application/loyalty-ledger.ts` | `appendLedgerEntry` (kunci idempotensi, `account_seq` berikutnya, `balance_after` berjalan, pembaruan proyeksi, event `loyalty.entry_recorded` — satu transaksi); `earnPointsForPaidOrder`, `reverseEarnForCancelledOrder`, `redeemPoints`, `adjustPoints`, `expireDueLoyaltyPointsForTenant`, `reconcileLoyaltyForTenant`, `fetchLoyaltySummary`. |
  | Program | `application/loyalty-program-directory.ts` | Draf -> aktif -> pensiun. Aktivasi berlaku segera dan menutup versi yang sedang terbuka dalam transaksi yang sama di bawah advisory lock per tenant; versi aktif/pensiun tidak dapat diubah (baris ledger menyebut versi tempat poin diperoleh). |
  | Perolehan / pembatalan | `commerce/module.ts` (`domainEventConsumers`, ADR-0134) | `commerce.order_paid_loyalty_earner` (`order.paid`) dan `commerce.order_cancelled_loyalty_reverser` (`order.cancelled`) — loyalitas tidak pernah menyentuh `order-directory.ts`, `pos-directory.ts`, penetapan harga, atau jalur webhook pembayaran; semuanya sudah menerbitkan event tersebut. |
  | Job | `scripts/commerce-loyalty-expire.ts`, `scripts/commerce-loyalty-reconcile.ts` | `commerce:loyalty:expire` (tiap jam, append-only, idempoten, 200 akun/tenant/run) dan `commerce:loyalty:reconcile` (harian, hanya-baca, exit non-nol bila ada drift). |
  | Route | `pages/api/v1/commerce/loyalty/**`, `pages/api/v1/commerce/storefront/account/loyalty/index.ts` | Pemilik: program (list/buat/ambil/ubah/aktifkan/pensiunkan), akun (list + pencarian `?phone=`, ambil, ledger, **redeem**, **adjust**), ringkasan, reconcile. Pelanggan: saldo + riwayat milik sendiri dengan bearer (ADR-0016 D3), id pelanggan hanya dari sesi. |
  | Layar admin | `pages/admin/commerce-loyalty.astro` | Angka kunci dari ledger, versi program (buat draf / aktifkan / pensiunkan dengan dialog konfirmasi), pencarian pelanggan dengan ledger + form redeem + adjust (masing-masing di balik izinnya sendiri), pemeriksaan saldo hanya-baca dengan perbaikan eksplisit yang dikonfirmasi. |
  | Izin | `domain/commerce-permissions.ts`, `sql/952` | `commerce.loyalty.read`, `commerce.loyalty.manage` (berisiko tinggi), `commerce.loyalty_adjustments.create`, `commerce.loyalty_redemptions.create` — tiga kode aktivitas, karena `AccessAction` (milik upstream) tidak punya anggota `adjust`/`redeem`. |
  | Tes | `tests/commerce-loyalty-{earn,lots,validation,routes}.test.ts`, `tests/integration/commerce-loyalty.integration.test.ts` | Unit: aritmetika bilangan bulat/floor, replay lot dan identitas akuntansinya (200 ledger hasil generate), validasi, penjaga struktural kepemilikan/satu-penulis. Integrasi (Postgres nyata): perolehan sekali walau di-replay, redeem konkuren, idempotensi kedaluwarsa, pembatalan, append-only, RLS, BOLA, reconcile, ringkasan, grant role worker. |

**Aturan yang perlu diketahui sebelum mengubah apa pun**

- Perolehan **tepat sekali per order** (kunci `earn:order:<id>` + penanda
  consumer), hanya dari `subtotal - discount` pada baris order, untuk versi
  program yang berlaku pada `paid_at`. Pelanggan walk-in/terblokir dan order
  yang dibatalkan tidak pernah memperoleh poin; mengaktifkan fitur belakangan
  tidak berlaku surut.
- **Kedaluwarsa** per lot perolehan, yang paling cepat kedaluwarsa lebih dulu.
  Baris `expire` ditambahkan, bukan di-update; lot yang sudah habis terpakai
  mendapat penanda nol poin agar pemindaian berhenti. Redeem/penyesuaian/
  pembatalan mengekspirasi sendiri lot akun yang jatuh tempo di bawah kunci,
  sehingga poin yang sudah lewat tidak pernah bisa dibelanjakan.
- **Pembatalan** adalah baris `reversal` kompensasi untuk perolehan order yang
  dibatalkan, bukan penghapusan. Ia mengambil kembali yang belum kedaluwarsa,
  termasuk poin yang sudah dipakai, sehingga saldo bisa **negatif** (dan
  memblokir redeem). Penyesuaian negatif manual tidak boleh begitu.
- Redeem **hanya mencatat pengurangan poin**. Mengubah poin menjadi diskon saat
  checkout membutuhkan model tender #285 dan ditunda (ADR-0026).

## Atribut katalog bertipe & impor/ekspor CSV — SUDAH DIIMPLEMENTASIKAN (Issue #291, epik #281 — ADR-0027)

Atribut kustom **bertipe** yang didefinisikan tenant pada produk dan varian, difilter lewat tata bahasa ber-allowlist, ditambah impor CSV validasi-lalu-terapkan dan ekspor yang aman-formula. Semua di bawah ini ada di dalam satu modul ini (ADR-0008); [ADR-0027](../../../../../docs/adr/0027-catalog-custom-attributes-are-typed-and-allowlisted.md) di root memuat penalaran, model ancaman, strategi rollback, dan rencana kueri terukur.

| Bagian             | Berkas                                                                                                                                                                   | Yang dimilikinya                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tata bahasa nilai  | `domain/attribute-value.ts`                                                                                                                                              | Parse/normalisasi tak-bergantung-locale untuk setiap tipe (`1234.5` ya, `1,5` tidak), representasi integer berskala eksak `nilai × 10^6`, string kanonik, nilai kawat                                                                          |
| Definisi           | `domain/attribute-definition.ts`, `application/attribute-definition-directory.ts`                                                                                        | Skema constraint tertutup, `key`/`valueType` yang tak dapat diubah, batas 100 per tenant, opsi enum unik tanpa membedakan huruf, penolakan "sedang dipakai" saat update                                                                        |
| Penetapan          | `domain/attribute-assignment.ts`, `application/attribute-value-directory.ts`                                                                                             | SATU validator untuk peta `{key: nilai \| null}` (endpoint atribut, formulir produk, dan impor CSV semuanya memanggilnya), penulisan upsert/hapus-lunak, `loadAttributeSets` (sadar audiens), `attachPublicAttributes` (`attributes[]` aditif) |
| Tata bahasa filter | `domain/attribute-filter.ts`, `application/attribute-filter-sql.ts`                                                                                                      | `attr=<key>:<op>:<value>`: cek bentuk, key → id definisi, keabsahan operator/tipe, operand bertipe; lalu SATU template SQL literal per (tipe, operator) dengan parameter ter-bind                                                              |
| CSV                | `domain/catalog-csv.ts`                                                                                                                                                  | Pembaca/penulis RFC 4180 dengan batas; netralisasi formula (dan pembalikannya saat impor)                                                                                                                                                      |
| Impor              | `domain/catalog-import.ts`, `application/catalog-import.ts`                                                                                                              | Kontrak file (kolom inti + `attr:<key>`, tanpa kolom media), `planCatalogImport` (hanya SELECT), `applyCatalogImport` (rencana yang sama, satu savepoint, baris batch + audit)                                                                 |
| Ekspor             | `application/catalog-export.ts`                                                                                                                                          | Halaman keyset terbatas → satu CSV, diaudit                                                                                                                                                                                                    |
| Rute               | `pages/api/v1/commerce/attributes/**`, `products/[id]/attributes.ts`, `products/[id]/variants/[variantId]/attributes.ts`, `products/import.ts`, `products/export.csv.ts` | Tipis; `defineTenantRoute`; `import` juga butuh `create` + `update` untuk apply                                                                                                                                                                |
| Layar              | `pages/admin/commerce-attributes.astro`, `commerce-catalog-import.astro`, dan formulir/filter/tautan ekspor atribut di `commerce.astro`                                  | Komponen `CommerceAttributeInputs.astro`, `CommerceAttributeConstraintFields.astro`; helper klien `lib/ui/commerce-attributes-client.ts`, `commerce-catalog-import-client.ts`                                                                  |

### Aturan yang harus dijaga perubahan di sini

- **Tidak ada teks SQL dari request.** `attribute-filter-sql.ts` tidak punya `tx.unsafe`, `${column}`, atau `${operator}`; menambah operator atau tipe adalah galat kompilasi sampai ia punya template literal sendiri (`switch` eksaustif). Tes tingkat-sumber dan tes integrasi payload-injeksi menegakkannya.
- **Angka eksak dan bebas locale.** Jangan pernah `Number(...)`, `parseFloat`, atau `Intl` pada nilai atribut; lewat `parseAttributeValue`. Kolom penyimpanannya `bigint` berskala _karena_ perbandingan `numeric` tidak dapat memakai indeks di bawah FORCE RLS (hanya operator leakproof) — jangan "disederhanakan" kembali.
- **Dua audiens.** API katalog (`GET /products…`) adalah audiens PUBLIK: hanya kunci `filterable && visible_public` yang memfilter, hanya nilai `visible_public` yang dikembalikan, hanya atribut `searchable && visible_public` yang ikut `q`. Himpunan lengkap dijaga `attributes.read`, tidak pernah `products.read` (kredensial etalase memegangnya).
- **Setiap pembacaan, filter, dan pemeriksaan keunikan mengulang `deleted_at IS NULL`** pada tabel nilai; menghapus nilai adalah soft delete.
- **Impor tidak pernah memecah validasi.** Ia memanggil `validateCreateProductInput`/`validateUpdateProductInput`/`validateAttributeAssignments` dan `createProduct`/`updateProduct`; jalur tulis privat yang lebih cepat akan melewati audit, event, mesin status, dan keunikan. Dry-run dan apply berbagi `planCatalogImport`.
- **Impor tidak menerima referensi media dan tidak melakukan I/O selain database.** Kolom tak dikenal menolak file.
- **Impor menulis per tahap** (`writePlannedRows`): tambah produk baru, `awcms_commerce_analyze_catalog()` (`sql/1083`, mulai 100 baris), selesaikan produk baru, kunci mode stok bila file mengisi stok, lalu produk lama menurut id naik, baca ulang nilai tersimpannya, lalu ubah. Jangan gabungkan tahap itu lagi menjadi satu putaran per baris: tanpa statistik baru setiap pencarian berikutnya bisa membaca seluruh katalog (isu #727), dan tanpa langkah kunci dua impor bisa saling mengunci. Bandingkan dengan nilai tersimpan hanya sesudah kunci: nilai yang dibaca sebelumnya bisa sudah usang, dan audit serta event lalu menyebut perubahan yang tidak dibuat siapa pun.

### Izin

`commerce.attributes.read`/`.manage` (definisi adalah skema: satu aksi berisiko tinggi), `commerce.products.export` dan `commerce.products.import` (aksi akses `import` baru, berisiko tinggi di samping `export`). _Nilai_ atribut produk ditulis dengan `commerce.products.update` dan dibaca lengkap dengan `commerce.attributes.read`.

## Kartu hadiah dan kredit toko — SUDAH DIIMPLEMENTASIKAN (Issue #288, epik #281 — [ADR-0030](../../../../../docs/adr/0030-stored-value-is-a-closed-loop-liability-ledger.id.md))

Tiga tabel (`sql/985`: `awcms_commerce_stored_value_programs`, `…_accounts`, `…_ledger`), integrasi ledger pembayaran (`sql/986`: `stored_value_account_id`, dua jenis tender, trigger pasangan tertangguh, petunjuk `payment_method` yang dilebarkan), tujuh izin (`sql/987`), grant purge worker (`sql/988`).

- **Letak kodenya.** `domain/stored-value.ts` (kosakata, kode — pembuatan, normalisasi, karakter cek, hash berlingkup tenant, topeng —, sen bertanda, `evaluateEntry` dan `replayLedger`, validator; murni), `domain/stored-value-lifecycle.ts` (tiga deskriptor `dataLifecycle` dan `subjectData`), `application/stored-value-ledger.ts` (**satu-satunya penulis**: `appendStoredValueEntry`, kunci akun, `settleLapse`, dan kait redeem/refund yang dipanggil ledger pembayaran), `application/stored-value-directory.ts` (program, penerbitan, load/adjust/status, sweep kedaluwarsa, pembacaan, laporan kewajiban, reconcile), `application/stored-value-tender.ts` (resolusi kode → akun dengan throttle pencarian, preflight POS, penolakan bertipe, `redactTendersForHash`), `application/stored-value-http.ts` (gerbang fitur dan satu pemetaan penolakan ke respons).
- **Aturan yang harus dijaga perubahan.** Ledger append-only dan trigger database adalah satu-satunya yang menggerakkan `balance`/`version`/`status` akun — jangan menulis `UPDATE` atasnya (satu-satunya pengecualian adalah perbaikan reconcile, yang diterima database hanya untuk jumlah ledger yang persis); urutan kunci adalah baris pesanan → baris akun (`FOR NO KEY UPDATE`, tidak pernah `FOR UPDATE`); penolakan nilai tersimpan diputuskan SEBELUM baris apa pun ditulis (respons yang dikembalikan meng-commit — hanya error yang dilempar yang me-rollback), dan pelanggaran invarian setelah preflight melempar `StoredValueInvariantError`, yang tidak dipetakan rute mana pun; kode plaintext tidak pernah mencapai tabel, log, atribut audit, payload event, atau store idempotensi (hash dengan `hashStoredValueCode` / `redactTendersForHash`); setiap pencarian kode yang gagal adalah satu `STORED_VALUE_NOT_FOUND` netral; tidak ada tarik tunai dan tidak ada transfer, dan pengembalian dana kembali ke akun yang dipakai pembayaran atau tidak sama sekali.
- **Flag fitur.** `features.storedValue` (`domain/commerce-features.ts`) default MATI — bersama `register`, satu-satunya flag yang demikian. Mati: rute pemilik menjawab `409 FEATURE_DISABLED`, entri sidebar disembunyikan, dan tender kartu ditolak sebelum apa pun ditulis (pembalikan pembayaran kartu yang sudah ada tidak digerbangkan: ia mengkompensasi data yang ada).
- **Izin.** `commerce.stored_value_programs.{read,update}`, `commerce.stored_value.{read,create,update}`, `commerce.stored_value_adjustments.create`, `commerce.stored_value_reconcile.approve` — hanya verba `AccessAction` yang sudah ada; menukar adalah tender pada `commerce.pos.create` / `commerce.payments.create`, bukan salah satunya.
- **Event.** `awcms.commerce.stored_value.entry_recorded` pada agregat `commerce.stored_value_account` (satu per entri ledger); audit `stored_value.*` / `stored_value_program.update` (id, jenis, uang — tidak pernah kode, pelanggan, atau teks bebas).
- **Layar.** `/admin/commerce-stored-value`; baris tender kartu hadiah / kredit toko di `/admin/commerce-pos` dan `/admin/commerce-orders/[id]` (hanya dengan fitur menyala); toggle "Gift cards and store credit" di layar pengaturan.
- **Ditunda.** Job kedaluwarsa terjadwal, pencarian/penukaran publik atau tampilan saldo pelanggan apa pun, pengembalian dana ke kartu yang lewat batas, tarik tunai/transfer (ditolak), menjual kartu sebagai produk katalog, kredit toko dari retur — lihat [ADR-0030](../../../../../docs/adr/0030-stored-value-is-a-closed-loop-liability-ledger.id.md).

## Pengembalian barang, pengembalian dana, dan penukaran — TERIMPLEMENTASI (Issue #287, epik #281 — [ADR-0033](../../../../../docs/adr/0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md))

Empat tabel (`sql/994`: `awcms_commerce_returns`, `…_return_lines`, `…_refunds`, `…_refund_compensations`), integrasi pada tabel yang ada (`sql/995`: `order_events.return_id`, trigger batas reversal ledger pembayaran, sumber `refund` loyalitas, `affiliate_commissions.adjusted_amount`), lima izin (`sql/996`) dan hak akses worker retensi (`sql/997`).

- **Letak kode.** `domain/returns.ts` (kosakata, dekomposisi sen per unit, alokasi diskon sisa-terbesar, perencanaan refund, aritmetika proporsional, validator; murni), `domain/returns-lifecycle.ts` (deskriptor retensi / data subjek), `application/return-directory.ts` (buat, refund susulan, tautan penukaran, reconcile), `application/refund-settlement.ts` (menyelesaikan satu leg — satu-satunya tempat refund menjadi fakta), `application/refund-execution.ts` (panggilan penyedia di luar setiap transaksi; penyelesaian offline), `application/return-inventory-port.ts` (batas stok), `application/return-records.ts` (pembacaan), `application/return-http.ts` (satu pemetaan hasil → respons).
- **Aturan yang harus dipertahankan perubahan.** Tidak ada yang final diubah: tak ada `UPDATE` pesanan, item pesanan, atau alokasi pembayaran (tes memindainya). Setiap penolakan diputuskan SEBELUM tulisan pertama (`checkRefundSettlement`) — route yang mengembalikan respons meng-commit transaksinya. Urutan kunci: baris pesanan → baris item pesanan (menurut id) → baris pembayaran / kartu hadiah / laci. Penyedia dipanggil dari tepat satu tempat dan tak pernah dengan transaksi terbuka; ia diberi id leg refund sebagai kunci idempotensinya pada setiap percobaan. Stok hanya disentuh port inventori; loyalitas hanya oleh `loyalty-ledger.ts`.
- **Batas inventori.** Baris `restock` kembali lewat `ReturnInventoryPort`, `damaged`/`quarantine` dicatat dan tak mengubah stok yang dapat dijual. #282 mendarat sebagai `ledgerInventoryPort` di samping `singleCountInventoryPort`; `modeAwareInventoryPort` (bawaan) memilih satu per tenant — lihat "Otoritas stok" di bawah.
- **Feature flag.** `features.returns` (`domain/commerce-features.ts`) default MATI. Mati: route owner menjawab `409 FEATURE_DISABLED` dan detail pesanan tak menampilkan panel.
- **Izin.** `commerce.returns.{read,create}`, `commerce.refunds.{read,create}`, `commerce.refunds_offline.approve` — hanya kata kerja `AccessAction` yang ada; leg refund juga memerlukan `commerce.payments.revoke`.
- **Event.** `awcms.commerce.return.recorded`, `awcms.commerce.refund.settled` pada agregat `commerce.return`; audit `return.create`, `return.refund`, `return.link_exchange`, `refund.settle`.
- **Layar.** Panel dan wizard "Pengembalian barang dan dana" di detail pesanan (`src/components/CommerceReturnsPanel.astro`, `src/lib/ui/commerce-returns-client.ts`); sakelar "Pengembalian barang, dana, dan penukaran" di layar pengaturan.
- **Laporan penjualan.** `sales-report-deltas.ts` / `sales-report-projection.ts` menetralkan event pesanan `returned` (dan, untuk pembatalan berikutnya, retur sebelumnya) sehingga ketiga proyeksi tetap sama dengan rebuild.
- **Ditunda.** Pergerakan stok multi-lokasi, refund pajak/asuransi otomatis, permintaan dari pelanggan, job refund terjadwal, membatalkan retur terbuka, laporan retur — lihat [ADR-0033](../../../../../docs/adr/0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md).

## Akses ke konten yang dibeli - TERIMPLEMENTASI (Issue #267 dan #268; kapan terbuka dan tertutup: [ADR-0069](../../../../../docs/adr/0069-access-to-a-purchased-download-follows-the-orders-money.id.md))

Sebuah produk bisa membawa satu berkas privat (`PUT /api/v1/commerce/products/{id}/protected-media`; `404` untuk produk yang tidak dimiliki tenant itu). Pelanggan yang masuk ke akunnya mendapat tautan berumur pendek ke berkas itu dari `GET /api/v1/commerce/storefront/products/{productId}/download` selama salah satu pesanannya memberi akses.

- **Siapa yang memutuskan.** Hanya `application/commerce-entitlement-directory.ts`. Baris di `awcms_commerce_entitlements` menyatakan siapa membeli produk apa pada pesanan mana, dan pesanannya menyatakan apakah itu memberi akses sekarang. Tanyakan ke `verifyEntitlement`. Jangan membaca kolom `status` untuk mengambil keputusan: kolom itu hanya menyatakan apakah administrator mencabut barisnya. `apps/cms/tests/commerce-entitlement-domain.test.ts` gagal bila berkas lain membuat kueri ke tabel itu.
- **Aturannya.** Akses terbuka selama pesanan lunas. Akses tertutup bila pesanan dibatalkan, dihapus, atau uangnya dikembalikan penuh, atau bila administrator mencabut barisnya. Uang muka tidak membuka apa pun. Pengembalian dana sebagian tidak menutup apa pun, begitu pula retur yang tidak mengembalikan uang: di situ administrator yang memutuskan. Yang menentukan adalah buku besar pembayaran, jadi pengembalian dana yang dilakukan di penyedia pembayaran tidak menutup apa pun sampai staf membatalkan pesanannya atau mencatat pembalikannya.
- **Dari mana barisnya.** Consumer `commerce.order_paid_entitlement_grantor` menambahkannya saat `order.paid`, dan untuk pesanan dengan uang muka saat `order.settled`. `commerce:entitlements:backfill` menambahkan yang belum ada.

## Laporan operasional POS — TERIMPLEMENTASI (Issue #296, epik #281 — [ADR-0035](../../../../../docs/adr/0035-pos-operational-reports-are-commerce-projections-over-the-existing-ledgers-on-the-reporting-engine.md))

Lima `reportingProjections` lagi pada mekanisme laporan penjualan di atas (tanpa mesin baru): `commerce.pos_tender_daily`, `commerce.pos_cash_up_variance`, `commerce.pos_expense_daily`, `commerce.pos_loyalty_daily`, `commerce.pos_stored_value_daily` (`sql/998`–`999`).

| Bagian                | Letaknya                                                                                                                                         | Fungsinya                                                                                                                                                                                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aturan delta          | `domain/operational-report-deltas.ts` (murni)                                                                                                    | Leg pembayaran → kolom pembayaran/pembalikan pada hari penyelesaian dan kasir; baris tutup + koreksi → diharapkan/dihitung/penyesuaian pada hari tutup; pembukuan / pembalikan pengeluaran → kolom dibukukan / dibalik pada tanggal terjadi; entri buku besar → bucket bertanda pada hari lokalnya |
| Kunci, keluarga       | `domain/operational-report-keys.ts`                                                                                                              | Kunci proyeksi, aliran, metrik dan kontrol; `OPERATIONAL_REPORT_FAMILIES` (gerbang fitur, proyeksi) — registri tempat keluarga baru (retur, inventori, pajak) menambah satu entri                                                                                                                  |
| Penampung + kait      | `application/operational-report-projection.ts`                                                                                                   | Satu `load*Deltas` per sumber (dipakai bersama penampung dan rekonsiliasi), upsert aditif, `walkSource` (paginasi kursor teks), `ProjectionDimensionalContract` tiap proyeksi                                                                                                                      |
| View sumber           | `sql/998` `awcms_commerce_report_src_*`                                                                                                          | View `security_invoker` atas baris yang kursornya terisi — pindaian rebuild mesin tidak dapat menerima kursor NULL                                                                                                                                                                                 |
| Bacaan, CSV           | `application/operational-report-directory.ts`, `domain/operational-report-csv.ts`                                                                | Laporan rentang dengan larik `summary` sen persis dan gerbang `enabled`; CSV dinetralkan formula (memakai ulang `csvCell`/`csvNumber`)                                                                                                                                                             |
| Rute                  | `src/pages/api/v1/reports/commerce/operational-*.ts` dan `.csv.ts`                                                                               | Sepuluh rute, masing-masing dengan penjaga literalnya sendiri (`commerce.report_<keluarga>.read` / `.export`); rute CSV mengaudit ekspor                                                                                                                                                           |
| Layar                 | `src/components/CommerceOperationalReports.astro` pada `/admin/commerce-reports`                                                                 | Lima panel, masing-masing hanya untuk pemegang kunci `read` keluarganya dan tersembunyi selama fiturnya mati                                                                                                                                                                                       |
| Retensi / data subjek | `domain/operational-report-lifecycle.ts`                                                                                                         | Kursor `day`, batas atas 3650 hari; tabel tutup kasir memuat uuid kasir (staf)                                                                                                                                                                                                                     |
| Tes                   | `tests/commerce-operational-report-{domain,permissions}.test.ts`, `tests/integration/commerce-operational-reports{,-routes}.integration.test.ts` | Aturan dan batas zona waktu; pemisahan izin; langsung = rebuild byte demi byte, penyimpangan dan perusakan terdeteksi rekonsiliasi, peristiwa terlambat, fitur mati, RLS, BOLA, CSV dan audit                                                                                                      |

**Irisan retur & refund — SUDAH ADA (Isu #316).** Proyeksi keenam, `commerce.pos_returns_daily` (`sql/945` tabel + grant worker, `sql/946` pasangan `commerce.report_returns.read|export`), mengikuti kontrak ADR-0035 D1 dan adendumnya. Tiga aliran ke satu tabel panjang `awcms_commerce_report_returns_daily` (`(day, register_id, section, bucket, detail)`): `awcms_commerce_returns` (`section = return`: retur dan penukaran tercatat, dengan total refund), `awcms_commerce_return_lines` (`section = disposition`: baris, unit, dan nilai menurut `restock` / `damaged` = dihapuskan / `quarantine`) dan leg reversal buku besar pembayaran yang ditunjuk sebuah refund (`section = refund`: leg dan uang menurut metode dan menurut `original_tender` / `store_credit`). Pemuat `loadReturnDeltas`, `loadReturnLineDeltas`, `loadRefundLegDeltas` ada di `application/operational-report-projection.ts` dan memberi makan sink sekaligus total kontrol; aturannya `computeReturnDelta`, `computeReturnLineDelta`, `computeRefundLegDelta` di `domain/operational-report-deltas.ts`. Tidak ada view `security_invoker` baru: kursor sumbernya NOT NULL sejak insert, dan aliran refund membaca view alokasi sql/998. Di balik fitur `returns` (`enabled: false` selama mati); rute `operational-returns` dan `.csv`; panel di `/admin/commerce-reports`. Tes: `tests/integration/commerce-returns-report.integration.test.ts`.

**Ditunda dengan menyebut nama:** penerimaan (#283), margin, diskon, dan laporan bundel (#290 mengirim bundel; laporannya ditunda, ADR-0036 D8) — lihat ADR-0035 D1 (saldo/mutasi/stok menipis adalah layar dan proyeksi `inventory` hulu, ADR-0038 D8; pajak adalah laporan milik modul `tax` sendiri, ADR-0039 D5).

## Otoritas stok: counter atau ledger inventori — TERIMPLEMENTASI (Issue #282, epik #281 — [ADR-0038](../../../../../docs/adr/0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md))

- **Mode.** `awcms_commerce_store_settings.inventory_mode` (`counter` bawaan | `ledger`) dan `inventory_location_id` (FK komposit ke `awcms_inventory_locations`), `sql/947`. Kolom, bukan bagian dari jsonb pengaturan; pada mode `ledger` reset pengaturan mengganti blob dan tidak pernah memberi cap `deleted_at` (purge retensi akan menghapus baris pembawa mode).
- **Satu sambungan.** `application/commerce-inventory.ts` adalah satu-satunya berkas yang menyebut `inventoryLedgerPortAdapter` (secara lazy — rantai impor adapter mencapai registri konsumen). `resolveInventoryConfig` membaca mode di bawah kunci advisory shared; cut-over dan rollback memegang yang eksklusif. `withInventorySavepoint` menjalankan unit penggerak stok dalam savepoint pada mode `ledger` sehingga penolakan (`InventoryLedgerRefusedError`) tidak meninggalkan apa pun.
- **Hitungan.** Sebelum sebuah pesanan menulis, `application/order-counts.ts` mengunci apa yang diambilnya, dalam satu urutan untuk semua ([ADR-0072](../../../../../docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.id.md)): pada mode `counter` produk dan variannya, pada kedua mode baris flash sale dan vouchernya. Pembatalan, kedaluwarsa, dan retur mengunci baris yang sama dalam urutan yang sama. Pembatalan hanya mengembalikan unit yang belum ditangani retur mana pun. Pada mode `ledger`, ledger menjaga stok saat penjualannya diposting. Sebuah booking hanya mengunci flash sale yang menjadi asal harganya, sesudah hold-nya dibuat: harga flash berlaku untuk semua malamnya atau tidak sama sekali (D8).
- **Penulisan.** `createOrderFromCart` / `createPosOrder` → `sale` per baris (`commerce_order`, id pesanan, id item pesanan); `transitionOrderStatus` batal/kedaluwarsa → `sale_return` (`commerce_order_restock`); `createReturn` → `ledgerInventoryPort` (`commerce_return`, id retur, id baris retur). Diposting terurut menurut `(itemType, itemRef, baris)`; `stock` ditulis `max(0, floor(balanceAfter))`. Stok habis adalah `cart_changed` / `PosCartChangedError`; penolakan lain `409 INVENTORY_UNAVAILABLE`.
- **Perawatan cache.** `application/commerce-inventory-cache-projector.ts`, dideklarasikan di `commerce/module.ts` `domainEventConsumers` (ADR-0134) sebagai `commerce.inventory_stock_cache_projector` pada `awcms.inventory.movement.posted`: membaca ulang `getOnHand`, bukan payload, hanya untuk lokasi penjualan dan item `commerce.*`.
- **Cut-over.** `application/commerce-inventory-cutover.ts` + `scripts/commerce-inventory-cutover.ts` (`bun run commerce:inventory:cutover`, dry-run secara bawaan). Opening tidak ada di port, sehingga skrip (composition root) menyerahkan inti posting modul inventori sebagai callback.
- **API operator.** `GET /api/v1/commerce/inventory`, `GET …/reconciliation`, `POST …/resync`, `POST …/rollback` (`application/commerce-inventory-reconciliation.ts`; `commerce.inventory.read` / `.configure`).
- **Suntingan.** `assertStockWritable` di direktori produk/varian dan galat baris saat-rencana di impor CSV menolak perubahan stok pada mode `ledger` (`409 STOCK_MANAGED_BY_INVENTORY`). Suntingan tanpa `stock` membiarkan hitungan yang saat itu ada di basis data; formulir produk mengirim field itu hanya bila seseorang mengubahnya (`lib/ui/commerce-row-edit.ts`).
- **Procurement (#283).** `procurement` hulu adalah konsumennya; commerce hanya menambah konvensi, pencarian, dan pemeriksaan. Baris pengadaan yang menambah stok barang commerce memakai `itemType` `commerce.variant` (uuid varian) atau `commerce.product` (uuid produk tanpa varian aktif), satuan `unit`, di lokasi penjualan (atau di tempat lain lalu `transfer`); `GET /api/v1/commerce/inventory/items?q=` (`application/commerce-inventory-items.ts`, `commerce.inventory.read`, keyset, maks 50) menerjemahkan SKU ke rujukan itu. Penerimaan tenant `counter` tidak mengubah stok commerce - lakukan cut-over lebih dulu. Halaman pertama rekonsiliasi juga melaporkan `orphans` (`listLedgerOrphans`: saldo `commerce.*` non-nol di lokasi penjualan yang tak menunjuk unit aktif; didaftarkan lewat `InventoryLedgerPort.listBalances`, diklasifikasikan per halaman terhadap tabel commerce; pemindaian dibatasi `ORPHAN_SCAN_MAX_PAGES`, yang juga menyalakan `truncated`). Laporan penerimaan adalah proyeksi `procurement.*` hulu. Tes: `tests/integration/commerce-procurement-stock-flow.integration.test.ts`, `…/commerce-inventory-items-routes.integration.test.ts`.
- **Tes.** `tests/commerce-inventory-domain.test.ts`, `tests/commerce-inventory-permissions.test.ts`, `tests/integration/commerce-inventory-adapter.integration.test.ts`.

## Pajak: persentase tetap, atau modul `tax` — TERIMPLEMENTASI (Issue #293, epik #281 — [ADR-0039](../../../../../docs/adr/0039-commerce-tax-is-computed-by-the-tax-module-behind-a-per-tenant-mode.md))

`commerce` bergantung pada modul `tax` (ADR-0127) dan memanggil fungsi aplikasinya in-process; tanpa panggilan jaringan dan tanpa port pajak `_shared/ports/`.

| Bagian     | Di mana                                                                                                                                                            | Fungsi                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mode       | `awcms_commerce_store_settings.tax_mode` / `tax_profile_code` (`sql/948`), `application/tax-adapter-directory.ts` (`fetchTaxAdapterConfig`, `setTaxAdapterConfig`) | `flat` (bawaan) = `percent` dari `subtotal − voucher` milik `quoteCart` yang asli; `engine` = modul pajak. Kolom nyata, hanya-baca pada `GET /store-settings`, `PUT` yang membawanya ditolak. Reset pengaturan tidak pernah menghapus baris engine                                                                                                                                                                        |
| Pemetaan   | `domain/tax-adapter.ts` (murni)                                                                                                                                    | Kuotasi menjadi baris pajak (`quantity`, `unitPrice`, voucher dialokasikan ke baris dengan sisa terbesar dalam sen, kategori produk); pajak engine sama persis dengan angka flat untuk persentase/mode/pembulatan yang sama (uji properti berbenih); harga inklusif tidak ditambahkan ke total; penolakan (`TAX_RULE_VERSION_NOT_FOUND`, `TAX_RULE_NOT_FOUND`, skala selain 2) mengisi `tax.error` dan memblokir checkout |
| Kuotasi    | `domain/cart-quote.ts` + `application/cart-quote-service.ts`                                                                                                       | Menentukan versi untuk tanggal bisnis `Asia/Jakarta` toko dan `tax_category_code` produk; `quoteCart` murni memanggil kalkulator. `tax` mendapat `mode`, `inclusive`, `error`, `engine` (aditif)                                                                                                                                                                                                                          |
| Penempatan | `order-directory.ts`, `pos-directory.ts` -> `finaliseOrderTax`                                                                                                     | Satu snapshot per pesanan (`documentType = "order"`, referensi baris = id item pesanan) dalam transaksi yang sama, `awcms_commerce_orders.tax_snapshot_id` disimpan, audit `tax.snapshot.finalise` + event outbox modul; gagal tertutup (`OrderTaxMismatchError`) bila pajak snapshot berbeda dari pajak yang dihitung                                                                                                    |
| Pembalikan | `return-directory.ts`, `order-directory.ts` -> `reverseOrderTaxForReturn` / `reverseOrderTaxForCancellation`                                                       | Dari snapshot ASLI: retur membalik unit yang dikembalikan (baris pembalikan `{ lineRef: id item pesanan, quantity }`, id dokumen `return:<id>`); pembatalan/kedaluwarsa membalik sisanya. Pesanan mode flat dan sebelum cut-over tanpa snapshot: tidak melakukan apa-apa                                                                                                                                                  |
| Cut-over   | `scripts/commerce-tax-cutover.ts` -> `application/tax-cutover.ts`                                                                                                  | Khusus-ops, dry-run bawaan: turunkan dan terbitkan `store-default`, paritas bayangan atas pesanan terbaru (tolak kecuali persis), balik `tax_mode`; `--rollback`                                                                                                                                                                                                                                                          |
| Admin      | `src/pages/admin/commerce.astro`, `commerce-settings.astro`                                                                                                        | Bidang Kategori pajak produk; lencana mode hanya-baca bertaut ke `/admin/tax`                                                                                                                                                                                                                                                                                                                                             |
| Tes        | `tests/commerce-tax-adapter.test.ts`, `tests/integration/commerce-tax-adapter.integration.test.ts`                                                                 | Paritas (2.000 + 500 keranjang berbenih), alokasi, kategori, harga inklusif, penolakan; flat tidak berubah, cut-over/penolakan/rollback, satu snapshot per pesanan storefront dan POS, pemutaran ulang, imutabilitas riwayat, pembalikan retur/pembatalan/kedaluwarsa (peran worker), RLS dan FK komposit, pajak dari klien diabaikan                                                                                     |

- **Laporan pajak adalah milik modul pajak** (`tax.snapshot_activity`, `GET /api/v1/tax/reports/reconciliation`), bukan irisan commerce (ADR-0039 D5). Proyeksi penjualan tetap membaca kolom `tax` pesanan, yang pada mode engine adalah angka snapshot.
- **Refund pajak (isu #323).** Retur mengembalikan pajak yang dikenakan pada unit yang dikembalikan: `refund_total = goods_gross − discount_share + shipping_refund + tax_refund` (`sql/1000`). Mode flat (dan pesanan tanpa snapshot pajak) memprorata pajak pesanan per unit dengan dekomposisi yang sama seperti barang dan diskon; mode engine dengan harga eksklusif mengembalikan persis total pajak snapshot pembalikan, sehingga uang dan buku besar pajak sama; harga inklusif tidak menambah apa pun (pajak sudah ada di nilai barang). Lihat adendum pajak ADR-0033. Biaya asuransi tetap tidak dikembalikan.
- **Netralitas regulasi.** Tidak ada tarif yang ditegaskan di sini; perubahan tarif atau regulasi adalah versi berlaku-tanggal baru yang disusun di `/admin/tax` (ADR-0039 D6). Ekspor Coretax / e-Faktur di luar cakupan.

## Bundel: kit barang yang stoknya lewat komponennya — TERIMPLEMENTASI (Issue #290, epik #281 — [ADR-0036](../../../../../docs/adr/0036-bundles-are-component-stocked-products-sold-as-one-line.md))

- **Model.** Bundel adalah produk dengan `kind = 'bundle'` (`sql/953`); tanpa varian, tanpa stok sendiri (kolom ditahan di `0`; model baca melaporkan ketersediaan hitungan sebagai `stock`), bukan produk jasa, dan tidak layak flash sale. 1–20 komponennya adalah baris `awcms_commerce_bundle_components` (FK tenant komposit, RLS FORCE). **Tanpa nesting**: trigger menolak komponen yang berupa bundel dan produk komponen yang menjadi bundel, sehingga siklus tidak mungkin ada. (Jangan tertukar dengan `type = 'bundle'` dari issue #266, tipe deskriptif tanpa semantik stok.)
- **Harga.** `bundle_pricing` `fixed` (harga produk sendiri) atau `derived` (Σ harga daftar komponen × kuantitas dikurangi `bundle_discount_percent`, half-up ke sen) — `domain/bundle.ts`, sen bilangan bulat. `finalPrice` publik bundel derived membawa harga turunan; `price` dibiarkan.
- **Satu baris, satu snapshot.** `application/cart-quote-service.ts` melipat bundel ke snapshot produknya (`stock` = `min floor(stok komponen / kuantitas)`); bundel dijual sebagai SATU item pesanan, plus baris append-only `awcms_commerce_order_item_components` (`sql/954`: unit, teks saat terjual, `allocated_value` dibagi dengan sisa-terbesar, Σ = total baris) yang ditulis `sellBundleLine` di `application/bundle-directory.ts`.
- **Stok.** Baris bundel tidak menggerakkan apa pun; komponennya yang bergerak. `counter`: komponen dikunci dan dibandingkan seperti setiap hitungan lain dari pesanan (ADR-0072), baru dikurangi. `ledger`: satu `sale` per komponen lewat seam ADR-0038, baris sumber `<orderItemId>:c<position>`, diurutkan bersama baris lain dalam savepoint yang sama. Batal/kedaluwarsa (`commerce_order_restock`) dan retur bundel utuh (`commerce_return`, `<returnLineId>:c<position>`) membaca snapshot, bukan definisi saat ini.
- **Pajak.** Satu baris, dipajaki menurut kategori pajak produk bundel sendiri (kelas per komponen ditunda).
- **Admin.** Formulir produk punya sakelar Bundle, strategi harga, persen diskon, dan textarea isi `SKU x jumlah` (`lib/ui/commerce-bundle-form.ts`); `POST/PATCH /products` menerima `kind`, `bundlePricing`, `bundleDiscountPercent`, dan `bundleComponents` (id atau SKU). Tanpa izin baru. Pencarian POS dan pemindaian barcode menemukan bundel seperti produk lain; halaman produk etalase mendaftar "Isi paket".
- **Tes.** `tests/commerce-bundles-domain.test.ts`, `tests/commerce-bundle-form.test.ts`, `tests/integration/commerce-bundles.integration.test.ts`; etalase (workspace `apps/storefront`, tes build-smoke `paket-build-smoke`).

## Retensi pelanggan — TERIMPLEMENTASI (Issue #364, epik #280 — [ADR-0044](../../../../../docs/adr/0044-customer-retention-is-a-per-customer-recompute-projection-on-the-reporting-engine.md))

Separuh khusus-commerce dari bagian 6 spesifikasi metrik ([kontrak metrik](../../../../../docs/aw-business-platform-metrics.md)): tingkat pembelian ulang 90 hari dari kohort pelanggan, sebagai proyeksi `reporting` `commerce.customer_retention` (`sql/1020`–`1021`). Tanpa penyimpanan analitik kedua, tanpa perubahan mesin, tanpa domain event atau consumer.

- **Lokasi kode.** `domain/retention.ts` (pesanan berkualifikasi, penurunan per pelanggan, bulan dan jendela kohort, tally, aturan restatement, total kontrol, rentang — murni), `application/retention-projection.ts` (kedua sink aliran kursor dan hook dimensional — sisi DB), `application/retention-report-directory.ts` (pembacaan), `domain/retention-csv.ts`, `domain/retention-lifecycle.ts`, `src/pages/api/v1/reports/commerce/retention{,.csv}.ts`, `src/components/CommerceRetentionReport.astro`.
- **Aturan yang harus dijaga perubahan.** Sink MENGHITUNG ULANG pelanggan dari pesanan mereka saat ini; tidak pernah menerapkan delta (peristiwa terlambat memindahkan pelanggan antar kohort). Pengecualian terblokir, terpurge, dan walk-in diterapkan saat BACA (join), tidak disimpan. "Dalam 90 hari" adalah `<= 90 × 24 jam` dievaluasi saat baca. Log restatement hanya ditulis selama tidak ada run rebuild `running` dan dibiarkan oleh reset rebuild.
- **Feature flag.** `features.retention` bawaan MATI: rute menjawab `200 enabled: false`, panel disembunyikan, CSV hanya baris header.
- **Izin.** `commerce.report_retention.{read,export}`, tidak tersirat oleh `reporting.dashboard.read` atau `commerce.customers.read`. Setiap CSV diaudit (`retention_report.export`).
- **Ditunda.** Masukan booking (setelah Wave C), daftar win-back CRM, N yang dapat dikonfigurasi, harmonisasi id pelanggan lewat `profile_identity`.

## Segmen CRM — TERIMPLEMENTASI (Issue #360, epik #280 — [ADR-0042](../../../../../docs/adr/0042-crm-segments-are-immutable-versioned-closed-vocabulary-rules-evaluated-on-demand.md))

Di balik bendera `features.segments` (bawaan MATI). Segmen adalah aturan tersimpan, bernama, berversi atas pelanggan; keanggotaan diturunkan sesuai permintaan dan tidak pernah disimpan.

| Lapisan     | Letak                                                                                                                                                                | Catatan                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skema       | `sql/1001`–`1005`, `1060`                                                                                                                                            | `awcms_commerce_segments` (kepala), `awcms_commerce_segment_versions` (tak dapat diubah: tanpa UPDATE/DELETE untuk `awcms_app`, trigger menolak UPDATE bagi semua), satu indeks cakupan parsial pada pesanan lunas, tujuh izin, grant worker                                                                                                                                         |
| Domain      | `domain/segment-rules.ts`, `domain/segment.ts`, `domain/segment-lifecycle.ts`                                                                                        | Kosakata TERTUTUP (`FIELD_SPECS`) dan validatornya dengan `SEGMENT_RULE_LIMITS` (kedalaman 4, 25 simpul, 10 anak, 3 jendela, 8 KiB); validator permintaan (kunci badan di luar daftar izin, seperti `tenantId`, ditolak dengan menyebut namanya); `SEGMENT_EVALUATION_LIMITS`; penyembunyian kelompok kecil (<5); topeng; CSV netral-rumus; deskriptor `dataLifecycle`/`subjectData` |
| SQL         | `application/segment-sql.ts`                                                                                                                                         | Satu templat literal per (bidang, operator); operand terikat; kelayakan (hidup, aktif, bukan placeholder walk-in) sebelum aturan; satu pemindaian terkelompok pesanan lunas untuk semua fakta pesanan; relasi yang tidak dibaca tidak digabung                                                                                                                                       |
| Evaluasi    | `application/segment-evaluator.ts`                                                                                                                                   | `runBoundedEvaluation`: try-lock advisory (2/tenant, 1/aktor), `statement_timeout` dalam savepoint, as-of server; `previewSegment`, `listSegmentMembersPage`, `exportSegmentMembers`                                                                                                                                                                                                 |
| Persistensi | `application/segment-directory.ts`                                                                                                                                   | Buat (kepala + versi 1), sunting dengan `baseVersion` di bawah `FOR UPDATE` (versi baru, tidak pernah perubahan), pensiunkan (menjaga versi), `resolveSegmentRules` (memvalidasi ulang versi tersimpan; sambungan untuk #361/#362), audit                                                                                                                                            |
| HTTP        | `application/segment-http.ts`, `src/pages/api/v1/commerce/segments/**`                                                                                               | Gerbang fitur, izin kedua (`commerce.customers.read`) pada anggota/ekspor, pembatas pratinjau, pemetaan penolakan                                                                                                                                                                                                                                                                    |
| Layar       | `src/pages/admin/commerce-segments.astro`                                                                                                                            | Definisikan (pembangun semua/salah satu yang datar atau JSON), daftar, satu segmen: aturan, versi, pratinjau, pelanggan, sunting, pensiunkan                                                                                                                                                                                                                                         |
| Pengujian   | `tests/commerce-segment-domain.test.ts`, `tests/integration/commerce-segments.integration.test.ts`, `tests/integration/commerce-segments-routes.integration.test.ts` | Kosakata dan batas; setiap bidang terhadap data hidup, pengecualian, ketakbisaubahan, RLS, batas waktu/konkurensi, pengukuran M7; sakelar dan pemisahan izin lewat HTTP                                                                                                                                                                                                              |

Aturan yang harus dijaga perubahan di sini: tambah bidang aturan hanya dengan ADR, templat literal, dan tes; jangan pernah membangun teks SQL dari aturan; jangan pernah menyimpan anggota; jangan pernah menerima as-of dari klien; jaga kelayakan di depan aturan.

**Aturan turunan booking (issue #390, ADR-0052).** Skema aturan 2 menambah `booking_count`, `stay_count`, `last_stay_date`, `no_show_count`, dan `cancellation_count` ke `FIELD_SPECS` (setiap bidang membawa `since`, skema pertama yang memilikinya). `sql/1060` menyimpan `awcms_commerce_segment_versions.rule_schema_version` (bawaan 1); `resolveSegmentRules` memvalidasi ulang versi tersimpan di bawah skema-NYA (`validateSegmentRules(raw, schemaVersion)`), sehingga versi lama tidak pernah memperoleh bidang baru dan yang dipalsukan gagal tertutup; versi baru ditulis di bawah `SEGMENT_RULE_SCHEMA_VERSION`. `application/segment-booking-sql.ts` memuat dua pemindaian terkelompok (tautan -> pesanan -> status dan `starts_at` reservasi, dari fungsi `sql/1077`; keputusan refund -> pesanan) yang digabungkan `segment-sql.ts`, masing-masing hanya bila aturan membaca salah satu faktanya; ia tidak menyebut tabel Booking mana pun, karena kampanye dan pemberi poin loyalitas mengevaluasi segmen sebagai `awcms_worker` (isu #684, dikunci `commerce-booking-adapter-contract.test.ts`). `requireBookingRuleAccess` (`application/segment-http.ts`) menambah fitur `booking` (untuk mendefinisikan) dan `commerce.booking_reservation_links.read` (untuk mendefinisikan, menghitung, mendaftar, mengekspor, atau mengarahkan kampanye / program loyalitas) di atas izin segmen. Jaga: fakta booking dibaca langsung dan tidak pernah disimpan; pembatalan oleh staf tidak pernah fakta pelanggan; status dibaca sebagaimana adanya sekarang, instan dipotong pada as-of; bidang baru adalah versi skema baru dengan ADR.

**Kelayakan loyalitas berdasarkan segmen (issue #361, amandemen ADR-0042).** `awcms_commerce_loyalty_programs.eligibility_segment_id` / `_version` (`sql/1005`) mencatat versi segmen tempat program dibatasi; `application/loyalty-eligibility.ts` memutuskan keanggotaan SATU pelanggan saat earn lewat `isCustomerSegmentMember` (`application/segment-sql.ts`, templat yang sama dipersempit ke primary key pelanggan), `application/loyalty-eligibility-http.ts` adalah plumbing rute bersama (fitur `loyaltySegments` + `segments`, `commerce.segments.read`, `SEGMENT_NOT_FOUND`), dan `earnPointsForPaidOrder` menerapkannya hanya selama `features.loyaltySegments` menyala, setelah penjaga replay. Jaga: as-of adalah `paid_at` pesanan, berupa teks dengan mikrodetiknya (`utcMicrosecondTextSql`), supaya pesanan yang sedang dibayar ikut terhitung (issue #708); pemeriksaan tidak pernah membaca persetujuan; jangan memanggil `applyConsumerEffectOnce` dari kode commerce; pasangan segmen tak dapat diubah setelah program bukan draf.

## Dengan sengaja tidak ada di sini

- **Tidak ada restore untuk tabel pemasaran, maupun untuk
  orders/customers/reviews.** Hanya soft delete; voucher, slider, order,
  atau pelanggan yang dihapus dibuat ulang, bukan dikembalikan — jejak
  audit menyimpan catatannya. `order_code` adalah satu-satunya
  pengecualian dari "unik di antara baris hidup": indeks keunikannya TAK
  PERNAH dibatasi pada `deleted_at IS NULL` (header `sql/913`), karena
  kode order harus tetap unik untuk tenant itu selamanya, bukan hanya
  selama order-nya masih hidup.
- **Tidak ada ranking relevansi full-text pada `q`.** Pencocokan
  trigram/`ILIKE` (`sql/907`) adalah pencarian substring, bukan indeks
  pencarian ber-ranking — `site_search` adalah modul pencarian
  lintas-konten base ini, dan `commerce` tidak berintegrasi dengannya di
  peningkatan ini.

## Pengeluaran: kas kecil lokal-commerce — TERIMPLEMENTASI (Issue #294, epik #281 — [ADR-0031](../../../../../docs/adr/0031-expenses-are-commerce-local-register-linked-petty-cash.md))

Dua tabel (`sql/990`: `awcms_commerce_expense_categories`, `awcms_commerce_expenses`), referensi pengeluaran bertipe pada mutasi register (`sql/991`: `reference_kind = 'expense'` + `expense_id`, indeks unik parsial paling banyak satu mutasi keluar dan satu masuk per pengeluaran), dua belas izin (`sql/992`), grant purge worker (`sql/993`).

- **Letak kodenya.** `domain/expense.ts` (kosakata, validator, keputusan persetujuan dan SoD, pengaturan ambang, pelipatan laporan sen yang tepat — murni), `domain/expense-csv.ts` (CSV yang dinetralkan dari formula, memakai helper CSV tutup kas), `domain/expense-lifecycle.ts` (deskriptor `dataLifecycle` / `subjectData`), `application/expense-category-directory.ts`, `application/expense-directory.ts` (pembacaan, draf, pembuangan, struk, ringkasan, ekspor), `application/expense-posting.ts` (post, decide, reverse — satu-satunya kode yang menulis mutasi register untuk pengeluaran, lewat `appendRegisterMovement` di `register-session-directory.ts`), `application/expense-http.ts` (gerbang fitur dan satu-satunya pemetaan penolakan-ke-HTTP).
- **Aturan yang harus dijaga perubahan.** Pengeluaran tidak pernah mengedit total tutup kas — ia menambahkan mutasi (keluar saat posting, `correction` masuk penyeimbang saat pembalikan) dan tidak lebih; urutan kunci baris pengeluaran, lalu sesi, selalu; setiap mutasi mengunci dulu dan membaca penyimpanan idempotensi sesudahnya; isi dibekukan begitu baris meninggalkan `draft` (trigger); pembuat tidak pernah menyetujui pengeluarannya sendiri (CHECK dan kode); struk adalah objek media privat, terverifikasi, milik pengunggah, sekali pakai yang diselesaikan dari pengeluaran, tidak pernah dari id yang diberikan pemanggil; payload audit dan event membawa uang dan id, tidak pernah deskripsi, payee, catatan, atau alasan.
- **Flag fitur.** `features.expenses` bawaannya MATI (pengeluaran laci juga memerlukan `register`); ambangnya `expenses.approvalThreshold` di pengaturan modul (bawaan ketat `0.00`; nilai rusak kembali ke sana). Selama MENYALA, rute mutasi manual menolak `movementType: "expense"`.
- **Izin.** `commerce.expense_categories.{read,create,update}`, `commerce.expenses.{read,create,update,export}`, `commerce.expense_postings.{create,approve}`, `commerce.expense_reversals.approve`, `commerce.expense_receipts.{read,create}` — hanya kata kerja `AccessAction` yang ada.
- **Event.** `awcms.commerce.expense.{posted,reversed}` pada agregat `commerce.expense`; audit `expense.*` / `expense_category.*`.
- **Layar.** `/admin/commerce-expenses` (lihat panduan cms akar awcms-one, [panduan modul commerce](../../../../../docs/cms.md)).
- **Ditunda.** Referensi payee/pihak bertipe, beberapa struk per pengeluaran dan kontrol unggah di layar, pengeluaran berulang, ambang per kategori — lihat [ADR-0031](../../../../../docs/adr/0031-expenses-are-commerce-local-register-linked-petty-cash.md).

## Segmen CRM sebagai audiens kampanye - TERIMPLEMENTASI (Issue #362, epic #280 - [Amendemen ADR-0042](../../../../../docs/adr/0042-crm-segments-are-immutable-versioned-closed-vocabulary-rules-evaluated-on-demand.id.md))

Di balik `features.campaignSegmentAudience` (bawaan MATI; juga butuh `campaigns` dan `segments`). Kampanye dapat menyebut segmen sebagai seluruh audiensnya; dispatcher tetap menelusuri buku penerima yang ada.

| Lapisan  | Letak                                                                                                                                                                                                             | Catatan                                                                                                                                                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skema    | `sql/1007`                                                                                                                                                                                                        | `segment_id`, `segment_version`, `segment_as_of` pada `awcms_commerce_campaigns`; FK komposit ke versi yang tak berubah                                                                                                       |
| Aplikasi | `application/campaign-segment-audience.ts`                                                                                                                                                                        | Gerbang tiga sakelar, penguncian versi, hitungan berbatas, dan penyelesai halaman dispatcher (ditunda, tidak pernah difinalisasi, pada setiap penolakan)                                                                      |
| SQL      | `application/segment-sql.ts` (`CampaignReach`)                                                                                                                                                                    | Persetujuan, akun aktif, alamat kanal dan kursor lanjut ditambahkan SETELAH aturan, sehingga jangkauan hanya dapat mengurangi orang                                                                                           |
| HTTP     | `application/campaign-segment-http.ts`, `src/pages/api/v1/commerce/campaigns/**`                                                                                                                                  | `commerce.segments.read` untuk memilih segmen, `commerce.segment_previews.read` untuk hitungannya, pemetaan penolakan                                                                                                         |
| Dispatch | `application/campaign-dispatch.ts`                                                                                                                                                                                | Klaim mengisi `segment_as_of` sekali; halaman tertunda membuat kampanye tetap `sending`                                                                                                                                       |
| Uji      | `tests/commerce-campaign-segment-audience.test.ts`, `tests/integration/commerce-campaign-segment-audience.integration.test.ts`, `tests/integration/commerce-campaign-segment-audience-routes.integration.test.ts` | Validasi dan kontrak statis; penyelesaian, persetujuan saat enqueue dan dispatch, pengecualian, versi dan as-of, kampanye lama tidak berubah, sakelar mati, lintas-tenant, dispatch yang dapat dilanjutkan; rute, izin, audit |

Aturan yang harus dijaga perubahan di sini: persetujuan dan pengecualian tetap bagian kueri halaman; jangan pernah memmaterialisasi daftar pelanggan kedua; halaman yang ditolak menunda, tidak pernah memfinalisasi; kampanye lama (tanpa segmen) memakai penyelesai lama tanpa disentuh.

## Atribusi komisi penjualan karyawan dan pembaliknya — TERIMPLEMENTASI, HIDUP lewat antrean intake (Issue #391, epik #280 — [ADR-0046](../../../../../docs/adr/0046-commission-attribution-adapter-reports-paid-counter-sales-to-the-hr-commission-ledger.id.md) D13)

Konsumer `commerce.order_paid_commission_attributor` **men-submit** setiap baris **penjualan kasir (POS) yang sudah dibayar** ke antrean intake `hr_commission` milik upstream lewat `CommissionIntakePort` yang netral (`_shared/ports/commission-intake-port.ts`, `commission_intake` 1.0.0, ADR-0147 upstream). Sebuah job, `hr-commission:intents:post` (sebagai `awcms_app`, tiap menit), memposting permintaan yang diantrekan sebagai akrual. Adaptor ini **mati secara bawaan** dan dapat dipakai ulang: tenant menyusun aturan di `hr_commission` dan menyebut kuncinya di `PUT /api/v1/commerce/commission/settings`; tidak ada skema milik konsumen mana pun di sini. Ia dorman sejak #451 (`sql/1053`) sampai intake tersedia; worker tetap tidak memegang hak pada tabel payroll mana pun.

**Urutan operator** (tenant melakukannya berurutan; daftar periksanya juga ada di [`api.id.md`](../../../../../docs/api.id.md)): (1) nyalakan modul `hr_commission`; (2) nyalakan intake komisi dan sebut aktor sistemnya, `PUT /api/v1/hr-commission/intake/settings` (`hr_commission.intake.configure`); (3) terbitkan aturan `hr_commission`; (4) tautkan setiap login kasir ke sebuah employment (`commerce.commission_staff_links.manage`); (5) baru kemudian `PUT /api/v1/commerce/commission/settings` dengan `enabled: true`. Menyalakan lebih awal aman tetapi berisik: pengiriman setiap penjualan yang dibayar gagal (lihat "Intake tidak tersedia") dan menunggu di daftar dead-letter.

- **Siapa yang memperoleh diturunkan, tidak pernah diberikan.** Hanya pesanan `pos` yang sudah lewat pembayaran (`payment_status = 'paid'`) dengan `pos_cashier_tenant_user_id` bercap-server yang punya **tautan staf hidup** (`/api/v1/commerce/commission/staff-links`: sebuah login dipetakan ke id employment `hr_workforce` yang buram, dipensiunkan tidak pernah dihapus, satu tautan hidup per login dan per employment) yang diatribusikan. Pesanan etalase, penjualan tanpa cap, dan login tanpa tautan tidak melaporkan apa pun. Fakta dibaca dari pesanan, tidak pernah dari payload event.
- **Per baris, tepat sekali.** Satu `submitAccrual` per baris: sumber `(settings.sourceType, id pesanan, id baris pesanan)` (tipe bawaan `commerce_order_line`), dasar = total baris dikurangi bagian proporsional `discount` + `loyalty_discount` (`allocateOrderDiscount` modul returns), mata uang `IDR`, tanggal = `paid_at` dalam `awcms_tenant_settings.timezone` tenant. Kunci unik intake (identitas + employment + digest permintaan) membuat putar ulang dan pengiriman balapan menjadi `duplicate` dan poster memposting satu akrual; idempotensi `runtime_effect_once` bawaan (handler tidak pernah memanggil guard). Identitas yang sama dengan permintaan berbeda (diskon pesanan berubah kemudian) adalah baris intake kedua yang ditolak poster sebagai `source_conflict`.
- **`queued` bukan `accrued`; penolakan bersifat asinkron (ADR-0046 D13.1).** Commerce mencatat apa yang di-submit pada tabelnya sendiri yang hanya-tambah `awcms_commerce_commission_submissions` (`sql/1063`; id dan dua kode, tanpa jumlah, tanpa orang), dalam transaksi YANG SAMA dengan insert intake, dan menulis satu baris audit `commerce.commission.submitted` (hanya hitungan). Setiap penolakan bisnis (`no_effective_rule`, `employment_not_eligible`, `source_conflict`, `period_closed`, `not_found`, `no_intake_origin`) tampil **hanya** di daftar pengecualian intake tenant (`GET /api/v1/hr-commission/intake/exceptions`, `hr_commission.intake.read`); commerce tidak pernah melihatnya dan tidak pernah membaca tabel komisi untuk mengetahuinya. Penolakan deterministik atas permintaan itu sendiri (`input_invalid`: employment yang tidak ada, kejadian lebih tua dari 730 hari) diaudit `commerce.commission.attribution_rejected` dan tidak dicoba ulang.
- **Intake tidak tersedia (ADR-0046 D13.2).** `disabled` (intake komisi mati untuk tenant) dan `full` (10.000 baris hidup) tidak menulis apa pun, dan konsumer **melempar** `CommissionIntakeUnavailableError` (`COMMISSION_INTAKE_DISABLED` / `COMMISSION_INTAKE_FULL`): pengiriman di-rollback, runtime mencobanya ulang dengan back-off (8 percobaan) lalu men-dead-letter-nya, tempat operator memutarnya ulang setelah intake menyala atau terkuras; putar ulang menghasilkan satu akrual. Penjualan beratribusi tidak pernah dibuang diam-diam dan tidak pernah dicoba ulang selamanya.
- **Batas.** Commerce tidak membaca tabel `awcms_hr_*` dan tidak mengimpor apa pun di bawah `hr-commission/` atau `hr-workforce/` kecuali `application/commission-attribution-port.ts`, satu-satunya sambungan komposisi yang menyebut `createCommissionIntakePort` yang konkret. Ia tidak lagi memakai adaptor `CommissionAccrualPort` sinkron, sehingga registri sensitive-read payroll tidak menyebut importer commerce. `hr_commission` adalah `capabilities.consumes` opsional (`commission_intake`), bukan dependensi siklus hidup; konsumer memeriksa status modul tenant. `tests/commerce-commission-boundary.test.ts` menegakkannya atas kode sumber dan migrasi.
- **Role worker.** `awcms_worker` memegang `INSERT` pada `awcms_hr_commission_intents` dan `SELECT (tenant_id, commission_intake_enabled)` tingkat kolom pada sakelar (`sql/316` upstream), `SELECT, INSERT` pada `awcms_commerce_commission_submissions` dan `..._attributed_sources`, `SELECT` pada pengaturan dan tautan staf, dan **tidak ada** hak pada tabel keluarga payroll mana pun (pencabutan `sql/1053` tetap; tidak ada hak yang diberikan kembali).
- **Pembalikan (separuh kedua, ADR-0046 D9, D13).** Dua konsumer lagi yang dideklarasikan di descriptor, keduanya `runtime_effect_once` bawaan, men-submit void lewat `CommissionIntakePort.submitVoid` dengan identitas sumber yang sama: `commerce.order_cancelled_commission_reverser` (`awcms.commerce.order.cancelled`, setiap baris pesanan yang di-submit) dan `commerce.refund_settled_commission_reverser` (`awcms.commerce.refund.settled`, baris retur yang di-submit dan kini **dikembalikan penuh**; retur dihitung hanya setelah `completed`). Mereka me-void **persis yang di-submit commerce** (catatan submission-nya sendiri: baris, employment, tipe sumber), tidak pernah menebak; penjualan tanpa submission dilewati (`no_submissions`) dan tidak mengantrekan apa pun. Putar ulang adalah `duplicate`. Poster kemudian me-void akrual: yang `pending` atau `approved` di-void, yang `payable` atau `paid` ditolak `period_closed` (seseorang memutuskan, tampil di daftar pengecualian), void yang tiba sebelum akrualnya diposting menunggu hingga 24 jam, dan yang melewati retensi 90 hari asalnya ditolak `no_intake_origin`.
  - **Refund sebagian tidak berbuat apa-apa untuk baris itu** sampai jumlah kuantitas yang dikembalikan mencapai kuantitas yang dipesan: buku besar me-void seluruh akrual dan akrual yang di-void tidak pernah dihidupkan lagi, sehingga opsi konservatif dipilih dan kasusnya dihitung dan ditandai (`commerce.commission.reversal_needs_attention`), tidak diam-diam (D9).
  - **Aktor (D13.3).** Void membutuhkan seorang manusia: pembatal membaca `actor_tenant_user_id` dari event yang dikirimkan kepadanya (orang yang membatalkan atau menyelesaikan refund). Upstream menyimpannya sebagai klaim dan mencap aktor sistem intake yang dikonfigurasi tenant pada void yang diposting. Pembatalan atau refund tanpa orang (aksi sistem) tidak dapat di-submit: tidak ada yang diantrekan dan satu peringatan `commerce.commission.reversal_needs_attention` (`actorRequired`, hanya hitungan) menjadi pekerjaan bagi seseorang, yang membatalkan akrual di `hr_commission`; tidak pernah dicoba ulang. Pembalikan membutuhkan `hr_commission` menyala (jika tidak, peringatan yang sama, `hrCommissionDisabled`) dan sebuah submission, bukan sakelar `enabled`: mematikan adaptor tidak membuat akrual yang sudah dibuat terlantar. Intake yang tidak tersedia menggagalkan pengiriman pembalikan sama seperti akrual.
  - Void baru menulis `commerce.commission.reversal_submitted` (info, hanya hitungan). Tidak ada baris audit yang membawa jumlah, dasar, tarif, referensi sumber, akrual, atau id employment.
- **Pengaturan dan kesiapan (D13.4).** `GET`/`PUT /api/v1/commerce/commission/settings` tidak lagi menjawab `409 COMMISSION_ADAPTER_DORMANT`. Keduanya mengembalikan `readiness`: `state` (`off`, `hr_commission_module_disabled`, `awaiting_first_submission`, `submitting`), `hrCommissionModuleEnabled`, dan `lastSubmittedAt`, dibangun dari registri modul dan catatan commerce sendiri. Commerce tidak dapat membaca sakelar intake, sehingga `awaiting_first_submission` dapat berarti "belum ada penjualan" atau "intake mati": periksa `GET /api/v1/hr-commission/intake/settings` dan daftar dead-letter. `COMMISSION_SOURCE_LOCKED` tidak berubah.
- **Berkas.** `domain/commission-attribution.ts` (keputusan murni, kelas hasil intake, tally, `CommissionIntakeUnavailableError`, `commissionReadinessState`), `domain/commission-lifecycle.ts`, `application/commission-attribution-directory.ts` (pengaturan, tautan, submission, aktor event, kesiapan), `application/commission-attribution.ts` (konsumer akrual), `application/commission-reversal.ts` (dua konsumer pembalik), `application/commission-attribution-port.ts` (sambungan), rute di bawah `src/pages/api/v1/commerce/commission/`, `sql/1063_awcms_commerce_commission_submissions.sql`.
- **Pengiriman tertunda (issue #449, ADR-0046 D11).** Penerima manfaat adalah employment yang tertaut **saat penjualan dibayar** (`findEmploymentLinkedAt(login, paid_at)`, interval `[created_at, retired_at)`), bukan saat konsumer berjalan; attributor tidak men-submit baris yang sudah **dikembalikan penuh** oleh retur `completed` (yang dikembalikan sebagian tetap di-submit dan dihitung sebagai `linesPartiallyReturned`); dan attributor serta kedua pembalik mengambil advisory lock per pesanan (`lockCommissionOrder`) sehingga urutan kedatangan apa pun berakhir sama.
- **Belum ada.** Tidak ada clawback akrual `payable` atau `paid` (seorang manusia, dari daftar pengecualian intake), tidak ada pembalikan proporsional baris yang dikembalikan sebagian, tidak ada layar admin (empat izin di buku besar `NOT_YET_SCREENED` yang hanya boleh menyusut), tidak ada penghitungan ulang "dibayar" dari buku besar pembayaran, tidak ada purge retensi catatan submission (tindak lanjut tercatat; jendela void adalah 90 hari di upstream).
- **Tes.** `tests/commerce-commission-attribution.test.ts` (murni, descriptor, migrasi 1030/1031/1052/1063), `tests/commerce-commission-boundary.test.ts`, dan terhadap basis data nyata `tests/integration/commerce-commission-attribution.integration.test.ts` (diantrekan-lalu-diposting, putar ulang, pengiriman balapan, mati secara bawaan, etalase/tanpa cap/tanpa tautan/dipensiunkan, diskon, zona waktu, penolakan asinkron di daftar pengecualian, intake tidak tersedia gagal dan diputar ulang sekali, batas nyata, isolasi tenant, RLS FORCE, hak role worker), `tests/integration/commerce-commission-reversal.integration.test.ts` (void batal dan refund, putar ulang, lewati tanpa submission, `period_closed` di daftar pengecualian, tanpa orang, intake tidak tersedia, retur sebagian, tautan dipensiunkan, adaptor dan `hr_commission` dimatikan, isolasi tenant, dispatcher nyata sebagai worker) dan `tests/integration/commerce-commission-settings-route.integration.test.ts` (rute, kesiapan, izin).

## Adapter booking-commerce, lapisan data dan konfigurasi - TERIMPLEMENTASI (Issue #378, epik #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Adapter menjual reservasi Booking sebagai pesanan commerce biasa. Issue #378 membawa **tabel, konfigurasi, dan dua rute admin yang menulisnya**; tidak ada di sini yang menahan slot atau memindahkan uang. Semuanya di balik fitur `booking` milik tenant (**bawaan MATI**), dideklarasikan di `domain/commerce-features.ts`.

- **Tabel** (`sql/1035`-`1038`, semua FORCE RLS, FK tenant komposit, primary key `id`, tanpa `DELETE` untuk `awcms_app`): `awcms_commerce_booking_offering_links`, `..._booking_reservation_links`, `..._product_deposit_policies`, `..._cancellation_policies` (+ `_windows`), dan `..._booking_refund_decisions`. Pelanggan sebuah reservasi **diturunkan melalui pesanan yang tertaut dan tidak disimpan di tabel adapter mana pun**; `application/booking-reservation-links.ts` adalah join-nya (`customer_id` adalah argumen, bukan input). Rujukan skema: [`skema-basis-data.id.md`](../../../../../docs/skema-basis-data.id.md); deviasi dari usulan: [`booking-commerce-adapter-data-model.id.md`](../../../../../docs/booking-commerce-adapter-data-model.id.md).
- **Rute** (lihat [`api.id.md`](../../../../../docs/api.id.md)): `commerce/booking/offering-links` (`GET`, `POST`), `.../{id}` (`GET`, `PATCH` = lepas) dan `commerce/products/{id}/deposit-policy` (`GET`, `PUT`), lewat `application/booking-offering-links.ts` dan `application/booking-deposit-policies.ts`. Penautan menolak offering yang terkonfirmasi tanpa pembayaran (G9), produk non-layanan, `quantityBasis` yang tidak cocok, dan tautan aktif kedua di salah satu sisi, serta membutuhkan pengguna akun layanan di bawah.
- **Pengguna akun layanan** (G3): `awcms_commerce_store_settings.booking_service_tenant_user_id`, ditulis lewat `PUT commerce/store-settings` (`bookingServiceTenantUserId`), dibaca `application/booking-adapter-settings.ts`. `BookingPort` mewajibkan `actorTenantUserId` pada setiap tulisan; checkout tamu, pembatalan pelanggan, dan konsumen tidak punya, sehingga tenant menamai satu. NULL atau tidak aktif berarti adapter menolak (`BOOKING_SERVICE_ACTOR_NOT_CONFIGURED`).
- **`allow_dp`** mengikuti kebijakan deposit selama `booking` aktif (D5): penulisan kebijakan mengaturnya, dan penulisan produk yang mengubahnya secara manual adalah `409 ALLOW_DP_MANAGED_BY_POLICY` (`assertAllowDpWritable` di `product-directory.ts`).
- **Pengkabelan modul**: `module.ts` menyebar empat berkas bagian dan issue adapter berikutnya mengedit **hanya itu**: `domain/booking-adapter-permissions.ts`, `domain/booking-adapter-lifecycle.ts`, `domain/booking-adapter-navigation.ts` (kosong), dan `booking-adapter-consumers.ts` (lima consumer Issue #380). Booking adalah **kapabilitas** yang dikonsumsi (`capabilities.consumes`, opsional), bukan entri `dependencies`; commerce hanya mengimpor tipe `BookingPort` dari `_shared/ports/` dan membaca satu tabel Booking, sekali (`booking-offering-links.ts`, tiga kolom sebuah offering - butuh port upstream U1).
- **Izin**: hanya lima kunci yang kini punya rute penegak (`commerce.booking_offering_links.{read,create,update}`, `commerce.booking_deposit_policies.{read,update}`); ``commerce.booking_reservation_links.{read,create}`bergabung di Issue #380;`tests/commerce-booking-adapter-contract.test.ts` mengunci delapan yang belum didaftarkan.
- **Tidak ada di sini**: hold-ke-pesanan, aturan deposit di cart/quote, konsumen, kuotasi pembatalan dan refund, reschedule, no-show, check-in dengan saldo, dan semua layar.

## Adapter booking-commerce, hold-to-order dan consumer - TERIMPLEMENTASI (Issue #380, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Issue #380 memungkinkan pembeli atau staf menahan slot atau menginap di Booking dan mendapat order commerce dalam satu panggilan idempoten, lalu menjaga keduanya selaras.

- **Rute** (lihat [`api.md`](../../../../../docs/api.md)): `POST commerce/storefront/booking/reservations` dan `POST commerce/booking/reservations` (hold + order + tautan dalam SATU transaksi), `GET commerce/booking/reservations/{id}`, `GET commerce/storefront/booking/reservations/{orderCode}` (milik pembeli sendiri: bearer atau telepon, satu `404` netral) dan `GET commerce/booking/reconciliation` (C-09). Izin `commerce.booking_reservation_links.{read,create}` (`sql/1041`); berkas bagian `domain/booking-adapter-permissions.ts` mendeklarasikannya.
- **Bacaan storefront (issue #386, tanpa migrasi, tanpa izin: anonim atau bearer, di balik fitur `booking`, `no-store`, dibatasi laju):** `GET commerce/storefront/booking/offerings`, `.../availability` (`BookingPort.availability` anonim; `application/booking-storefront-reads.ts` + `domain/booking-storefront-reads.ts` membatasi input, membuat isi daftar-izin, dan melipat setiap offering yang tak dijual menjadi satu `404`), `.../quote` (malam, total, dan uang muka dari `buildCartQuote` dengan `bookingSale`) dan `GET .../reservations` (daftar milik bearer, keyset). `application/booking-storefront-reads.ts` adalah berkas ketiga yang membaca tabel Booking (hanya id resource), dikunci oleh `tests/commerce-booking-adapter-contract.test.ts`. Setiap isi reservasi membawa `serverNow`. Lihat [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md).
- **Kode**: `application/booking-hold-to-order.ts` (panggilannya; id turunan, kunci klien ber-namespace, penolakan sebagai nilai), dua sambungan di `application/order-directory.ts` (`createBookingOrderFromCart`, `BookingOrderExtras`), penurunan deposit di `domain/booking-deposit-calc.ts` (dipanggil `domain/cart-quote.ts`), `application/booking-reservation-reads.ts` (satu-satunya pembacaan reservasi Booking, ditambah rekonsiliasi), `application/booking-attention.ts`, `application/booking-order-guards.ts`, dan sambungan port `src/lib/composition/booking-port.ts` (commerce tidak mengimpor apa pun dari `booking`; rute atau consumer memuat port tersusun secara malas).
- **Consumer** (`booking-adapter-consumers.ts`, handler di `application/booking-order-consumers.ts`, default `runtime_effect_once`): `commerce.booking_order_paid_confirmer`, `commerce.booking_expired_order_canceller`, `commerce.booking_cancelled_order_canceller`, `commerce.booking_order_cancelled_hold_releaser` dan `commerce.booking_late_payment_flagger`. Tidak satu pun membatalkan order yang memegang uang settled: ia menaikkan flag perhatian (`awcms.commerce.booking_reservation_link.attention_raised`).
- **Penjaga**: produk dengan tautan offering aktif dikutip `unavailable` di jalur biasa; order booking yang memegang uang ditolak oleh pembatalan admin generik, pembatalan pelanggan, dan pengembalian dengan `409 BOOKING_ORDER_USE_ADAPTER`.
- **Operasional**: consumer berjalan sebagai `awcms_worker`. Consumer mengonfirmasi dan membatalkan lewat `BookingPort` (`sql/388` hulu) dan membaca reservasi lewat `awcms_commerce_booking_reservation_facts` (`sql/1077`, isu #684), karena worker tidak boleh membaca tabel reservasi Booking. Kode yang dicapai consumer tidak boleh memanggil `BookingPort.get` atau menyebut `awcms_booking_reservations`; `tests/commerce-worker-privileges.test.ts` gagal untuk tabelnya, bukan untuk port-nya.
- **Tidak ada di sini**: pembacaan ketersediaan dan offering (U1 hulu), varian POS, pembatalan dan refund, reschedule, no-show, check-in, dan semua layar.

## Adapter booking-commerce, layar admin - TERIMPLEMENTASI (Issue #385, epic #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.md))

Spesifikasi: [alur UX pemesanan](../../../../../docs/booking-ux-flows.md) bagian 11.

- **Layar**: `src/pages/admin/commerce-booking-links.astro` (tautan penawaran: daftar, buat, lepas; rute `commerce/booking/offering-links`), `src/pages/admin/commerce-booking-deposits.astro` (kebijakan uang muka produk jasa; `PUT commerce/products/{id}/deposit-policy`), dan kolom akun layanan pemesanan pada `commerce-settings.astro` (`bookingServiceTenantUserId` lewat `PUT commerce/store-settings`, tampil hanya saat `booking` aktif).
- **Navigasi**: kedua entri ada di `domain/booking-adapter-navigation.ts`, dibatasi izin baca dan `requiredFeature: { moduleKey: "commerce", feature: "booking" }`.
- **Kode**: `lib/ui/commerce-booking-client.ts` (isi uang muka, pencarian teks penolakan), `listServiceProductDepositPoliciesPage` di `application/booking-deposit-policies.ts`. Layar mengirim kebijakan, bukan jumlah; lepas tautan memakai dialog konfirmasi bersama dan `Idempotency-Key`.
- **Tidak ada di sini** (dibangun oleh #381, di bawah): layar versi kebijakan pembatalan dan dialog penggantian pengembalian dana. Layar kasir / meja depan dibangun kemudian oleh #388 (tab Meja resepsionis pada `/admin/commerce-pos`, di bawah).

**Putaran penutup (issue ini; tanpa migrasi, rute, izin, atau event).** Kelima permukaan [bagian 11](../../../../../docs/booking-ux-flows.md) sudah dibangun (11.1 dan 11.2 di sini, 11.3 pada layar pengaturan, 11.4 dan 11.5 oleh #381 di bawah, 11.6 oleh #382); #385 menutup temuan pemeriksaan di peramban sungguhan dengan data nyata, ditambah dua tindak lanjut #448:

- **Daftar uang muka**: `listServiceProductDepositPoliciesPage` (keyset menurut `(name, id)`, 50 per halaman; codec kursor dan konstanta di `domain/booking-deposit-list.ts`), tautan "Halaman berikutnya" / "Halaman pertama" dan baris terlihat "Masih ada produk jasa berikutnya". `listServiceProductDepositPolicies` tanpa halaman tetap ada, dibatasi `SERVICE_PRODUCT_SELECTOR_LIMIT` (200), untuk pemilih lingkup kebijakan pembatalan, yang menyatakannya bila terpotong. Setiap baris menaut ke versi kebijakan pembatalan produk itu.
- **Fokus setelah muat ulang**: `showStatusAndFocus` dan `markFieldInvalid` (`lib/ui/commerce-booking-client.ts`): pemberitahuan tanpa-kebijakan-pembatalan dan baris sukses penggantian menerima fokus setelah muat ulang; kolom yang ditolak diberi `aria-invalid`, dijelaskan galatnya, dan difokuskan.
- **Tata letak**: filter tautan adalah kontrol `admin-segmented` bersama, radio jenis uang muka adalah baris `admin-checkbox`, kolom formulir adalah kelompok `admin-field`, dan `.booking-admin-table` (`styles/admin-screens.css`) menjaga caption dan sel selebar penuh tabel bertumpuk tetap terbaca pada 360px. Jendela yang ditambah atau dihapus pada editor draf menjaga fokus di dalam formulir.
- **"Detail reservasi"**: dialog penggantian ada di panel booking pada detail pesanan secara sengaja (`/admin/booking/reservations` milik Booking dan tidak dapat tahu jumlah dibayar); server menegakkan batasnya (`REFUND_EXCEEDS_PAID`).
- **Pengujian**: `tests/commerce-booking-deposit-list.test.ts`, `tests/commerce-booking-client.test.ts`, `tests/commerce-booking-admin-screens.test.ts` (menambah "setiap kelas yang dipakai layar booking punya aturan"), `tests/integration/commerce-booking-deposit-list.integration.test.ts` (120 produk, tiga halaman, nama kembar, isolasi tenant) dan `tests/e2e/admin-commerce-booking.e2e.ts` di peramban sungguhan (jalur keyboard, axe di kedua tema, 360px, batas dialog penggantian, sidebar di balik bendera fitur).

## Adapter booking-commerce, rekonsiliasi pasca-restore - TERIMPLEMENTASI (Issue #396, epic #280 butir 35 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Separuh adaptor dari drill restore: CLI operator hanya-baca, tanpa migrasi, route, izin, atau event.

- **Jalankan**: `bun run commerce:booking:reconcile [--tenant <uuid>] [--json] [--require-links] [--evidence-log <path>]` (`scripts/commerce-booking-reconcile.ts`), terhadap basis data hasil restore, sebagai peran owner atau `awcms_app` (bukan `awcms_worker`). Exit 0 hanya bila nol drift. Perintah untuk me-restore dengan `--keep`, menjalankannya, dan men-drop basis data scratch ada di [`deployment.md`](../../../../../docs/deployment.md) ("Restore drill adaptor booking").
- **Kode**: `domain/booking-restore-drill.ts` (bentuk laporan, vonis, baris bukti, argumen, teks; murni), `application/booking-restore-reconciliation.ts` (pemeriksaan struktur katalog, jumlah, pernyataan keputusan-refund-terhadap-kaki-refund, lintasan READ ONLY per tenant, titik ekstensi `BOOKING_RESTORE_EXTENSION_CHECKS` yang kosong) dan `reconcileBookingReferences` (pernyataan nol-atau-dua-referensi C-38) di `application/booking-reservation-reads.ts`, yang tetap satu-satunya berkas yang menyebut tabel Booking. Perbandingan C-09 adalah `reconcileBookingOrders` yang sudah ada, dengan temuan yang sudah membawa flag perhatian terbuka dilaporkan sebagai `acknowledged` dan tidak digagalkan.
- **Titik ekstensi**: isu pembatalan (#381) menulis keputusan refund pertama dan mendaftarkan pemeriksaan lanjutan apa pun di `BOOKING_RESTORE_EXTENSION_CHECKS`; tidak ada yang di sini menyebut tabel yang ia tambahkan.
- **Tes**: `tests/commerce-booking-restore-drill.test.ts` (vonis, baris bukti, argumen, bentuk hanya-baca, pemeriksaan struktur; tanpa basis data) dan `tests/integration/commerce-booking-restore-drill.integration.test.ts` (setiap jenis drift terhadap basis data nyata yang termigrasi, di bawah RLS).

## Adapter booking-commerce, kebijakan pembatalan, kuotasi refund dan override - TERIMPLEMENTASI (Issue #381, epik #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Di balik fitur `booking`. Migrasi `sql/1043` (skema) dan `sql/1044` (tujuh kunci izin). Spesifikasi: [alur UX booking](../../../../../docs/booking-ux-flows.id.md) bagian 11.4 dan 11.5; rute di [`api.md`](../../../../../docs/api.id.md).

- **Kebijakan**: `application/booking-cancellation-policies.ts` (daftar, `createPolicyDraft`, `approvePolicy`, `retirePolicy`, `resolvePolicyForLink`), rute `commerce/booking/cancellation-policies` (`GET`, `POST`) dan `.../{id}/approve|retire`. Draf tidak dapat diubah (tabel jendela hanya-sisip); setuju dan pensiun memerlukan step-up; penyusun dan penyetuju disimpan dan "penyusun bukan penyetuju" adalah aturan SoD tenant.
- **Kuotasi** (`domain/booking-cancellation.ts`, `computeCancellationQuote` di `application/booking-cancellation.ts`): jam penuh sebelum waktu mulai ASLI (`BookingPort.get` pada reservasi akar rantai reschedule), jendela dengan `min_hours_before_start` terbesar yang dipenuhi pemberitahuan, bagian pembulatan setengah ke atas dari yang dibayar dan belum dikembalikan; versi kebijakan diselesaikan pada saat tautan akar dibuat (tidak ada berarti refund 0). `per_night` menilai tiap malam menurut pemberitahuannya sendiri. `lateCancellation` Booking diabaikan (G6).
- **Batal** (`cancelBookingReservation`): idempoten (`bc1:<hash pihak>:<hash kunci>` ditambah `request_hash`), SATU transaksi: kunci advisory, kunci order, pembatalan Booking lewat port, keputusan append-only, `recordCancellationReturn` (`application/booking-cancellation-refund.ts`: return berjenis `cancellation`, leg direncanakan `pending` oleh `planRefundLegs` di bawah pengguna akun layanan), order yang belum dibayar dibatalkan (yang sudah dibayar TIDAK diubah), tautan `released`. Penyelesaian leg tetap pada rute `execute` dan `offline` retur. Event `awcms.commerce.booking_refund.decided`.
- **Override**: `authorizeRefundOverride` (`application/booking-refund-override.ts`) menjalankan `commerce.booking_refund_overrides.approve` dan `requireStepUp` serta mengembalikan `AuthorizedOverride` yang dituntut service; batasnya sebesar yang dibayar (`REFUND_EXCEEDS_PAID`), angka yang tidak berubah adalah `OVERRIDE_NOT_A_CHANGE`, satu event audit kritis mencatatnya. Tamu tidak pernah mengirim jumlah: body storefront bersifat ketat.
- **Layar**: `pages/admin/commerce-booking-policies.astro`, `components/CommerceBookingPanel.astro` pada detail order (dimuat oleh `application/booking-order-panel.ts`), `components/CommerceStepUpDialog.astro`, helper klien `lib/ui/commerce-booking-refund-client.ts` dan `lib/ui/commerce-stepup-client.ts`.
- **Izin**: `commerce.booking_reservation_links.cancel`, `commerce.booking_refund_decisions.{read,create}`, `commerce.booking_refund_overrides.approve`, `commerce.booking_cancellation_policies.{read,create,approve}`; hanya `commerce.booking_reservation_links.update` (reschedule, #382) yang masih tertunda.
- **Tidak ada di sini**: varian check-in dengan saldo belum dibayar (#383), penyelesaian otomatis leg (tamu tidak hadir dan jadwal ulang: Issue #382, di bawah).

## Web Push pelanggan - perangkat, persetujuan, sambungan outbox - TERIMPLEMENTASI (Issue #430, [ADR-0048](../../../../../docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.id.md))

Di balik fitur `customerPush` per tenant (bawaan MATI = `404` netral; aktivasi produksi dihalangi tambahan oleh ADR-0048 D8). Migrasi `sql/1056` sampai `sql/1059`, ditambah `sql/1071` (bahasa sebuah persetujuan, [ADR-0064](../../../../../docs/adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md)). Opsi C ADR: modul ini memiliki perangkat pelanggan, persetujuan, dan outbox tipis, dan mengimpor fungsi murni/domain `push_delivery` upstream (hash dan topeng endpoint, validator langganan, cincin kunci rahasia-auth) tanpa menulis tabel `awcms_push_*` mana pun. Sengaja tidak ada entri `push_delivery` di `dependencies` (tepi siklus hidup akan menghalangi pengaktifan commerce atau penonaktifan push); lihat catatan implementasi ADR.

- **Tabel**: `awcms_commerce_push_devices`, `awcms_commerce_push_preferences`, `awcms_commerce_push_messages`, `awcms_commerce_push_delivery_attempts`; deskriptor siklus hidup data dan data subjek ada di `domain/customer-push-lifecycle.ts`, izinnya di `domain/customer-push-permissions.ts`.
- **Aturan murni**: `domain/customer-push.ts` (tujuan, batas, aritmetika batas dan jendela laju, parser body yang ketat, daftar bahasa dan versi teks persetujuan saat ini untuk tiap bahasa), `domain/customer-push-endpoint.ts` (allowlist host layanan push dan penggantian operator), `domain/customer-push-secrets.ts` (enkripsi dengan AAD terikat baris dan tujuan), `domain/customer-push-user-agent.ts` (deskripsi kasar dari kosakata tertutup).
- **Aplikasi**: `application/customer-push-http.ts` (seluruh perilaku rute; berkas rute di `src/pages/api/v1/commerce/storefront/account/push/` hanya adaptor tipis), `customer-push-devices.ts` (satu-satunya berkas selain re-key yang menyebut kolom kredensial), `customer-push-preferences.ts`, `customer-push-outbox.ts` (sambungan untuk #432: `enqueueCustomerPushMessage`, `cancelPendingMessagesForDevices`), `customer-push-capability.ts`, `customer-push-audit.ts`, `customer-push-erasure.ts` (`eraseCustomerPushData`, `exportCustomerPushData`), `customer-push-maintenance.ts`, `customer-push-rekey.ts`, `customer-push-diagnostics.ts`.
- **Rute**: `GET|POST|DELETE .../storefront/account/push/subscriptions`, `DELETE .../subscriptions/{id}`, `GET|PUT .../push/preferences` (hanya bearer), dan `GET /api/v1/commerce/customer-push/diagnostics` (`commerce.customer_push.read`, hitungan agregat). Logout (`.../account/logout`) dan pemblokiran pelanggan oleh admin (`PATCH /api/v1/commerce/customers/{id}`) mencabut perangkat dalam transaksinya sendiri.
- **Job**: `commerce:customer-push:maintenance` (tiap 15 menit), `commerce:customer-push:dispatch` (tiap menit), dan `commerce:customer-push:rekey` (manual); pengaturan `COMMERCE_CUSTOMER_PUSH_EXTRA_ENDPOINT_HOSTS`.
- **Fan-out (Issue #432)**: `domain/customer-push-policy.ts` (murni: peta peristiwa-ke-tujuan tertutup, enam string katalog, pembangun payload, `evaluateSendEligibility`, batas sisi-kirim, klasifikasi hasil provider dan penyuntingan cuplikan), `application/customer-push-enqueue.ts` (konsumen `commerce.customer_push_enqueuer`, hanya basis data), `application/customer-push-dispatch.ts` (claim, transaksi pra-kirim, kirim di luar transaksi apa pun, finalisasi), `application/customer-push-facts.ts`, `infrastructure/customer-push-provider.ts` (provider Web Push upstream dengan TTL, `Urgency`, dan origin storefront per pesan; satu-satunya berkas di sini yang mengimpornya) dan job `commerce:customer-push:dispatch` (tiap menit). Peristiwa baru `awcms.commerce.conversation.store_replied`, ditambahkan oleh `postStoreReply`. `sql/1061`: `INSERT` dan `UPDATE` worker hanya-kolom pada outbox. Konsumen menulis tiap notifikasi dalam bahasa persetujuan (`consent_text_locale` pada baris preferensi tujuan itu), bukan locale bawaan tenant (ADR-0064 D9, issue #634).
- **Belum ada**: UI storefront dan service worker (#431); push pemasaran; tes penerimaan terhadap layanan push sungguhan. Halaman: [`cms.id.md`](../../../../../docs/cms.id.md), [`api.id.md`](../../../../../docs/api.id.md), [`kamus-data.id.md`](../../../../../docs/kamus-data.id.md), [`deployment.id.md`](../../../../../docs/deployment.id.md).

## Resource tautan offering booking - TERIMPLEMENTASI (Issue #437, epik #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Tautan offering dapat menyebut resource Booking yang dijualnya, sehingga tenant yang menjual beberapa tipe kamar dari resource terpisah dengan satu mode booking menampilkan tiap tipe hanya di bawah offering-nya sendiri.

- **Tabel** (`sql/1050`): `awcms_commerce_booking_offering_link_resources` (`offering_link_id`, `resource_id`, `sort_order`; FK komposit tenant ke tautan dan ke `awcms_booking_resources`; RLS FORCE; tanpa `UPDATE` atau `DELETE` bagi `awcms_app`; worker `SELECT, DELETE`). Tabel anak dan bukan kolom karena trigger penjaga tautan menjaga tautan tetap beku dan satu offering dapat menjual beberapa kamar (paling banyak sepuluh).
- **Tanpa baris = fallback #386 (M9).** Setiap tautan yang dibuat sebelum #437, dan setiap tautan yang dibuat tanpa `resourceIds`, tetap menawarkan resource aktif tenant dengan mode booking yang cocok. Tautan terikat hanya menjual resource hidupnya sendiri, menurut urutan admin; tautan terikat yang semua resource-nya nonaktif tidak didaftar dan tak pernah jatuh ke seluruh kumpulan.
- **Rute tautan**: `POST commerce/booking/offering-links` menerima `resourceIds` opsional; tiap id harus resource hidup milik tenant (`404 RESOURCE_NOT_FOUND`), aktif (`409 RESOURCE_NOT_ACTIVE`) dan bermode booking yang dibutuhkan granularitas offering (`409 RESOURCE_MODE_MISMATCH`). Isi yang dikembalikan create, get, list, dan unlink membawa `resourceIds`. `BookingPort` tidak punya pembacaan resource, sehingga pemeriksaannya adalah `SELECT` baca-saja atas `awcms_booking_resources` di `application/booking-offering-links.ts` (pembaca yang sudah dikunci).
- **Pembacaan dan hold** (`application/booking-storefront-reads.ts`, `application/booking-hold-to-order.ts`): pembacaan offering mendaftar resource terikat; ketersediaan untuk resource lain adalah `404` netral, dan hold menolaknya (`404 RESOURCE_NOT_FOUND`) sebelum penulisan apa pun, di rute storefront maupun staf. Id resource dari klien tidak pernah dipercaya.
- **Mengubah ikatan**: lepas lalu tautkan lagi (baris ditulis sekali; reservasi lampau tetap menunjuk tautan lama).
- **Izin, event, matriks akses**: tidak berubah (kunci `commerce.booking_offering_links.*` yang ada menjaga rute yang sama; event audit bertambah `resourceIds`).

## Adapter booking-commerce, jadwal ulang dan tamu tidak hadir - TERIMPLEMENTASI (Issue #382, epik #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Di balik fitur `booking`. Hanya migrasi `sql/1045`. Spesifikasi: [alur UX booking](../../../../../docs/booking-ux-flows.id.md) bagian 11.6; rute di [`api.md`](../../../../../docs/api.id.md).

- **Jadwal ulang** (`application/booking-reschedule.ts` `rescheduleBookingReservation`, `computeRescheduleQuote`; aturan murni di `domain/booking-reschedule.ts`): idempoten (`br1:<hash pihak>:<hash kunci>` ditambah `request_hash`), SATU transaksi dan satu savepoint: advisory lock, kunci pesanan (pembatalan dan jadwal ulang atas satu booking mengantre), lalu `BookingPort.reschedule`, pemeriksaan bahwa pengganti menyebut pesanan, tautan lama `superseded`, tautan baru pada pesanan dan baris yang SAMA, selisih, catatan append-only (`awcms_commerce_booking_reschedules`), baris audit, dan `awcms.commerce.booking_reservation.rescheduled`. Penolakan Booking atau pesanan tambahan yang tidak dapat dijual membatalkan savepoint dan dikembalikan sebagai nilai. Pesanan yang sudah dibayar, baris, dan alokasinya tidak pernah diedit. Selisih: lama sama = tidak ada; malam lebih banyak = PESANAN tambahan (`createBookingOrderFromCart`, kuotasi keranjang dan jalur pembayaran biasa, pembayaran penuh jatuh tempo, tanpa tautan; pesanan ini tidak mengambil stok produk, jadi pembatalan, kedaluwarsa, atau return-nya tidak mengembalikan stok, `orderTookNoStock`); malam lebih sedikit = leg refund pending (`recordCancellationReturn` dengan `quantity`, `planRefundLegs`) untuk nilai kumulatif malam yang dihapus (`nightsValueCents`) yang dinilai oleh versi kebijakan ASLI dari kedatangan ASLI (`readOriginalBooking`, dipakai bersama pembatalan; `firstNightOffset` untuk `per_night`), hanya pada pesanan lunas, tidak pernah di bawah satu malam.
- **Tamu tidak hadir** (`application/booking-no-show.ts` `recordBookingNoShow`, `computeNoShowPreview`; `domain/booking-no-show.ts`): staf, dengan dua kunci yang diperlukan pembatalan; `BookingPort.markNoShow` (penolakan `NO_SHOW_TOO_EARLY` mempertahankan kodenya dan tidak menulis apa pun), tautan `released`, keputusan (`trigger_kind` `no_show`) dengan `retained_amount` menurut aturan `no_show_retention` dari versi kebijakan yang berlaku saat booking dibuat; tanpa leg refund - CHECK dan trigger tabel menolaknya.
- **Consumer** (`application/booking-reschedule-consumers.ts`, dideklarasikan di `booking-adapter-consumers.ts`): `commerce.booking_rescheduled_link_reconciler` (jadwal ulang yang dilakukan di layar Booking sendiri dipulihkan menjadi dua referensi dan ditandai `rescheduled_externally`) dan `commerce.booking_no_show_decision_recorder` (mencatat tamu tidak hadir yang ditandai di layar Booking sebagai sistem). Keduanya tidak melakukan apa pun setelah tindakan yang sama dilakukan lewat adapter.
- **Rekonsiliasi** (`application/booking-reservation-reads.ts`): `booking_reference_missing`, `commerce_link_missing`, `reschedule_difference_unpaid`.
- **Rute**: `commerce/booking/reservations/{id}/reschedule` (`POST`), `.../reschedule-quote` (`GET`), `.../no-show` (`POST`). **Layar**: panel booking (`components/CommerceBookingPanel.astro`) mendapat dialog jadwal ulang dan kontrol tamu tidak hadir; helper klien `lib/ui/commerce-booking-reschedule-client.ts`.
- **Izin**: `commerce.booking_reservation_links.update` (kunci terakhir matriks akses; `BOOKING_ADAPTER_PENDING_PERMISSIONS` kini kosong). Tamu tidak hadir memakai dua kunci pembatalan.
- **Tidak ada di sini**: permintaan jadwal ulang oleh pelanggan (D18), check-in POS (#383), refund otomatis pesanan tambahan yang SUDAH DIBAYAR saat booking dibatalkan (yang belum dibayar dibatalkan bersamanya).

## Adapter booking-commerce, kasir POS - TERIMPLEMENTASI (Issue #383, epik #280 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Di balik fitur `booking` dan `pos` (dan `register` untuk tiga penulisan). Hanya migrasi `sql/1046` (tanpa tabel). Spesifikasi: [alur UX booking](../../../../../docs/booking-ux-flows.id.md) bagian 5; rute di [`api.md`](../../../../../docs/api.id.md). Di sini hanya server dan API POS; layar meja depan adalah Issue #388, di bawah.

- **Pencarian** (`application/booking-pos.ts` `lookupBookingForPos`; satu pernyataannya adalah `findReservationLinkForPosLookup` di `application/booking-reservation-reads.ts`): kode reservasi persis DAN telepon atau e-mail pelanggan, `POST commerce/pos/booking/lookup`, divalidasi `domain/booking-pos.ts` (`validatePosLookupRequest`: tanpa kunci lain). Kode tak dikenal, pelanggan yang salah, dan kode tenant lain adalah satu `null` dan satu `404` netral (`posLookupMissResponse`). Laju per pelaku (30/menit) dan anggaran luput (10 per 15 menit, tebakan benar mengembalikan unitnya) memakai `checkSharedRateLimit`; setiap pencarian diaudit (`commerce.booking_pos.lookup`: hasil, kode seperti diketik, JENIS pengenal dan digest berkunci, tidak pernah pengenalnya). Kartu menyamarkan kontak dan memuat saldo dari buku besar, baris pesanan yang dihargai produk, kebijakan, dan petunjuk `actions` (`posCardActions`). Setiap respons kasir melewati `noStore`.
- **Check-in dan check-out** (`changeStay`, `checkInAtPos`, `checkOutAtPos`): gerbang register (`gateSaleToRegisterSession`: sesi TERBUKA yang kasir saat ini-nya adalah pelaku, dikunci `FOR SHARE`), `Idempotency-Key` terikat pelaku (`commerce.booking_pos.check_in|check_out`, dengan kunci advisory), kunci baris PESANAN (agar sisa pembayaran dan check-in terurut), lalu `BookingPort.checkIn|checkOut` dengan kunci yang diturunkan dari tautan. D19: dengan `checkin_requires_settlement` (bawaan `true`) sisa terutang adalah penolakan `BALANCE_NOT_SETTLED`, tidak ada yang ditulis; `false` mengizinkannya dan baris audit mencatat `balanceWaived`. `CHECK_IN_TOO_EARLY` adalah `409`.
- **Sisa pembayaran** (`collectBalanceAtPos`): saldo dibaca dari buku besar di bawah kunci pesanan; `planTenders` merencanakan tender eksplisit (`allowDue`: pembayaran sebagian berfungsi), akun nilai tersimpan diselesaikan dan dikunci, dan `recordPaymentAllocation` menulis leg dalam SATU savepoint dengan sumber `pos`, `registerSessionId` diisi sesi kasir (parameter opsional baru) agar tutup kas menghitungnya. Tanpa mekanisme uang baru. Reservasi tertahan dapat dilunasi, tahanan yang habis tidak (`hold_expired`).
- **Pengaturan**: `application/booking-adapter-settings.ts` `fetchCheckInRequiresSettlement` / `saveCheckInRequiresSettlement`; `GET`/`PUT commerce/store-settings` membawa `checkinRequiresSettlement`; layar pengaturan commerce punya kotak centangnya; `resetStoreSettings` mengembalikannya ke `true`. Mengubah dari `true` ke `false` memerlukan step-up segar (`requireStepUp` di handler `PUT`, sebelum penulisan apa pun; layar mengulang lewat `CommerceStepUpDialog`) dan setiap perubahan diaudit oleh `auditCheckInPolicyChange` sebagai `commerce.booking_pos.check_in_policy_changed` (`from`, `to`; `warning` saat dimatikan), dengan nilai lama dibaca di bawah kunci baris pengaturan (`lockCheckInRequiresSettlement`).
- **Izin** (`domain/booking-adapter-permissions.ts`, di-seed `sql/1046`): `commerce.booking_check_ins.create`, `commerce.booking_check_outs.create`, `commerce.booking_balance_payments.create`; pencarian memakai `commerce.booking_reservation_links.read`. Terpisah dengan sengaja (C-35); tidak ada yang berupa `commerce.pos.create` atau `commerce.payments.create`.
- **Pengerasan dari audit keamanan PR #443**: guard buku besar `sql/1046` hanya menerima stempel sisa pembayaran booking dari kasir milik sesi `open` yang disebut (pengguna tenant); digest `source_key` leg sisa pembayaran mencakup Idempotency-Key, pelaku, dan sesi register (dua kasir tidak pernah berbagi leg); pencarian yang dibatasi diaudit sekali per jendela; penulisan di kasir yang ditolak sebagai `NOT_SESSION_CASHIER` diaudit pada `warning` (`commerce.booking_pos.not_session_cashier`) dan barisnya ter-commit; anggaran pencarian yang meleset bersifat per proses atau jendela tetap Redis dan gagal terbuka bila Redis tidak terjangkau (penghitung berbasis basis data adalah tindak lanjut).
- **Tes**: `tests/commerce-booking-pos-domain.test.ts`, `tests/commerce-booking-pos-hardening.test.ts`, `tests/integration/commerce-booking-pos.integration.test.ts` (C-34, C-35, C-36, kedua varian D19, perbaikan audit).
- **Tidak ada di sini**: daftar kedatangan hari itu (C-34 melarang mengenumerasi tamu di kasir), penjualan layanan walk-in tanpa reservasi, penukaran poin dan deposit jaminan yang dapat dikembalikan di kasir, kontak tak tersamar.

### Layar meja depan (Issue #388)

Tab **Meja resepsionis** pada `/admin/commerce-pos` (`?tab=front-desk`) menjalankan keempat rute di atas: `CommerceFrontDesk.astro` (markup dan setiap kalimat, sebagai atribut `data-*`), `lib/ui/front-desk-client.ts` (aturan murni: badan pencarian, state aksi kartu dan alasan terlihat untuk setiap kontrol yang tidak tersedia, pratinjau rencana tender dalam sen bilangan bulat, badan permintaan) dan `lib/ui/front-desk-island.ts` (lapisan DOM, `import()` dinamis yang dimuat hanya pada tab itu). Halaman POS menambahkan `commerce.booking_reservation_links.read` ke entri any-of-nya dan menanyakan ketiga kunci kasir dengan `can(...)` pada tab itu saja (hanya UX; setiap rute memutuskan sendiri), dan ketiga kunci keluar dari `NOT_YET_SCREENED`. Tidak ada kode server, rute, atau migrasi yang berubah.

- **Kebijakan check-in dibaca, tidak pernah di-override (risiko sisa R3).** `policy.checkInRequiresSettlement` dan `actions.checkInBlockedReason` milik kartu yang menentukan; check-in yang terblokir `aria-disabled` dengan alasannya sebagai teks terlihat. Pengaturannya diubah di layar pengaturan commerce (step-up saat dimatikan). Pemilik mengonfirmasi bawaan (blokir) pada 11 November 2026 (risiko sisa R3 #443 ditutup); tenant boleh mengubah pengaturannya.
- **Hanya memori.** Tidak ada penyimpanan peramban yang ditulis; kolom kontak dikosongkan begitu kartu tampil.
- **Pengujian**: `tests/front-desk-client.test.ts`, `tests/commerce-front-desk-contract.test.ts`, dan `tests/e2e/admin-commerce-front-desk.e2e.ts` (gelombang WRITE, berjalan di host tepercaya).

## Pendapatan booking, pipeline penahanan, dan jangkar booking untuk retensi - TERIMPLEMENTASI (Issue #389, epik #280 butir 10 dan 18, separuh commerce - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md))

Di balik fitur `booking` (jangkar retensi juga membutuhkan `retention`). Hanya migrasi `sql/1047` (1048 tidak terpakai). Spesifikasi: [halaman metrik](../../../../../docs/aw-business-platform-metrics.id.md) bagian 3, 3.8, 6.6, dan 8.2; rute di [`api.md`](../../../../../docs/api.id.md). Okupansi, lead time, dan utilisasi milik Booking ada di hulu (`awcms#944`) dan tidak dibangun ulang di sini.

- **`commerce.booking_revenue`** (descriptor `reporting` yang didaftarkan dari `application/booking-report-projections.ts`, di-spread ke `module.ts`; sink dan hook di `application/booking-revenue-projection.ts`; aturan murni di `domain/booking-revenue.ts`; pemuat fakta di `application/booking-report-facts.ts`). Satu baris per pesanan berbayar bersumber booking (pesanan dengan tautan reservasi, atau pesanan tambahan dari menginap yang diperpanjang) di `awcms_commerce_report_booking_orders`, DIHITUNG ULANG dari pesanan, buku besar pembayaran, dan keputusan refund adapter setiap kali salah satunya berubah - empat aliran: `order_events`, view `awcms_commerce_report_src_booking_legs` (leg yang sudah settle dari kedua jenis beserta pesanannya), keputusan refund, catatan jadwal ulang. Bruto diakui sekali pada hari Asia/Jakarta transisi berbayar pertama; Refund dihitung saat DIPUTUSKAN (isu #478: catatan retur pesanan, lihat di bawah): "dikembalikan" (leg reversal buku besar yang berhasil), "terutang" (diputuskan, belum dibayarkan) dan, untuk pesanan tertutup (ada keputusan pembatalan atau tamu tidak hadir, atau pesanan dibatalkan), saldo belum dibayar ("tidak tertagih, tidak ada uang berpindah"), semuanya pada hari ASLI; saldo belum dibayar pesanan terbuka adalah `outstanding`, ditampilkan di samping air terjun. Log restatement adalah `awcms_commerce_report_booking_restated`. Hari = jumlah barisnya; rebuild sama dengan tabel hidup byte demi byte; rekonsiliasi membandingkan total kendali (pesanan, menginap, tamu tidak hadir, bruto, diskon, dikembalikan, tidak tertagih, outstanding, settled, refund terutang, neto, pendamping, surplus, dalam sen) yang dihitung ulang lewat pemuat yang sama.
- **Pipeline penahanan** (`application/booking-pipeline.ts`) TIDAK diproyeksikan: query hidup, baca-saja, bercakupan tenant (tautan aktif pada pesanan yang masih `pending_payment` dan `expires_at`-nya belum lewat) yang mengembalikan unit tertahan (malam atau slot), nilainya, usia penahanan tertua, dan kedaluwarsa berikutnya.
- **Jangkar booking untuk `commerce.customer_retention`** (`domain/retention.ts` `retentionEventOf`; fakta dilampirkan di `application/retention-projection.ts`): pesanan berbayar yang membawa tautan reservasi adalah SATU event booking (instan = transisi berbayar pertama); pesanan tambahan dan pengganti jadwal ulang adalah menginap yang sama; menginap yang dibatalkan bukan event; tamu tidak hadir tetap event. Dua aliran lagi (keputusan refund dan catatan jadwal ulang) memicu hitung ulang yang sama, baris mendapat `first_event_kind` dan `qualifying_booking_count`, kohort melaporkan `bookingAnchored`, dan descriptor menjadi versi 2 (tenant yang sudah menjual booking menjalankan satu rebuild).
- **Rute**: `GET /api/v1/reports/commerce/booking-revenue` (`?from&to`) dan `GET .../booking-pipeline`, keduanya pada `reporting.dashboard.read` (tanpa izin baru; D13 tetap), `enabled: false` selama `booking` mati. **Layar**: panel di `/admin/commerce-reports` (`components/CommerceBookingRevenueReport.astro`) dan kolom "Diawali dengan pemesanan" pada tabel retensi; tanpa skrip klien. Ekspor proyeksi generik menulis agregat per hari.
- **Tes**: `tests/commerce-booking-revenue-domain.test.ts` (contoh metrik 3.7 dan 8.3, identitas kendali, restatement, event retensi dan kohort 6.3 dengan booking), `tests/integration/commerce-booking-revenue.integration.test.ts` (alur adapter nyata, rebuild sama dengan hidup, rekonsiliasi, event terlambat, toggle, ekspor, RLS) dan `…/commerce-booking-revenue-routes.integration.test.ts`.
- **Tidak ada di sini**: ADR dan RevPAN sebagai angka tersimpan (membutuhkan malam Booking; hitung saat baca), irisan kanal dan segmen (8.5), jendela restatement yang dapat dikonfigurasi. CSV air terjun dan tampilan kas menurut hari refund yang dulu disebut daftar ini dibangun oleh isu #478, di bawah.

## Pendapatan booking sesuai keputusan #450 - TERIMPLEMENTASI (Issue #478 - [ADR-0045](../../../../../docs/adr/0045-booking-commerce-adapter.id.md) "Keputusan pemilik atas irisan pendapatan booking")

Hanya migrasi `sql/1055` (aditif, tanpa migrasi turun); tidak ada tabel, peran, grant, izin, atau event baru. Spesifikasi: [halaman metrik](../../../../../docs/aw-business-platform-metrics.id.md) bagian 3.9 dan 3.10. Ini menggantikan "pembacaan kas" #389: refund dihitung saat DIPUTUSKAN, bukan saat uangnya berpindah, dan pembacaan kas pindah ke tampilannya sendiri yang berlabel.

- **Refund atas dasar keputusan (D1).** Pemuat fakta (`application/booking-report-facts.ts`) menambah catatan retur pesanan (`awcms_commerce_returns`: retur barang, penukaran, pembatalan booking, pemendekan reschedule). Dikembalikan = leg reversal buku besar yang berhasil; **refund terutang** = diputuskan dikurangi dikembalikan, dibatasi pada yang sudah dibayar (reversal tanpa catatan tetap dihitung sebagai dikembalikan); tidak tertagih tidak berubah. Leg yang settle memindahkan sen dari terutang ke dikembalikan dan tidak pernah menggeser neto, dan bukan restatement. `refund_payable` adalah kolom pendamping baru.
- **Alokasi sadar pajak (D3)**, `domain/booking-refund-allocation.ts` (murni, sen bulat, sisa-terbesar milik `allocateOrderDiscount`): komponen pesanan adalah barang (subtotal dikurangi diskon), ongkir, asuransi, pajak. Pemisahan eksak pada retur barang atau penukaran menang; angka gabungan pembatalan dan saldo tidak tertagih disebar ke yang masih belum direfund; bagian yang dikembalikan diambil pro rata dari pemisahan yang diputuskan. Hanya bagian barang yang masuk langkah Refund (`goods_paid_back`, `goods_payable`, `goods_uncollected`); bagian lain mengurangi `shipping_refunded`, `insurance_refunded`, `tax_refunded`. Refund penuh pesanan berpajak menghasilkan neto 0 dan pajak 0.
- **Identitas**: `neto + ongkir + asuransi + pajak (masing-masing setelah bagian yang direfund) = settled - refund terutang + outstanding - surplus` (`bookingRevenueIdentityHolds`, dan `bookingControlTotalsIdentityHolds` pada total kendali rekonsiliasi, yang bertambah refund terutang, neto, pendamping, dan surplus).
- **Tampilan kas** (`application/booking-cash-view.ts`, `GET .../booking-revenue-cash`): pembacaan terkelompok langsung atas leg reversal berhasil dari pesanan bersumber booking menurut hari settle-nya, `basis: "cash"`, tabel sendiri di layar. **CSV** (`domain/booking-revenue-csv.ts`, `GET .../booking-revenue.csv`): air terjun per hari bayar dengan kolom layar, dinetralkan dari formula, diaudit sebagai `booking_revenue_report.export`. Tampilan kas pada `reporting.dashboard.read`; CSV pada `commerce.report_booking_revenue.export` tersendiri (migrasi `sql/1062`, tidak tersirat dari `reporting.dashboard.read`; layar menyembunyikan tautan tanpanya). Keduanya `enabled: false` / hanya baris judul selama `booking` mati.
- **Descriptor versi 2** (sebelumnya 1; teks isu menyebut "v2 ke v3"). Satu rebuild per tenant yang pernah menjual booking: `POST /api/v1/reports/projections/commerce.booking_revenue/rebuild`. Migrasi mengisi bagian barang baris yang ada dari kolom uangnya sehingga tenant yang belum rebuild terbaca seperti sebelumnya. Jalankan rebuild itu segera setelah migrasi: sebelumnya, event hidup yang terlambat pada pesanan lama yang kena pajak sekaligus direfund dapat menyalakan bendera `restated` palsu (bagian barang hasil seed vs turunan sadar-pajak jalur hidup); rebuild menghapusnya.
- **Tes**: `tests/commerce-booking-refund-allocation.test.ts` (penuh, sebagian, berpajak, ongkir dan asuransi, sisa pembulatan, skala mata uang lain, pemisahan eksak, batas, surplus, idempoten), bagian D1/D3 `tests/commerce-booking-revenue-domain.test.ts`, `tests/commerce-booking-revenue-csv.test.ts`, dan tes `#478` pada dua berkas integrasi (alur adapter nyata sampai ke sen, rebuild sama dengan hidup, rekonsiliasi, tampilan kas, rute CSV dan kas: izin, `enabled: false`, audit).

## Hak subjek data pembeli - TERIMPLEMENTASI (Issue #529 - [ADR-0055](../../../../../docs/adr/0055-commerce-customers-have-a-commerce-owned-subject-rights-flow-keyed-by-customer-id.id.md))

Engine subject-data upstream tidak bisa mengikat pelanggan commerce (ADR-0016 D1), sehingga `commerce` memiliki alur ekspor dan penghapusan berkunci id pelanggan. Migrasi `sql/1066` (tabel bukti permintaan), `sql/1067` (`erased_at` pada pelanggan dan akun, serta tujuan OTP `subject_export` dan `subject_erasure`), `sql/1068` (empat izin `commerce.customer_subject_requests.*`).

- **Registri**: `domain/customer-subject-data.ts` mengklasifikasikan setiap tabel `awcms_commerce_*` (hapus, anonimkan, pertahankan dengan dasar hukum tercatat, cocok-lewat-kontak, atau bukan tentang pelanggan, masing-masing dengan alasan); `tests/commerce-customer-subject-data.test.ts` mem-parse `sql/` sehingga tabel baru tidak bisa terlewat. `domain/customer-subject-lifecycle.ts` menambah deskriptor tabel permintaan dan `withCommerceSubjectFlow`, yang menambahkan kalimat alur pada rasional setiap deskriptor berkunci pelanggan. `domain/customer-subject-policy.ts` memuat kode penolakan, sentinel, dan bentuk permintaan.
- **Aplikasi**: `customer-subject-export.ts` (bundel berversi dibaca sebagai `to_jsonb(row) - redactedColumns`, dibatasi per bagian, tidak pernah disimpan), `customer-subject-erasure.ts` (aturan penolakan, kunci baris pelanggan, penghapusan dan anonimisasi, ringkasan yang dipertahankan; memanggil `eraseCustomerPushData`), `customer-subject-otp.ts` (kode baru, memakai ulang mesin OTP masuk dengan tujuannya sendiri), `customer-subject-requests.ts` (baris bukti dan keputusan pengklaim), `customer-subject-flow.ts` (lima titik masuk), `customer-subject-http.ts`.
- **Rute**: storefront `account/privacy/{otp,export,erasure}` (bearer, dideklarasikan di `CUSTOMER_BEARER_BODY_ENDPOINTS`); admin `customers/{id}/subject-export`, `customers/{id}/subject-erasure`, `customer-subject-requests` dan `customer-subject-requests/{id}/decide` (izin, step-up, dan maker/checker untuk penghapusan). Layarnya adalah kolom privasi dan panel permintaan di layar pelanggan, serta `/akun/privasi` di storefront.
- **Belum diselesaikan di sini**: konfirmasi penasihat hukum atas dasar hukum retensi dan konfirmasi pemilik atas aturan penolakan; jenis subjek berbasis deskriptor di upstream (teks di lampiran A ADR); baris pesan WhatsApp yang hanya cocok lewat nilai telepon.

## Tautan lead CRM - TERIMPLEMENTASI (Issue #463 - [ADR-0056](../../../../../docs/adr/0056-crm-lead-link-confirms-a-prospect-as-a-commerce-customer-only-from-verified-commerce-facts.id.md))

`commerce` adalah otoritas pelanggan bagi `crm_leads` upstream dan hanya menjangkaunya lewat `CrmLeadPort`. Orang yang memegang `commerce.crm_lead_links.create` **dan** `crm_leads.conversions.approve` mengonfirmasi lead sebagai pelanggan; server memverifikasi buktinya (registrasi terverifikasi OTP, atau pesanan terbayar milik pelanggan itu) dan tidak ada yang dicocokkan berdasarkan telepon, e-mail, atau handle.

- **Domain**: `domain/crm-lead-link.ts` (referensi buram, aturan bukti, mesin status, validator permintaan) dan `domain/crm-lead-link-lifecycle.ts` (deskriptor retensi dan subject-data).
- **Aplikasi**: `application/crm-lead-link-directory.ts` (tautkan, daftar, balik, dan dua fungsi penanda) dan `application/crm-lead-link-http.ts` (otorisasi kedua dan pemetaan respons). Port disuntikkan oleh composition root `src/lib/composition/crm-lead-port.ts`, yang hanya diimpor dua rute (`tests/commerce-crm-lead-boundary.test.ts`).
- **Rute**: `crm-lead-links` (`GET`, `POST`) dan `crm-lead-links/{id}/reverse`. Migrasi `sql/1069` (tabel: id lead buram, RLS FORCE, trigger penjaga, tanpa hapus, grant worker sempit) dan `sql/1070` (izin).
- **Konsumer**: `commerce.order_cancelled_crm_lead_link_flagger`, `commerce.refund_settled_crm_lead_link_flagger` dan `commerce.payment_reversed_crm_lead_link_flagger` menandai tautan `reversal_pending`; keduanya berjalan sebagai worker, yang tidak memegang apa pun atas tabel `crm_leads`, sehingga orang yang menerapkan pembalikannya.
- **Event**: `awcms.commerce.customer.registered` (dari `tryCreateAccountForCustomer`) dan `awcms.commerce.customer.converted`.
- **Belum ada**: rekonsiliator terjadwal untuk pembalikan tertunda, layar admin (ketiga kunci ada di `NOT_YET_SCREENED`), kondisi segmen atau kampanye atas tautan. Suite berbasis DB `commerce-crm-lead-link.integration.test.ts` tidak dijalankan di tempat penulisannya.
