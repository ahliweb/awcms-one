🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](research-commerce-bounded-contexts.md)

<!-- i18n-source-hash: sha256:8d360d1d14c815cf19d8734e26603722e1dac9a3745db8864e37f9e16444b5f3 -->

# Bounded context commerce dan kecocokan arsitektur upstream — riset

**Versi:** v0.3.0 | **Diperbarui:** 2026-12-02 | **Status:** riset selesai; satu-satunya usulannya berstatus USULAN. Tidak ada isi di bawah yang merupakan aturan, keputusan, hasil gerbang, atau izin untuk mengimplementasikan.
**Document changeset:** Audit kode, SQL, dan nama berkas sudah dilakukan dan dimasukkan: matriks bukti diukur pada pin baru, satu daftar konteks yang konsisten, satu usulan celah, pemetaan acceptance criteria.
**Pelacakan:** issue [#601](https://github.com/ahliweb/awcms-one/issues/601). Dokumen ini tidak mengubah ADR yang sudah diterima.

## Bukti dan cakupan

Di-pin ulang untuk v0.3.0 (2026-12-02). Setiap hitungan dalam dokumen ini diukur pada branch default di commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` (`73da2a40e`). Subtree `apps/cms` yang tertanam berada di commit upstream `ahliweb/awcms` `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0), yang masuk ke repo ini lewat merge commit `1b46d2a57` (PR #610). Pin pengambilalihan v0.2.0 (`b95d76d54cbb482587ffb2b7ef6e409c48771838`) digantikan. Pin ini menggambarkan keadaan itu dan menjadi basi saat berkasnya berubah.

| Sumber | Pin pada v0.3.0 |
| --- | --- |
| branch default | commit `73da2a40eb60a36a2a7c956f3267ff94e883a002` |
| subtree `apps/cms` | commit upstream `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0) |
| [`AGENTS.md`](../AGENTS.id.md) | blob `e74915e2d65554eb9d3f3ba3e57f2af12f207f26` |
| [`status.md`](status.id.md) | blob `925b72ac935ff139ea3aee2d330339d015d49d41` |

Isi sumber dan apa yang diperiksa:

- [ADR-0008](adr/0008-one-commerce-module-carries-the-whole-store-not-three.id.md) (Accepted, 16 September 2026) menempatkan seluruh toko pada increment-nya di bawah satu kunci modul `commerce`. ADR itu **tidak** menggambarkan tata letak modul saat ini: `apps/cms` yang tertanam kini mendaftarkan modul lain, di antaranya `inventory`, `booking`, `procurement`, `tax`, `reporting`, `crm-leads`, dan `domain-event-runtime` (direktori modul ada di branch default yang di-pin; kontraknya tidak diaudit di sini). Peta konteks apa pun harus berangkat dari tata letak itu, bukan dari ADR-0008 saja.
- [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.id.md) (Accepted): repo ini hanya template, dan aplikasi turunan memiliki sendiri backend, basis data, migrasi, rahasia, deployment, dan rilisnya.
- [ADR-0018](adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.id.md) (Accepted) mendefinisikan tiga profil build `toko`, `berita`, dan `landing` yang dipilih lewat `SITE_PROFILE`, serta `template:init` yang idempoten.
- [ADR-0058](adr/0058-contract-parity-fixtures-with-schema-check-consumer-slice-at-the-root-and-generic-gaps-go-upstream.id.md) (Accepted, 20 November 2026) sudah mengarahkan celah generik ke upstream; dokumen ini mengikuti arah yang sama.
- [ADR-0001](adr/0001-git-subtree-with-full-history-for-apps-cms.id.md) (Accepted): `apps/cms` ditanam dengan `git subtree` berikut riwayat penuh; menurut [`AGENTS.md`](../AGENTS.id.md) PR sinkronisasi di-merge dengan merge commit.
- Topologi: `apps/cms` (subtree upstream), `apps/storefront` (Astro statis), dan `packages/kontrak` (DTO bertipe).
- Issue [#280](https://github.com/ahliweb/awcms-one/issues/280) dan [#281](https://github.com/ahliweb/awcms-one/issues/281) adalah epik yang sudah ditutup (AW Business Platform; adaptasi kesenjangan kapabilitas OSPOS). Pekerjaan kapabilitasnya tidak diulang di sini.
- Kontrol arsitektur generik berada di repo upstream `ahliweb/awcms`, yang memiliki issue riset terbuka [#1543](https://github.com/ahliweb/awcms/issues/1543) (graf dependensi modul yang dideklarasikan versus aktual), [#1544](https://github.com/ahliweb/awcms/issues/1544) (kepemilikan data modul dan integritas referensial yang aman bagi tenant), dan [#1545](https://github.com/ahliweb/awcms/issues/1545) (jaminan batas transaksi dan event). Repo ini tidak menduplikasinya.
- Tidak ada backend, data, atau runtime khusus konsumen yang ditaruh di template: setiap konsumen memiliki basis data, deployment, migrasi, rahasia, UAT, dan rilisnya sendiri (ADR-0024).

Audit kode, SQL, dan nama berkas **sudah dilakukan** pada pin di atas, dan hasilnya ada di bagian berikut. Yang diaudit: direktori lapisan modul `commerce`, adapter HTTP dan berkas route-nya, migrasinya beserta tabel yang dibuatnya, port yang dipakainya, paket kontrak bertipe, dan gerbang yang menegakkan tiap sambungan. Yang **tidak** diaudit, dan tetap `unknown`: agregat dan invarian per konteks, batas transaksi, berkas mana menulis tabel mana, dan perilaku runtime (tidak ada uji, build, migrasi, atau leg CI yang dijalankan untuk dokumen ini). Template mempertahankan tiga pilihan `SITE_PROFILE` dan gerbang `local-ci`-nya. Dokumen ini tidak mengusulkan pemecahan modul runtime maupun perubahan SSR.

## Matriks bukti (diukur pada `73da2a40e`)

Matriks ini mula-mula ditulis sebagai komentar pada issue #601 (1 Desember 2026). Setiap angka dihitung ulang untuk v0.3.0 dengan perintah sistem berkas pada pohon yang di-pin; kesembilan hitungan sama dengan komentar. Satu pernyataan komentar tidak lolos pemeriksaan ulang dan dikoreksi pada "Sambungan yang ada" di bawah.

| Apa | Jumlah | Cara menghitung |
| --- | --- | --- |
| berkas TypeScript di lapisan `domain` modul | **139** | berkas berakhiran `.ts` di bawah `apps/cms/src/modules/commerce/domain` |
| berkas TypeScript di lapisan `application` | **168** | sama, di bawah `apps/cms/src/modules/commerce/application` |
| berkas TypeScript di lapisan `infrastructure` | **11** | sama, di bawah `apps/cms/src/modules/commerce/infrastructure` |
| berkas di lapisan `api` | **0** | modul ini sama sekali tidak punya direktori `api` |
| adapter HTTP (nama berkas berakhiran `-http.ts`) | **18** | kedelapan belasnya ada di lapisan `application`, tidak ada di tempat lain |
| berkas route | **224** | berkas di bawah `apps/cms/src/pages/api/v1/commerce` |
| migrasi commerce | **139** | berkas di `apps/cms/sql` bernomor `901` sampai `1070`; semuanya memuat `awcms_commerce` pada namanya |
| tabel commerce yang berbeda | **104** | nama `awcms_commerce_*` yang berbeda setelah `CREATE TABLE` pada berkas-berkas itu; tidak ada migrasi commerce yang menghapus tabel |
| port bersama yang dipakai modul | **8** dari 20 | berkas `apps/cms/src/modules/_shared/ports` yang berbeda yang diimpor dari dalam modul |

Kedelapan port itu adalah `auth-notification`, `booking`, `commission-accrual`, `commission-intake`, `crm-lead`, `inventory-ledger`, `media-library`, dan `whatsapp-delivery`.

### Temuan 1: modul tidak punya direktori `api`, jadi batas HTTP-nya hanyalah konvensi nama

Tingkat teratas modul berisi `domain`, `application`, `infrastructure`, `module.ts`, dan pasangan README-nya. Batas HTTP-nya adalah 18 berkas `application` yang namanya berakhiran `-http.ts`, dipanggil dari 224 berkas route Astro. Tidak ada hal struktural yang membedakan adapter HTTP dari berkas `application` lain, sehingga batas itu bertahan karena disiplin, bukan karena konstruksi. Setiap gagasan lanjutan untuk memverifikasi konteks bergantung pada fakta ini.

### Tiga tingkat, dipisahkan

- **Deployment.** Satu proses `apps/cms` dan storefront statis (`output: "static"` pada konfigurasi Astro storefront; tidak ada halaman yang menyetel `prerender = false`). Pada jalur compose, job terjadwal adalah tiga layanan yang dipisah menurut peran basis data: `jobs`, `jobs-app`, dan `jobs-dedicated` di `compose.production.yaml` (issue #511 dan #609). Pemisahan peran nyata di sini dan ditegakkan oleh grant basis data.
- **Modul.** Tepat satu, `commerce` ([ADR-0008](adr/0008-one-commerce-module-carries-the-whole-store-not-three.id.md)). Ia tidak dapat dipecah tanpa ADR yang menggantikan ADR-0008, dan dokumen ini tidak mengusulkannya.
- **Konteks logis internal.** Hanya terlihat sebagai kelompok nama berkas (bagian berikut). Tidak satu pun ditegakkan oleh apa pun.

### Sambungan yang ada, dan apa yang menegakkannya

| Sambungan | Apa itu | Ditegakkan oleh |
| --- | --- | --- |
| `packages/kontrak` (`@awcms-one/kontrak`) | re-ekspor tipe saja atas union tertutup dari lapisan `domain` modul, diimpor oleh storefront | `tsc` di storefront, dan `tests/kontrak-arah-impor.test.mjs` untuk arah satu jalur storefront -> kontrak -> CMS |
| delapan port bersama | panggilan dari `commerce` ke modul lain lewat sebuah port, atau lewat sisi yang didaftarkan uji batas sebagai pengecualian yang dideklarasikan | `apps/cms/tests/module-boundary.test.ts` dan `modules:table-writes:check` |
| pita migrasi | upstream memiliki `001` sampai `899`, divergensi non-commerce repo ini `880` sampai `899`, `commerce` `901` ke atas | `apps/cms/tests/commerce-migrations-range.test.ts`, dua arah |
| tiga profil build | permukaan commerce tidak boleh masuk build `berita` atau `landing` | `apps/storefront/tests/profil-routes.test.ts`, matriks di [`template.md`](template.id.md), leg `local-ci/check-*` per profil, dan empat leg `local-ci/template-*` untuk `template:init` |
| bentuk respons publik | fixture stub storefront dan kontrak konsumen yang dibekukan | `tests/fixture-skema-openapi.test.mjs` dan `bun run contract:storefront:check` |

**Sejak dokumen ini dibaca:** sinkronisasi v11.0.0 mengakhiri pita migrasi. Nama yang menyatakan pemilik sebuah berkas, dan `apps/cms/tests/migration-lineage.test.ts` menjaganya ([ADR-0066](adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.id.md)).

**Koreksi atas komentar issue.** Komentar menyebut paket kontrak diimpor oleh kedua workspace dan menamai `apps/cms/src/modules/commerce/domain/commerce-order-types.ts` sebagai pengimpor di sisi CMS. Pohon repo tidak menunjukkan itu: tidak ada berkas di bawah `apps/cms/src` yang mengimpor paket tersebut, dan `tests/kontrak-arah-impor.test.mjs` melarangnya. Paket itu mengimpor tipe **dari** lapisan `domain` modul lalu mengekspornya ulang; storefront mengimpor paket itu. Karena itu union yang diperlebar mematahkan kompilasi storefront, dan memang itulah tujuannya, tetapi ketergantungannya satu arah. Berkas CMS yang dinamai itu hanya menyebut paket dalam sebuah komentar, dan komentar itu mengatakan union dijaga selaras dengan tangan serta menamai berkas kontrak yang tidak ada pada pin ini (union pesanan berada di `packages/kontrak/src/pesanan.ts`); komentar basi itu dicatat di sini sebagai temuan dan tidak diedit, karena perubahan ini hanya menyentuh dokumen.

## Peta konteks (hanya logis; satu daftar, diukur dari nama berkas)

v0.2.0 memuat sepuluh konteks kandidat dan komentar issue sekitar lima belas. Inilah satu-satunya daftar. Ini adalah **pengelompokan nama berkas** atas 318 berkas TypeScript di tiga lapisan pada `73da2a40e` (tiap berkas dimasukkan sekali, menurut kata-kata awal namanya), bukan audit kepemilikan: sebuah hitungan menyatakan berapa berkas yang memakai nama itu, tidak pernah siapa pemilik sebuah tabel atau invarian.

| # | Konteks | Berkas | Contoh otoritas / interaksi yang perlu divalidasi | Di v0.2.0 sebagai |
| --- | --- | --- | --- | --- |
| 1 | Catalog | 31 | definisi produk, varian, atribut, bundle, barcode, ulasan, proyeksi baca publik | Catalog |
| 2 | Pricing dan promosi | 10 | perhitungan harga, keputusan voucher dan flash sale, adapter pajak | Pricing/promotion |
| 3 | Cart dan order | 14 | niat pembelian, validasi input, submit idempoten, siklus hidup pesanan dan status otoritatif, quotation dan work order | Cart/checkout dan Order (dua baris, digabung) |
| 4 | Fulfilment dan pengiriman | 7 | hanya penyedia tarif kurir; tetap tidak ada berkas bernama shipment atau fulfilment di direktori modul mana pun (pencarian nama berkas, bukan audit) | Fulfillment |
| 5 | Retur dan refund | 8 | status retur/refund yang diotorisasi, penyelesaian, rekonsiliasi | Returns/refunds |
| 6 | Inventory (adapter) | 7 | pemilik stok adalah modul `inventory` upstream dengan buku besar append-only; `commerce` memegang adapter, proyektor cache, cutover, dan rekonsiliasi | Inventory |
| 7 | Pembayaran dan stored value | 22 | penyedia gateway, buku besar alokasi, penerimaan webhook, rekonsiliasi, gift card dan kredit toko | Payment |
| 8 | Loyalty | 12 | buku besar poin, lot, kelayakan, penukaran | Loyalty/merchant |
| 9 | POS dan register | 13 | penjualan kasir, penjualan ditahan, sesi register dan tutup kas | baru |
| 10 | Adapter booking | 46 | hold, deposit, pembatalan, penjadwalan ulang, no-show, dan pendapatan di atas port `booking` upstream | baru |
| 11 | Tautan lead CRM | 4 | mengonfirmasi prospek sebagai pelanggan dari fakta commerce yang terverifikasi | baru |
| 12 | Dokumen | 7 | penomoran, direktori dokumen, pengiriman | baru |
| 13 | Biaya (expense) | 7 | kategori, posting, ekspor | baru |
| 14 | Segmen dan kampanye | 13 | aturan dan evaluasi segmen, audiens dan pengiriman kampanye | baru |
| 15 | Akun pelanggan dan hak subjek data | 25 | OTP, sesi bearer, sumber daya akun, alur subjek data | Customer |

Itu 226 dari 318 berkas. Sisanya, 92 berkas, termasuk kelompok yang tidak disebut oleh kedua daftar sebelumnya, dan dinyatakan di sini agar daftar ini tidak dibaca sebagai lengkap: Web Push pelanggan (21), perpesanan - WhatsApp, percakapan inbox, dan kategori e-mail (25), proyeksi pelaporan (18), afiliasi dan komisi karyawan (9), serta berkas selingkup modul atau konten storefront seperti permission, event, feature gate, CORS, pengaturan toko, slider, popup, dan testimoni (19). Apakah masing-masing merupakan konteks tersendiri atau bagian dari salah satu di atas `requires owner decision`; dokumen ini tidak memutuskannya.

Perubahan terhadap v0.2.0: "Cart/checkout" dan "Order" menjadi satu baris karena berkasnya tidak dapat dipisahkan menurut nama; "Loyalty/merchant" menjadi "Loyalty" karena tidak ada kelompok nama berkas untuk kapabilitas merchant pada pin ini (empat berkas menyebut kata itu sepintas); lima baris baru.

Prinsip usulan untuk dievaluasi (tidak ada yang diadopsi):

- Jangan membuat modul atau paket fisik baru untuk setiap konteks logis.
- Untuk setiap konteks, identifikasi: agregat dan invarian, tabel pemilik dan penulis SQL, port/DTO/versi, pemanggil, permission, lingkup tenant, batas transaksi, event, read model, pengecualian dependensi, pemilik, dan bukti. Tandai tiap konteks implemented, partial, planned, atau deferred pada checkout yang di-pin.
- Pertahankan atomisitas checkout, otorisasi, row-level security dengan `FORCE` (lihat [`skema-basis-data.md`](skema-basis-data.id.md)), invarian stok/pembayaran/buku besar, dan foreign key yang sudah disetujui. Tidak ada penghapusan join atau foreign key secara menyeluruh.
- Satu penulis kanonis per kumpulan data; tidak ada mutasi lintas domain langsung; ada jalur yang ditinjau untuk pembacaan pelaporan yang sah.
- Adapter lokal dapat berbagi transaksi; adapter jarak jauh membawa timeout, event ganda atau tidak berurutan, kegagalan sebagian, dan rekonsiliasi.
- Pakai ulang runtime outbox dan consumer upstream (direktori modul `domain-event-runtime`); tidak ada Kafka dan tidak ada dependensi baru hanya untuk menyamai sebuah demonstrasi.
- Hanya konsep mandiri; tanpa asumsi kode, lisensi, atau produk pihak luar.

## Celahnya, dan satu usulan

**Tidak ada yang memverifikasi batas antar-konteks di dalam modul.** `apps/cms/tests/module-boundary.test.ts` menjaga batas antarmodul. Tidak ditemukan uji atau skrip yang akan gagal saat berkas pembayaran mengimpor internal katalog, atau saat migrasi satu konteks menulis tabel yang semestinya dimiliki konteks lain (yang dicari: nama uji dan skrip `apps/cms` untuk aturan batas, lapisan, atau konteks commerce; empat uji `commerce-*-boundary` yang ditemukan masing-masing menjaga sambungan lintas modul). Dengan 307 berkas di `domain` dan `application` serta 104 tabel di belakangnya, "satu modul" ditegakkan dan "konteks yang koheren di dalamnya" tidak.

Usulannya adalah sebuah gerbang, bukan pemecahan. Statusnya **hanya usulan**: ia memerlukan issue implementasi tersendiri dan persetujuan pemilik, dan dokumen ini tidak membuat gerbang maupun issue itu.

1. Deklarasikan konteks sebagai data dalam satu berkas yang ditinjau: glob path dan tabel yang dimiliki tiap konteks.
2. Pemeriksaan statis gagal saat berkas satu konteks mengimpor berkas konteks lain di luar permukaan yang dideklarasikan, atau saat sebuah migrasi menulis tabel milik konteks lain.
3. Isi deklarasi dari pohon hari ini supaya pemeriksaan mulai hijau dan hanya mengetat, disiplin hanya-menyusut yang sudah diikuti `tools/ci/security-baseline.json` dan pengecualian paritas kontrak.

Usulan ini tidak mengubah kode runtime, tidak menambah dependensi, dan membiarkan ADR-0008 apa adanya. Halaman Spring Modulith pada Sumber hanyalah sumber konsep; tidak ada kode, dependensi, atau lisensi yang diadopsi. Tiga pertanyaan `requires owner decision` sebelum issue apa pun dibuka: apakah gerbang itu diinginkan, di mana ia ditempatkan (pemeriksaan yang membaca `apps/cms` termasuk rantai gerbang workspace itu sendiri menurut "Workspace boundaries" di [`AGENTS.md`](../AGENTS.id.md), tetapi tidak boleh menjadi patch lokal pada berkas milik upstream), dan status lima kelompok tak bernama di atas.

Sengaja tidak diusulkan:

- Pemecahan modul (ADR-0008 tetap berlaku).
- Memindahkan delapan belas adapter HTTP ke direktori `api`: penggantian nama yang tidak dapat dijaga kebenarannya oleh gerbang mana pun.
- Perubahan apa pun pada gerbang generik upstream. Itu hanya datang lewat rilis upstream yang ditinjau dan sinkronisasi subtree dengan merge commit.
- Apa pun yang harus diadopsi konsumen. Aplikasi turunan memiliki backend, data, migrasi, rahasia, UAT, dan produksinya sendiri (ADR-0024).

## Acceptance criteria issue #601, dan di mana masing-masing dipenuhi

| Kriteria | Dipenuhi oleh |
| --- | --- |
| Subtree dan bukti sumber yang di-pin, tautan issue yang ada, tanpa pemecahan modul yang tidak disetujui atau patch lokal ke upstream | "Bukti dan cakupan" (kedua pin, tautan ke #280, #281, dan issue upstream) dan "Matriks bukti"; "Celahnya, dan satu usulan" mencantumkan pemecahan dan patch lokal sebagai tidak diusulkan |
| Invarian atomik stok/pesanan/pembayaran, isolasi tenant, kompatibilitas kontrak, storefront statis, dan rencana CI profil/template-init dipertahankan | tidak ada isi dokumen ini yang mengubah runtime, SQL, kontrak, atau gerbang, dan pemeriksaan yang diusulkan bersifat statis; "Tiga tingkat, dipisahkan" dan tabel sambungan menyebut penegakan yang ada; langkah 5 alur adopsi adalah rencana CI-nya. Tidak ada leg CI yang dijalankan untuk dokumen ini dan tidak ada yang diklaim |
| Konsumen memiliki backend, data, migrasi, rahasia, UAT, dan produksi | "Bukti dan cakupan" (ADR-0024) dan butir terakhir "Sengaja tidak diusulkan" |

Kata "reviewed" pada Definition of Done tidak diklaim di sini: tinjauan berlangsung pada pull request yang membawa versi ini.

## Alur adopsi (usulan)

1. Pin commit upstream dan subtree, lalu bandingkan sumber, SQL, kontrak, uji, dan catatan divergensi yang ada; selaraskan kepemilikan issue.
2. Audit konteks commerce internal dengan lima skenario bisnis sintetis: kutipan katalog dan harga, konkurensi reservasi stok, retry order/checkout, status penyedia ganda atau tidak berurutan, dan retur/refund dengan hasil tidak diketahui; tambahkan kasus akses lintas tenant yang negatif untuk masing-masing.
3. Usulkan perubahan terarah hanya setelah gerbang 9 yang berlaku. Gerbang generik ke upstream; tidak ada patch lokal pada infrastruktur bersama. DTO publik berversi; fixture kompatibilitas dan idempotensi.
4. Setelah rilis upstream yang terverifikasi, sinkronkan subtree dengan merge commit (tidak pernah squash atau rebase); tidak ada peningkatan implisit pada deployment konsumen mana pun.
5. Verifikasi `toko`, `berita`, dan `landing`, `template:init`, uji CMS dengan PostgreSQL sungguhan, paritas kontrak, keamanan, uji end-to-end, dan setiap check `local-ci` yang wajib. UAT, rilis, dan rollback konsumen tetap di repo konsumen. Lacak adopsi peningkatan template dengan bukti.
6. Ekstraksi layanan hanya di bawah ADR-0013 §7 repo upstream `ahliweb/awcms` (ruang penomoran berbeda dari [ADR-0013](adr/0013-rule-based-legacy-redirects-beside-the-row-based-map.id.md) milik repo ini): keenam kondisi terukur terpenuhi, ditambah backfill, shadow read, cutover, rollback, tanpa dual write, dan bukti observabilitas. ADR itu menyatakan dirinya bukan mandat.

Tidak ada benchmark, perubahan kode, migrasi, deployment, atau rilis dalam dokumen ini. Adopsi di masa depan memerlukan nilai terukur, bukti CI, tinjauan, dan rollback yang dikendalikan konsumen.

## Verifikasi rujukan saat pengambilalihan (2026-11-28)

Setiap URL sumber dibuka satu kali, baca-saja, pada 2026-11-28. Pembacaannya adalah ringkasan halaman oleh model, bukan salinan mentah.

- **Didukung (9 dari 12):** tiga issue upstream (judul dan status terbuka dibaca lewat GitHub API); [Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) PostgreSQL 18 (membahas foreign key dan integritas referensial) dan [Row Security Policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) (membahas `FORCE ROW LEVEL SECURITY`); halaman transactional outbox AWS (masalah dual write, tabel outbox, consumer idempoten, urutan); halaman verifikasi Spring Modulith (siklus, akses ke internal, dependensi yang diizinkan).
- **Belum diverifikasi saat pengambilalihan (3 dari 12):** tiga tautan DOI pada Sumber. Masing-masing dialihkan ke halaman penerbit yang mengembalikan HTTP 403. Judul, penulis, dan tahunnya tidak ditulis di sini dan tidak ada isi dokumen ini yang bergantung padanya.
- **Koreksi yang dilakukan:** tidak ada sumber yang dikutip yang perlu dikoreksi. Koreksi dilakukan pada klaim tentang repo ini: status #280 dan #281 (sudah ditutup), tata letak modul (ADR-0008 saja tidak mutakhir), ambiguitas kutipan ADR-0013, serta rumusan fulfillment dan inventory yang belum terverifikasi.
- Bagian ini hanya melaporkan apa yang dibuka pada tanggal di atas; ia tidak mengklaim apa pun tentang perubahan halaman itu sesudahnya.

## Sumber

- https://github.com/ahliweb/awcms/issues/1543 ; https://github.com/ahliweb/awcms/issues/1544 ; https://github.com/ahliweb/awcms/issues/1545
- https://doi.org/10.1145/361598.361623 ; https://doi.org/10.3390/fi17110496 ; https://doi.org/10.1002/spe.70062 (belum diverifikasi saat pengambilalihan)
- https://www.postgresql.org/docs/18/ddl-constraints.html ; https://www.postgresql.org/docs/18/ddl-rowsecurity.html
- https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html ; https://docs.spring.io/spring-modulith/reference/verification.html

## Changelog

### v0.3.0 (2026-12-02)

Audit dimasukkan. Di-pin ulang ke `73da2a40e` dan upstream `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0). Matriks bukti yang mula-mula ditulis sebagai komentar pada issue #601 kini menjadi bagian dokumen, dengan setiap hitungan diukur ulang pada pin (kesembilannya sama). Pernyataan "belum dilakukan" diganti dengan apa yang diaudit dan apa yang tetap tidak diketahui. Satu daftar konteks berisi lima belas menggantikan sepuluh milik v0.2.0 dan daftar komentar, dengan jumlah berkas dan sisa yang tak bernama dinyatakan. Satu usulan celah (pemeriksaan statis batas intra-modul) dicatat sebagai usulan saja. Satu klaim komentar dikoreksi: paket kontrak tidak diimpor oleh `apps/cms`. Pemetaan acceptance criteria ditambahkan.

### v0.2.0 (2026-11-28)

Revisi pengambilalihan. Klaim tentang repo ini dicocokkan dengan branch default dan dikoreksi; tata letak modul diperbarui melampaui ADR-0008; epik yang ditutup dinyatakan; kutipan ADR-0013 dibuat tidak ambigu; bagian verifikasi rujukan ditambahkan; status tetap riset usulan.

### v0.1.0 (2026-11-28)

Peta konteks kandidat dan verifikasi adopsi awal, dibuat oleh sesi lain sebagai draf.
