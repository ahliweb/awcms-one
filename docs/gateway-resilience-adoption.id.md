🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](gateway-resilience-adoption.md)

<!-- i18n-source-hash: sha256:001b1c402a1ca1ec3f2e85976c63fe5251499a8033e4cac5f7e47b6dfd2df72a -->

# Ketahanan gateway: catatan adopsi upstream dan matriks keputusan

Catatan untuk issue [#566](https://github.com/ahliweb/awcms-one/issues/566). Isinya: perubahan ketahanan upstream mana yang dibawa repositori ini, di mana ia bertemu `commerce`, apa yang membuktikannya, dan apakah layak lanjut. Dokumen ini tidak menambah perilaku runtime: kebijakannya adalah [ADR-0059](adr/0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md) (tanpa failover lintas-penyedia otomatis, kebijakan per operasi, `commerce` memegang status penyedianya sendiri) dan kepemilikan mengikuti [ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md): repositori ini adalah template, sehingga uji penerimaan pengguna dan aktivasi produksi tetap berada di repositori konsumen masing-masing.

Diverifikasi terhadap pohon kode pada 6 Desember 2026 (`main` di `fc60c2c2e`, `apps/cms` terakhir disinkronkan ke upstream `c8beaf22a`).

## Putusan

- **#1409 (satu probe half-open): lanjut.** Ada di pohon sejak sinkronisasi `ff876138`, diikuti klien penyedia dan dispatcher `commerce` sendiri, kini dengan rangkaian uji regresi yang sebelumnya tidak ada.
- **#1410 (taksonomi hasil bertipe): lanjut sebagai kontrak yang tersedia, belum dipakai `commerce`.** Berkasnya ada di pohon dan diuji upstream; tidak ada kode `commerce` yang memanggilnya, sesuai keputusan ADR-0059 D3. Invarian yang dijaganya (hasil tak diketahui tidak pernah berpindah penyedia) dibuktikan untuk `commerce` secara struktural, di bawah.
- **#1411 (injeksi kegagalan penyedia): tidak lanjut, belum diadopsi.** Arahan orchestrator mengira ia sudah ada di pohon. Ternyata belum: PR upstream #1494 (commit `c0577f8c5`, bersama perbaikan upstream #1432 dan parser Retry-After bersama) digabung pada 30 November 2026 dan sinkronisasi `c8beaf22` dipotong sebelum itu. `git cat-file -t c0577f8c5` gagal di klon ini dan ref lokal `awcms/main` ada di `c8beaf22a`. Ia datang bersama sinkronisasi subtree berikutnya, yang merupakan perubahan tersendiri dan digabung dengan merge commit.

## Matriks keputusan

| Perubahan upstream                                        | Dibawa oleh                                        | Area integrasi lokal                   | Penyelesaian konflik                               | Bukti                                                                  | Lanjut / tidak                        |
| --------------------------------------------------------- | -------------------------------------------------- | -------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| #1409 satu probe half-open (PR #1416, #1431)              | Sinkronisasi `ff876138` (merge commit `04b06225e`) | Empat klien penyedia, dua dispatcher   | Pecah tipe, diperbaiki di `commerce` (`6cbe1ba00`) | Rangkaian uji unit baru, uji upstream, uji DB (lihat bawah)            | Lanjut                                |
| #1410 taksonomi hasil (PR #1426)                          | Sinkronisasi `ff876138` (merge yang sama)          | Tidak ada (tidak dipanggil `commerce`) | Tidak perlu                                        | `provider-outcome-contract.test.ts` upstream; uji tanpa-pindah di sini | Lanjut, hanya tersedia                |
| #1411 injeksi kegagalan penyedia (PR #1494, dengan #1432) | Tidak ada di pohon                                 | Belum ada                              | Tidak berlaku                                      | Tidak berlaku                                                          | Tidak, sampai sinkronisasi berikutnya |

### #1409, satu probe half-open

- **Upstream.** PR #1416 (`09ff35919`, 22 November) menghapus `canAttempt` dari circuit breaker: satu panggilan kini memesan satu-satunya probe half-open dengan `tryAcquire`, mengembalikannya dengan `permit.release()` bila panggilan tidak menghasilkan vonis, dan gerbang yang hanya memutuskan apakah suatu putaran dimulai cukup mengintip dengan `wouldAllowAttempt`. PR #1431 (`347bb0b96`) memindahkan pemesanan itu ke adapter WhatsApp, Telegram, dan push milik upstream.
- **Integrasi lokal.** Empat klien yang memesan per panggilan dan melepas di `finally`: `apps/cms/src/modules/commerce/infrastructure/midtrans-provider.ts`, `rajaongkir-provider.ts`, `fonnte-provider.ts`, dan `meta-whatsapp-provider.ts`. Dua putaran yang mengintip: `apps/cms/src/modules/commerce/application/whatsapp-dispatch.ts` dan `customer-push-dispatch.ts`, yang terakhir juga menangani jawaban `skipped` dari penyedia tanpa menghabiskan satu pun percobaan ulang.
- **Penyelesaian konflik.** Tidak ada konflik teks. `tsc` gagal di tujuh titik panggilan `commerce` untuk metode yang dihapus; `commerce` diubah dalam commit-nya sendiri (`6cbe1ba00`), berkas upstream tidak disentuh, dan paragraf sinkronisasi di `AGENTS.md` mencatatnya.
- **Bukti.**
  - `apps/cms/tests/commerce-provider-outage.test.ts` (baru, tanpa database, seam HTTP lokal): untuk tiap dari empat klien, lima jawaban 5xx, lima timeout, dan lima galat koneksi membuka breaker dan panggilan berikutnya tidak pernah mencapai jaringan; pada `half_open` enam pemanggil serentak hanya menaruh satu permintaan di jaringan dan probe yang berhasil menutup breaker; probe yang gagal membukanya lagi; untuk Fonnte dan Meta, 4xx tentang pesan mengembalikan probe. Mengembalikan Fonnte ke mengintip alih-alih memesan membuatnya gagal, dan itu sudah diperiksa.
  - `circuit-breaker-single-probe.test.ts` dan `provider-adapters-single-probe.test.ts` milik upstream membuktikan aturan itu untuk breaker dan untuk adapter upstream.
  - `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` (baru, PostgreSQL): dispatcher WhatsApp mode legacy dengan kegagalan yang bisa diulang, penolakan permanen, jatah ulang habis, penolakan breaker, gerbang putaran, dan satu batch yang melintasi breaker. `commerce-customer-push-fanout.integration.test.ts` sudah mencakup breaker yang terbuka di tengah putaran push.
- **Lanjut / tidak.** Lanjut.

### #1410, taksonomi hasil

- **Upstream.** PR #1426 (`d2a62332b`, 23 November) menambahkan kontrak murni berversi di `apps/cms/src/lib/integration/provider-outcome.ts` dan dokumennya `apps/cms/docs/awcms/provider-outcome-contract.md`: hasil `succeeded`, `accepted`, `not_sent`, `confirmed_failed`, `unknown`, dan keputusan `hold`, `retry_same`, `switch_provider`, `reconcile`, `manual_review`, dengan failover mati secara bawaan dan tanpa pindah penyedia untuk hasil `accepted` atau `unknown`.
- **Integrasi lokal.** Tidak ada. Tidak ada sumber `commerce` yang mengimpor kontrak itu; klien-kliennya mempertahankan bentuk hasilnya sendiri (`retryable`, `skipped`, galat panggilan-gagal yang dilempar). ADR-0059 D3 menjadikan adopsi kosakata itu perubahan tersendiri, per operasi, dan opt-in.
- **Penyelesaian konflik.** Tidak ada: berkasnya baru di upstream dan tidak ada yang tumpang tindih secara lokal.
- **Bukti.** `provider-outcome-contract.test.ts` upstream membuktikan kontraknya sendiri. Untuk `commerce`, aturan yang dijaganya dibuktikan secara struktural di `commerce-provider-outage.test.ts`: dengan Fonnte terkonfigurasi dan breaker-nya terbuka, resolver produksi tidak mengirim apa pun lewat Meta walau Meta terkonfigurasi penuh; Midtrans atau RajaOngkir yang mati tidak pernah dijawab oleh penyedia `log`, dan resolver pembayaran menolak `log` di produksi. `integration/commerce-gateway-outage.integration.test.ts` menambahkan bahwa pemadaman penuh dispatcher WhatsApp legacy tidak pernah menjangkau penyedia kedua yang terkonfigurasi. Rangkaian uji pembayaran dan refund yang sudah ada (`commerce-payment-unknown-outcomes.integration.test.ts`, `commerce-refund-unknown-outcomes.integration.test.ts`) mencakup kasus acknowledgement hilang dengan database sungguhan.
- **Lanjut / tidak.** Lanjut sebagai kontrak yang tersedia. Tidak dipakai `commerce`, atas keputusan.

### #1411, injeksi kegagalan penyedia

- **Upstream.** Issue ditutup 30 November 2026 lewat PR #1494 (commit `c0577f8c5`): rangkaian uji injeksi kegagalan untuk adapter antrean objek R2, e-mail, WhatsApp, dan push milik upstream, ditambah tiga perbaikan yang ditemukannya (penolakan breaker tidak lagi menghabiskan percobaan ulang di antrean objek, galat berkas lokal tidak lagi membuka breaker R2 bersama, parser Retry-After bersama). Ia belum ada di pohon ini.
- **Integrasi lokal.** Belum ada. Ia menyentuh modul milik upstream (sinkronisasi objek, kontrak e-mail, satu berkas pustaka untuk Retry-After) dan daftar divergensi `AGENTS.md` tidak menyebut satu pun, jadi tidak diharapkan ada konflik, tetapi itu masih perkiraan sampai sinkronisasi dijalankan. Parser Retry-After bersama adalah kandidat untuk klien penyedia `commerce` sesudahnya; tidak ada yang mengadopsinya di sini.
- **Penggantinya untuk sementara.** Untuk adapter milik `commerce`, uji baru dari perubahan ini. Untuk adapter milik upstream, uji upstream yang lebih awal dan sudah ada di pohon (`provider-adapters-single-probe.test.ts`, `whatsapp-delivery.integration.test.ts`).
- **Lanjut / tidak.** Tidak. Jangan mengklaim adopsi sampai sinkronisasi berikutnya masuk, lalu jalankan ulang matriks ini.

## Perilaku per operasi saat pemadaman

Apa yang dipatok uji di atas, dan di mana sisanya sudah dipatok.

| Operasi                          | Mode kegagalan                                   | Status tersimpan                                                              | Jumlah panggilan ke penyedia                  | Bukti                                                                                     |
| -------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Sesi pembayaran (Midtrans)       | 5xx, timeout, cacat, ack hilang                  | Tidak ada yang tersimpan; ulang membuat satu sesi                             | Breaker terbuka: nol                          | `commerce-payment-unknown-outcomes.integration.test.ts` (DB); uji unit baru (breaker)     |
| Polling status pembayaran        | 429, 5xx, timeout, cacat                         | Sesi tetap pending, tidak ada yang dikreditkan                                | Breaker terbuka: nol                          | Rangkaian DB yang sama (R1 sampai R5); uji unit (breaker dipakai semua operasi)           |
| Refund (Midtrans)                | 429, 5xx, timeout, 406 kunci ganda               | Leg gagal dengan kode pendek, kunci dipakai ulang, tanpa reversal             | Breaker terbuka: nol                          | `commerce-refund-unknown-outcomes.integration.test.ts` (DB); uji unit (breaker)           |
| Tarif kurir (RajaOngkir)         | 5xx, timeout, breaker terbuka                    | Cache dilayani; cache kosong menjawab tidak tersedia; tidak ada baris ditulis | Breaker terbuka: nol                          | Rangkaian DB baru (S1 sampai S4); uji unit                                                |
| WhatsApp, mode legacy            | Bisa diulang, permanen, jatah, breaker           | Diulang dengan percobaan dihitung, gagal, atau ditunda utuh                   | Breaker terbuka: nol; tidak ada penyedia lain | Rangkaian DB baru (W1 sampai W6); uji unit                                                |
| WhatsApp, mode upstream, enqueue | Breaker penyedia terbuka                         | Keputusan enqueue sama seperti saat sehat                                     | Nol (enqueue tidak memanggil penyedia)        | Rangkaian DB baru (C1); `whatsapp-delivery.integration.test.ts` upstream untuk dispatcher |
| Web Push pelanggan               | 503, 429, 400, breaker terbuka di tengah putaran | Backoff, percobaan ulang terbatas, sisanya dilepas tanpa dicoba               | Terbatas                                      | `commerce-customer-push-fanout.integration.test.ts` (DB)                                  |

Aturan yang disebut issue, dan bagaimana ia terjaga:

- **Tidak ada perpindahan penyedia otomatis pada hasil yang tidak diketahui.** Tiap keluarga punya tepat satu penyedia terkonfigurasi per deployment (ADR-0059 D1). Dibuktikan oleh uji resolver di atas dan uji batch W6, tempat penyedia kedua dikonfigurasi dan tidak menerima permintaan.
- **Consent dan opt-out tetap ditegakkan saat gagal.** Pada mode upstream, keputusan diambil saat pesan di-enqueue, di database, tanpa memanggil penyedia: C1 mencatat penolakan yang sama (nomor yang opt-out, pesan pemasaran tanpa consent) dan penerimaan yang sama, baik saat penyedia sehat maupun saat breaker-nya terbuka. Mode legacy sengaja tidak punya daftar suppression WhatsApp (berkas enqueue-nya menyatakan itu); dispatcher kampanye menyusun audiensnya dari akun dengan consent pemasaran tercatat sebelum pengiriman apa pun (ADR-0017 D9).
- **Pakai ulang, tanpa dispatcher ganda.** Uji baru menjalankan dispatcher, resolver, dan klien penyedia yang sudah ada; tidak ada yang ditambahkan ke `src` dan tidak ada dispatcher kedua. Pekerjaan WhatsApp #458, #461, dan #466 tidak disentuh.

## Profil build

`berita` dan `landing` tidak boleh membawa separuh commerce dari storefront. `apps/storefront/tests/profil-commerce-isolation.test.ts` (baru) membaca sumber, tanpa build, dan berjalan di `bun test` akar:

- Ia menelusuri impor tiap halaman, layout, dan komponen yang dibangun tiap profil dan gagal bila modul toko (keranjang, akun, checkout, kurir, gateway, booking, push) terjangkau di luar daftar yang dipatok.
- Ia bertanya ke hook integrasi yang asli, sekali per profil, dengan `PUBLIC_CUSTOMER_PUSH` dan `PUBLIC_INSTALL_HELP` menyala: halaman pengaturan push dan service worker disuntikkan untuk `toko` dan tidak untuk profil lain, dan tidak ada rute akun, keranjang, checkout, atau booking yang disuntikkan untuk `berita` atau `landing`.

Pemeriksaan keluaran hasil build tetap di tempatnya dan berjalan di server CI: `profil-build-smoke.test.ts`, `profil-routes.test.ts`, dan `push-build-smoke.test.ts` (`local-ci/check-berita`, `check-landing`, dan leg toko).

**Temuan yang dicatat uji ini, bukan perbaikan.** Tujuh sisi dari kode bersama ke modul toko ada saat ini. Lima di sisi browser: header bersama memasang lencana keranjang, tombol wishlist, dan pembaru tautan akun di setiap halaman setiap profil, layout bersama memasang penangkap referral (keputusan yang terdokumentasi di `docs/seo.md` dan `docs/routing.md`), dan layout berita memasang pembaru akun. Masing-masing tidak berbuat apa-apa tanpa elemennya, tetapi itu tetap skrip toko di bundel berita atau landing, dan penangkap referral menyimpan kode `?ref=` di `localStorage` pengunjung pada situs yang tidak menjual apa pun. Dua lainnya hanya saat build dan dibatasi profil (daftar sumber sitemap dan artefak CSP). Ketujuhnya dipatok beserta alasannya, daftar hanya boleh menyusut, dan sisi baru gagal sebagai kebocoran. Membatasi kelima skrip itu menurut profil adalah perubahan storefront untuk issue tersendiri.

## Dibuktikan di mana

- **Di mesin kerja** (dijalankan untuk perubahan ini): rangkaian uji unit baru `apps/cms/tests/commerce-provider-outage.test.ts` (28 uji), uji storefront baru `apps/storefront/tests/profil-commerce-isolation.test.ts` (13 uji), typecheck `apps/cms`, pemeriksaan `apps/storefront`, dan gerbang dokumen.
- **Hanya di server CI**: `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` memerlukan PostgreSQL (`local-ci/check-cms`; dilewati tanpa `DATABASE_URL`); rangkaian uji pembayaran, refund, dan push yang disebut di atas juga memerlukannya; pemeriksaan profil dari hasil build memerlukan `astro build` (`local-ci/check-*`, `local-ci/e2e-*`). Tidak satu pun dijalankan di mesin kerja untuk perubahan ini, dan tidak ada hasil yang diklaim untuknya di sini.
- **Tidak dikerjakan di repositori ini**: uji penerimaan pengguna serta aktivasi produksi atau kredensial penyedia apa pun, yang milik repositori konsumen masing-masing (ADR-0024); tanpa konversi SSR; tanpa subtree pull.

## Terkait

- [ADR-0059](adr/0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md), kebijakan pemadaman; [ADR-0017](adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md), port penyedia.
- [`research-shipping-provider-equivalence.md`](research-shipping-provider-equivalence.md) (issue #565): mengapa penyedia tarif kurir kedua bukan cadangan.
- [`template.md`](template.md): matriks profil build.
- Upstream, di dalam subtree: `apps/cms/docs/awcms/provider-outcome-contract.md` dan `apps/cms/docs/awcms/provider-outage-runbook.md`.
