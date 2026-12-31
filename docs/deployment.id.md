🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](deployment.md)

<!-- i18n-source-hash: sha256:0d672af94420adc81ec4ea1f5305458acef002dd4c6e6e0078a51da075da8757 -->

# Deployment

Bagaimana `apps/storefront` di-build dan dilayani, variabel environment-nya, dan — terus terang, karena itu mengubah apa arti "men-deploy repositori ini" hari ini — bahwa `apps/cms` belum bisa di-deploy terhadap basis data nyata di infrastruktur borneojek sendiri.

## Build, lalu serve — dua langkah terpisah, dua level kepercayaan terpisah

```bash
bun run build          # bun run check && astro build && build:build-id && build:penyaji
bun run serve          # bun dist/server/penyaji.mjs
```

`bun run build` (`apps/storefront/package.json`) menjalankan `bun run check` (type-check), lalu `astro build` (mengambil katalog, permukaan marketing, dan konten berita dari `apps/cms` memakai `AWCMS_API_TOKEN`, memanggang setiap halaman ke `dist/client/`, dan menulis artefak CSP turunan — lihat [`docs/arsitektur.md`](arsitektur.id.md)), lalu menulis build id, lalu `build:penyaji` (mem-bundle `apps/storefront/server/penyaji.mjs` sendiri ke `dist/server/penyaji.mjs` lewat `bun build --target=bun`). **Hanya langkah build yang pernah membaca variabel `AWCMS_*`, dan hanya langkah build yang pernah membaca `AWCMS_API_TOKEN` sama sekali.** `bun run serve` menjalankan `dist/server/penyaji.mjs` yang sudah di-build, yang membaca `PORT`/`HOST` dan, hanya saat startup, artefak `csp.json` build-nya sendiri — tidak pernah kredensial `apps/cms` hidup. Ini bukti mekanis dari klaim [ADR-0002](adr/0002-static-output-with-build-time-fetch-for-the-storefront.md) bahwa _container_ tidak pernah berbicara ke `apps/cms`: sumber proses yang dilayani sama sekali tidak punya jalur kode yang membaca kredensial atau URL yang bisa menjangkaunya. **Yang ditambahkan increment 2 adalah relasi kedua, sisi-browser** — halaman keranjang, checkout, dan pelacakan pesanan mengirimkan JavaScript sisi-klien yang memanggil endpoint anonim `apps/cms` `/api/v1/commerce/storefront/*` langsung, cross-origin, dari browser pembaca sendiri, tidak pernah dari container — lihat [ADR-0007](adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.id.md).

### Profil build (`SITE_PROFILE`, issue #137)

`bun run build`/`check`/`dev`/`serve` semuanya menuruti `SITE_PROFILE ∈ {toko, berita, landing}` (default `toko`), dibaca sekali saat build oleh `apps/storefront/src/config/profil.ts` — lihat bagian "Build profiles" di [`docs/routing.md`](routing.id.md) untuk mekanismenya dan [`docs/template.md`](template.id.md) untuk matriks lengkapnya. Men-deploy situs khusus `berita` atau khusus `landing` adalah proses build-lalu-serve dua langkah yang sama di atas, dengan `SITE_PROFILE` diatur di environment build; tidak ada yang berbeda dari cara melayani `dist/` hasilnya — `apps/storefront/server/penyaji.mjs` menurunkan apa yang bisa dilayaninya dari build yang diberikan padanya, sama seperti yang sudah dilakukannya untuk artefak CSP. Local CI membuktikan ketiganya bisa dibangun (leg `local-ci/check-toko|berita|landing` milik `bun run ci`, ketiganya status check wajib di `main` bersama `local-ci/check-cms`), dan keempat leg `local-ci/template-*` (sebelumnya `.github/workflows/template-init-smoke.yml`) tambahan membangun tiap profil setelah run `bun run template:init` yang sungguhan — semuanya juga status check wajib — lihat [`docs/alur-kerja-pengembangan.md`](alur-kerja-pengembangan.id.md).

## Variabel environment

Dua berkas `.env.example` terpisah, satu per workspace, sengaja tidak digabung — berkas `apps/storefront` sendiri hanya mendokumentasikan apa yang dibacanya; ia tidak menduplikasi milik `apps/cms`.

### `apps/storefront/.env.example`

| Variabel                        | Dibaca                                                                                               | Tujuan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                      | Saat build (juga `astro.config.mjs` langsung, sebelum `apps/storefront/src/config/site.ts` berjalan) | Origin absolut kanonik — tautan kanonik, URL Open Graph, dan JSON-LD `Product` semuanya dibangun darinya                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `SITE_NAME`, `SITE_DESCRIPTION` | Saat build                                                                                           | Opsional; default yang masuk akal sehingga `bun run dev` bekerja tanpa `.env` sama sekali                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `AWCMS_API_URL`                 | Hanya saat build                                                                                     | Origin instans `apps/cms` untuk mengambil katalog, permukaan marketing, dan konten berita                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `AWCMS_API_TOKEN`               | Hanya saat build                                                                                     | Kredensial Bearer **read-only**, dibatasi ke setiap permission `read` yang dipakai build untuk mengambil data — pembacaan commerce (katalog, marketing, dan — bila berlaku — ekspor pesanan; issue #25) plus 9 pembacaan permukaan berita (issue #57 dan #47: `blog_content.{posts,taxonomies,institutions,pages,ad_placements}.read`, `seo_distribution.redirect.read`, `site_profile.profile.read`, `idn_admin_regions.region.read`, `media_library.media.read`); seed menerbitkan satu kredensial yang mencakup semuanya — tidak pernah dipancarkan ke output build; tidak diprefiks `PUBLIC_`, dengan sengaja, karena Vite hanya meng-inline variabel berprefiks `PUBLIC_` ke kode yang terjangkau klien                |
| `AWCMS_API_TIMEOUT_MS`          | Hanya saat build, opsional                                                                           | Berapa lama satu request ke `apps/cms` boleh berlangsung sebelum build menyerah (default 30000 ms) — nilai yang bukan angka positif ditolak langsung, termasuk `0`, yang jika tidak berarti "tanpa batas" dan mengembalikan persis hang yang ingin dicegah deadline ini                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `PUBLIC_AWCMS_ORIGIN`           | Saat build, dan dipanggang ke CSP yang dilayani                                                      | **Baru di issue #30.** Origin `apps/cms` yang dipanggil _browser_ saat runtime untuk keranjang/checkout/pelacakan-pesanan — sengaja diprefiks `PUBLIC_`, karena ia origin, bukan rahasia (nilai yang sama yang sudah diungkap setiap URL media). Divalidasi oleh `apps/storefront/src/lib/awcms/toko-origin.ts`; nilai yang tidak diset atau malformed menggagalkan build langsung, menyebut nama variabelnya, karena `apps/storefront/src/pages/csp.json.ts` — halaman yang di-prerender tanpa syarat oleh setiap build — memanggil validator itu tanpa syarat. Lihat [ADR-0007](adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.id.md) dan [`docs/arsitektur.md`](arsitektur.id.md) |
| `PUBLIC_WILAYAH_PROVINSI`       | Saat build, opsional                                                                                 | Provinsi Indonesia mana yang data wilayah-alamatnya (`idn_admin_regions`) dipanggang ke `/index/wilayah-*.json` untuk form alamat checkout — default semua provinsi Kalimantan, sengaja bukan dataset nasional penuh ~90.000 desa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `PUBLIC_GA_ID`                  | Saat build, dan dipanggang ke CSP yang disajikan                                                     | **Baru di issue #56.** Measurement ID GA4 miliknya sendiri (`G-…`). Tidak diset, kosong, atau tidak berbentuk seperti itu (`apps/storefront/src/lib/ga.ts`) dan build tersebut sama sekali tidak membawa origin Google mana pun — lihat "Dua sakelar" di bawah                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `SITE_LOCALE` | Saat build, opsional | Bahasa antarmuka build: `id` (bawaan bila tidak diset) atau `en`; nilai lain menggagalkan build ([ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.id.md)). Tidak bergantung pada `SITE_PROFILE`. Saat ini hanya `/akun/notifikasi` yang punya bentuk Inggris. Satu image punya satu bahasa: build ulang untuk mengubahnya. Dockerfile dan `compose.production.yaml` meneruskannya sebagai argumen build |
| `PORT`, `HOST`                  | Runtime, hanya oleh `apps/storefront/server/penyaji.mjs`                                             | Default `8080`/`0.0.0.0` — `0.0.0.0` karena proses ini biasanya berjalan di dalam container di belakang reverse proxy, di mana listener khusus-`localhost` tidak terjangkau dari luar container dan muncul sebagai health check yang gagal tanpa alasan yang dinyatakan                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

### `apps/cms/.env.example`

Berkas yang jauh lebih besar, dimiliki sepenuhnya oleh `apps/cms` sebagai kode `ahliweb/awcms` yang di-embed — root repositori ini tidak menduplikasinya ("Configuration and toolchain" milik `AGENTS.md`: "setiap variabel env yang dibaca skrip level-root harus ada di `.env.example`... `apps/cms` menjaga `.env.example`-nya sendiri untuk konfigurasi runtime-nya sendiri; berkas root repo ini tidak menduplikasinya"). Variabel yang penting untuk memahami apa yang dibutuhkan `apps/cms` yang berjalan: `DATABASE_URL` (role aplikasi `awcms_app` — tidak pernah role pemilik basis data, yang adalah superuser Postgres yang melewati `FORCE ROW LEVEL SECURITY` sama sekali, mengalahkan persis isolasi yang didokumentasikan [`docs/skema-basis-data.md`](skema-basis-data.md)), `APP_ENV`/`APP_URL`, dan variabel HTTP listener (`PORT`, `HOST`, dan jalur sertifikat TLS in-process opsional) yang dibaca entrypoint standalone-nya sendiri.

**`EMAIL_ENABLED`/`EMAIL_PROVIDER` menjadi load-bearing untuk login pelanggan, tidak sekadar untuk e-mail keluar secara umum, sejak increment 4.** `POST account/otp/request` (issue #89) mengantre kode 6 digitnya lewat outbox modul `email` yang sama yang dipakai setiap e-mail transaksional lain. Dengan `EMAIL_ENABLED=false` (default) atau `EMAIL_PROVIDER=log`, kodenya pergi ke adapter `log` alih-alih ke kotak masuk — deployment yang dibiarkan di default ini tetap bisa menjalankan seluruh alur OTP di pengembangan/CI, tapi pelanggan "produksi" sungguhan tidak bisa benar-benar menerima kode login-nya sampai keduanya diset (`EMAIL_ENABLED=true` dan `EMAIL_PROVIDER` nyata, mis. `mailketing`). Ini gerbang deployment, bukan sekadar flag fitur: menyalakannya belakangan adalah beda antara permukaan akun bekerja ujung ke ujung dan setiap login diam-diam hanya sampai ke log server.

| Variabel                                                                        | Default                                                                                | Tujuan                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EMAIL_ENABLED`                                                                 | `false`                                                                                | Apakah modul `email` benar-benar mengirim — `false` mengarahkan setiap pesan, termasuk OTP, ke adapter `log`                                                                                                                                                                                |
| `EMAIL_PROVIDER`                                                                | tidak diset (`log` saat `EMAIL_ENABLED=false`)                                         | `mailketing` (adapter nyata) atau `log` (aman untuk lokal/dev, tanpa jaringan)                                                                                                                                                                                                              |
| `COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP` / `_WINDOW_SEC` / `_MAX_PER_EMAIL` | 10 / 3600 / 5                                                                          | Batas dua-sumbu `account/otp/request` (issue #89) — batas per-IP saja tidak bisa melindungi kotak surat tujuan OTP                                                                                                                                                                          |
| `COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP` / `_WINDOW_SEC`             | 20 / 3600                                                                              | Budget per-IP `account/otp/verify` sendiri yang lebih longgar — tanpa sumbu per-e-mail, karena kode ter-hash dengan 5 percobaan sudah membatasi tebakan satu alamat                                                                                                                         |
| `COMMERCE_STOREFRONT_PUBLIC_URL`                                                | tidak diset                                                                            | Origin storefront publik deployment ini, dipakai hanya untuk membangun tautan referral afiliasi yang terdaftar (issue #92, `"${COMMERCE_STOREFRONT_PUBLIC_URL}/?ref=CODE"`); tidak diset jatuh kembali ke `/?ref=CODE` relatif alih-alih mengarang origin                                   |
| `COMMERCE_SHIPPING_RATE_PROVIDER`                                               | tidak diset                                                                            | Issue #107 (contract #106 D4) — `rajaongkir` (adapter nyata) atau `log` (aman untuk lokal/dev, tanpa jaringan); tidak diset berarti tidak ada tarif kurir langsung sama sekali, terlepas dari `shipping.courier.enabled` pada pengaturan milik tenant sendiri                               |
| `COMMERCE_RAJAONGKIR_API_KEY`                                                   | tidak diset                                                                            | Wajib saat `COMMERCE_SHIPPING_RATE_PROVIDER=rajaongkir` — nilai header `key` API v2 Komerce                                                                                                                                                                                                 |
| `COMMERCE_RAJAONGKIR_BASE_URL`                                                  | `https://rajaongkir.komerce.id/api/v1`                                                 | Override hanya untuk pengujian/dev — tidak pernah dari input permintaan                                                                                                                                                                                                                     |
| `COMMERCE_RAJAONGKIR_TIMEOUT_MS`                                                | `10000`                                                                                | Timeout per panggilan (`withTimeout`) untuk kedua panggilan RajaOngkir, pencarian tujuan dan hitung ongkos                                                                                                                                                                                  |
| `COMMERCE_PAYMENT_GATEWAY`                                                      | tidak diset                                                                            | Issue #110 (kontrak #106 D3) — `midtrans` (adapter nyata) atau `log` (deterministik, tanpa jaringan; ditolak saat `APP_ENV=production`); tidak diset berarti `payment.method: "gateway"` tidak pernah `available`, apa pun status `payment.gateway.enabled` pada pengaturan tenant sendiri  |
| `COMMERCE_MIDTRANS_SERVER_KEY`                                                  | tidak diset                                                                            | Wajib saat `COMMERCE_PAYMENT_GATEWAY=midtrans` — server key Basic-auth yang dikirim sebagai `Authorization: Basic base64(ServerKey + ":")`                                                                                                                                                  |
| `COMMERCE_MIDTRANS_IS_PRODUCTION`                                               | `false`                                                                                | Memilih base URL Snap/status API (sandbox vs production) saat override di bawah tidak diset                                                                                                                                                                                                 |
| `COMMERCE_MIDTRANS_SNAP_BASE_URL`                                               | `https://app.sandbox.midtrans.com` (sandbox) / `https://app.midtrans.com` (production) | Override hanya untuk tes/dev — jangan pernah dari input request                                                                                                                                                                                                                             |
| `COMMERCE_MIDTRANS_STATUS_BASE_URL`                                             | `https://api.sandbox.midtrans.com` (sandbox) / `https://api.midtrans.com` (production) | Override hanya untuk tes/dev — jangan pernah dari input request                                                                                                                                                                                                                             |
| `COMMERCE_MIDTRANS_TIMEOUT_MS`                                                  | `15000`                                                                                | Timeout per panggilan (`withTimeout`) untuk `createSession` maupun `fetchStatus`                                                                                                                                                                                                            |
| `COMMERCE_WEBHOOK_RATE_LIMIT_MAX` / `_WINDOW_SEC`                               | 120 / 60                                                                               | Issue #113 — rate limit per-IP pada `POST /api/v1/commerce/webhooks/{provider}/{endpointToken}`, bentuk shared-limiter yang sama yang dipakai setiap rute storefront                                                                                                                        |

**`COMMERCE_STOREFRONT_PUBLIC_URL` (sudah didokumentasikan di atas untuk tautan referral afiliasi) juga membangun `redirectUrl` milik provider payment-gateway `log` (`"${COMMERCE_STOREFRONT_PUBLIC_URL}/pesanan?kode=...&gateway=log"`) dan, saat diset, URL `callbacks.finish` milik adapter Midtrans.**

**Job terjadwal — `commerce:payments:reconcile` (issue #113).** Jalankan `bun run commerce:payments:reconcile` tiap 1-2 menit lewat cron/systemd timer, dengan cara yang sama seperti `commerce:orders:expire`/`commerce:whatsapp:dispatch` (descriptor `jobs` milik `commerce/module.ts` sendiri menyebut jadwal yang direkomendasikan untuk setiap job di modul ini, termasuk yang ini). Job ini membaca variabel `COMMERCE_PAYMENT_GATEWAY`/`COMMERCE_MIDTRANS_*` yang sama di atas dan merupakan no-op bersih saat tidak ada provider yang dikonfigurasi. Job ini login sebagai `awcms_app`, bukan `awcms_worker` ([ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.id.md)). `ops/run-job-compose.sh` dan `run-job.sh` mengaturnya; timer buatan sendiri harus memberi job ini `DATABASE_URL` milik aplikasi web.

**`COMMERCE_WHATSAPP_ENABLED`/`COMMERCE_WHATSAPP_PROVIDER` adalah gerbang deployment sejenis untuk login WhatsApp (issue #108, kontrak #106 D5).** `POST account/otp/request` dengan `via: "whatsapp"` menjawab `409 CHANNEL_UNAVAILABLE` sampai `COMMERCE_WHATSAPP_ENABLED=true`; kode kemudian pergi ke adapter `log` (dev/CI) kecuali `COMMERCE_WHATSAPP_PROVIDER` juga menyebut provider nyata (`fonnte` atau `meta`, masing-masing dengan variabel kredensial sendiri di bawah). WhatsApp adalah kanal login-saja untuk akun yang sudah ada — pendaftaran tidak terpengaruh dan tetap hanya OTP e-mail.

| Variabel                                                                                                                          | Default                                                    | Tujuan                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COMMERCE_WHATSAPP_ENABLED`                                                                                                       | `false`                                                    | Menggerbangi baik klaim di `commerce:whatsapp:dispatch` maupun apakah `via: "whatsapp"` tersedia sama sekali di `otp/request`                                        |
| `COMMERCE_WHATSAPP_PROVIDER`                                                                                                      | tidak diset (`log` saat `COMMERCE_WHATSAPP_ENABLED=false`) | `fonnte`, `meta`, atau `log` (aman untuk lokal/dev, tanpa jaringan)                                                                                                  |
| `COMMERCE_FONNTE_TOKEN` / `COMMERCE_FONNTE_API_BASE_URL`                                                                          | tidak diset / `https://api.fonnte.com`                     | Kredensial/base URL adapter Fonnte                                                                                                                                   |
| `COMMERCE_META_WA_TOKEN` / `COMMERCE_META_WA_PHONE_NUMBER_ID` / `COMMERCE_META_WA_OTP_TEMPLATE` / `COMMERCE_META_WA_API_BASE_URL` | semua tidak diset / `https://graph.facebook.com/v20.0`     | Adapter Meta WhatsApp Cloud API — `COMMERCE_META_WA_OTP_TEMPLATE` menyebut nama templat yang sudah disetujui operator yang dibutuhkan Meta untuk pesan templat (OTP) |

**Panggilan ke Midtrans, RajaOngkir, Fonnte, dan Meta lewat penjaga permintaan keluar milik inti ([issue #719](https://github.com/ahliweb/awcms-one/issues/719)).** Alamatnya harus `https` dan publik, sehingga variabel `COMMERCE_…_BASE_URL` tidak bisa menunjuk ke layanan di jaringan Anda sendiri: panggilan seperti itu gagal sebelum ada yang dikirim. Layanan pengganti untuk uji perlu didaftarkan host-nya di `AUTH_SSO_ALLOW_INSECURE_HOSTS`, yang ditolak `config:validate` di produksi. Pengalihan tidak diikuti, dan jawaban yang belum lengkap dalam batas waktu panggilannya dihitung gagal. Koneksi dibuka ke alamat IP yang sudah diperiksa penjaga itu, sehingga proxy keluar (`HTTPS_PROXY`) melihat alamat tersebut dan bukan nama host. Karena itu proxy yang hanya meloloskan host bernama akan menolak panggilan ini.

Variabel storefront `PUBLIC_*` tidak berubah oleh increment 4 — sesi bearer hidup sepenuhnya di `localStorage` browser sendiri, sehingga tidak ada env var build-time atau runtime baru yang dibutuhkan di sisi `apps/storefront` untuk akun atau afiliasi.

## Web Push dan admin yang dapat dipasang: hanya di origin CMS (issue #427)

Sinkronisasi subtree pada `3c7fc29` ([issue #427](https://github.com/ahliweb/awcms-one/issues/427)) membawa admin iOS yang dapat dipasang ke Layar Utama ([ahliweb/awcms#1105](https://github.com/ahliweb/awcms/issues/1105)), payload Web Push deklaratif ([#1106](https://github.com/ahliweb/awcms/issues/1106)) dan matriks uji operator ([#1107](https://github.com/ahliweb/awcms/issues/1107)). Tidak ada fondasi push kedua di sini: ini adalah modul `push_delivery`, VAPID, dan job `push:dispatch` yang sudah tertanam, dan setiap variabel di bawah berada di berkas `.env` yang dibuat dari `apps/cms/.env.example` (compose membacanya lewat `env_file:`), tidak pernah di `.env.example` root dan tidak pernah di repositori.

| Variabel                                                                           | Bawaan                | Yang harus benar pada sebuah deployment                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUSH_ENABLED`                                                                     | `false`               | Mati berarti dispatcher tidak mengklaim apa pun. Nyalakan per deployment, setelah baris di bawah diisi.                                                                                                                                                                    |
| `PUSH_PROVIDER`                                                                    | `log`                 | `web_push` untuk pengiriman nyata (`fcm` dan `log` juga ada). `config:validate` menolak konfigurasi VAPID yang tidak valid untuk `web_push`.                                                                                                                               |
| `PUSH_VAPID_PUBLIC_KEY` / `PUSH_VAPID_PRIVATE_KEY` / `PUSH_VAPID_SUBJECT`          | tidak diatur          | Satu pasang kunci per deployment, dibuat sekali dengan `bun run push:vapid:generate`. **Jangan merotasinya sembarangan**: langganan terikat pada kunci publik, jadi pasangan baru membuat setiap perangkat terdaftar menjadi yatim.                                        |
| `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`                                                 | tidak diatur          | Cincin kunci yang mengenkripsi `auth_secret` tiap langganan saat disimpan. Rotasi: tambahkan kunci BARU di urutan pertama, jalankan `bun run push:auth-secret:rekey` sampai `security:readiness` melaporkan tidak ada baris di bawah id kunci lama, lalu buang kunci lama. |
| `PUSH_PAYLOAD_FORMAT`                                                              | `legacy`              | `declarative` mengirim WebKit Declarative Web Push dan memerlukan `APP_URL` berupa URL `https` (`config:validate` menolaknya jika tidak). Ganti hanya setelah `/push-sw.js` baru menyebar; kembalikan ke `legacy` untuk rollback.                                          |
| `PWA_APP_NAME` / `PWA_APP_SHORT_NAME` / `PWA_THEME_COLOR` / `PWA_BACKGROUND_COLOR` | bawaan bawaan-dalam   | Branding opsional untuk satu `/manifest.webmanifest`. Konfigurasi deployment, bukan `Host` permintaan dan bukan baris tenant.                                                                                                                                              |
| `PUSH_SEND_MAX_RETRIES` / `PUSH_SEND_TIMEOUT_MS`                                   | `3` / bawaan penyedia | Batas percobaan ulang dan timeout. Jawaban `404`/`410` dari layanan push mempensiunkan langganan dan tidak pernah dicoba ulang.                                                                                                                                            |

`PUSH_SERVICE_WORKER_PATH` bukan variabel lingkungan: ia konstanta tetap `/push-sw.js` di `apps/cms/src/lib/ui/push-subscription-client.ts`, disajikan dari `apps/cms/public/` dengan cakupan bawaannya dan didaftarkan hanya dari tindakan pendaftaran di `/admin/push-notifications`. Sidecar jobs dikonfigurasi oleh berkas hasil-generate milik upstream, yang tidak diedit repositori ini: `apps/cms/ops/awcms-jobs.crontab` menjadwalkan `push:dispatch` dan `push:queue:purge`, `apps/cms/ops/awcms-jobs.env-global` dan `apps/cms/ops/awcms-jobs.env-scoped` mendaftar variabel yang disalin `ops/run-job.sh` milik upstream ke container job (sejak sinkronisasi #452 berkas global memuat `PUSH_ENABLED`, `PUSH_PROVIDER`, `PUSH_PAYLOAD_FORMAT`, `PUSH_VAPID_PUBLIC_KEY` dan `PUSH_VAPID_SUBJECT` untuk setiap job, sedangkan berkas scoped memberikan `PUSH_VAPID_PRIVATE_KEY` hanya ke `push:dispatch` dan `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` ke `push:dispatch` serta dua run operator `push:auth-secret:backfill` dan `push:auth-secret:rekey`; ini menutup celah yang dilaporkan sinkronisasi sebelumnya ke upstream, [ahliweb/awcms#1119](https://github.com/ahliweb/awcms/issues/1119) sampai [#1121](https://github.com/ahliweb/awcms/issues/1121). Kedua berkas menggantikan satu `awcms-jobs.env-allowlist`, dan `run-job.sh` menolak berjalan tanpa keduanya, atau bila sidik jarinya berbeda). **Tindakan operator, menurut bentuk deployment:** layanan `jobs` repositori ini (`compose.yaml`, `compose.production.yaml`) membaca seluruh berkas `.env` (dibuat dari `apps/cms/.env.example`) lewat `env_file:` dan dijalankan oleh `ops/run-job-compose.sh`, yang tidak pernah memakai `run-job.sh` upstream, sehingga tidak perlu diubah dan menerima setiap variabel, scoped atau tidak; host yang justru menjalankan `run-job.sh` upstream dari cron harus memasang KEDUA berkas hasil-generate di samping skrip pada setiap rilis (`run-job.sh` menolak berjalan, alih-alih menjalankan job tanpa secret-nya, bila salah satu berkas hilang atau keduanya tidak sepakat). Pembatasan secret karena itu hanya sifat `run-job.sh`; pada jalur compose setiap container job memegang secret yang sama seperti sebelumnya (termasuk `COMMERCE_FONNTE_TOKEN`, `COMMERCE_META_WA_TOKEN`, kunci Midtrans dan RajaOngkir serta `WHATSAPP_RECIPIENT_HASH_KEYS`), dan `push:auth-secret:rekey` serta `telegram:chat:rekey` adalah tindakan operator yang sengaja tanpa timer. Sejak pengalihan target sinkronisasi #452 ke aa047da (ahliweb/awcms#1131 bagian L5) image jobs juga membawa `ops/run-job.sh`, `ops/awcms-jobs.env-global` dan `ops/awcms-jobs.env-scoped` di `/home/bun/app/ops/` (hanya nama dan grant, tidak pernah nilai), dan `run-job.sh` membandingkan hash salinan hostnya dengan milik image sebelum memulai job apa pun, menolak dengan exit 1 pada setiap perbedaan: pada host seperti itu, setelah menarik image jobs baru, pasang salinan image dari ketiga berkas di samping skrip (`docker run --rm --entrypoint cat <image> /home/bun/app/ops/<berkas>`, ditulis ke berkas sementara lalu dipindahkan) sebelum cron memakainya, dan sematkan image rollback bersama berkas host miliknya. Jalur compose tidak pernah menjalankan skrip itu dan tidak perlu apa-apa. Rahasia ada di penyimpanan rahasia deployment, bukan di repositori atau lapisan image.

**Pemisahan origin.** Manifest admin (`/manifest.webmanifest`, cakupan `/admin/`) dan `/push-sw.js` disajikan oleh `apps/cms` dan hanya ada di origin CMS. `apps/storefront` adalah origin statis terpisah untuk pembeli dan tidak menautkan manifest admin. Build bawaannya tidak mendaftarkan service worker dan tidak pernah menyentuh Push API; build dengan `PUBLIC_CUSTOMER_PUSH=1` (lihat [Web Push pelanggan: flag build storefront](#web-push-pelanggan-flag-build-storefront-dan-daftar-periksa-aktivasi-issue-431)) menambahkan tepat satu worker khusus push miliknya sendiri di `/sw-notifikasi.js`, dan `tests/storefront-tanpa-service-worker.test.mjs` menggagalkan suite root bila storefront memperoleh yang lain. Pendaftaran operator adalah tindakan di dalam admin terautentikasi, sehingga perangkat pembeli tidak dapat dilanggankan dari origin CMS, dan pembeli hanya dilanggankan dari origin storefront. Deployment yang menaruh keduanya di SATU hostname akan memberi cakupan bawaan worker admin (`/`) jangkauan ke halaman pembeli pada perangkat mana pun yang pernah didaftarkan operator, dan push pelanggan akan ditolak (`origin_not_supported`); tetap pisahkan dalam dua origin.

**Kasus uji aplikasi-tertutup (perangkat nyata, bukti per baris).** Matriks lengkap, templat bukti, gerbang pergantian `PUSH_PAYLOAD_FORMAT` dan runbook operator ada di [`apps/cms/docs/awcms/push-notifications-test-matrix.md`](../apps/cms/docs/awcms/push-notifications-test-matrix.md) milik upstream; kasus yang harus dijalankan deployment ini sebelum mengaktifkan push untuk sebuah tenant:

1. **Chrome, desktop dan Android.** Daftar dari `/admin/push-notifications`, kirim uji, lalu tutup semua jendela Chrome (Android: geser aplikasi hingga tertutup): notifikasi tetap harus tiba, dan klik harus membuka URL admin tervalidasi di tab baru atau yang dipakai ulang.
2. **Safari di macOS.** Urutan yang sama dengan Safari ditutup; notifikasi tiba dari sistem.
3. **Safari di iPhone dan iPad (iOS atau iPadOS 16.4 ke atas).** Web Push hanya bekerja dari aplikasi web Layar Utama yang terpasang: buka `/admin/` di Safari, Bagikan, Tambah ke Layar Utama, buka aplikasi terpasang, daftar di sana, kirim uji, lalu tutup aplikasi dari pengalih aplikasi: notifikasi tetap harus tiba dan ketukan harus membuka aplikasi pada halaman tujuan. Di tab Safari biasa, layar menjelaskan bahwa perangkat belum dapat menerima push.
4. **Kedua bentuk payload.** Ulangi 1 sampai 3 dengan `PUSH_PAYLOAD_FORMAT=legacy` lalu `declarative`; tepat satu notifikasi per peristiwa, tidak pernah dua.
5. **Penanganan kegagalan.** Batalkan pendaftaran atau cabut izin pada sebuah perangkat lalu kirim lagi: layanan push menjawab `404` atau `410`, langganan dipensiunkan dan tidak dicoba ulang.

**Rollback.** Roll-forward aplikasi lebih disarankan. Sinkronisasi ini menambah satu migrasi (`sql/315`, kolom penerima nullable pada tabel pesan push) dan tidak ada perubahan destruktif, sehingga rollback image tidak memerlukan langkah database; jika muncul cacat, atur `PUSH_PAYLOAD_FORMAT=legacy` (service worker membaca kedua bentuk) atau `PUSH_ENABLED=false`, lalu roll-forward dengan perbaikan, bukan memulihkan database yang lebih lama.

## Web Push pelanggan: pengaturan operator, gerbang aktivasi, dan runbook (issue #430, [ADR-0048](adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md))

Peramban pembeli dapat didaftarkan untuk notifikasi pesanan, pembayaran, dan dukungan lewat provider `push_delivery`, pasangan VAPID, dan cincin kunci di atas. Fitur ini **mati di setiap deployment**: fitur commerce `customerPush` per tenant bawaannya mati, dan setiap rute push pelanggan lalu menjawab `404` netral. #430 menyediakan perangkat, persetujuan, rute, dan pemeliharaan; #432 menyediakan sisi pengiriman (konsumen peristiwa dan job dispatch, di bawah); UI storefront dan service worker (#431) terpisah.

| Pengaturan                                                                                        | Bawaan | Yang harus benar pada sebuah deployment                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUSH_ENABLED=true`, `PUSH_PROVIDER=web_push`, pasangan VAPID, `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` | kosong | Keempatnya, atau jawaban kapabilitas `enabled: false` (`push_not_configured`) dan pendaftaran `409 PUSH_UNAVAILABLE`. Tidak ada cadangan teks-biasa: tanpa cincin, perangkat tak dapat disimpan.                                                                                                                                                                                                                                                                      |
| `COMMERCE_CUSTOMER_PUSH_EXTRA_ENDPOINT_HOSTS`                                                     | kosong | **Khusus operator.** Daftar dipisah koma berisi nama host persis atau pola `*.sufiks.contoh` yang ditambahkan ke allowlist layanan push bawaan (`fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, `*.notify.windows.com`). Tambahkan hanya layanan push yang sudah Anda verifikasi; tidak pernah nilai tenant atau permintaan. `config:validate` melaporkan entri yang diabaikan (literal IP, satu label, `localhost`, lebih dari 32). |
| `APP_URL`                                                                                         | wajib  | Origin CMS. Storefront yang disajikan dari origin ini tidak didukung pada v1 dan permintaan darinya ditolak (`origin_not_supported` / `ORIGIN_NOT_ALLOWED`); sajikan storefront dari origin sendiri dan petakan hostnya pada domain tenant.                                                                                                                                                                                                                           |
| `APP_ENV=development`                                                                             | kosong | Hanya dengan itu origin storefront `http://localhost` diterima. Jangan pernah diset di produksi.                                                                                                                                                                                                                                                                                                                                                                      |

**Gerbang aktivasi produksi (ADR-0048 D8), per deployment, semuanya wajib sebelum flag fitur dinyalakan untuk sebuah tenant:** tinjauan penasihat hukum atas teks persetujuan dan privasi (teks terbit sebagai draf berversi, `draft-2026-10`); pasangan VAPID dan cincin kunci terkonfigurasi; matriks uji operator ([`apps/cms/docs/awcms/push-notifications-test-matrix.md`](../apps/cms/docs/awcms/push-notifications-test-matrix.md)) hijau; UAT perangkat pada aplikasi iPhone terpasang, Chrome Android, dan Chrome desktop. Aplikasi hanya menegakkan flag. Catat tinjauan itu dalam arsip deployment sendiri.

**Job.** `commerce:customer-push:maintenance` berjalan tiap 15 menit dari crontab hasil generate (tanpa kunci, tanpa jaringan; juga berjalan saat fitur mati, dan sejak #432 ia mengkedaluwarsakan pesan menunggu yang lewat umurnya). `commerce:customer-push:rekey` manual. **`commerce:customer-push:dispatch` (issue #432) berjalan tiap menit** (`* * * * *`, dijaga `flock` dan single-flight lewat job runner): ia menguras outbox jatuh tempo untuk setiap tenant aktif yang menyalakan `customerPush`, dalam pass berisi 25 pesan yang di-claim (paling banyak 20 pass per tenant per run). Ia butuh HTTPS keluar ke layanan push vendor peramban, sehingga tidak untuk profil LAN offline, dan menerima dua rahasia khusus-job lewat `ops/awcms-jobs.env-scoped`: `PUSH_VAPID_PRIVATE_KEY` dan `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` (nilai yang sama dengan yang dipakai `push:dispatch`; generator menurunkan izinnya dari graf impor, jangan menyunting berkas hasil generate). Ia membaca pengaturan non-rahasia yang sama dengan dispatcher staf: `PUSH_ENABLED`, `PUSH_PROVIDER=web_push`, `PUSH_VAPID_PUBLIC_KEY`, `PUSH_VAPID_SUBJECT`, `PUSH_SEND_TIMEOUT_MS`, `PUSH_SEND_MAX_RETRIES` (bawaan 3 percobaan ulang setelah percobaan pertama, backoff 1, 2, 4, 8 lalu 15 menit), dan `PUSH_PAYLOAD_FORMAT` (`legacy` atau `declarative`; bagi pelanggan `navigate` deklaratif adalah origin storefront perangkat). Peristiwa domain dan job keduanya harus berjalan: konsumen berjalan di dalam `domain-events:dispatch`, yang karenanya juga memerlukan `PUSH_ENABLED` terlihat (ada di daftar global).

**Pemantauan.** Job mencetak `claimed`, `sent`, `retried`, `failed`, `gone`, `cancelled`, `expired`, `deferred`, `released`, dan `leaseLost` serta menulis hal yang sama sebagai telemetri JSON. Perhatikan pangsa `failed` yang naik (penolakan permanen: VAPID, payload), lonjakan `gone` (layanan push atau rilis peramban menjatuhkan langganan), `breakerOpen`, dan `retry_wait` yang tumbuh dengan `provider_unavailable` (gangguan layanan push), `deferred` (akun di batasnya), serta, di `GET /api/v1/commerce/customer-push/diagnostics`, `messages.byReason`. Tidak ada angka "delivered": `sent` hanya berarti layanan push menerima permintaan.

**Rotasi kunci.** Tambahkan kunci baru di depan `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`, deploy, jalankan `bun run commerce:customer-push:rekey` (dan `push:auth-secret:backfill --rekey` upstream untuk perangkat staf) sampai tak ada sisa, lalu pensiunkan kunci lama. Keluar `2` bila ada tenant yang belum selesai dan `3` bila ada baris yang tak dapat didekripsi dengan cincin (dihitung, tak disentuh). Merotasi pasangan VAPID membatalkan semua langganan: set perangkat terdampak ke `disabled` (alasan `vapid_rotated`) dan minta pelanggan mengaktifkan lagi.

```sql
-- Jalankan sebagai peran superuser/BYPASSRLS (tabel ini FORCE RLS), atau lebih dulu `SET app.current_tenant_id = '<uuid tenant>'` di sesi sebagai peran aplikasi.
-- CHECK kredensial-hanya-bila-aktif mengharuskan ketiga kolom kredensial dikosongkan dalam pernyataan yang sama.
UPDATE awcms_commerce_push_devices
   SET status = 'disabled', status_reason = 'vapid_rotated', revoked_at = now(),
       endpoint_ciphertext = NULL, p256dh_key = NULL, auth_secret_ciphertext = NULL
 WHERE status = 'active' AND tenant_id = '<uuid tenant>';
```

Gunakan `status_reason = 'kill_switch'` dengan pernyataan yang sama saat meninggalkan fitur.

**Saklar mati dan rollback.** Tiga saklar independen, yang mana pun menghentikan pengiriman seketika: `PUSH_ENABLED` bukan `true` pada deployment (konsumen tidak mengantrekan apa pun dan dispatcher tidak meng-claim apa pun), pasangan VAPID atau cincin kunci yang hilang (dispatcher tidak meng-claim apa pun), dan fitur `customerPush` tenant mati (rute menjawab `404` netral, konsumen tidak mengantrekan apa pun, dispatcher tidak meng-claim apa pun untuk tenant itu, perangkat yang ada tetap tak aktif, dan job pemeliharaan terus membersihkan serta mengkedaluwarsakan yang sudah diantrekan). Pesan yang diantrekan sebelum saklar tetap diantrekan sampai kedaluwarsa (paling lama 12 jam) atau saklar dinyalakan kembali, saat mana mereka diperiksa ulang kelayakannya dan dikirim. Untuk meninggalkan fitur, cabut perangkat lewat `DELETE .../account/push/subscriptions` per pelanggan atau lewat SQL (`status = 'revoked'` dengan kredensial dikosongkan). Skema bersifat aditif dan tanpa migrasi turun; maju-gulung (roll forward) aplikasi. Logout, pemblokiran pelanggan, dan kedaluwarsa sesi sudah mencabut perangkat tanpa flag.

**Rollback melewati migrasi `1071` (issue #634, [ADR-0064](adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.id.md) D7).** Rilis yang lebih lama mengabaikan `consent_text_locale`. Ia berhenti mengirim ke pembeli yang menyetujui teks Inggris, dan pembeli yang menyalakan lagi sebuah tujuan mendapat versi Indonesia yang tersimpan di samping `en`. Koreksi baris-baris itu sebelum maju lagi ke rilis baru, atau pengiriman kepada mereka tetap mati. Koreksi ini benar karena hanya halaman yang menampilkan teks Indonesia yang bisa menyimpan versi itu:

```sql
-- Same session rule as the statement above: a superuser/BYPASSRLS role, or the app role with `app.current_tenant_id` set.
UPDATE awcms_commerce_push_preferences
   SET consent_text_locale = 'id'
 WHERE consent_text_locale = 'en' AND consent_text_version = 'draft-2026-10';
```

**Backup dan restore.** Pulihkan perangkat dan sesi pelanggan bersama dan deploy kunci cincin yang sama dengan yang menulis backup, atau ciphertext tak dapat dibaca. Setelah restore point-in-time ke saat lebih awal, logout yang terjadi kemudian hilang untuk kedua tabel: anggap semua perangkat patut dicurigai dan cabut semuanya.

## Web Push pelanggan: flag build storefront dan daftar periksa aktivasi (issue #431)

Issue #431 membangun sisi storefront dari [ADR-0048](adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.id.md): halaman pengaturan opt-in, service worker khusus push, dan penanganan keluar. Dua saklar independen harus menyala sebelum pembeli melihat apa pun, dan keduanya mati secara bawaan.

| Saklar                                              | Di mana                                                                                                                                                                                                                               | Mati berarti                                                                                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_CUSTOMER_PUSH=1` (juga `true`, `on`, `yes`) | **Saat build** storefront (`apps/storefront/.env.example`; argumen build Docker, diteruskan oleh `compose.production.yaml`). Hanya profil `toko`; diabaikan dengan peringatan di `berita` dan `landing`. Perubahan butuh build ulang. | Build tidak punya `/sw-notifikasi.js`, tidak ada `/akun/notifikasi`, tidak ada kartu di `/akun`.                                                           |
| Fitur commerce `customerPush` milik tenant          | CMS, `/admin/commerce-settings`, per tenant, saat permintaan                                                                                                                                                                          | Setiap rute push pelanggan menjawab `404` netral sebelum bearer diperiksa; kartu dan halaman tetap tersembunyi dan menyatakan "Notifikasi belum tersedia". |

**Yang ditambahkan flag build, dan tidak lebih.** Satu berkas worker, disajikan apa adanya dari origin storefront di URL tetap `/sw-notifikasi.js` (scope `/`, `Cache-Control: public, max-age=0, must-revalidate` dari `apps/storefront/server/penyaji.mjs`, tidak pernah di bawah path `/_astro/` yang immutable); halaman `/akun/notifikasi`; kartu tersembunyi. Worker hanya menangani `push` dan `notificationclick`: tanpa handler `fetch`, tanpa cache, tanpa panggilan jaringan, tanpa token, tanpa storage; ia menampilkan judul dan isi umum dari payload (dibatasi panjangnya), tidak pernah ikon atau gambar dari payload, dan hanya membuka `/akun`, `/akun/pesanan`, atau `/akun/pesan` di origin-nya sendiri. **Tanpa perubahan CSP**: kebijakan diturunkan dan `worker-src` jatuh ke `'self'`; `connect-src` sudah menyebut origin CMS yang dipanggil halaman. **Tanpa Firebase atau skrip pihak ketiga.** Storefront harus disajikan dari **origin-nya sendiri**, dipetakan sebagai domain aktif tenant, dan bukan origin CMS.

**Daftar periksa, berurutan (ADR-0048 bagian 9 dan D8).**

1. Sisi CMS dari [pengaturan operator di atas](#web-push-pelanggan-pengaturan-operator-gerbang-aktivasi-dan-runbook-issue-430-adr-0048): `PUSH_ENABLED=true`, `PUSH_PROVIDER=web_push`, pasangan VAPID, `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`; `GET .../account/push/subscriptions` yang diverifikasi dari origin storefront mengembalikan `capability.enabled: true` (bukan `push_not_configured` atau `origin_not_supported`).
2. Build storefront dengan `PUBLIC_CUSTOMER_PUSH=1`. Opsional tetapi disarankan bersamanya: `PUBLIC_INSTALL_HELP=1`, agar panduan iPhone bisa menautkan halaman Tambahkan ke Layar Utama lengkap ([#428](https://github.com/ahliweb/awcms-one/issues/428)).
3. Periksa worker yang ter-deploy: `curl -sI https://<storefront>/sw-notifikasi.js` menjawab `200`, tipe konten JavaScript, dan `max-age=0`; isinya tidak memuat listener `fetch`.
4. **Tinjauan penasihat hukum atas redaksi persetujuan** (`TEKS_PERSETUJUAN`, versi `draft-2026-10`, [`ui-ux.md`](ui-ux.id.md#notifikasi-pelanggan-pengaturan-opt-in-aktivasi-iphone-dan-keluar-yang-aman-issue-431)), dicatat oleh operator. Bila tinjauan mengubah satu kata, rilis kunci versi baru bersama konstanta CMS.
5. Matriks uji operator, lalu **UAT perangkat** pada iPhone fisik yang terpasang (iOS 16.4 atau lebih baru), Chrome di Android, dan Chrome di desktop ([`pengujian.md`](pengujian.id.md#web-push-pelanggan-bukti-pengujian-dan-gerbang-uat-perangkat-issue-431)); bukti per baris. Sebelum 1 sampai 5 terpenuhi, flag tenant tetap mati.
6. Nyalakan `customerPush` untuk tenant percontohan, lalu yang lain. Pengiriman adalah gerbang terpisah (#432).

**Rollback dan kill switch.** Matikan `customerPush` tenant (rute menjawab `404`, halaman dan kartu menyembunyikan diri pada pemuatan berikutnya, perangkat menjadi inert). Untuk menghapus fitur dari storefront, build ulang tanpa `PUBLIC_CUSTOMER_PUSH`: berkas worker, halaman, dan kartu hilang. Browser yang sudah terdaftar menyimpan chunk pembersih yang tidur dan dimuat malas, sehingga keluar atau berakhirnya sesi berikutnya tetap menghentikan langganannya; registrasi worker lamanya gagal pada pemeriksaan pembaruan terhadap berkas yang hilang dan browser membuangnya.

## Apa yang boleh menjangkau `apps/cms`: proses build, dan — sejak issue #30 — browser pembaca

|                                                         | Boleh menjangkau                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proses build (`astro build`)                            | API publik `apps/cms`, lewat HTTPS, dengan token build read-only                                                                                                                                                                                                                                                                                                                       |
| Container yang berjalan (`bun dist/server/penyaji.mjs`) | Tidak ada apa pun di luar dirinya sendiri — tidak ada `apps/cms`, tidak ada basis data, tidak ada panggilan jaringan eksternal jenis apa pun. Ini tidak berubah sejak increment 1                                                                                                                                                                                                      |
| Browser pembaca sendiri                                 | API anonim `apps/cms` `/api/v1/commerce/storefront/*`, di `PUBLIC_AWCMS_ORIGIN`, `mode: "cors"` / `credentials: "omit"` — tidak ada cookie, tidak ada bearer token, tidak pernah; dan, sejak issue #56, `POST /api/v1/analytics/collect` di origin yang sama, kali ini `credentials: "include"` (cookie kunci-pengunjung anonim, `httpOnly`, milik modul itu sendiri — lihat di bawah) |

CSP milik `apps/storefront/server/penyaji.mjs` sendiri kini diturunkan, bukan dikonfigurasi tangan — `img-src` dan `connect-src` membawa persis origin yang benar-benar dirujuk suatu build tertentu (gambar produk/media, dan `PUBLIC_AWCMS_ORIGIN`), divalidasi ulang saat server startup dan jatuh kembali ke `'self'`-saja pada artefak yang hilang/malformed mana pun; lihat [`docs/arsitektur.md`](arsitektur.id.md) untuk mekanisme lengkapnya. Setiap direktif CSP lain tetap `'self'`/`'none'` — tidak ada skrip atau embed pihak-ketiga yang diizinkan aplikasi ini, kecuali (issue #56) dua origin milik GA4 sendiri, dan hanya ketika `PUBLIC_GA_ID` dikonfigurasi — lihat "Dua sakelar" tepat di bawah ini.

## Analitik pengunjung: dua sakelar (issue #56)

`apps/storefront` selalu memasang beacon pengunjung first-party miliknya
sendiri (`apps/storefront/src/scripts/analitik.ts`, bagian "Visitor analytics and the
optional GA4 switch" di `apps/storefront/README.md`) di setiap halaman. Apakah
beacon itu benar-benar melakukan sesuatu yang teramati adalah dua sakelar
independen, di dua sisi berbeda repositori ini, dan seorang deployer yang
hanya menyetel satu akan mendapati kondisi setengah-jalan yang nyata namun
mudah terlewat:

1. **`VISITOR_ANALYTICS_ENABLED` milik `apps/cms`** (`apps/cms/.env.example`,
   `apps/cms/src/modules/visitor-analytics/README.md`) — mati secara default.
   Beacon storefront tetap terpicu apa pun keadaannya
   (`POST /api/v1/analytics/collect` selalu menjawab `202`, memang demikian
   desainnya — lihat docblock route itu sendiri), tetapi dengan sakelar ini
   mati, tidak ada yang dicatat: tidak ada session, tidak ada event, tidak
   ada rollup untuk dibaca bagian "Terpopuler" A3. Menyalakan sakelar
   teknis ini bukanlah keputusan basis-hukum/persetujuan yang disyaratkan UU
   PDP itu sendiri — lihat bagian "Privacy posture" modul tersebut.
2. **`PUBLIC_GA_ID` milik `apps/storefront`** (`apps/storefront/.env.example`)
   — tidak diset secara default. Murni aditif dan independen dari sakelar 1:
   GA4 adalah produk analitik Google sendiri yang terpisah, sehingga suatu
   deployment bisa menjalankan beacon first-party saja, GA4 saja (dengan
   hanya menyetel variabel ini — beacon tetap terpicu apa pun keadaannya, ia
   hanya tidak mencatat apa pun tanpa sakelar 1), atau keduanya bersamaan.

Tidak satu pun sakelar diwajibkan agar build berhasil; keduanya default ke
"mati", yang merupakan keadaan deployment baru repositori ini apa adanya.

## Origin storefront tenant yang di-seed harus didaftarkan di `awcms_tenant_domains`

API storefront anonim me-resolve tenant-nya dari header `Origin` browser pemanggil terhadap tabel `awcms_tenant_domains` milik `apps/cms` — origin yang tidak terdaftar di sana mendapat penolakan netral yang sama seperti kode pesanan yang tidak dikenal (lihat [`docs/api.md`](api.id.md)). `tools/seed-borneojek-mart.ts` mendaftarkan `mart.borneojek.com` dan `http://localhost:4321` (default dev repo ini sendiri) sebagai domain `active` yang diatestasi manual untuk tenant yang di-seed. Deployment yang melayani storefront dari origin berbeda harus mendaftarkan origin itu dengan cara yang sama sebelum checkout bisa bekerja sama sekali — ini langkah nyata yang mudah terlewat, bukan detail implementasi.

## Basis data lokal (issue #25)

`compose.yaml` di root repositori menyediakan `postgres:18.7` sekali-pakai untuk pengembangan lokal dan CI — bukan produksi (lihat "Penyediaan PostgreSQL produksi belum dilakukan" di bawah). Ia hanya membuat apa yang TIDAK dibuat migrasi SQL `apps/cms` sendiri: server itu sendiri, dan separuh `LOGIN` dari tiga role yang dibuat migrasi sebagai `NOLOGIN` dan tanpa password dengan sengaja (`apps/cms/sql/019_awcms_db_role_separation.sql` membuat `awcms_app`, `apps/cms/sql/022_awcms_db_worker_setup_roles.sql` membuat `awcms_worker`/`awcms_setup` — password adalah rahasia dan tidak pernah boleh ada di migrasi yang di-commit; lihat header masing-masing berkas). Setiap tabel, indeks, kebijakan RLS, dan `GRANT` tetap tugas migrasi. `docker/postgres-init/01-create-least-privilege-roles.sh` melakukan satu hal yang sengaja tidak dilakukan migrasi, dan tidak lebih — headernya sendiri menjelaskan mengapa menduplikasi satu `GRANT` di sini akan melenceng begitu satu migrasi mempersempit atau melebarkannya.

Urutan lengkap, berurutan, dengan nilai nyata (`cp .env.example .env` di root, `cp apps/cms/.env.example apps/cms/.env` dulu — lihat masing-masing berkas untuk apa yang perlu diedit):

```bash
cp .env.example .env                    # root — POSTGRES_*, AWCMS_*_PASSWORD, SEED_*
bun run db:up                           # postgres:18.7, project "awcms-one", host port 5433

# apps/cms/.env's own DATABASE_URL defaults to the OWNER/superuser shape on
# port 5432 — override it for THIS one command to point at the compose
# superuser on port 5433 instead. Never point apps/cms's own persisted
# DATABASE_URL at the owner: that role is a Postgres superuser and bypasses
# `FORCE ROW LEVEL SECURITY` outright.
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run db:migrate:cms

# One-off, only for a database that ran `db:migrate` against the `commerce`
# module's OLD sql/153-sql/168 file names (issue #72, ADR-0015): before its
# NEXT db:migrate, run
#   cd apps/cms && DATABASE_URL=<url> bun run db:commerce:renumber
# once. It updates the sixteen already-applied rows' recorded names/checksums
# to the new sql/901-sql/916 names; a fresh database (this one) needs it not
# at all, since it applies the new file names directly.

# db:migrate:cms kini juga menerapkan sql/917-sql/923 (increment 4, epic
# #32): skema akun/OTP/sesi pelanggan (917) plus grant purge worker-nya
# (918), seed template e-mail OTP turunan untuk tenant yang sudah ada (919),
# indeks unik parsial alamat-default-per-pelanggan (920), dan skema program
# afiliasi — termasuk orders.affiliate_id dan
# store_settings.affiliate_commission_rate (921), seed izinnya (922), serta
# grant purge worker-nya (923). Tidak ada yang dibutuhkan di luar langkah
# `db:migrate:cms` biasa di atas untuk menerapkan semua ini.

# Issue #57 — institusi "Daerah" pada taksonomi berita dan arsip
# /daerah/{slug} me-resolve kode/nama wilayahnya terhadap `idn_admin_regions`
# (ADR-0046), yang migrasinya hanya membuat SKEMA — baris wilayah
# sesungguhnya adalah langkah import + activate terpisah, perintah apps/cms
# sendiri (masih koneksi OWNER di atas; grant `awcms_worker` cukup, tapi
# koneksi owner yang sudah terbuka dari urutan ini juga bekerja):
cd apps/cms
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run idn-regions:import --commit          # mendarat `validated`, mencetak kode dataset
DATABASE_URL=postgres://awcms:awcms_dev_password@localhost:5433/awcms \
  bun run idn-regions:activate -- --dataset <kode yang dicetak di atas> --commit
cd ..

# Edit apps/cms/.env's DATABASE_URL to the LEAST-PRIVILEGE runtime role
# instead, matching root .env.example's documented defaults:
#   DATABASE_URL=postgres://awcms_app:awcms_app_dev_password@localhost:5433/awcms
# then, in a SECOND terminal, start the server this repo's seed script drives
# as an HTTP client — the same two-process pattern this document already
# uses for apps/storefront's own build verification below:
cd apps/cms && bun run dev              # or: bun run build && bun run start

# a THIRD terminal, from the repo root — idempotent, safe to re-run
bun run db:seed:cms
```

`tools/seed-borneojek-mart.ts` (`bun run db:seed:cms`) menjalankan `apps/cms` yang sedang berjalan dari langkah di atas sebagai klien HTTP dari permukaan `/api/v1/*` publiknya sendiri — antarmuka yang sama yang dipakai build `apps/storefront`, dan satu-satunya yang dijanjikan tetap stabil oleh issue #23/#26/#29. Setiap langkah idempoten (memeriksa baris sebelum membuatnya); menjalankannya ulang terhadap tenant yang sama tidak membuat apa pun baru dan keluar dengan 0. Per issue #29, ia men-seed:

- Tenant dan owner `borneojek-mart` (`POST /api/v1/setup/initialize`), dan origin storefront-nya di `awcms_tenant_domains` (lihat di atas).
- Katalog 8 kategori dan satu produk per `type` commerce (physical/service/subscription/digital, yang terakhir placeholder sintetis yang ditandai jelas), dengan field paritas BjekMart lengkap (gambar, varian, size chart, service form) dari `tools/seed-data/contoh/borneojek-mart/*.json`.
- Permukaan marketing: satu flash sale dengan satu produk, dua voucher, tiga testimoni, satu popup, dan store settings.
- Segelintir term/halaman/post blog dan profil situs, termasuk enam tautan sosial dan satu nomor WhatsApp.
- Satu pelanggan dengan dua pesanan pada state berbeda (`pending_payment`, `paid`), dibuat lewat jalur pembuatan-pesanan anonim itu sendiri — bukan backdoor — sehingga seed sekaligus membuktikan jalur itu bekerja.
- Kredensial mesin baca-saja — `storefront-build (baca-saja)` — bercakupan setiap permission `read` yang dipakai build `apps/storefront` untuk mengambil data: pembacaan commerce (katalog, marketing, dan order/customer/review) plus, sejak issue #57, pembacaan permukaan berita (post/taksonomi/institusi/halaman/ad placement blog, redirect SEO, profil situs, `idn-regions`, dan media object — setiap key disalin dari blok `authorize` file route yang benar-benar dipanggil storefront; daftar persisnya adalah `MACHINE_CREDENTIAL_PERMISSION_KEYS` di skrip). Inilah kredensial yang harus dibawa `AWCMS_API_TOKEN` di atas. **Cakupan direkonsiliasi saat dijalankan ulang, bukan sekadar dicek berdasarkan nama:** permukaan machine-credential tidak punya verba "perlebar cakupan" (`apps/cms/src/pages/api/v1/access/machine-credentials/` hanya mengekspos create dan `{id}/revoke`), jadi ketika tenant yang di-seed sebelum cakupan ini bertambah masih memegang kredensial bernama sama yang `allowedPermissionKeys`-nya berbeda dari daftar skrip, skrip mencabutnya dan menerbitkan yang baru — mencetak token baru sekali dengan baris `ACTION REQUIRED`, karena token lama gagal pada request berikutnya dan setiap tempat yang membaca `AWCMS_API_TOKEN` harus diperbarui sebelum build berikutnya. Kredensial yang cakupannya sudah cocok dibiarkan apa adanya.
- **Issue #57** — taksonomi referensi milik IA berita sendiri, dimodelkan dari struktur nyata seputarborneo (`include/nav_menu.php`'s `seputarborneo_taksonomi()`, diverifikasi 2026-09-18): pohon `category` 8-rubrik (politik, hukum, nasional, olahraga, wisata, daerah, mitra-borneo, umum) dengan 5 anak tematik milik umum plus satu anak `wisata-travel` (tabrakan slug `Wisata`/`WISATA` milik seputarborneo sendiri diselesaikan dengan cara ini — `awcms_blog_terms_slug_dedup`, `apps/cms/sql/035_awcms_blog_content_schema.sql`, unik pada `(tenant_id, taxonomy_type, slug)` tanpa komponen `parent_id`, sehingga satu pohon tidak bisa menampung dua slug `wisata`); direktori 27-institusi legislatif/eksekutif (`POST /api/v1/blog/institutions`) — daftar 24-kanal Mitra Borneo milik seputarborneo sendiri (`seputarborneo_nav_mitra()`) plus satu `Pemkab` telanjang untuk masing-masing 3 kabupaten yang tidak masuk daftar itu (Kotawaringin Barat, Sukamara, Barito Selatan), ditambahkan supaya seluruh 14 kabupaten/kota Kalteng — bukan hanya 11 yang kebetulan disebut daftar situs referensi — punya minimal satu institusi pembawa `regionCode`-nya, karena keanggotaan wilayah hanya lewat institusi (lihat temuan di bawah); setiap `regionCode`-nya di-resolve lewat NAMA terhadap `GET /api/v1/idn-regions/regions` pada saat seed (tidak pernah hard-code — inilah mengapa langkah `idn-regions:import`/`idn-regions:activate` di atas kini bagian dari urutan ini); 44 sample post berita — minimal dua per rubrik (8 rubrik utama DAN 6 anak umum, sehingga tidak ada arsip `/rubrik/*` yang kosong), dan setiap dari 27 institusi punya minimal satu post yang diarsipkan kepadanya lewat `institutionIds`, yang (karena keanggotaan wilayah hanya lewat institusi, lihat temuan di bawah) membuat seluruh 14 arsip `/daerah/*` dan 27 arsip `/mitra/*` ter-render dengan konten alih-alih empty state; isinya placeholder generik yang ditandai jelas (tanpa orang atau peristiwa nyata), tiga di antaranya membawa node Portable Text `videoNews` dengan id YouTube placeholder yang ditandai jelas, karena tidak ada id kanal seputarborneo nyata yang bisa diverifikasi; tiga halaman legal tambahan (`redaksi` — placeholder generik, SENGAJA bukan data perusahaan/personel seputarborneo sendiri; `pedoman-media-siber` — teks publik Dewan Pers, diporting; `disclaimer` — digenerikkan untuk tenant ini); dan 5 sample redirect ber-origin `legacy_blog` (`/news/{id}-{slug}.html` → bentuk `/blog/borneojek-mart/{slug}` milik CMS ini sendiri) yang menjalankan jalur legacy-redirect berbasis-baris `docs/routing.md`. **Ad placement adalah satu-satunya bagian dari langkah ini yang tidak membuat apa pun di deployment lokal/CI ini** — lihat "Apa yang masih TIDAK di-seed skrip ini, dan mengapa" di bawah.

**Sebuah temuan yang ternyata memengaruhi setiap halaman/post yang pernah di-seed skrip ini, bukan hanya milik issue #57 sendiri** — `createBlogPage`/`createBlogPost` selalu menulis `status: 'draft'`, dan sampai issue #57 tidak ada apa pun di skrip ini yang pernah mentransisikan keduanya melewati itu, sehingga `kebijakan-privasi`/`tos` dan 3 post BjekMart sendiri tidak pernah, dan akan tetap, tidak terlihat oleh build `apps/storefront` (predikat `blog/pages/public.ts` dan `getAllPosts()` milik `blog.ts` sama-sama mensyaratkan `published`). Ditemukan saat memverifikasi kriteria penerimaan issue #57 sendiri "me-render `/halaman/redaksi`"/"me-render `/berita`" terhadap CMS lokal yang BENAR-BENAR di-seed, bukan stub (yang fixture-nya data kalengan yang sudah published dan tidak pernah menjalankan jalur ini). Diperbaiki untuk setiap halaman/post yang dibuat skrip ini, ke depan maupun saat dijalankan ulang terhadap tenant yang sudah di-seed.

Ia mencetak password owner dan token kredensial mesin persis sekali, pada run yang membuatnya (atau, untuk token, pada run yang merotasinya — lihat butir kredensial di atas) — tidak ada yang disimpan skrip ini di mana pun.

### Celah yang diketahui: `SETUP_DATABASE_URL` / `awcms_setup` kekurangan grant yang dibutuhkan

Ditemukan selama pengembangan issue #26: role `awcms_setup` (yang dimaksudkan `SETUP_DATABASE_URL` untuk membatasi cakupan wizard setup satu-kali) tidak punya grant pada `awcms_principals` — `sql/112` memberi grant tabel itu hanya ke `awcms_app`. Mengonfigurasi `SETUP_DATABASE_URL` seperti yang didokumentasikan upstream karena itu membuat wizard setup 500. Urutan di atas mengatasinya dengan membiarkan `SETUP_DATABASE_URL` tidak diset sama sekali (wizard kemudian berjalan di bawah `DATABASE_URL` `apps/cms` yang sudah dikonfigurasi) — ini alur lokal yang didokumentasikan, bukan perbaikan. Diajukan sebagai issue upstream `ahliweb/awcms`; bukan sesuatu yang bisa diperbaiki migrasi repositori ini sendiri, karena `sql/112` adalah kode upstream yang di-embed lewat subtree.

Membuktikan katalog yang di-seed bisa dilayani:

```bash
curl -H "Authorization: Bearer <AWCMS_API_TOKEN printed above>" \
     -H "x-awcms-tenant-id: <tenantId printed above>" \
     http://localhost:4321/api/v1/commerce/products

cd apps/storefront && AWCMS_API_URL=http://localhost:4321 \
  AWCMS_API_TOKEN=<token> SITE_URL=http://localhost:4321 bun run build
```

`bun run build` me-render satu halaman per produk yang di-seed plus indeks katalog, permukaan marketing, dan konten berita yang di-seed.

```bash
bun run db:down                         # hentikan container, simpan volume
bun run db:reset                        # hapus volume juga — bersih total
```

### Gotcha Postgres 18, dicatat agar orang berikutnya tidak kehilangan satu jam untuknya

Image resmi `postgres:18` menolak volume yang di-mount langsung di `/var/lib/postgresql/data` — layout pra-18 yang sudah tidak dipakainya lagi. `compose.yaml` sebagai gantinya me-mount volume bernama itu di `/var/lib/postgresql`. Jika suatu saat edit ke `compose.yaml` memindahkan mount point itu kembali, `bun run db:up` gagal langsung alih-alih menjalankan server yang rusak.

### Apa yang masih TIDAK di-seed skrip ini, dan mengapa

Gambar produk, media slider, dan gambar bukti konfirmasi-pembayaran di-resolve lewat mekanisme referensi `media_library` yang sudah ada (lihat [`docs/cms.md`](cms.id.md)) tapi tidak diunggah lewat sesi R2 nyata di sini — `tools/seed-assets/` membawa SVG placeholder kecil buatan-sendiri alih-alih foto nyata, dan endpoint unggah bukti-pembayaran anonim selalu menjawab `503 MEDIA_UNAVAILABLE`. Tarif kurir RajaOngkir dan payment gateway tidak punya field pada endpoint mana pun yang diekspos `apps/cms` hari ini, by design — lihat [ADR-0010](adr/0010-manual-payment-and-alternative-courier-first-gateways-via-outbox.id.md) dan [issue #33](https://github.com/ahliweb/awcms-one/issues/33). Akun pelanggan tidak di-seed — pelanggan yang di-seed tidak punya password, cocok dengan [ADR-0009](adr/0009-guest-checkout-by-order-code-and-phone.id.md) dan [issue #32](https://github.com/ahliweb/awcms-one/issues/32).

**Ad placement (issue #57) adalah satu-satunya resource yang sama sekali tidak bisa dibuat skrip ini secara lokal**, dan ini celah yang lebih berat dari SVG-placeholder di atas: tidak seperti gambar produk, `mediaObjectId` pada `POST /api/v1/news-portal/ad-placements` WAJIB diisi dan diperiksa keberadaan/statusnya terhadap `awcms_news_media_objects` (`ad-placement-reference-validation.ts`) — hanya media object berstatus `verified`/`attached` yang memenuhinya, dan mencapai `verified` butuh `finalizeNewsMediaUploadSession` melakukan `GET` R2 sungguhan + checksum, yang butuh `NEWS_MEDIA_R2_*` dikonfigurasi. Stack compose lokal/CI repositori ini hanya menyediakan PostgreSQL, tidak ada penyimpanan objek kompatibel-R2/S3. `tools/seed-data/contoh/borneojek-mart/ad-placements.json` dan empat PNG placeholder berukuran-benar di bawah `tools/seed-assets/` (`ad-728x90.png`/`ad-970x250.png`/`ad-300x250.png`/`ad-300x600.png`) ada supaya langkah `ensureAdPlacements` skrip seed benar-benar membuat ke-12nya begitu satu deployment SUDAH mengonfigurasi `NEWS_MEDIA_R2_*` (`sidebar_middle` memakai kreatif 300x600 — slot `kiri-tengah` seputarborneo adalah unit half-page — dua slot sidebar lainnya 300x250). Secara lokal ia mencetak satu baris skip yang menjelaskan, menghitung placement yang benar-benar belum diterapkan, alih-alih 12 kegagalan, dan tidak membuat apa pun. **Degradasi itu dicadangkan untuk persis satu penolakan:** `502 PROVIDER_ERROR` dari route create-session ("News media R2 storage is not configured for this deployment", `apps/cms/src/pages/api/v1/media/news-images/upload-sessions/index.ts`), satu-satunya sinyal bahwa deployment sama sekali tidak punya R2. Kegagalan media lain apa pun — penolakan mime/ukuran `400`, `403` pada PUT presigned, `422` atau `502` transien dari finalize, galat jaringan, `POST .../ad-placements` yang ditolak — adalah kegagalan nyata run itu atau aset-asetnya, dilaporkan per placement, dan membuat seed keluar non-nol; tidak pernah ditelan sebagai "tidak ada R2 di sini".

## Mengimpor seputarborneo (issue #58)

`tools/import-seputarborneo.ts` (`bun run import:seputarborneo`) adalah EXPORTER: ia membaca arsip MariaDB lama seputarborneo.com dan menulis berkas input yang dibutuhkan pipeline operator milik `apps/cms` sendiri untuk pekerjaan persis ini — `bun run blog:legacy:import` (`apps/cms/scripts/blog-legacy-import.ts`, Issue #599/ADR-0114 in upstream awcms). Ia tidak pernah melakukan panggilan jaringan dan tidak butuh `apps/cms` berjalan sama sekali; impor sesungguhnya berjalan DARI DALAM `apps/cms`, terhadap tenant `borneojek-mart` yang SAMA yang di-bootstrap [`tools/seed-borneojek-mart.ts`](#basis-data-lokal-issue-25).

**Dump tidak pernah disalin ke repositori ini, tidak pernah di-commit, dan tidak pernah dicetak ke console.** `tools/lib/mysql-dump-reader.ts` men-stream-nya — `Bun.file(...).stream()` lewat `DecompressionStream("gzip")` — satu baris sekaligus; arsip 228 MB (setelah dekompresi) tidak pernah ditahan utuh di memori, dan output console skrip ini hanya mencetak angka. Berkas yang ditulisnya di bawah `tools/out/seputarborneo/` (git-ignored) MEMANG membawa isi baris — itulah seluruh tujuannya, karena itu adalah format input `blog:legacy:import` sendiri — tapi tetap tinggal di mesin yang menjalankan export.

### Kenapa exporter, bukan klien API langsung

Versi awal tool ini memanggil `POST /api/v1/blog/posts` langsung. `blog:legacy:import` melakukan dua hal dengan benar yang tidak bisa dilakukan route publik mana pun: ia menerima `publishedAt` yang dipasok pemanggil untuk tanggal yang SUDAH LEWAT (dicek langsung — tidak ada route `blog/posts/*` yang bisa), dan ia menulis `legacy_source_id`/`legacy_source_system` (`sql/138`) sehingga run ulang idempoten lewat provenance, bukan tebakan dari slug. Ia juga mengonversi `bodyHtml` ke Portable Text sendiri; exporter ini tidak menduplikasi converter itu — setiap nilai `bodyHtml` yang ditulisnya adalah HTML lawas apa adanya, jadi apa yang ditolak pipeline itu persis apa yang ada di arsip.

### Runbook

```bash
# .env: set SEPUTARBORNEO_DUMP ke path absolut dump yang sudah dikompresi gzip.
bun run import:seputarborneo                     # menulis tools/out/seputarborneo/*, tanpa panggilan jaringan
bun run import:seputarborneo -- --limit=200       # batasi baris berita_red, untuk run pertama
```

Lalu, dari `apps/cms` (terhadap tenant yang SUDAH di-seed dan SUDAH berjalan — `bun run db:seed:cms` dan seed taksonomi seputarborneo, [issue #57](https://github.com/ahliweb/awcms-one/issues/57), dulu):

```bash
cd apps/cms

# 1. Preview (default — tidak ada yang ditulis tanpa --commit):
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo

# 2. Daftar unggah — setiap foto utama foto_berita DAN <img> inline mana pun
#    yang ditolak converter (ini daftar KANONIK, dari penolakan converter
#    sendiri; exporter ini tidak memindai ulang HTML-nya sendiri, supaya
#    tidak ada scanner kedua yang menyimpang dari yang penolakannya
#    sungguh-sungguh berarti):
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo \
  --images=upload-set.json
# Unggah setiap berkas lewat /admin/media, lalu bangun media-map.json:
# { "<src>": "<media object uuid>" }

# 3. Term — bangun term-map.json dari tools/out/seputarborneo/term-map-hints.json
#    (panduan MILIK exporter ini sendiri: term mana dari 8 term teratas B1,
#    atau anak UMUM mana, milik tiap 45 nama kategori lawas) plus
#    GET /api/v1/blog/terms live — { "<nama kategori lawas>": "<term uuid>" }.

# 4. Commit:
bun run blog:legacy:import --file=../tools/out/seputarborneo/posts.ndjson \
  --tenant=<uuid> --author=<uuid> --system=seputarborneo \
  --media-map=media-map.json --term-map=term-map.json --commit

# 5. Ulangi 1-4 untuk videos.ndjson (tidak ada featuredImageSrc, jadi langkah
#    2 hanya penting bila isi deskripsi video punya <img>; tidak ada
#    categories yang di-export untuk video — lihat "Apa yang TIDAK
#    dibawa" di bawah).

# 6. Redirect — redirects.json MILIK exporter ini SENDIRI, BUKAN
#    blog:legacy:redirects:import (lihat "Kenapa exporter ini membangun
#    redirect sendiri" di bawah). ~51.000 entri terhadap route yang menerima
#    200 per panggilan all-or-nothing berarti loop ~256 panggilan, jadi
#    exporter yang menjalankannya (`tools/lib/redirect-push.ts`); ia memakai
#    ulang AWCMS_BASE_URL/SEED_OWNER_*:
cd ..   # kembali ke root repo
bun run import:seputarborneo -- --push-redirects            # DRY RUN seluruh berkas: setiap chunk diposting
                                                            # dengan dryRun: true, tidak ada yang ditulis;
                                                            # penolakan per-entri dicetak, exit 1 jika ada
bun run import:seputarborneo -- --push-redirects --commit   # impor sungguhan, chunk demi chunk, masing-masing
                                                            # dengan Idempotency-Key turunan isi chunk itu
#    Crash atau chunk gagal di tengah run aman diulang dengan perintah yang sama:
#    CMS memutar ulang setiap chunk yang sudah ter-commit dari rekaman
#    idempotensinya (kunci sama + body sama -> 200 yang tersimpan) dan hanya
#    mengimpor sisanya. Run commit TIDAK dry-run dulu persis karena alasan itu —
#    dry run segar atas chunk yang sudah ter-commit akan melaporkan setiap baris
#    sebagai CONFLICT dengan dirinya sendiri.
#    JANGAN export ulang di antara dry run dan commit: berkas yang berubah berarti
#    kunci chunk berubah, dan chunk pertama yang tumpang tindih dengan impor
#    sebelumnya gagal keras dengan CONFLICT alih-alih diputar ulang.

# 7. Instansi — blog:legacy:import tidak punya mekanisme untuk men-set
#    institutionIds (lihat di bawah). Pass susulan MILIK exporter ini
#    SENDIRI menutup celah itu, lewat API publik, dari root repo:
bun run import:seputarborneo -- --assign-institutions

# 8. Verifikasi (dari apps/cms, terhadap sitemap atau daftar URL):
cd apps/cms && bun run blog:legacy:cutover:verify --tenant=<uuid> --urls=<path>
```

### Apa yang masih TIDAK bisa dilakukan `blog:legacy:import` — dan susulan yang tetap dijaga repositori ini

0. **Baris redirect itu sendiri.** Tidak ada skrip upstream yang menulis `awcms_seo_redirects`; satu-satunya jalan masuk adalah `POST /api/v1/seo/redirects/import`, dibatasi `MAX_REDIRECT_IMPORT_ITEMS` (200) per panggilan all-or-nothing dan mewajibkan `Idempotency-Key` di setiap panggilan. `--push-redirects` (langkah 6) adalah loop itu — diverifikasi terhadap berkas route-nya sendiri (`apps/cms/src/pages/api/v1/seo/redirects/import.ts`): body `{ redirects, dryRun }`, header `idempotency-key`, `results[].{index, ok, code, normalizedSourcePath, errors}` per-item pada envelope 200 maupun 400 `IMPORT_VALIDATION_FAILED`. Sebelum panggilan apa pun ia juga menjalankan normalisasi sumber (pelucutan query) milik route itu sendiri atas SELURUH berkas dan menolak pada duplikat pertama, karena route hanya mendeteksi duplikat di dalam satu chunk — duplikat lintas-berkas kalau tidak baru muncul sebagai `CONFLICT` di chunk berikutnya, setelah chunk sebelumnya sudah ditulis.
1. **`institutionIds`.** `main()` milik `blog:legacy:import` sendiri memanggil `syncPostTermAssignments` setelah tiap insert — tidak pernah `syncPostInstitutionAssignments`, dicek langsung terhadap `apps/cms/scripts/blog-legacy-import.ts` dan `legacy-import-directory.ts`. Artikel `DAERAH`/`MITRA BORNEO` karenanya terimpor TANPA instansi, dan sebuah post hanya mencapai `/daerah/{slug}`/`/mitra/{slug}` lewat satu (header `apps/storefront/src/pages/daerah/[slug].astro` sendiri) — keduanya adalah acceptance criterion issue #58 sendiri. `bun run import:seputarborneo -- --assign-institutions` (langkah 7 di atas) menutup ini: ia membaca ulang dump, me-resolve instansi tiap artikel `DAERAH`/`MITRA BORNEO` lewat nama, lalu `PATCH` `institutionIds` pada post yang sudah terimpor (ditemukan lewat `slug` hasil export-nya sendiri — tidak ada route pencarian-lewat-slug di API publik, jadi ia melakukan paging seluruh daftar post sekali).
2. **Byline lawas.** `--author=<uuid>` adalah SATU nilai untuk seluruh run; `legacy-import-record.ts` sama sekali tidak punya field author/sidecar per-baris. Kolom `user`/`admin` lawas dibuang seluruhnya oleh pipeline ini — celah nyata dan tak terhindarkan dari memakai tool operator sesuai maksudnya, bukan sesuatu yang bisa dikarang-karang exporter ini dengan field baru.

### Kenapa exporter ini membangun `redirects.json` sendiri, bukan `blog:legacy:redirects:import`

Skrip sejawat itu menurunkan path sumbernya lewat templating `{legacyId}`/`{slug}` — dengan `{slug}` adalah slug post TERSIMPAN (`listLegacyRedirectMappings`, dicek langsung). Untuk ~84 grup bentrok / ~171 baris yang disebut komentar `blog-legacy-import.ts` sendiri (dua artikel lawas berbagi judul), slug tersimpan membawa akhiran `-{legacyId}` yang ditambahkan `newPostSlug` milik exporter ini sendiri — tapi URL current-style lawas yang SESUNGGUHNYA dibangun dari judul polos tanpa akhiran, jadi redirect ber-template skrip sejawat itu akan salah persis untuk baris-baris itu. `redirects.json` di sini dibangun langsung dari `title` mentah untuk kedua bentuk URL lawas (bentuk hari ini `/news/{id}-{slug}.html` dan bentuk pra-2.0 `/news/{id}_{judul_dengan_underscore}.html`, yang disebut terakhir SAMA SEKALI tidak bisa dihasilkan `blog:legacy:redirects:import` — template-nya tidak punya placeholder `{title}`), menyasar `/blog/{tenantCode}/{slug}` dengan slug tersimpan akhir yang SAMA yang ditulis `blog:legacy:import`. `blog:legacy:redirects:import`, `blog:legacy:rubrik-redirects` (yang memutar ulang peta level-kategori `apps/cms/data/legacy-news-example/rubrik-redirects.json` yang SUDAH TER-COMMIT — aset upstream terpisah yang sudah ada duluan yang tidak disentuh exporter ini, dan BUKAN langkah runbook ini: "Mekanisme mana yang otoritatif untuk URL lawas tingkat kategori" di `docs/routing.md` menjelaskan kenapa modul berbasis aturan milik storefront mencakup URL-URL itu tanpa baris sama sekali), dan `blog:legacy:article-paths` (dibangun untuk cutover ber-edge-serve `ahliweb/awcms-astro`, dan secara eksplisit inert untuk `awcms_seo_redirects` — mekanisme milik repositori ini sendiri, sesuai `docs/routing.md`) tetap tersedia sebagai tool upstream; exporter ini sederhananya tidak membutuhkannya.

Dua keputusan bentuk di `redirects.json` ada semata karena cara CMS dan storefront mengonsumsi barisnya (ditemukan saat review PR #67):

- **`origin` adalah `legacy_blog`, bukan `import`.** `getLegacyRedirectRows()` milik `apps/storefront/src/lib/awcms/blog.ts` HANYA menyimpan baris `origin === "legacy_blog"` saat membangun `/index/pengalihan-legacy.json` (`docs/routing.md`, "Redirect lawas"); baris ber-origin `import` adalah aturan CMS yang sah tapi diam-diam tidak akan pernah dilayani storefront ini. `defaultOrigin: "import"` milik route impor hanya berlaku untuk body yang menghilangkan `origin`.
- **Sumber baris video adalah `/video/{id}-{slug}.html` sintetis tanpa query, bukan `/video/?video={id}-{slug}.html` yang sebenarnya.** CMS melucuti query string dari setiap sumber redirect saat menulis (`validateRedirectInput` → `normalizeRedirectPath` tanpa `keepQuery`), jadi URL sebenarnya dari ke-35 baris video akan tersimpan sebagai satu `/video` telanjang — chunk gagal dengan `DUPLICATE_IN_BATCH`, atau satu baris yang selamat me-redirect halaman daftar `/video` storefront ke satu post. Storefront menjawab URL masuk `?video={id}` yang sebenarnya berdasarkan id dari kunci sintetis itu (`docs/routing.md`, bagian yang sama). Satu kunci per video sudah cukup: aturan saat request mencocokkan berdasarkan id saja, jadi kunci kedua berpemisah garis bawah hanya akan jadi beban mati.

### Apa yang SAMA SEKALI TIDAK dibawa

- **Byline lawas** (lihat di atas).
- **Pemutar video ter-embed.** `berita_vid` tidak punya field content-block di `legacy-import-record.ts` — hanya `bodyHtml`. `videos.ndjson` menambahkan link polos `<a href="https://youtu.be/{id}">` setelah teks deskripsi video, bukan blok `videoNews` ter-embed; converter menerima link (tidak seperti `<iframe>`, yang ditolaknya mentah-mentah), jadi video terimpor sebagai artikel dengan link untuk menontonnya, bukan pemutar.
- **Penempatan iklan** (`ikl_online`) dan **logo instansi** (`logo`, untuk `logo_media_id` [issue #59](https://github.com/ahliweb/awcms-one/issues/59)) — exporter ini hanya membaca jumlah barisnya untuk ringkasan; membuat penempatan butuh `mediaObjectId` terverifikasi (`POST /api/v1/news-portal/ad-placements`), dan `awcms_blog_institutions.logo_media_id` belum ada di `apps/cms` repositori ini.
- **Run produksi penuh** (seluruh ~25.490 baris `berita_red`, setiap video) sengaja ditunda melewati PR issue #58 sendiri — manager menjalankannya setelah issue #57 merge.

### `newsletter_subscribers`, dan semua yang lain yang tidak pernah dibaca exporter ini

`newsletter_subscribers` dihitung dan dilaporkan, tidak pernah diimpor — tidak ada catatan persetujuan yang bertahan dari formulir pendaftaran lawas. `users`, `counter`, `renungan_rmd`, `tanya_jawab`, dan `foto_berita` (tabel galeri) sama sekali tidak pernah dibaca — lihat tabel pemetaan `docs/kamus-data.md` untuk alasan masing-masing dikecualikan.

## Memindahkan stok commerce sebuah tenant ke ledger inventori (issue #282, [ADR-0038](adr/0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md))

Tenant dimulai di `counter` (satu hitungan stok per produk/varian seperti hari ini). Memindahkannya ke ledger `inventory` hulu adalah satu perintah operator per tenant; tidak ada yang berubah pada deployment dan tidak perlu downtime.

1. **Deploy** rilis (menerapkan `sql/947`; mode bawaan `counter`, sehingga belum ada yang berubah). Untuk tenant yang lebih tua dari izinnya, jalankan `bun run identity-access:permissions:backfill` agar owner-nya mendapat `commerce.inventory.{read,configure}` (dan kunci `inventory.*` hulu, `sql/170`).
2. **Aktifkan modul `inventory`** untuk tenant (cut-over menolak bila tidak; `commerce` kini bergantung padanya) dan buat **lokasi penjualan** di `/admin/inventory` (aktif). Satu lokasi, tempat commerce menjual.
3. **Dry-run.** `cd apps/cms && bun run commerce:inventory:cutover --tenant <uuid-tenant> --location <uuid-lokasi>`. Ia menjalankan seluruh jalur — kunci mode eksklusif, satu `opening` per unit stok, flip, verifikasi — lalu **menggulung baliknya**, mencetak jumlah unit/opening/nol. Unit berstok nol tidak mendapat opening (ledger menolak mutasi nol dan saldo yang belum bergerak terbaca `0`); produk yang punya varian bukan unit, varian-variannya yang unit.
4. **Commit.** Jalankan ulang dengan `--commit`. Dalam satu transaksi ia memposting opening (sumber `{commerce_inventory_opening, <tenantId>, <itemRef>}`), mengatur `inventory_mode = 'ledger'` dan lokasi, dan memverifikasi `stock` setiap unit terhadap ledger; selisih apa pun membatalkan dan menggulung balik. Pesanan yang sedang berjalan selesai dulu dan yang baru menunggu kunci; tidak perlu mengosongkan lalu lintas. Eksekusi kedua menjawab "sudah mode ledger".
5. **Dispatcher.** Pastikan `bun run domain-events:dispatch` berjalan (sudah wajib untuk loyalty dan entitlement): ia membawa `commerce.inventory_stock_cache_projector` yang menjaga hitungan etalase tetap benar ketika penerimaan, penyesuaian, atau transfer diposting di luar commerce. Sebelum berjalan, cache tertinggal oleh mutasi semacam itu; ledger tetap menolak penjualan berlebih.
6. **Pantau.** `GET /api/v1/commerce/inventory/reconciliation` seharusnya melaporkan `drift` kosong; `POST …/inventory/resync` memperbaiki halaman yang menyimpang dari ledger. Sejak itu perubahan stok adalah penerimaan, penyesuaian, atau transfer di `/admin/inventory`; suntingan produk/varian atau CSV yang mengubah `stock` dijawab `409 STOCK_MANAGED_BY_INVENTORY`.

**Rollback.** `POST /api/v1/commerce/inventory/rollback` (`commerce.inventory.configure`) mengembalikan mode ke `counter`; cache sudah memegang hitungan terakhir hasil ledger dan jalur penghitung melanjutkan darinya. Jangan menonaktifkan lokasi penjualan selagi tenant di ledger: setiap penjualan dan restock akan dijawab `409 INVENTORY_UNAVAILABLE` dan job kedaluwarsa akan membiarkan pesanan tertunda.

### Menerima barang ke lokasi penjualan (issue #283)

Pembelian dan penerimaan adalah modul `procurement` hulu (pemasok, dokumen `receive` / `supplier_return` / `requisition` / `transfer`). Agar penerimaan menggerakkan stok **etalase**: (1) **lakukan cut-over ke mode `ledger` lebih dulu** (di atas) - pada tenant `counter` penerimaan tercatat di ledger tetapi tidak pernah sampai ke stok commerce; (2) aktifkan modul `procurement` dan jalankan `bun run identity-access:permissions:backfill` agar pemilik yang sudah ada menerima izin `procurement.*`; (3) posting penerimaan **di lokasi penjualan**, atau di gudang lalu dokumen `transfer` ke lokasi penjualan (penerimaan di lokasi lain tidak mengubah etalase); (4) tiap baris memakai `itemType` `commerce.variant` (uuid varian) atau `commerce.product` (uuid produk tanpa varian), satuan `unit` - temukan uuid dengan `GET /api/v1/commerce/inventory/items?q=<sku atau nama>` (`commerce.inventory.read`); (5) biarkan `bun run domain-events:dispatch` berjalan, yang membawa penerimaan ke cache. Rujukan yang salah tidak gagal: ledger menerimanya. `GET /api/v1/commerce/inventory/reconciliation` mendaftarkan saldo seperti itu di `orphans` (`not_found`, `product_has_variants`, `wrong_unit`, `unknown_item_type`); balikkan dokumennya dan posting ulang dengan rujukan yang benar.

## Memindahkan WhatsApp commerce sebuah tenant ke antrean upstream (issue #393, [ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) "Cutover")

Tenant mulai pada mode `legacy`: OTP, struk, dan kampanyenya masuk ke outbox milik commerce sendiri (`awcms_commerce_whatsapp_messages`, dikuras `commerce:whatsapp:dispatch`). Memindahkannya ke antrean upstream `whatsapp_delivery` adalah satu perintah operator per tenant, tanpa downtime dan tanpa baris yang disalin: dispatcher lama menguras yang sudah terantre, hanya pesan baru yang masuk ke antrean baru, dan perintah menolak sampai antrean lama tidak memegang apa pun yang sedang berjalan. Tenant berada tepat dalam satu mode pada satu waktu.

**Sebelum tenant pertama (sekali per deployment).**

1. **Deploy** rilisnya (`sql/1028` menyemai `commerce.whatsapp_mode.{read,manage}`; setiap tenant tetap `legacy`). Untuk tenant yang lebih tua dari izin ini jalankan `bun run identity-access:permissions:backfill`.
2. **Konfigurasikan kanal upstream** di lingkungan CMS DAN sidecar jobs: `WHATSAPP_ENABLED=true`, `WHATSAPP_PROVIDER` (`fonnte`, `meta`, atau `log`) beserta kredensialnya, dan `WHATSAPP_RECIPIENT_HASH_KEYS` (`openssl rand -base64 32`, lihat `apps/cms/.env.example`). Pastikan `whatsapp:dispatch` berjalan (setiap 2 menit, `whatsapp:queue:purge` di sampingnya). **Biarkan `COMMERCE_WHATSAPP_ENABLED=true` dan `commerce:whatsapp:dispatch` tetap berjalan**: keduanya menguras baris legacy setiap tenant, sudah di-flip atau belum.
3. **Aktifkan modul `whatsapp_delivery`** untuk tenant.
4. **Putuskan celah yang diketahui** ([ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md)): kampanye butuh opt-in tiap penerima di penyimpanan consent upstream (`/admin/whatsapp`), jadi impor dulu nomor tenant yang opt-in atau terima bahwa tidak ada kampanye WhatsApp yang terkirim; `WHATSAPP_PROVIDER=meta` menggagalkan setiap pesan commerce sampai template membawa identitas template provider, jadi pakai `fonnte` atau tunggu itu; struk multi-baris yang panjang diratakan dan dipotong pada 1.000 karakter; batas lajunya berbeda (10 per penerima per jam, 5 untuk OTP, 2.000 per tenant).

**Per tenant.** Jalankan perintah dari `apps/cms` **dengan berkas lingkungan yang sama dengan job `whatsapp:dispatch`** (pemeriksaan kanal membaca lingkungan proses yang menjalankannya), sebagai role web (`DATABASE_URL` = `awcms_app`).

```bash
# 1. Di mana tenant sekarang, dan apa yang akan dihadapi flip saat ini?
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status

# 2. Latihan. Tidak menulis apa pun (tanpa perubahan mode, tanpa audit event). Baca peringatannya, lalu tambahkan --ack-warnings.
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --to upstream --reason "Cutover gelombang 1" --ack-warnings --dry-run

# 3. Terapkan. --wait melakukan polling (dry run, setiap 5 dtk) sampai antrean legacy kosong, lalu membuat satu percobaan sungguhan.
bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --to upstream --reason "Cutover gelombang 1" --ack-warnings --wait 600 \
  --operator "<nama Anda>" | tee evidence-<tenant-uuid>.json
```

Keluarannya SATU dokumen JSON di stdout (simpan bersama catatan perubahan) dan satu kalimat di stderr. Kode keluar 0 = di-flip, akan di-flip, atau sudah di mode itu; 1 = ditolak; 2 = penggunaan salah atau tenant tidak dikenal. Keputusan yang sama adalah `POST /api/v1/commerce/whatsapp/mode` (`{ "to", "reason", "from"?, "acknowledgeWarnings"?, "dryRun"? }`, `Idempotency-Key`, step-up terbaru untuk flip sungguhan) dan `GET` untuk status; keduanya diaudit di bawah `commerce.whatsapp_mode.{read,manage}`.

**Arti sebuah penolakan.** Flip ditolak, dan hanya percobaan yang ditolak yang diaudit, ketika:

| `refusal.code`               | Penyebab                                                                                                                                                                                                                                                                         | Yang dilakukan                                                                                                                                                                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DRAIN_PENDING`              | Antrean yang ditinggalkan memegang baris non-terminal. Catatan memberi jumlah per status dan umur baris tertua. Untuk rollback hanya baris milik commerce di antrean upstream yang dihitung (baris modul lain ditampilkan di `queues.upstreamScope` dan tidak pernah memblokir). | Tunggu dispatcher lama (`commerce:whatsapp:dispatch` setiap 2 menit), atau pakai `--wait`. Baris yang tertahan `queued` dengan `next_attempt_at` yang jauh adalah gangguan provider: perbaiki provider, jangan di-flip mengitarinya. Untuk tetap rollback saat gangguan, lihat **Rollback** di bawah. |
| `TARGET_CHANNEL_UNAVAILABLE` | Antrean yang dimasuki tidak dapat mengirim: flag aktifnya mati, modul mati untuk tenant, key ring hash penerima atau provider tidak ada. `blockers` mendaftar semua penyebab.                                                                                                    | Perbaiki lingkungan atau aktifkan modul, lalu jalankan ulang.                                                                                                                                                                                                                                         |
| `WARNINGS_NOT_ACKNOWLEDGED`  | Flip ke `upstream` selalu membawa peringatan (`warnings` mendaftarnya).                                                                                                                                                                                                          | Baca, lalu ulangi dengan `--ack-warnings`.                                                                                                                                                                                                                                                            |
| `MODE_CHANGED`               | `--from <mode>` tidak cocok dengan mode tenant saat ini.                                                                                                                                                                                                                         | Baca ulang mode.                                                                                                                                                                                                                                                                                      |

**Catatan bukti** (`awcms.commerce.whatsapp_mode_flip/v1`): `tenantId`, `from`, `to`, `outcome` (`flipped`, `would_flip`, `unchanged`, `refused`), `dryRun`, `reason`, `at`, `surface` (`cli`/`api`) dan `operator`, `queues.legacy` dan `queues.upstream` (`countsByStatus`, `nonTerminal`, `oldestNonTerminalAgeSeconds`; upstream hanya menghitung baris non-terminal milik commerce) serta `queues.upstreamScope` (`unrelatedNonTerminal`, `commerceCountExact`), `channel` (flag, NAMA provider, tidak pernah kredensial), `channelEnvironmentNotice`, `force` (`requested`, `applied`, `bypassedNonTerminal`), `consent` (`commerceMarketingOptIns`, `upstreamGrantedConsents`), `blockers`, `warnings`, `warningsAcknowledged`, `refusal`, `auditEventId` (baris `awcms_audit_events`, `whatsapp_mode.flip`, `whatsapp_mode.flip_forced` atau `whatsapp_mode.flip_refused`), dan `correlationId`.

**Setelah flip.** (1) Kirim satu OTP sungguhan ke nomor yang Anda pegang dan pastikan tiba; flip tidak memverifikasi kredensial. (2) `GET /api/v1/commerce/whatsapp/mode` (atau `--status`) harus menunjukkan `mode: upstream` dan `queues.legacy.nonTerminal: 0`; baris legacy tetap sebagai riwayat sampai `commerce:whatsapp:purge` menghapusnya setelah masa retensi. (3) Pantau `/admin/whatsapp` untuk pesan pertama tenant. Layar WhatsApp commerce tetap hanya menampilkan baris legacy.

**Dari mana pemeriksaan lingkungan dibaca (CLI dan API).** `WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_ENABLED`, `WHATSAPP_PROVIDER` dan `WHATSAPP_RECIPIENT_HASH_KEYS` dibaca dari lingkungan proses yang menjalankan flip: shell Anda untuk CLI, **proses server web (CMS)** untuk `POST` / `GET /api/v1/commerce/whatsapp/mode`. Dispatcher yang benar-benar mengirim (`whatsapp:dispatch`, `commerce:whatsapp:dispatch`) adalah proses terpisah, biasanya kontainer terpisah. Pemeriksaan yang lolos tidak membuktikan lingkungan mereka, dan penolakan bisa saja tentang variabel yang hanya tidak dimiliki proses yang Anda tanya. Jalankan CLI dengan berkas lingkungan dispatcher; API menjawab untuk proses web. Kedua permukaan mengatakannya di `channelEnvironmentNotice` (CLI juga mencetaknya di stderr). Selalu akhiri dengan pesan uji sungguhan.

**Rollback.** `bun run commerce:whatsapp:cutover --tenant <uuid> --to legacy --reason "<mengapa>" --wait 600` (atau `POST` dengan `"to": "legacy"`). Simetris: ditolak sampai antrean **upstream** tidak memegang baris non-terminal **milik commerce** untuk tenant, dan ditolak selama `COMMERCE_WHATSAPP_ENABLED` mati di proses. Baris modul lain di antrean bersama itu (pengingat booking) dilaporkan di `queues.upstreamScope.unrelatedNonTerminal` dan tidak memblokir. Pesan yang sudah ada di antrean upstream tidak pernah disalin kembali.

**Rollback saat gangguan provider (override).** Jika pesan commerce sendiri tertahan di antrean upstream (biasanya `retry_wait` di belakang provider yang gagal) dan tidak akan terkuras, rollback dapat dipaksa: `--to legacy --force --operator "<nama Anda>"` (CLI mewajibkan nama operator), atau `POST` dengan `"to": "legacy", "force": true` (izin `manage`, step-up terbaru dan `Idempotency-Key` yang sama seperti flip sungguhan mana pun; `400` bila `"to": "upstream"`). Ia melewati pemeriksaan pengurasan dan tidak ada yang lain: kanal legacy yang mati tetap menolak. Ia diaudit sebagai `whatsapp_mode.flip_forced` dengan jumlah pesan yang dilewati, dan `force.applied` pada bukti menyatakan apakah ia benar-benar melewati sesuatu. Pesan-pesan itu **tidak** disentuh: dispatcher upstream terus mengerjakannya, sehingga terlambat, bukan hilang dan bukan ganda; OTP membawa kedaluwarsanya sendiri dan tidak pernah dikirim terlambat, tetapi dokumen atau pemberitahuan pesanan dapat tiba setelah pembeli dikabari lewat legacy. Pakai `--dry-run --force` dulu untuk melihat jumlahnya. Jika provider hanya lambat, menunggu tetap jawaban yang lebih baik.

## Runbook staging: penyedia WhatsApp default yang dapat dikonfigurasi tenant (StarSender atau Meta) untuk commerce (issue #466)

Ini runbook penerimaan sisi commerce untuk produk yang tenant-nya memilih **StarSender atau Meta Cloud API resmi sebagai pengirim WhatsApp default**. Runbook ini tidak menambah kode: pemilihan pengirim, adapter StarSender, dan pengikatan nomor Meta adalah milik `whatsapp_delivery` dan `channel_accounts` upstream (ahliweb/awcms#1139 sampai #1143), dan commerce hanya menjangkaunya lewat mode `upstream` per tenant dari [ADR-0047](adr/0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md). Default penyedia adalah **konfigurasi deployment dan produk**: template ini tidak mengirim `WHATSAPP_PROVIDER=starsender`, `WHATSAPP_STARSENDER_ENABLED=true`, maupun kunci penyedia apa pun, di profil build mana pun (`tests/template-tanpa-starsender.test.mjs`). Untuk operasi upstream lihat [`apps/cms/docs/awcms/starsender-adapter-runbook.md`](../apps/cms/docs/awcms/starsender-adapter-runbook.md) dan [`apps/cms/docs/awcms/whatsapp-meta-enable-runbook.md`](../apps/cms/docs/awcms/whatsapp-meta-enable-runbook.md); bagian ini hanya menambahkan apa yang diubah commerce.

**Apa itu StarSender, dengan kata-kata yang harus diulang operator.** StarSender adalah gateway WhatsApp **tidak resmi**. Ia tidak bersertifikat Meta, sebuah nomor dapat dibatasi atau diblokir, dan jawaban `success` hanya berarti StarSender menerima permintaan. AWCMS tidak pernah melaporkan pesan seperti itu sebagai terkirim atau terbaca. Jangan menyebutnya kepada tenant sebagai resmi, aman, atau bebas blokir. Meta Cloud API adalah kanal resmi dengan aturan lebih ketat: nomor Meta milik tenant hanya mengirim template yang disetujui pada WABA-nya sendiri, dan teks bebas hanya di dalam jendela layanan pelanggan 24 jam.

**Batas commerce yang diketahui.** Empat template commerce (`commerce.customer_otp`, `commerce.order_paid`, `commerce.campaign`, `commerce.document`) belum membawa template penyedia Meta, sehingga tenant yang defaultnya **nomor Meta milik tenant** mendapat pemisahan berikut dari `decideMetaSend` upstream: `commerce.campaign` (pemasaran) ditolak dengan `TEMPLATE_NOT_APPROVED`, sedangkan `commerce.customer_otp`, `commerce.order_paid` dan `commerce.document` ditolak dengan `OUTSIDE_SERVICE_WINDOW` kecuali pembeli menulis ke nomor itu dalam 24 jam terakhir, dan dalam kasus itu ketiganya **dikirim sebagai pesan sesi teks bebas** (jadi OTP dan pemberitahuan pesanan dapat keluar lewat nomor Meta). Operator yang tidak menginginkannya jangan menjadikan nomor Meta sebagai default tenant (gunakan perangkat StarSender atau pengirim deployment). Commerce **tidak** meneruskan `senderAccountId`: setiap pesan commerce memakai kebijakan pengirim default tenant. Memilih pengirim per kampanye adalah issue #458 dan **tertunda**: baris kampanye multi-pengirim di bawah belum dapat diuji.

### 1. Prasyarat (staging, bukan deployment referensi)

1. Tenant staging dalam mode `upstream` (cutover di atas), dengan basis data staging. Jangan pernah mendaftarkan perangkat, token, atau data pelanggan asli sebuah produk di deployment referensi repositori ini ([ADR-0024](adr/0024-awcms-one-is-template-only-derived-apps-own-their-backend.md)).
2. `WHATSAPP_ENABLED=true`, `WHATSAPP_RECIPIENT_HASH_KEYS`, `CHANNEL_ACCOUNTS_ENABLED=true`, dan `CHANNEL_SECRETS_ENCRYPTION_KEYS` di environment **CMS dan** sidecar jobs (`whatsapp:dispatch`). Proses web CMS memerlukan key ring untuk menulis kredensial, dan upstream membatasi ring itu ke empat job (`channel-accounts:secrets:rekey`, `telegram-engagement:dispatch`, `social-publishing:dispatch`, `whatsapp:dispatch`); lihat `apps/cms/.env.example`.
3. Khusus StarSender: `WHATSAPP_STARSENDER_ENABLED=true` di kedua environment yang sama. Mati adalah default dan keadaan aman.

### 2. Pengakuan risiko (StarSender)

1. Redaksinya adalah **keputusan pemilik bisnis**. Upstream mengirimkannya belum disetujui, sehingga sebelum perubahan yang ditinjau menyetujuinya `POST /api/v1/channel-accounts/risk-acknowledgements` menjawab `409 RISK_TEXT_NOT_APPROVED` dan tidak ada perangkat yang bisa dihubungkan. Itu perilaku staging yang benar; jangan dielakkan.
2. Setelah disetujui, setiap operator membaca teksnya (`GET .../risk-acknowledgements?provider=starsender`) dan mencatat pengakuan **miliknya sendiri** dengan `textVersion` yang ia baca (perlu step-up segar). Tidak ada yang mengaku atas nama orang lain.
3. Catat versi teks dan SHA-256-nya (dikembalikan bersama pengakuan) di catatan perubahan. Versi teks baru membatalkan semua pengakuan sebelumnya.
4. Mencabut pengakuan terakhir tenant menurunkan semua perangkat StarSender yang terhubung sekaligus dan menolak setiap pengiriman.

### 3. Mendaftarkan perangkat dan default

1. Daftarkan tiap perangkat (`provider: starsender`, `accountKind: device`, `authMode: device_key`) dan tulis kuncinya dengan `PUT .../accounts/{id}/credential` (hanya tulis). Lalu catat bukti kapabilitas `dm`, dan operator **mengesahkan** perangkat (`POST .../attest-device`, disahkan operator, tidak diverifikasi: StarSender tidak punya panggilan status).
2. Tetapkan default tenant dengan `PUT /api/v1/whatsapp/sender-policy` (atau "jadikan default" di layar akun). Ini hanya mengubah pesan **berikutnya**: pesan yang sudah antre mempertahankan pengirim dan versi kebijakan saat ia diantrekan. Pemeriksaan staging: antrekan satu pesan, ubah default, antrekan satu lagi, lalu pastikan kedua baris membawa dua pengirim (`GET /api/v1/whatsapp/senders`, atau `sender_account_id` pada baris).
3. Tenant kedua mempertahankan defaultnya sendiri; id akun satu tenant yang dikirim tenant lain ditolak sebagai pengirim tak dikenal.

### 4. Pengiriman canary

1. Hanya ke **penguji internal yang sudah memberi persetujuan** untuk tujuan dan merek itu, dengan nomor yang Anda kendalikan. Jangan daftar pelanggan, jangan CSV hasil impor (impor bukan persetujuan).
2. Kirim satu pesan keamanan (OTP pelanggan), satu transaksional, dan, hanya untuk penguji yang setuju, satu pemasaran. Pastikan masing-masing tiba lewat perangkat yang **dimaksud** dan baris antrean menunjukkan `sent`. Untuk StarSender, `sent` berarti diterima gateway; pastikan kedatangan di ponsel, karena tidak ada laporan pengiriman.
3. Pastikan jejak audit dan event hanya membawa penerima **tersamarkan** (tanpa nomor, kunci perangkat, atau id perangkat). Uji integrasi `commerce-whatsapp-sender-matrix.integration.test.ts` menegaskan hal yang sama di setiap rilis.

### 5. Rotasi token (kunci perangkat)

Tulis kredensial lagi (`PUT .../accounts/{id}/credential`). Perangkat kembali ke `pending` (`CREDENTIAL_REPLACED`) dalam transaksi yang sama dan **tidak mengirim apa pun sampai disahkan lagi**: jadwalkan rotasi saat baris antrean boleh menunggu, atau terima bahwa baris itu gagal permanen. Untuk key ring enkripsinya sendiri (`CHANNEL_SECRETS_ENCRYPTION_KEYS`): tambahkan kunci di depan, deploy, jalankan `bun run channel-accounts:secrets:rekey`, pastikan tidak ada yang tersisa di bawah id kunci lama, baru hapus. Kunci yang dipakai dua perangkat adalah salah konfigurasi.

### 6. Menonaktifkan dan rollback

| Lingkup                     | Tindakan                                                                                                    | Efek                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Satu perangkat              | `PATCH .../accounts/{id}` dengan `status: disabled`, atau `POST .../disconnect` (menghapus kunci tersimpan) | Baris antrean ke perangkat itu gagal permanen. Tidak ada yang dialihkan ke perangkat atau penyedia lain.         |
| Pemakaian StarSender tenant | Cabut pengakuan                                                                                             | Semua perangkat terhubung turun status dan setiap pengiriman ditolak seketika.                                   |
| Deployment                  | Hapus `WHATSAPP_STARSENDER_ENABLED` di environment CMS dan jobs, restart keduanya                           | Enqueue menolak dengan `SENDER_UNAVAILABLE`, baris antrean gagal saat dispatch, penyedia tidak pernah dipanggil. |
| Kanal commerce              | Balikkan tenant ke `legacy` (`commerce:whatsapp:cutover --to legacy`, lihat di atas)                        | Pesan baru masuk ke outbox commerce sendiri dan penyedianya. Menunggu antrean upstream kosong.                   |

Perangkat yang diblokir atau dibatasi: nonaktifkan, pindahkan default ke perangkat terverifikasi (default baru hanya memengaruhi pesan baru), baru daftarkan ulang. Jangan pernah memutar antar perangkat untuk melewati batas; platform tidak punya fitur itu dan rotasi pengirim untuk menghindari kebijakan penyedia adalah non-goal.

### 7. Pemilihan Meta secara manual

Meta dipilih oleh operator, tidak pernah lewat fallback. Prasyarat: nomor terdaftar di bawah kontainer WABA-nya, `bun run whatsapp:meta:preflight` keluar `0`, dan setiap template commerce yang harus lewat nomor itu punya template penyedia yang disetujui dan tercatat dengan bukti (lihat batas yang diketahui di atas). Lalu tetapkan default ke nomor Meta dengan `PUT /api/v1/whatsapp/sender-policy`; pesan baru mengikuti, yang sudah antre mempertahankan pengirimnya. Untuk kembali, tetapkan default ke sebuah perangkat atau `null` (pengirim deployment).

### 8. Gagal tertutup ketika StarSender belum siap

Default yang menunjuk perangkat StarSender saat adapter mati, perangkat tidak `connected`, pengakuan dicabut, atau bukti `dm` hilang akan **ditolak saat enqueue** dengan `SENDER_UNAVAILABLE`: commerce mengembalikan `enqueued: false`, tidak ada yang diantrekan, dan permintaan OTP pelanggan tetap menjawab seolah alamatnya tidak dapat dijangkau. Tidak ada fallback ke penyedia deployment, ke Meta, atau ke perangkat lain. Bedakan apa yang dibuktikan tiap lapisan: **persetujuan** (teks risiko, template Meta) adalah prasyarat yang dicatat orang; **kemampuan pengiriman** (perangkat disahkan, nomor terverifikasi, breaker tertutup) adalah keadaan operasional saat ini; **pengiriman** tidak pernah dibuktikan untuk StarSender dan hanya dilaporkan webhook Meta untuk nomor Meta milik tenant.

### 9. Matriks penerimaan, dan yang tertunda

| Baris                                                                                                                                                                           | Bukti                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Template tidak mengirim default atau kunci StarSender, di ketiga profil dan seed netral                                                                                         | `tests/template-tanpa-starsender.test.mjs`                                                              |
| Pengirim terpaku pada baris commerce yang antre melewati pergantian default                                                                                                     | `apps/cms/tests/integration/commerce-whatsapp-sender-matrix.integration.test.ts` (perlu `DATABASE_URL`) |
| Pengirim yang ditolak tidak dialihkan; adapter mati gagal tertutup; id pengirim tenant lain ditolak                                                                             | berkas yang sama                                                                                        |
| Audit tersamarkan, tanpa nomor, kunci, atau id perangkat di event                                                                                                               | berkas yang sama                                                                                        |
| Penolakan sampai ke pemanggil sebagai `enqueued: false`; commerce tidak menyebut penyedia dan tidak meneruskan pengirim                                                         | `apps/cms/tests/commerce-whatsapp-sender-matrix.test.ts`                                                |
| Rahasia per perangkat, breaker, kuota, 429/timeout/5xx, crash antara diterima dan finalisasi, webhook palsu                                                                     | upstream: `starsender-adapter.integration.test.ts`, `whatsapp-sender-routing.integration.test.ts`       |
| **Tertunda, terblokir #458:** pemilihan pengirim kampanye, pemakuan pengirim per kampanye, gerbang persetujuan kampanye per pengirim, baris persetujuan kampanye multi-pengirim | Belum dibangun di sini; tambahkan barisnya saat #458 selesai.                                           |
| **Tertunda, keputusan pemilik:** redaksi risiko StarSender yang disetujui; verifikasi API langsung dengan perangkat uji                                                         | Runbook upstream bagian 1 dan 6.                                                                        |

## Memperbarui ke rilis yang membawa AWCMS v12.0.0 dan Bun 1.5.0

Rilis sesudah v0.25.0 membawa AWCMS dari v11.0.0 ke v12.0.0, 43 migrasi, dan Bun 1.5.0. Tidak ada migrasi `down`. Aturan di bagian berikutnya tetap berlaku: latih dulu, naik satu rilis setiap kali, buat backup, dan jalankan `db:migrate` sebelum kontainer baru dijalankan.

### Sebelum pembaruan

1. **Pasang Bun 1.5.0** di setiap mesin yang menjalankan perintah repo ini: host rilis, server CI, dan mesin kerja. `tools/ci` dan skrip build menolak versi lain. Kontainer membawa versinya sendiri.
2. **Periksa nilai yang kini ditolak `config:validate`.** `EDGE_CACHE_PURGE_TOKEN` butuh setidaknya 32 karakter acak, di aplikasi dan di cache. `AWCMS_SYNC_MAX_SKEW_SEC` paling besar 600.
3. **Hanya dengan `AWCMS_SYNC_ENABLED=true`: pindahkan setiap node sinkron ke tanda tangan versi 2.** Server kini menolak versi 1. Node yang belum bisa ikut membutuhkan `SYNC_HMAC_ALLOW_LEGACY=true` di server, dan `security:readiness` gagal selama itu disetel.
4. **Hanya untuk WhatsApp lewat Meta: lihat `WHATSAPP_META_API_VERSION`.** Nilai `v21.0` berhenti bekerja pada 21 Januari 2027. Tanpa variabel itu antrean milik inti memakai `v27.0`. Pesan toko yang masih memakai antrean milik toko sendiri punya versinya sendiri, `v20.0`.
5. **Lihat artikel yang terlambat** di `/admin/blog?status=scheduled`. Di tempat penerbitan terjadwal tertahan karena hak basis data yang kurang, run pertama menerbitkan semua yang terlambat.
6. **Hentikan job `data-lifecycle:archive-purge`** sampai rilis baru berjalan. Yang lama masih menghapus menurut umur saja.

Deployment produksi baru, yang belum pernah menjalankan setup pertama, juga membutuhkan `SETUP_BOOTSTRAP_TOKEN` di berkas env `cms`: setidaknya 32 karakter, misalnya dari `openssl rand -hex 32`. Permintaan setup mengirimnya di header `X-Setup-Bootstrap-Token`, dan `bun run db:seed:cms` melakukannya bila variabel yang sama disetel untuknya. Hapus setelah setup selesai.

### Pembaruan

1. **Backup, migrasi, lalu jalankan kontainer,** seperti yang dilakukan `tools/deploy/deploy-production.sh`. Kali ini tidak ada baris buku besar migrasi yang harus diganti namanya.
2. **Pasang lagi kedua crontab.** `apps/cms/ops/awcms-jobs.crontab` punya satu baris baru, `whatsapp:media:fetch`, yang tidak melakukan apa pun sampai `WHATSAPP_MEDIA_FETCH_ENABLED=true`. `ops/awcms-one-backup.crontab` juga, `export-erasures`: tanpanya restore drill mingguan gagal (lihat "Jaminan backup" di bawah).
3. **Beri tenant yang sudah ada izin-izin baru:** `bun run identity-access:permissions:backfill`, mula-mula tanpa lalu dengan `--commit`.

### Sesudah pembaruan

1. **Beri tahu integrasi bahwa nilai yang salah kini ditolak.** Kolom opsional dengan nilai bertipe salah dulu diganti dengan nilai bawaannya, dan jawabannya sukses. Kini jawabannya `400 VALIDATION_ERROR` dengan nama kolomnya, di inti dan di toko: misalnya `"isActive": "no"` pada popup, `"insurance": 1` pada pesanan, atau teks di tempat sebuah bagian pengaturan toko. Kolom yang tidak dikirim, atau `null`, tetap memakai nilai bawaannya. Storefront dan layar admin repo ini tidak mengirim nilai seperti itu. Field yang tidak dikenal oleh rute toko publik ditolak dengan cara yang sama (issue #760); dulu diabaikan. Jadi klien buatan Anda sendiri harus mengirim field kontrak saja. Storefront yang dibangun dari v0.23.1 atau sesudahnya sudah begitu.
2. **Catatan keuangan disimpan lebih lama.** Kredit toko, pengembalian dana, retur, poin loyalitas, faktur, pembayaran, dan perhitungan pajak kini disimpan 4.018 hari, sebelumnya 3.650. Nilai poin sebuah toko dan tautan produk ke berkas privatnya tidak lagi dihapus karena umur.
3. **Teks WhatsApp yang panjang ditolak, bukan dipotong.** Kampanye WhatsApp kini paling banyak 1.000 karakter, di setiap toko; kampanye e-mail tetap 4.000. Teks yang lebih panjang ditolak saat kampanye disimpan. Draf yang sudah telanjur lebih panjang tetap bisa dibaca, tetapi tidak bisa dikirim sampai dipendekkan. Kampanye yang dikirim sebelum pembaruan dan belum keluar tidak diperiksa lagi: di toko yang memakai antrean inti, teks yang lebih panjang tidak sampai ke siapa pun dan kampanyenya berakhir sebagai terkirim. `{{name}}` dan `{{storeName}}` dihitung sebagaimana ditulis, jadi sisakan ruang: penerima yang teksnya melewati batas setelah nama diisi akan dilewati.
4. **Memutar kunci rahasia kanal butuh login sendiri.** `channel-accounts:secrets:rekey` membaca `CHANNEL_SECRETS_REKEY_DATABASE_URL` dari sebuah berkas di host (lihat "Job terjadwal" di bawah). Perintah ini dijalankan dengan tangan, jadi tidak ada yang perlu dilakukan sebelum Anda memutar kunci.
5. **CMS butuh sampai 40 detik untuk berhenti.** Ia menyelesaikan permintaan yang sedang berjalan lebih dulu.

**Kembali ke versi lama.** Seperti sebelumnya: image hanya bisa kembali selama `db:migrate` belum berjalan. Sesudahnya, kembali berarti memulihkan backup, lalu penghapusan data sejak backup itu harus diulang (`apps/cms/deploy/backup/README.md`, "The list of executed erasures").

## Memperbarui ke rilis yang membawa AWCMS v11.0.0 ([ADR-0066](adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.id.md))

Rilis v0.25.0 repo ini membawa AWCMS dari v10.12.0 ke v11.0.0. Ia butuh kunci baru sebelum dijalankan, satu perintah sebelum migrasi, dan login baru untuk job terjadwal sesudahnya. Tidak ada migrasi `down`, jadi ikuti langkahnya berurutan.

**Naikkan satu rilis repo ini setiap kali.** Database yang melompati satu rilis menerapkan berkas dari dua sinkronisasi dalam satu run, urutan yang tidak dibangun oleh uji mana pun.

### Sebelum upgrade

1. **Latih di host yang bukan produksi.** Image CMS berganti dasar: isinya Bun dan aplikasinya, tanpa shell. Upstream meminta satu kali latihan sebelum deploy produksi pertama (`apps/cms/docs/awcms/deploy-coolify.md`, "Distroless runtime image"). Latihan itu mencakup start, pemeriksaan kesehatan, satu job terjadwal, dan jalan kembali ke image sebelumnya.
2. **Buat kunci baru.** Setiap variabel berisi pasangan `keyId:base64` dengan 32 byte acak per kunci (`openssl rand -base64 32`). Satu kunci tidak boleh muncul di dua variabel: `config:validate` menolaknya. Simpan kuncinya di luar database dan di luar cadangannya, karena tanpa kunci nilainya hilang.

   | Variabel | Diperlukan bila | Tanpanya |
   | --- | --- | --- |
   | `PROFILE_IDENTIFIER_ENCRYPTION_KEYS`, `PROFILE_IDENTIFIER_HASH_KEYS` | selalu, di produksi | menambah NIK atau NPWP pada profil dijawab `503`; `security:readiness` gagal |
   | `PROCUREMENT_IDENTIFIER_ENCRYPTION_KEYS`, `PROCUREMENT_IDENTIFIER_HASH_KEYS` | selalu, di produksi | menambah atau menampilkan pengenal pemasok dijawab `503`; `security:readiness` gagal |
   | `EMAIL_RECIPIENT_HASH_KEYS` | `EMAIL_ENABLED=true` | `config:validate` gagal di produksi; tidak ada email yang masuk antrean, termasuk email keamanan |
   | `AUTH_MFA_RECOVERY_PEPPER_KEYS` | `AUTH_MFA_ENABLED=true` | `config:validate` gagal; tidak ada yang bisa menyelesaikan pendaftaran MFA |
   | `COMMENTS_EMAIL_HASH_KEYS` | pembaca boleh berlangganan balasan | langganan baru tidak dicatat |

   Kode pemulihan MFA yang sudah ada tetap berlaku.

3. **Periksa nilai yang kini ditolak `config:validate`:**
   - `AUTH_SESSION_TTL_MIN` di atas `10080` (tujuh hari);
   - `VISITOR_ANALYTICS_EVENT_RETENTION_DAYS` atau `VISITOR_ANALYTICS_RAW_DETAIL_RETENTION_DAYS` di atas `90`, kecuali `VISITOR_ANALYTICS_SESSION_ANONYMIZE_AFTER_DAYS` ikut dinaikkan;
   - `APP_URL` yang bukan `https:` saat `CHANNEL_ACCOUNTS_ENABLED=true`;
   - job terjadwal yang mencapai PostgreSQL lewat PgBouncer. `WORKER_DATABASE_URL` harus koneksi langsung, dan dengan `DATABASE_PGBOUNCER=true` begitu juga `APP_DIRECT_DATABASE_URL`, yaitu login `DATABASE_URL` tanpa pooler. PgBouncer dikenali dari port `6432` atau host bernama `pgbouncer*`. Di alamat lain, job itu sendiri yang menolak berjalan, bila ia termasuk job yang mengambil kunci. Job tidak bisa mengenali PgBouncer yang disetel menerima `statement_timeout`; `bun run database:pgbouncer:verify` memeriksanya.
4. **Keluarkan rahasia media sosial dari berkas env.** CMS menolak start bila menemukan nama yang diawali `SOCIAL_META_APP_SECRET`, atau `SOCIAL_TOKEN_DATABASE_URL`. Tempatnya di berkas host yang dijelaskan pada "Job terjadwal" di bawah.
5. **Cari berkas privat yang ditandai terpasang.** Sebagai superuser, karena row-level security bisa menyembunyikan baris:

   ```sql
   SELECT count(*) FROM awcms_news_media_objects
   WHERE visibility = 'private' AND status = 'attached';
   ```

   Jawabannya harus `0`; bila tidak, `sql/892` menghentikan migrasi dan tidak mengubah apa pun. Tidak ada kode di repo ini yang menulis baris seperti itu, jadi bila ada, baris itu dibuat dengan tangan dan Anda yang memperbaikinya.
6. **Cari baris toko yang menyebut data milik tenant lain.** Sampai rilis ini 49 rujukan di tabel toko tidak membandingkan tenant-nya (issue #722). Sekarang database menolak baris seperti itu, dan `sql/1081` menghentikan migrasi bila masih ada baris lama yang memilikinya. Di `psql`, sebagai superuser; baris terakhir menjalankan kueri yang disusun oleh pernyataan di atasnya:

   ```sql
   SELECT string_agg(format(
     'SELECT %L AS reference, r.id, r.tenant_id, p.tenant_id AS belongs_to
      FROM %s r JOIN %s p ON %s WHERE p.tenant_id <> r.tenant_id',
     child || '.' || columns, child, parent, pairs), ' UNION ALL ')
   FROM (
     SELECT c.conrelid::regclass::text AS child, c.confrelid::regclass::text AS parent,
       string_agg(a.attname, ', ' ORDER BY k.n) AS columns,
       string_agg(format('p.%I = r.%I', b.attname, a.attname), ' AND ' ORDER BY k.n) AS pairs
     FROM pg_constraint c
     CROSS JOIN LATERAL unnest(c.conkey, c.confkey) WITH ORDINALITY AS k (child_column, parent_column, n)
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.child_column
     JOIN pg_attribute b ON b.attrelid = c.confrelid AND b.attnum = k.parent_column
     WHERE c.contype = 'f' AND c.conrelid::regclass::text LIKE 'awcms\_commerce\_%'
       AND EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.conrelid AND t.attname = 'tenant_id')
       AND EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.confrelid AND t.attname = 'tenant_id')
     GROUP BY c.oid, c.conrelid, c.confrelid
     HAVING bool_and(a.attname <> 'tenant_id')
   ) refs
   \gexec
   ```

   Tidak ada baris adalah jawaban yang normal. Di lima tempat aplikasi pun tidak memeriksanya; bila barisnya ada di sana, jalankan perintah sesuai tabelnya. Pelanggan tidak pernah melihat gambar itu dan tidak pernah menerima berkas itu, jadi tidak ada yang hilang bagi mereka; sesudahnya staf bisa memilih gambar milik toko sendiri.

   ```sql
   UPDATE awcms_commerce_popups SET media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_testimonials SET avatar_media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_product_variants SET image_media_object_id = NULL WHERE id = '<id>';
   UPDATE awcms_commerce_products
   SET size_chart_type = 'none', size_chart_media_id = NULL, size_chart_details = NULL
   WHERE id = '<id>';
   DELETE FROM awcms_commerce_protected_media_links WHERE id = '<id>';
   ```

   Di tempat lain aplikasi mencari datanya di dalam tenant, jadi baris di sana kemungkinan dibuat dengan tangan: cari tahu data mana yang seharusnya disebut sebelum mengubahnya. Bila migrasi sudah terhenti, pesan galatnya menyebut nama kunci dan kueri yang sama menemukan barisnya. Perbaiki, lalu jalankan lagi.
7. **Siapkan bucket untuk berkas privat** bila deployment menyimpan struk pengeluaran atau menjual unduhan terlindungi: lihat "Berkas privat" di bawah.
8. **Periksa integrasi yang menulis data `commerce` dengan kredensial mesin.** Setelah upgrade, kredensial seperti itu hanya boleh membuat dan mengubah produk, varian, nilai atribut, gambar, dan kategori. Selain itu dijawab `403 ACCESS_DENIED`: pesanan, voucher, flash sale, pengaturan, berkas di balik produk berbayar. Selama ini hanya izin dan rentang alamat kredensial itu yang menentukan. Sebagai superuser, daftar kredensial yang bisa menulis:

   ```sql
   SELECT tenant_id, name, allowed_permission_keys
   FROM awcms_machine_credentials
   WHERE cardinality(allowed_write_actions) > 0
     AND revoked_at IS NULL AND expires_at > now();
   ```

   Kredensial yang memegang izin `commerce.*` selain izin produk dan kategori berhenti bekerja pada bagian itu.

### Upgrade

1. **Buat cadangan, lalu ganti nama dua baris di buku besar migrasi.** `tools/deploy/deploy-production.sh` mengerjakan keduanya. Dengan tangan, sebagai role pemilik tabel:

   ```bash
   bun run db:adopted-migrations:rename -- --dry-run
   bun run db:adopted-migrations:rename
   ```

   Upstream mengadopsi dua migrasi repo ini dengan nomor lain (`880` menjadi `890`, `881` menjadi `891`). Tanpa langkah ini `db:migrate` berhenti di `890`, karena yang dibuatnya sudah ada. Perintah ini boleh diulang dan hanya menyentuh buku besar. Database baru tidak membutuhkannya. Bila migrasi berhenti setelah langkah ini, rilis sebelumnya tetap berjalan, tetapi di atas skema yang sudah memuat sebagian migrasi baru, dan tidak ada uji yang mencakupnya. Perbaiki sebabnya dan segera jalankan upgrade lagi, atau pulihkan cadangan. Jangan menjalankan `db:migrate` milik rilis sebelumnya di antaranya, karena ia akan mencoba menerapkan `880`-nya untuk kedua kali.
2. **Migrasi dulu, baru container baru dijalankan,** pada jam sepi: sebagian indeks, kunci, dan trigger baru menahan penulisan ke tabelnya selama dibuat. Pada toko besar, indeks `sql/1079` bisa dibuat lebih dulu; bagian kepala berkas itu menjelaskan caranya.
3. **Beri login pada role job yang baru.** Migrasi membuatnya tanpa login:

   ```sql
   ALTER ROLE awcms_email_senders_verify LOGIN PASSWORD '<secret>';
   ```

   Isi `EMAIL_SENDERS_VERIFY_DATABASE_URL` dengan login itu. `email:senders:verify` tidak punya koneksi lain, dan bila hasil terakhirnya terlalu lama, email dari pengirim milik tenant ditahan. Pada deployment tanpa pengirim seperti itu, keluarkan saja job-nya dari crontab. `awcms_social_token` dan `awcms_workflow_purge` bekerja dengan cara yang sama dan hanya diperlukan untuk job yang memakainya.
4. **Pasang crontab baru** (`apps/cms/ops/awcms-jobs.crontab`). `domain-events:dispatch-email` harus berjalan di samping `domain-events:dispatch`: hanya job itu yang menangani event yang memasukkan email ke antrean.
5. **Beri tenant lama izin yang baru:** `bun run identity-access:permissions:backfill`, pertama tanpa lalu dengan `--commit`. Sebelum itu role `owner` pada tenant lama tidak memilikinya, dan layar serta endpoint baru menolak.

### Berkas privat

Struk pengeluaran dan unduhan terlindungi pindah ke bucket tersendiri. Sampai sekarang keduanya berada di bucket media, dan siapa pun yang mengetahui kunci sebuah berkas bisa membacanya lewat alamat publik.

1. **Buat bucketnya,** tanpa domain publik, alamat r2.dev, atau aturan cache. Salin aturan CORS bucket media ke sana: browser mengunggah langsung ke bucket. Buat kunci akses khusus untuk bucket ini, dengan izin mendaftar, membaca, menulis, dan menghapus, lalu isi `NEWS_MEDIA_R2_PRIVATE_BUCKET`, `NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID`, dan `NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY` untuk CMS dan untuk job. Tanpanya berkas privat tidak bisa diunggah maupun dibuka; tidak ada jalan mundur ke bucket publik.
2. **Periksa berkas yang sudah ada** setelah migrasi: `bun run commerce:private-media:relocate`, atau dengan `compose.production.yaml` lewat `ops/run-job-compose.sh commerce:private-media:relocate`. Perintah ini hanya membaca. Ia membandingkan tiap berkas dengan ukuran dan checksum yang tercatat saat unggah, lalu menghitung berkas yang akan dipindahkan, unggahan yang tidak pernah selesai (`discarded`), berkas yang tidak ada di kedua bucket (`missing`), dan berkas yang berbeda dari catatannya (`mismatched`).
3. **Pindahkan:** perintah yang sama dengan `--commit`. Untuk tiap berkas ia menulis salinan, membacanya kembali dan membandingkannya, menghapus aslinya di bucket publik, lalu memperbarui catatannya. Perintah ini boleh dihentikan dan dijalankan lagi. Berkas yang tidak bisa dipindahkan dibiarkan; perintah ini menyebutkannya dan berakhir dengan kode keluar 1. Selama sebuah berkas belum dipindahkan, struk atau unduhannya ditolak (`409`).
4. **Putuskan tiap berkas yang disebut perintah itu.** Untuk `failed`, baca sebab di sebelahnya, lalu jalankan perintahnya lagi. Untuk dua lainnya, cari kuncinya sebagai superuser:

   ```sql
   SELECT bucket_name, object_key, size_bytes, checksum_sha256
   FROM awcms_news_media_objects
   WHERE id = '<object>';
   ```

   - `mismatched`: berkas di bucket media bukan berkas yang diperiksa saat unggah, **dan masih bisa dibaca di alamat publiknya**. Kembalikan aslinya dengan kunci yang sama, lalu jalankan perintahnya lagi. Bila aslinya tidak ada, hapus berkas itu dari bucket media; proses berikutnya melaporkannya sebagai `missing`.
   - `missing`: kembalikan berkasnya ke bucket media dengan kunci yang sama, dari cadangan, lalu jalankan perintahnya lagi. Tanpa cadangan, berkasnya harus diunggah ulang. Berkas baru di balik produk berbayar dipasang pada produknya (`PUT /api/v1/commerce/products/{id}/protected-media`), dan akses pembeli tetap ada. Struk bisa diganti selama pengeluarannya masih draf. Struk pengeluaran yang sudah diposting tidak bisa: ia tetap ditolak, dan perintah itu terus menyebutkannya.
5. **Kosongkan cache** domain media bila domain itu dilayani CDN.
6. **Periksa siapa yang boleh membuka berkas privat.** `media_library.media.download` membuka semuanya, struk maupun unduhan berbayar, tanpa izin khusus struk (`commerce.expense_receipts.read`). Berikan hanya kepada staf yang memang boleh melihat semuanya.

### Setelah upgrade

1. **Beri tahu staf apa yang berubah.** Sesi kini berakhir setelah 12 jam tanpa aktivitas, atau 60 menit bagi yang masuk dengan MFA (`AUTH_SESSION_IDLE_TIMEOUT_AAL1_MIN`, `AUTH_SESSION_IDLE_TIMEOUT_AAL2_MIN`). Kata sandi baru minimal 12 karakter, atau 8 pada akun dengan MFA; kata sandi yang sudah ada tetap berlaku. Orang yang dibatasi pada satu merek atau kantor hanya melihat lead dan tindak lanjut dalam cakupan itu.
2. **Tinjau empat job sebelum mengaktifkannya.** `crm-leads:retention:sweep`, `data-lifecycle:retained-profile-anonymization:run`, `sync:retention:purge`, dan `workflow:purge` dikirim dalam keadaan dikomentari, karena run pertamanya menghapus atau menganonimkan semua yang sudah melewati masanya, untuk selamanya. Jalankan masing-masing dengan `--dry-run` dan baca jumlahnya dulu.
3. **Ketahui apa yang dihapus job harian yang baru.** `domain-events:events:purge` menghapus domain event yang lebih tua dari 120 hari, `reporting:exports:purge` menghapus berkas ekspor yang kedaluwarsa dan harus berjalan di host yang menyimpannya, dan `news-media:reconcile` kini juga menghapus catatan media 180 hari setelah dipindahkan ke tempat sampah, bila tidak ada yang merujuknya. `commerce` mendaftarkan rujukannya sendiri, sehingga gambar produk, struk, dan bukti pembayaran yang masih dipakai tetap ada.
4. **Baca dua log sebelum memperketat.** `ROUTE_RATE_LIMIT_MODE` dan `IDENTITY_ACCESS_GRANTER_BOUND_MODE` mulai sebagai `report`: keduanya mencatat apa yang akan ditolak dan tidak menolak apa pun. Ubah ke `enforce` hanya setelah log-nya bersih. Untuk yang pertama, isi `ROUTE_RATE_LIMIT_REPORT_UNTIL` dengan tanggal batas Anda memutuskannya (upstream: 60 hari setelah deployment). Pada deployment produksi, `bun run security:readiness` memberi peringatan selama tanggal itu kosong, dan lagi setelah tanggal itu lewat.
5. **Sesuaikan klien API** untuk endpoint berikut di bawah `/api/v1/`:
   - `GET channel-accounts/connections` dan `GET channel-accounts/accounts/{id}/assignments` menjawab per halaman (`items`, `nextCursor`);
   - endpoint `POST` dari `hr-commission/accruals` tidak lagi mengembalikan jumlah, karyawan, atau rujukannya: baca lewat `GET hr-commission/accruals/{id}`;
   - `media/objects/{id}/download-url` adalah `POST`;
   - `GET logs/audit` dan `GET domain-events/events` menolak teks pencarian (`q`) tanpa tanggal awal (`from`);
   - permintaan yang gagal di server dijawab `500`, atau `503` selama basis data menolak pekerjaan baru, padahal dulu dijawab `404`;
   - tanggal atau waktu yang tidak ada, misalnya `2027-02-30`, dijawab `400`;
   - `access/policies`, `seo/redirects/import`, `identity/business-scope/assignments`, `identity/business-scope/exceptions`, dan `data-lifecycle/legal-holds` menjawab `400` untuk isian yang tipenya salah atau tidak dikenalnya. Klien yang membaca kebijakan akses lewat `GET` lalu mengirimkannya kembali lewat `PUT` harus membuang `id`, `isDslManaged`, `createdAt`, dan `updatedAt`.
6. **Periksa sekali jadwal iklan dan bagian beranda.** Sampai rilis ini, setiap penyimpanan menggeser waktu mulai dan selesainya sejauh selisih zona waktu pembacanya, dari Jakarta tujuh jam lebih awal setiap kali. Jadwal yang sudah bergeser tidak dikembalikan.
7. **Periksa container CMS tanpa shell.** `docker exec <container> sh` dan `printenv` tidak ada lagi. Panduan upstream menunjukkan cara menjalankan container kedua di sampingnya.

**Rollback.** Image bisa kembali ke rilis sebelumnya hanya selama `db:migrate` belum berjalan. Sesudahnya, kembali berarti memulihkan cadangan yang dibuat sebelum migrasi, dan semua penulisan sejak saat itu hilang. Berkas privat yang sudah dipindahkan lalu harus disalin kembali dari bucket privat ke bucket media, dengan kunci yang sama. Database yang dipulihkan memuat daftarnya: baris `awcms_news_media_objects` dengan `visibility = 'private'`, sejauh berkasnya tidak ada di bucket media. Tidak ada uji yang mencakup rilis lama di atas skema baru.

## Topologi produksi (issue #150, ADR-0019)

`apps/cms` hanya-PostgreSQL, dan sampai bagian ini ditulis, infrastruktur produksi borneojek sendiri menjalankan MySQL tanpa PostgreSQL yang disediakan di mana pun di atasnya — celah pengiriman yang disebutkan langsung oleh [issue #150](https://github.com/ahliweb/awcms-one/issues/150). Berikut adalah jalur produksi nyata dan teruji yang sekarang dikirim repositori ini; [ADR-0019](adr/0019-production-topology-two-images-a-jobs-sidecar-and-a-fail-closed-preflight.md) mencatat keputusan di baliknya. Container `postgres:18.7` milik `compose.yaml` sendiri tetap kenyamanan LOKAL/CI — `compose.production.yaml` (di bawah) adalah bentuk produksinya, dan keduanya tidak pernah dimaksudkan berbagi basis data.

### Model basis data dua-peran

Tiga identitas berbeda, tidak pernah dicampur (ADR-0019 D2):

- **`awcms_setup`** (atau superuser Postgres) — koneksi pemilik migrasi. Dipakai hanya untuk menjalankan migrasi, tidak pernah dibiarkan tetap berjalan.
- **`awcms_app`** — peran runtime `apps/cms` sendiri yang berhak-minimum (`sql/019`). `DATABASE_URL` servis `cms` harus mengarah ke peran ini.
- **`awcms_worker`** — peran job latar belakang (`sql/022`). `DATABASE_URL` servis `jobs` harus mengarah ke peran ini.

`docker/postgres-init/01-create-least-privilege-roles.sh` (sudah dipakai `compose.yaml` lokal/CI) mengaktifkan `LOGIN` dan password nyata untuk ketiganya pertama kali volume `postgres` kosong.

### Image

- **`apps/cms`** — `apps/cms/Dockerfile.production` (sudah ada sebelumnya, upstream, tidak diubah) membangun target `runtime` (hanya `dist/`, peran berhak-minimum, tanpa scripts) dan target `jobs` (source penuh, sehingga 30+ target job terdaftarnya benar-benar bisa berjalan).
- **`apps/storefront`** — `apps/storefront/Dockerfile` (baru). Multi-stage: stage build yang menjalankan `bun run build` dari konteks ROOT REPO (build aplikasi ini butuh kontrak type-only `packages/kontrak`, yang sendiri mengimpor dari source `apps/cms`) dengan `SITE_PROFILE`/`SITE_URL`/`AWCMS_API_URL`/`PUBLIC_AWCMS_ORIGIN`/`PUBLIC_GA_ID`/`PUBLIC_INSTALL_HELP`/`SITE_LOCALE` sebagai build ARG, dan `AWCMS_API_TOKEN` HANYA lewat BuildKit `--mount=type=secret,id=awcms_api_token` — tidak pernah ARG/ENV, sehingga tidak pernah masuk layer image (ADR-0019 D4); stage runtime yang menjalankan `apt-get upgrade` terhadap repo keamanan Debian sendiri sebelum turun ke user non-root `bun` milik image (temuan 27 Sep 2026 — tag basis `oven/bun:*-slim` sebaliknya membawa versi paket Debian apa pun yang berlaku saat tag itu dipotong, dan pemindaian trivy atas `oven/bun:1.4.2-slim` menemukan tiga CVE CRITICAL yang bisa diperbaiki pada `perl-base`), lalu hanya membawa `dist/` dan menjalankan `bun dist/server/penyaji.mjs` sebagai user `bun` yang sama itu. **Setiap `SITE_PROFILE` adalah image-nya sendiri** — bangun `toko`, `berita`, dan `landing` terpisah bila lebih dari satu deployment berbagi repositori ini.

```bash
DOCKER_BUILDKIT=1 docker build \
  -f apps/storefront/Dockerfile \
  --build-arg SITE_PROFILE=toko \
  --build-arg SITE_LOCALE=id \
  --build-arg SITE_URL=https://shop.example.test \
  --build-arg AWCMS_API_URL=https://cms.example.test \
  --build-arg PUBLIC_AWCMS_ORIGIN=https://cms.example.test \
  --secret id=awcms_api_token,env=AWCMS_API_TOKEN \
  -t awcms-one-storefront:toko .
```

Image `runtime`/`jobs` milik `apps/cms` sendiri di atas, sejak issue #187, juga dibangun dan dipublikasikan ke GHCR — sejak issue #225 (ADR-0023), dari server rilis terpercaya alih-alih CI, lihat "Image yang dipublikasikan" tepat di bawah ini. Image `apps/storefront` sengaja tidak — ia tetap `docker build` manual di host deploy, dengan alasan yang dijelaskan di sana.

### Image yang dipublikasikan (issue #187, ADR-0020; issue #225/ADR-0023 memindahkan ini keluar dari GitHub Actions)

`bun run release:images -- --publish --tag vX.Y.Z` (`tools/release/images.ts`, dijalankan dengan tangan dari server rilis terpercaya — sebelumnya `.github/workflows/images.yml`, dipicu push tag `v*` atau `workflow_dispatch`) membangun target `runtime` dan `jobs` milik `apps/cms/Dockerfile.production` — berkas yang sama, tanpa perubahan, yang sudah dijelaskan judul "Image" di atas — dan mempublikasikan keduanya ke:

- `ghcr.io/<owner>/<repo>-cms` — target `runtime`, yaitu servis `cms`.
- `ghcr.io/<owner>/<repo>-cms-jobs` — target `jobs`, yaitu servis `jobs`/`migrate`.

(`<owner>/<repo>` adalah path GitHub repositori ini sendiri, di-lower-case, dibaca dari `git remote get-url origin` kecuali `--owner`/`--repo` diberikan — sehingga repositori turunan-template mempublikasikan ke namespace-nya sendiri tanpa apa pun yang perlu diedit — untuk `ahliweb/awcms-one` itu adalah `ghcr.io/ahliweb/awcms-one-cms` dan `ghcr.io/ahliweb/awcms-one-cms-jobs`.) Setiap push membawa tiga tag — semver yang dirilis (`vX.Y.Z` → `X.Y.Z`), garis `X.Y`, dan `sha` commit yang membangunnya — plus SBOM (diekspor ke direktori evidence run itu dan, dengan flag `--evidence` milik `release:publish`, dilekatkan ke GitHub Release), menandatangani setiap digest yang di-push dengan `cosign` (`COSIGN_KEY`), memverifikasi tanda tangannya, dan memindai kerentanan dengan trivy. Lihat [ADR-0023](adr/0023-release-images-are-built-signed-and-published-from-a-trusted-release-host.id.md) untuk model kepercayaan penggantinya dan [`docs/rilis.md`](rilis.id.md) untuk urutan command lengkap dan environment yang dibutuhkan. Tanpa `--publish`, command yang sama hanya membangun — tidak pernah login, tidak pernah push, tidak pernah menandatangani — inilah mode PR/verifikasi yang tidak perlu dijalankan `bun run ci`/`ci:pr` milik repo ini sendiri, karena ia tidak membangun image apa pun sendiri.

**Menarik image yang dipublikasikan alih-alih membangun lokal** — set dua env var yang kini dibaca servis `cms`/`jobs`/`migrate` milik `compose.production.yaml` (ADR-0020 D4; keduanya default ke nama build-lokal hari ini, jadi membiarkannya unset tidak mengubah apa pun dari perilaku berkas ini yang sudah ada):

```bash
export AWCMS_ONE_CMS_IMAGE=ghcr.io/ahliweb/awcms-one-cms:0.11.0
export AWCMS_ONE_CMS_JOBS_IMAGE=ghcr.io/ahliweb/awcms-one-cms-jobs:0.11.0
docker compose -f compose.production.yaml pull cms
docker compose -f compose.production.yaml --profile jobs pull jobs
docker compose -f compose.production.yaml --profile migrate pull migrate
docker compose -f compose.production.yaml up -d cms
```

**Memverifikasi tanda tangan/atestasi image yang ditarik** — lihat "Verifying a published image" milik [`docs/rilis.md`](rilis.id.md): `cosign verify --key <published-cosign-public-key>` untuk apa pun yang dipublikasikan setelah ADR-0023, dan `gh attestation verify oci://ghcr.io/<owner>/<repo>-cms:<tag> --owner <owner>` yang lama untuk image yang dipublikasikan sebelumnya (atestasi yang diterbitkan GitHub itu masih sah dan masih bisa diverifikasi — hanya cara image BARU mendapat atestasinya yang berubah). `PASS` dari salah satu keduanya menyebutkan persis commit/digest tempat image itu dibangun — jaminan yang sama yang sudah diasumsikan catatan "Rollback/cutover" dokumen ini sendiri ("setiap image ditandai commit/rilis tempat ia dibangun"), kini bisa diperiksa independen, tidak hanya dinyatakan. **SBOM** diekspor ke direktori evidence milik `tools/release/images.ts` sendiri dan, dengan `release:publish --evidence`, dilekatkan ke GitHub Release sebagai asset.

**Visibilitas package GHCR** — push pertama ke package baru (`ahliweb/awcms-one-cms`, `ahliweb/awcms-one-cms-jobs`) bisa membuatnya sebagai **privat**, default GHCR sendiri untuk package tanpa pengaturan visibilitas sebelumnya. Package privat butuh kredensial tariknya sendiri (`docker login ghcr.io` dengan token yang membawa `read:packages`) bahkan untuk host deploy yang tidak disebutkan berkas mana pun milik repositori ini rahasianya; pemilik repositori membuat sebuah package publik dari pengaturan GitHub milik package itu sendiri ("Package settings" → "Change visibility") sekali, setelah itu `docker pull` anonim berfungsi. Tidak ada apa pun di `tools/release/images.ts` yang mengeset visibilitas sendiri — GHCR mengikat visibilitas pada aksi manual pemilik, bukan pada apa pun yang bisa diminta sendiri oleh sebuah run server-rilis.

**Kenapa `apps/storefront` tidak dipublikasikan** — lihat [ADR-0020](adr/0020-publish-only-the-cms-images-to-ghcr-with-sbom-and-provenance.md) D2: build-nya memanggang konten katalog/berita live satu tenant memakai token owner CMS sebagai BuildKit secret, sehingga mempublikasikannya berarti kredensial produksi itu hidup di tempat otomasi CI/rilis menjangkaunya, dan tag yang dipublikasikan diam-diam menjadi basi begitu konten berubah tanpa image baru yang sepadan. Ia tetap dibangun di host deploy, persis seperti yang dijelaskan bagian "Image" di atas. `bun run release:images -- --storefront-smoke` (sebelumnya job `storefront-smoke` milik `.github/workflows/images.yml`) hanya membuktikan `apps/storefront/Dockerfile` masih bisa dibangun — dimatriks atas ketiga nilai `SITE_PROFILE`, terhadap stub CMS repositori ini sendiri (`apps/storefront/scripts/stub-awcms.mjs`) — dan tidak pernah mempublikasikan hasilnya.

### `compose.production.yaml`

Topologi reproducible untuk deployment self-hosted: `postgres` (tanpa port host dipublikasikan secara default — lihat komentar file itu sendiri untuk memakai instans terkelola/eksternal sebagai gantinya), `migrate` (sekali-jalan, `--profile migrate`, satu-satunya servis yang memakai DSN pemilik/setup), `cms` (image runtime, DSN `awcms_app`), `jobs` (image jobs, DSN `awcms_worker`, dijaga di balik `--profile jobs`, dipanggil terjadwal alih-alih dibiarkan berjalan — lihat "Job terjadwal" di bawah), dan `storefront` (dibangun dengan secret BuildKit di atas). Tidak ada servis yang mempublikasikan port host untuk `cms`/`storefront` secara default — pasang reverse proxy di depan dan biarkan ia menerminasi TLS. Setiap kredensial dibaca dari file turunan `apps/cms/.env.example` dan turunan root `.env.example` yang tidak pernah di-commit; `tests/compose-produksi.test.mjs` secara mekanis memeriksa file itu untuk rahasia yang terlihat hardcode, pemisahan peran `awcms_app`/`awcms_worker`, dan ketiadaan port host.

### Job terjadwal

`bun run jobs:crontab:generate` (di dalam `apps/cms`) sudah menggenerate `apps/cms/ops/awcms-jobs.crontab` dari registry job modul — satu-satunya sumber kebenaran tentang job mana yang ada dan kapan berjalan; `jobs:crontab:check` (bagian dari `bun run check`) gagal bila menyimpang. Variabel `AWCMS_RUN_JOB` file itu dirancang untuk `docker run` biasa terhadap image yang dipublikasikan (`apps/cms/ops/run-job.sh`); deployment docker-compose mengarahkannya ke `ops/run-job-compose.sh` sebagai gantinya (skrip baru milik repositori ini sendiri, ADR-0019 D3) — signature `<target> [args...]` yang sama, memanggil `docker compose -f compose.production.yaml --profile <service> run --rm <service> bun run <target>`, dengan `<service>` berupa `jobs`, `jobs-app`, atau `jobs-dedicated` (di bawah). Pasang crontab yang SAMA yang sudah digenerate bagaimanapun caranya; hanya kontainer mana yang menjalankan setiap job yang berubah.

**Job mana berjalan dengan role database apa di compose.** Dua service berbagi satu image jobs dan hanya berbeda pada login database: `jobs` memegang DSN `awcms_worker` (`WORKER_DATABASE_URL`) sebagai `DATABASE_URL`, dan `jobs-app` memegang DSN `awcms_app` (`DATABASE_URL` yang sama dengan yang dipakai `cms`; tanpa variabel baru). `ops/run-job-compose.sh` memilih per target dengan membaca blok `targets that need DATABASE_URL` yang digenerate upstream ke `apps/cms/ops/run-job.sh` (diturunkan dari rantai import tiap target; padanan di compose untuk runner itu yang menahan `DATABASE_URL` dari job berklien worker): target yang terdaftar berjalan di `jobs-app`, semua target lain di `jobs`, sehingga job berklien worker tidak pernah menerima DSN app dan job berklien app tidak pernah berjalan sebagai worker. Kelas ketiga, yaitu job ber-role khusus pada paragraf berikut, dirutekan sebelum keduanya ke sebuah service yang sama sekali tidak memegang login bersama. Pembungkus ini gagal tertutup: blok yang hilang atau tidak terbaca, target khusus operator (daftar penolakan upstream, mis. `config:validate` atau `security:readiness`), atau target yang bukan nama skrip paket biasa keluar dengan kode 1 tanpa memulai kontainer. Saat ini job terjadwal berrole app adalah `hr-commission:intents:post` (`awcms` ADR-0147), `omnichannel-inbox:sla` (`awcms` ADR-0160), `channel-accounts:oauth-state:sweep` (`awcms` ADR-0148, tiap jam), dan `commerce:payments:reconcile` milik repositori ini sendiri ([ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.id.md)), keempatnya tercatat di `APP_ROLE_SCHEDULED_EXCEPTIONS` dalam `apps/cms/scripts/jobs-env-allowlist.ts` beserta alasannya; setiap job terjadwal lain di crontab hasil generate berjalan sebagai `awcms_worker` atau dengan role miliknya sendiri. Job SLA membaca grant role dan meng-enqueue e-mail pelanggaran, dan tidak melakukan apa pun sampai `OMNICHANNEL_INBOX_ENABLED` menyala. Job sweep menghapus state OAuth yang kedaluwarsa di setiap tenant, baik `CHANNEL_ACCOUNTS_ENABLED` menyala maupun tidak; tidak ada role worker yang boleh menyentuh tabel-tabel itu. `AWCMS_RUN_JOB_PRINT_SERVICE=1 ops/run-job-compose.sh <target>` mencetak service terpilih tanpa memanggil Docker. `tests/compose-produksi.test.mjs` mengunci perutean untuk setiap target di crontab hasil generate dan himpunan target terjadwal berrole app, sehingga sinkronisasi upstream yang menjadwalkan job berklien app lain membuat tes gagal sampai pengkabelan ditinjau. Pembungkus membaca salinan `run-job.sh` di checkout, jadi jaga checkout dan image jobs yang ditarik tetap pada rilis yang sama (aturan selisih yang sama dengan runner cron host); kedua service berbagi satu tag image, sehingga `docker compose build jobs` cukup.

**Job ber-role khusus kini juga berjalan dengan role miliknya sendiri di compose ([issue #609](https://github.com/ahliweb/awcms-one/issues/609)).** `apps/cms/ops/run-job.sh` milik upstream memuat blok ter-generate kedua, `dedicated-role jobs`: target yang terhubung sebagai role basis data miliknya sendiri, lewat variabel DSN-nya sendiri tanpa fallback, dan darinya runner itu menahan `DATABASE_URL`, `WORKER_DATABASE_URL` dan `SETUP_DATABASE_URL`. `ops/run-job-compose.sh` sekarang membaca blok itu juga dan merutekan target yang terdaftar ke service ketiga, **`jobs-dedicated`** (profil `jobs-dedicated`, image jobs yang sama lagi), yang menyetel ketiga DSN bersama itu menjadi string kosong — padanan penahanan tersebut di compose. Kosong adalah penahanan yang nyata, bukan tipuan: sebuah service compose tidak bisa menghapus variabel yang didefinisikan `env_file`-nya, dan penjaga milik upstream sendiri melakukan trim sebelum membandingkan (`assertNoSharedLogins`), sebagaimana seam koneksi bersama, sehingga nilai kosong dibaca sebagai tidak diset. DSN milik tiap job tiba dari berkas env yang dibaca service itu (berkas `.env` yang dibuat operator dari `apps/cms/.env.example`), persis seperti di bawah runner upstream. Crontab yang di-generate kini punya tujuh target semacam itu: `payroll:catalog-boundary:job` (harian, `PAYROLL_CATALOG_AUDIT_DATABASE_URL`, role `awcms_catalog_boundary_audit` dari `sql/420`, dikirim NOLOGIN; ahliweb/awcms#1439), `social-publishing:dispatch` (tiap 2 menit, `SOCIAL_PUBLISHING_DATABASE_URL`), `telegram-engagement:dispatch` (tiap menit, `TELEGRAM_ENGAGEMENT_DATABASE_URL`), dan sejak sinkronisasi v11.0.0 `email:senders:verify` (tiap jam, `EMAIL_SENDERS_VERIFY_DATABASE_URL`; sebelumnya berjalan sebagai `awcms_app`), `social-publishing:token-exchange` (tiap menit) dan `social-publishing:token-refresh` (tiap jam), yang berbagi `SOCIAL_TOKEN_DATABASE_URL`, serta `workflow:purge` (harian, `WORKFLOW_PURGE_DATABASE_URL`, dijadikan komentar). Keanggotaan diturunkan dari blok ter-generate saat run, tidak pernah disalin tangan, sehingga target ber-role khusus yang ditambahkan sinkronisasi mendatang dirutekan dengan benar tanpa perubahan pada pembungkus; `tests/compose-produksi.test.mjs` mengunci HIMPUNAN-nya agar pengkabelannya tetap ditinjau dengan sengaja, dan target yang muncul di KEDUA blok ter-generate menolak berjalan alih-alih role-nya diterka. Empat di antaranya tidak melakukan apa pun dan keluar 0 sampai operator menyalakannya: kedua dispatcher selama `SOCIAL_PUBLISHING_ENABLED` dan `TELEGRAM_ENGAGEMENT_ENABLED` bukan `true`, verifier sender selama `EMAIL_SENDER_ROUTING_ENABLED` bukan `true`, dan pemeriksaan payroll, yang mencetak `SKIPPED (not activated)`, selama DSN-nya tidak diset. Kedua job token memerlukan berkas di host, dijelaskan di bawah.

**Empat job dikirim dengan baris crontab yang masih dikomentari.** `crm-leads:retention:sweep`, `data-lifecycle:retained-profile-anonymization:run`, `sync:retention:purge`, dan `workflow:purge` menghapus atau menganonimkan baris lama untuk selamanya, dan run pertamanya menjangkau semua yang sudah lewat masanya. Baca komentar `FIRST RUN` di atas setiap baris di `apps/cms/ops/awcms-jobs.crontab`, periksa hasil dry run di tiap lingkungan, dan aktifkan barisnya hanya setelah itu.

**Rahasia mana yang dilihat sebuah job di compose.** Ketiga service membaca seluruh berkas env, jadi `ops/run-job-compose.sh` mengosongkan rahasia di dalamnya yang tidak boleh dibaca sebuah job. Untuk tiap target, itu adalah nama yang oleh berkas ter-generate upstream `apps/cms/ops/awcms-jobs.env-scoped` hanya diberikan kepada job lain, dan nama yang tampak seperti rahasia dan tidak boleh dibaca job mana pun, misalnya `SETUP_DATABASE_URL` dan `AUTH_MFA_SECRET_ENCRYPTION_KEY`. Sebuah job tetap memegang login miliknya dan tidak melihat login tetangganya. Dua job token bergantung pada hal ini: keduanya menolak berjalan bila ada login dispatcher publikasi atau dispatcher Telegram di dekatnya. Untuk job ber-role app yang tidak pernah membuka koneksi worker, pembungkus juga mengosongkan `WORKER_DATABASE_URL`. Apa yang boleh dibaca sebuah job berasal dari berkas ter-generate di checkout; pembungkus tidak menyimpan daftar sendiri, dan ia menolak menjalankan job bila salah satu berkas atau blok itu tidak ada atau tidak lengkap, atau bila ia tidak bisa membaca berkas env. Apakah sebuah nama tampak seperti rahasia ditentukan oleh aturan milik upstream sendiri: nama itu memuat `SECRET` atau `TOKEN`, atau berakhir dengan `_KEY` atau `_URL`, dan seterusnya. Aturan itu juga berlaku untuk variabel yang Anda tambahkan sendiri, dan bagi sebuah job nama yang disembunyikan tampak seperti nama yang tidak diatur: baris `not shown to this job:` di log-nya mendaftarnya. Setelan biasa, misalnya zona waktu atau proxy, tetap terlihat. Bila berkas compose Anda sendiri memberi job berkas env lain, sebutkan berkas itu di `AWCMS_JOB_ENV_FILE`. Pembungkus hanya memakai nama di berkas itu; tidak ada nilai yang masuk ke baris perintah atau log.

**Tiga job membaca berkas di host.** `social-publishing:token-exchange` dan `social-publishing:token-refresh` mengambil `SOCIAL_TOKEN_DATABASE_URL`, dan job pertama juga app secret Meta, dari `${AWCMS_JOB_SECRET_DIR:-/etc/awcms/job-secrets}/<target>.env`. `channel-accounts:secrets:rekey`, yang dijalankan operator dengan tangan untuk memutar kunci rahasia kanal, mengambil `CHANNEL_SECRETS_REKEY_DATABASE_URL` dari berkasnya di direktori yang sama; role `awcms_channel_secret_rekey` hanya butuh login selama pemutaran itu. Jangan menaruh nama-nama itu di berkas env yang dibaca `cms`: aplikasi web menolak start bila menemukannya. Aturannya sama dengan `apps/cms/docs/awcms/deploy-coolify.md` milik upstream: baris `NAMA=nilai`, mode 0600 atau lebih ketat, dimiliki pengguna yang crontab-nya menjalankan pembungkus, tanpa nama lain. Nilainya sampai ke kontainer lewat lingkungan proses pembungkus dan tidak muncul di baris perintah maupun log. Tanpa berkas itu job berhenti dengan exit 1, jadi pada host yang tidak memublikasikan ke media sosial, keluarkan kedua baris token itu dari crontab.

**Bila job toko gagal untuk satu tenant.** Job `commerce:*` terjadwal melayani semua tenant dalam satu run. Bila pekerjaan untuk satu tenant gagal, run melanjutkan ke tenant berikutnya, mencetak `<job>: the pass for tenant <id> FAILED` beserta sebabnya, dan berakhir dengan exit code 1, sehingga penjadwal melaporkannya walaupun tenant lain sudah dilayani. `failedTenants` di ringkasan adalah jumlah tenant seperti itu. Perbaiki sebabnya dan serahkan sisanya kepada run berikutnya, yang mengerjakan apa yang terlewat bagi tenant itu. Sampai dengan v0.24.0 run berhenti pada tenant pertama yang gagal, dan tenant sesudahnya menunggu selama tenant itu terus gagal.

Dua job milik buku besar loyalitas (issue #289, [ADR-0026](adr/0026-loyalty-points-are-an-append-only-ledger.id.md)), keduanya sudah ada di crontab yang digenerate: `commerce:loyalty:expire` (tiap jam; menambahkan baris `expire` per lot perolehan yang kedaluwarsa, idempoten, 200 akun per tenant per run) dan `commerce:loyalty:reconcile` (harian, di luar jam sibuk; **hanya-baca**, keluar non-nol bila menemukan saldo yang tidak cocok dengan ledger agar scheduler menampakkannya — perbaikannya adalah `POST /api/v1/commerce/loyalty/reconcile {"repair": true}` yang terautentikasi). Keduanya tidak memanggil provider eksternal dan aman di profil apa pun. Keduanya, dan consumer `domain-events:dispatch` yang memberi dan membatalkan poin, berjalan sebagai `awcms_worker` bila `WORKER_DATABASE_URL` dikonfigurasi; `sql/951` memberi role itu persis yang dibutuhkan (termasuk `SELECT` pada `awcms_module_settings`, untuk flag `features.loyalty`) dan tidak pernah `UPDATE` pada ledger.

**Akses unduhan setelah upgrade melewati migrasi `1075`** ([isu #683](https://github.com/ahliweb/awcms-one/issues/683)). `domain-events:dispatch` menjalankan consumer `commerce.order_paid_entitlement_grantor`, yang memberi pelanggan akses ke produk pada pesanan yang sudah dibayar. Pada rilis sebelumnya `awcms_worker` tidak berhak menambah baris itu. Di tempat job itu berjalan dengan login worker, seperti pada `compose.production.yaml`, setiap pengiriman gagal, dicoba delapan kali, lalu berakhir sebagai dead letter. Di setiap deployment, pesanan yang sudah diproses, dikirim, atau selesai saat consumer mencapainya dilewati tanpa galat. Pesanan yang dibayar setelah upgrade sudah benar. Untuk pesanan sebelumnya, cukup sekali:

1. Hitung dulu: `bun run commerce:entitlements:backfill`, atau `ops/run-job-compose.sh commerce:entitlements:backfill` pada `compose.production.yaml`. Perintah ini tidak mengubah apa pun. Untuk setiap tenant ia mencetak jumlah pesanan, jumlah hak akses yang hilang, dan tanggal pesanan tertua.
2. Tambahkan: perintah yang sama dengan `--commit`. `--tenant <uuid>` membatasinya ke satu tenant, dan `--since YYYY-MM-DD` ke pesanan yang dibuat pada atau setelah hari itu. Hak akses ada sejak v0.15.0; pesanan berbayar dari sebelum rilis itu ikut dihitung kecuali `--since` mengecualikannya.

Perintah ini terhubung sebagai `awcms_worker` serta boleh dihentikan dan dijalankan lagi. Setiap hak akses yang ditambahkannya diaudit. Ia melewati pesanan yang dibatalkan, pesanan yang seluruh pembayarannya dikembalikan, pesanan yang belum melunasi sisa setelah uang muka, dan hak akses yang dicabut administrator. Seperti consumer itu, ia mencakup semua produk dalam sebuah pesanan, dan pesanan yang dananya dikembalikan sebagian tetap dihitung sudah dibayar. Bila seorang pelanggan tidak semestinya mendapat akses, cabut hak aksesnya lewat `POST /api/v1/commerce/entitlements/{id}/revoke`. Dead letter tetap ada di daftar pengiriman. Dead letter itu tidak perlu diputar ulang: daftar itu hanya menampilkan 100 terbaru, dan pesanan yang dilewati tidak pernah meninggalkan dead letter.

**Akses unduhan mengikuti uang pesanannya** ([ADR-0069](adr/0069-access-to-a-purchased-download-follows-the-orders-money.id.md)). Pelanggan bisa mengunduh sebuah produk selama pesanannya untuk produk itu lunas dan tidak dibatalkan maupun dikembalikan penuh. Rilis sebelumnya membuka unduhan saat uang muka dibayar, dan menutupnya hanya bila administrator mencabut hak aksesnya. Karena itu upgrade langsung mengubah akses untuk pesanan yang sudah ada, tanpa migrasi.

Perbarui `cms` sebelum image job, atau keduanya bersamaan. Proses yang mencatat pembayaran terakhir sebuah pesanan dengan uang muka juga menentukan consumer mana yang mendengarnya, dan `cms` dari rilis sebelumnya tidak memberi tahu consumer yang menambahkan hak akses. Bila job lebih dulu memakai rilis baru, pesanan dengan uang muka yang dilunasi di antaranya bisa belum mendapat akses: jalankan `commerce:entitlements:backfill` seperti dijelaskan di atas. Tanpa `--commit` perintah itu hanya menghitung.

- Akses berakhir untuk pesanan yang dibatalkan dan untuk pesanan yang seluruh pembayarannya dikembalikan. Yang menentukan adalah catatan pembayaran di sistem ini. Pengembalian dana atau chargeback yang dilakukan di penyedia pembayaran, atau pembayaran yang dibatalkan di sana, hanya memberi tanda pada pesanannya ([ADR-0071](adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.id.md)): aksesnya tetap ada sampai Anda membatalkan pesanannya atau mencatat pembalikannya lewat `POST /api/v1/commerce/orders/{id}/payments/{paymentId}/reversals`.
- Akses berakhir untuk pesanan yang baru dibayar uang mukanya, dan terbuka lagi dengan sendirinya saat sisanya dibayar. `GET /api/v1/commerce/orders?paymentStatus=dp_paid` menampilkannya, dan `paymentStatus=partially_paid` menampilkan pesanan yang sebagian uang mukanya sudah dikembalikan. Kedua daftar juga memuat pesanan yang dibatalkan, serta pesanan yang pernah lunas lalu dananya dikembalikan sebagian; yang terakhir ini tetap memberi akses.
- Setelah pengembalian dana sebagian, atau retur yang tidak mengembalikan uang, akses tetap ada. Bila harus berakhir, cabut hak aksesnya lewat `POST /api/v1/commerce/entitlements/{id}/revoke`. Pencabutan itu berlaku untuk pesanan tersebut apa pun yang terjadi pada uangnya kemudian. Job retensi menghapus hak akses yang dicabut sepuluh tahun kemudian secara bawaan, dan paling cepat setelah satu tahun.

Tautan yang diterbitkan sebelum akses berakhir tetap berfungsi sampai kedaluwarsa (`NEWS_MEDIA_R2_PRESIGNED_DOWNLOAD_TTL_SECONDS`, lima menit bila tidak Anda atur, paling lama lima belas). Bila pelanggan sudah membayar lunas tetapi belum mendapat akses, jalankan `commerce:entitlements:backfill` seperti dijelaskan di atas.

**Booking setelah upgrade melewati migrasi `1077`** ([isu #684](https://github.com/ahliweb/awcms-one/issues/684)). `domain-events:dispatch` menjalankan tujuh consumer bernama `commerce.booking_*`. Consumer ini mengonfirmasi reservasi saat pesanannya dibayar, menutup atau menandai pesanan saat reservasinya berakhir, dan mencatat jadwal ulang serta tamu tidak hadir. Pada rilis sebelumnya semuanya gagal di tempat job memakai login worker, seperti pada `compose.production.yaml`: setiap pengiriman tentang booking dicoba delapan kali lalu berakhir sebagai dead letter. Consumer loyalitas gagal dengan cara yang sama untuk program yang dibatasi ke segmen booking. Booking setelah upgrade sudah benar. Untuk upgrade itu sendiri:

- Jalankan migrasi sebelum image `cms` yang baru melayani. Booking publik, kasir, pembatalan, jadwal ulang, tamu tidak hadir, dan halaman pesanan membaca reservasi lewat fungsi yang dibuat `1077`. `tools/deploy/deploy-production.sh` bekerja dengan urutan itu.
- Batalkan kampanye yang sudah tidak relevan. Kampanye yang ditujukan ke segmen booking tertahan pada status `sending` tanpa penerima, dan **terkirim pada run pertama setelah upgrade**.
- Bila Anda menjalankan `domain-events:dispatch` dengan login aplikasi sebagai jalan sementara, kembalikan ke login worker setelah migrasi.

Untuk booking sebelumnya, di setiap tenant yang memakai fitur `booking`:

1. Daftarkan pengiriman yang gagal dengan login pemilik basis data. Kueri ini hanya membaca, dan melewatkan yang sudah pernah diulangi:

   ```sql
   SET app.current_tenant_id = '<tenant uuid>';
   SELECT d.id, d.consumer_name, d.order_key, d.created_at
   FROM awcms_domain_event_deliveries d
   WHERE d.tenant_id = '<tenant uuid>'
     AND d.status = 'dead_letter'
     AND (d.consumer_name LIKE 'commerce.booking_%'
          OR d.consumer_name = 'commerce.order_paid_loyalty_earner')
     AND NOT EXISTS (
       SELECT 1 FROM awcms_domain_event_deliveries r
       WHERE r.tenant_id = d.tenant_id AND r.replay_of_delivery_id = d.id
     )
   ORDER BY d.consumer_name <> 'commerce.booking_rescheduled_link_reconciler',
            d.event_sequence;
   ```

2. Ulangi (replay) dari atas ke bawah, di `/admin/domain-events` atau dengan `POST /api/v1/domain-events/deliveries/{id}/replay`. Halaman itu hanya menampilkan 100 pengiriman terbaru dari sebuah saringan, dan yang sudah diulangi tetap ada di sana. Jadwal ulang didahulukan, karena consumer lain mencari reservasi yang dimiliki pesanan sekarang. Bila sebuah reservasi dipindah lebih dari sekali, ulangi satu perpindahan, tunggu sampai `delivered`, lalu ulangi yang berikutnya. Pengiriman yang diulangi terlalu dini berakhir `delivered` tanpa hasil yang semestinya dan tidak bisa diulangi lagi.
3. Jalankan kueri itu lagi sampai tidak ada baris yang tersisa.
4. Periksa yang membutuhkan keputusan orang. Jejak audit, disaring dengan jenis sumber daya `commerce_booking_reservation_link`, memuat entri "Booking attention raised" untuk setiap pesanan yang ditandai oleh pengulangan. Salah satunya adalah pesanan berbayar yang hold-nya sudah berakhir: reservasinya tidak dikonfirmasi lagi. `GET /api/v1/commerce/booking/reconciliation` (izin `commerce.booking_reservation_links.read`, paling banyak 200 baris) membandingkan uang dan reservasi menurut keadaan sekarang. `bun run commerce:booking:reconcile` adalah pemeriksaan yang lebih luas; bagian tentang restore drill adapter booking di bawah menjelaskan cara menjalankannya.

Pengulangan menilai tamu tidak hadir dari saat ia ditandai. Aturan segmen yang menghitung tamu tidak hadir dalam sejumlah hari menghitung yang diulangi sejak hari pengulangannya.

**Pembayaran yang belum pernah tercatat** ([isu #683](https://github.com/ahliweb/awcms-one/issues/683), [ADR-0067](adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.id.md)). Di tempat job memakai login worker, `commerce:payments:reconcile` gagal pada setiap run di rilis sebelumnya, sehingga pembayaran yang webhook-nya hilang tidak pernah diketahui. Run pertama rilis baru juga menanyakan sesi-sesi itu kepada provider, sampai sekitar 90 hari ke belakang. Pembayaran untuk pesanan yang masih menunggu melunasinya. Pesanan yang sementara itu kedaluwarsa atau dibatalkan tetap tertutup, dan pembayarannya dicatat di sana. Setelah run-run pertama, di setiap tenant:

1. Temukan pesanan tertutup yang menerima uang: `GET /api/v1/commerce/orders?status=expired&paymentStatus=paid`, lalu hal yang sama dengan `paymentStatus=dp_paid` dan `paymentStatus=partially_paid` (uang muka atau pelunasan), dan ketiganya sekali lagi dengan `status=cancelled`. Di admin, saring daftar pesanan menurut status itu dan baca status pembayarannya.
2. Temukan pesanan yang kini memuat dua pembayaran, karena seseorang mencatat satu secara manual selama pembayaran ini belum diketahui. Pesanan itu tetap `paid`, dan halamannya menampilkan jumlahnya sebagai "Kelebihan bayar (perlu dikembalikan)". Jejak audit, disaring dengan jenis sumber daya `payment_allocation`, memuat 100 pembayaran terbaru yang tercatat beserta kode pesanannya. Periksa di provider apakah pelanggan memang membayar dua kali. Bila catatan manual itu mewakili pembayaran yang sama, catat pembalikannya di halaman pesanan ("Catat pembalikan"), dan jangan mengembalikan dana.
3. Temukan pembayaran yang jumlahnya tidak cocok dengan pesanannya. Pembayaran itu tidak dibukukan. Jejak audit memuatnya di bawah jenis sumber daya `order`, dengan kata REJECTED pada pesannya.
4. Kembalikan dana setiap pelanggan yang masih berhak, atau sepakati pesanan baru dengannya. Job ini tidak melakukan keduanya.

Bila provider tidak tersedia selama run-run itu, dua angka pada keluaran job menjelaskan apa yang terjadi:

- `expiryDeferred`: sesi yang tidak ditanyakan job. Run berikutnya yang bertanya, dan tidak ada yang perlu dikerjakan.
- `expiryProbeFailures`: sesi yang ditanyakan job tetapi tidak mendapat jawaban. Job menutupnya, membiarkan pesanannya, dan tidak bertanya lagi. Untuk setiap sesi, log job memuat baris `commerce.payments.reconcile.expiry_unconfirmed` dengan `orderId`-nya. Setelah provider pulih, tanyakan lagi: "Cek status" di panel pembayaran pesanan itu pada daftar pesanan, atau `POST /api/v1/commerce/orders/{id}/payment-gateway/reconcile`.

**Antrean intake komisi dan registry channel-accounts dari upstream tiba bersama sinkronisasi ab313273 (ADR-0147 dan ADR-0148 ahliweb/awcms); keduanya tidak aktif sampai operator menyalakannya.** (1) `hr-commission:intents:post` ada di crontab hasil generate, setiap menit, hanya memakai database. Berbeda dari semua job terjadwal lain, job ini harus berjalan dengan login **`awcms_app`** (`DATABASE_URL`), bukan worker: ia memposting accrual, dan batas payroll (ahliweb/awcms#1015) melarang `awcms_worker` memegang hak apa pun atasnya. Ia tidak mengklaim apa pun untuk sebuah tenant sampai tenant itu menyetel `commission_intake_enabled` lewat `PUT /api/v1/hr-commission/intake/settings` (default mati, `hr_commission.intake.configure`), sehingga pada deployment baru tiap putaran adalah putaran kosong. Di jalur compose, `ops/run-job-compose.sh` mengarahkan target ini ke service `jobs-app` (DSN `awcms_app`) dan semua job lain ke `jobs` (DSN worker), lihat "Job mana berjalan dengan role database apa di compose" di atas; jalur cron host lewat `ops/run-job.sh` upstream sejak awal sudah benar (`run-job.sh` hasil generate hanya menahan `DATABASE_URL` dari target yang rantai importnya tidak pernah mencapai klien app, dan target ini tidak termasuk). Sebelum adapter komisi commerce (issue #391) dinyalakan, aktifkan `commission_intake_enabled` dan aktor intake untuk tiap tenant lebih dulu; aturan itu milik #391 dan tidak diulang di sini. (2) `channel-accounts:secrets:rekey` tidak punya timer: operator menjalankannya setelah menambahkan kunci di depan `CHANNEL_SECRETS_ENCRYPTION_KEYS`, dan `CHANNEL_ACCOUNTS_ENABLED` (default mati) beserta key ring itu didokumentasikan di `apps/cms/.env.example`, yang tidak diduplikasi repositori ini. Key ring harus berbeda dari ring lain mana pun dan berada di luar database beserta cadangannya. Modul ini tidak mengirim apa pun dan tidak memanggil penyedia; berkas pembatas job (`awcms-jobs.env-scoped`) memberikan ring itu hanya ke satu target tersebut.

### Memindahkan tenant dari persentase pajak tetap ke modul `tax` (isu #293, [ADR-0039](adr/0039-commerce-tax-is-computed-by-the-tax-module-behind-a-per-tenant-mode.md))

Tidak ada yang berubah saat deploy: migrasi `sql/948` menambah kolom dengan `tax_mode = 'flat'` (bawaan) dan setiap tenant mempertahankan persentasenya. Memindahkan tenant adalah langkah operator yang disengaja, per tenant, dan dapat dibalik:

1. **Terapkan migrasi** (`bun run db:migrate`), termasuk `sql/171`–`173` (modul `tax`) dan `sql/948`.
2. **Isi ulang izin pajak sekali per deployment**, agar peran `owner` tiap tenant yang ada memegang izin `tax.*` dan layar `/admin/tax` berfungsi (tenant yang dibuat sebelum `sql/173` dijalankan akan menjawab `403 ACCESS_DENIED` di sana): `bun run identity-access:permissions:backfill` (uji coba), lalu lagi dengan `--commit`. Jalur commerce sendiri memanggil modul in-process dan tidak dikendalikan izin ini.
3. **Beri tag produk yang tidak bertarif standar** (bidang Kategori pajak pada form produk). Biarkan kosong untuk tarif standar.
4. **Uji coba untuk satu tenant**: `bun run commerce:tax:cutover --tenant <kode>` (jalankan dengan `DATABASE_URL` aplikasi). Ia mencetak persentase yang berlaku, versi `store-default` yang akan diterbitkannya (atau yang sudah berlaku dan akan dipakai ulang) dan **hasil paritas** atas pesanan mode flat terbaru tenant (`--sample`, bawaan 200; `--since YYYY-MM-DD` untuk melewati pesanan sebelum perubahan tarif). Setiap ketidakcocokan dicantumkan menurut kode pesanan dan tenant **ditolak** — perbaiki konfigurasinya (persentase, kategori produk, tarif yang berubah), bukan pemeriksaannya.
5. **Commit**: `bun run commerce:tax:cutover --tenant <kode> --commit`. Dalam satu transaksi ia menerbitkan versi (berlaku sejak tanggal server), menulis event audit, dan mengatur `tax_mode = engine`. `/admin/commerce-settings` lalu menampilkan lencana mode. Sejak itu perubahan tarif adalah versi berlaku-tanggal baru yang disusun di `/admin/tax`, bukan suntingan; persentase `payment.tax` diabaikan.
6. **Verifikasi**: tempatkan satu pesanan uji dan periksa `GET /api/v1/tax/snapshots?documentType=order&documentId=<id pesanan>` serta laporan rekonsiliasi `/admin/tax`. `tax` pesanan sama dengan milik snapshot.
7. **Rollback**: `bun run commerce:tax:cutover --tenant <kode> --rollback --commit` mengembalikan mode ke `flat` (diaudit sebagai `tax_mode.update`). Pesanan yang sudah ditempatkan pada mode engine menyimpan snapshot-nya dan tetap dapat dibalik darinya.

Job kedaluwarsa (`commerce:orders:expire`, `awcms_worker`) membalik pajak pesanan mode engine yang kedaluwarsa; `sql/948` dan `sql/1084` memberi worker hak istimewa buku besar yang sempit untuk itu. Pesanan historis tidak pernah dihitung ulang atau diimpor.

### Preflight produksi fail-closed

Dua perintah berlapis, tidak menggantikan `bun run config:validate`/`bun run security:readiness` milik `apps/cms` sendiri (tidak diubah):

```bash
# Di dalam apps/cms — pemeriksaan produksi spesifik modul commerce:
cd apps/cms && bun run commerce:deploy:preflight --live --production

# Dari root repo — bentuk env build storefront, lalu mendelegasikan ke atas:
bun run deploy:preflight --live --production
```

Setiap pemeriksaan mencetak satu baris `PASS|FAIL|SKIP` dan alasannya, tidak pernah nilai rahasia. Ini ditegakkan secara struktural, bukan sekadar konvensi (issue #205): satu helper `redact()` menyamarkan kata sandi DSN `postgres://user:pass@host`, nilai berbentuk bearer/API-token, dan seluruh nilai variabel env mana pun yang NAMA-nya cocok `/(PASSWORD|SECRET|TOKEN|KEY|DSN|DATABASE_URL)/i`, dan setiap baris yang dicetak — banner saat mulai, tiap baris `PASS|FAIL|SKIP`, dan ekor stderr/stdout tangkapan dari skrip yang didelegasikan (mis. `jobs:crontab:check`, `apps/cms/scripts/validate-env.ts`) — melewatinya lebih dulu sebelum sampai ke terminal. Nilai yang tidak berbahaya (nama provider, nama peran, URL polos) tercetak apa adanya tanpa perubahan; `apps/cms/tests/commerce-deploy-preflight.test.ts` mengunci baik redaksi maupun non-regresi itu. `--live` tambahan terhubung ke `DATABASE_URL` dan memverifikasi peran runtime bukan superuser/pemilik, tidak memiliki tabel `awcms_commerce_*` mana pun, setiap tabel semacam itu punya `relrowsecurity AND relforcerowsecurity`, dan buku besar migrasi tidak punya yang tertunda. Tanpa `--production`, aturan khusus-produksi (pengiriman OTP, provider pembayaran/pengiriman bukan `log`, URL kanonik https) di-skip alih-alih digagalkan — teruskan `--production` (atau set `APP_ENV=production`) untuk menerapkannya terhadap file yang sedang ditinjau sebelum disalin ke tempatnya (`--file <path>`).

### Tiga concern yang berbeda: pemeriksaan CI, publikasi artefak, deployment produksi (issue #224, ADR-0022)

Yang penting, secara persis, adalah mana dari ketiga hal ini yang sedang terjadi pada titik mana pun di jalur delivery platform ini — mencampuradukkannya di bawah satu deskripsi "Registry/CI-push" adalah persis ambiguitas yang ingin ditutup ADR-0022:

1. **Pemeriksaan CI** — dua belas leg `tools/ci/` (berjalan sebagai job `.github/workflows/ci.yml` di runner standar yang dihosting GitHub menurut ADR-0063, dan sebagai leg `local-ci/*` milik `bun run ci`; mereka menggantikan empat workflow yang dihapus issue #225/ADR-0021) melakukan lint, type-check, test, dan menjalankan analisis keamanan. Mereka tidak pernah menyentuh kredensial produksi dan tidak pernah memutasi apa pun yang berjalan.
2. **Publikasi artefak** — `bun run release:images -- --publish`/`release:publish` (`tools/release/`, ADR-0023, sebelumnya `.github/workflows/images.yml`/`release.yml`, "Image yang dipublikasikan" di atas) membangun dan mempublikasikan image `apps/cms` yang ditandatangani dan diatestasi ke GHCR beserta GitHub Release yang cocok, dijalankan dengan tangan dari server rilis terpercaya. Ini adalah engineering rilis: menghasilkan artefak imutabel yang dapat diverifikasi independen. Ia tetap tidak pernah men-deploy apa pun — tidak ada yang mengonsumsi image yang dipublikasikan sampai manusia atau agent secara eksplisit memberi tahu host produksi untuk melakukannya.
3. **Deployment produksi** — `tools/deploy/deploy-production.sh`, dijelaskan tepat di bawah. Ini adalah SATU-SATUNYA langkah dalam daftar ini yang memutasi sistem produksi yang berjalan, dan ia tidak pernah berjalan di dalam GitHub Actions — satu-satunya workflow repositori ini hanya menjalankan leg CI (ADR-0063), tanpa secret (issue #225, ADR-0021): **tidak ada runner GitHub-hosted atau self-hosted yang menjadi bagian dari control plane produksi, dan tidak ada host produksi yang pernah didaftarkan sebagai self-hosted runner GitHub** — repositori ini publik, dan panduan resmi GitHub tegas bahwa self-hosted runner repositori publik terekspos ke eksekusi kode PR-fork dengan kredensial dan jangkauan jaringan milik runner itu sendiri.

### Deployment produksi (server-side, eksplisit) — `tools/deploy/deploy-production.sh` (issue #224, ADR-0022)

Entrypoint deployment kanonis dan satu-satunya, dijalankan HANYA di host produksi (atau host dengan repositori ini dan `compose.production.yaml` sudah di-checkout) — tidak pernah oleh GitHub Actions, tidak pernah dipicu otomatis oleh push atau merge:

```bash
tools/deploy/deploy-production.sh <tag-eksak|sha-40-karakter|image@sha256:digest>
# atau, dari laptop, lewat SSH ke host produksi, tanpa logika yang diduplikasi secara lokal:
tools/deploy/deploy-remote.sh <ssh-host> <tag-eksak|sha-40-karakter|image@sha256:digest>
```

Target yang diterima tepat tiga bentuk, dan tidak ada yang lain: tag rilis eksak (`vX.Y.Z`), SHA commit 40 karakter, atau referensi image GHCR yang dipin dengan digest (`ghcr.io/<owner>/<repo>-cms@sha256:<64 hex>`) — nama branch, SHA pendek, atau tag yang mengambang ditolak sebelum apa pun berjalan. **Image GHCR yang dipublikasikan (ADR-0020) diutamakan begitu ada satu untuk suatu rilis** — ia diatestasi independen, tidak butuh build ulang di host produksi, dan rollback ke digest sebelumnya instan; build sumber (tag/SHA) tetap didukung penuh dan menjadi satu-satunya pilihan sebelum image suatu rilis dipublikasikan, atau untuk deployment yang tidak pernah mempublikasikan image sama sekali.

Skrip menjalankan transaksi penuh di bawah `set -Eeuo pipefail` dan `flock` non-blocking (pemanggilan bersamaan langsung ditolak, tidak diantrekan):

```text
ambil lock -> resolusi target -> catat rilis saat ini
  -> fetch/verifikasi (git status --porcelain harus kosong; gagal closed pada checkout kotor)
  -> preflight (bun run deploy:preflight --live --production)
  -> backup pra-migrasi (docker compose --profile backup run --rm backup)
  -> build (target sumber) atau pull+verifikasi cosign opsional (target image)
  -> ganti nama migrasi yang diadopsi di ledger (bun run db:adopted-migrations:rename, service dan identitas sama;
     tidak mengubah apa pun pada ledger baru atau yang sudah diganti, dilewati untuk image tanpa perintah itu)
  -> migrasi (docker compose --profile migrate run --rm migrate — identitas setup yang berhak-istimewa)
  -> verifikasi peran runtime adalah rolsuper=false AND rolbypassrls=false
  -> aktivasi (docker compose up -d cms storefront)
  -> health (tools/deploy/healthcheck-production.sh)
  -> smoke (GET /api/v1/health, GET /healthz)
  -> catatan audit append-only (timestamp, target, rilis sebelumnya, operator, hasil per-langkah)
  -> sukses
```

Target yang sudah di-deploy dan sehat adalah no-op sukses. Pada kegagalan setelah aktivasi, skrip mengembalikan runtime ke rilis sebelumnya yang tercatat secara otomatis HANYA ketika tidak ada migrasi yang diterapkan pada percobaan yang sama — diputuskan dengan membaca ledger migrasi `apps/cms` (`awcms_schema_migrations`) sebelum dan sesudah langkah migrate, dan jumlah yang tidak terbaca dihitung sebagai "diterapkan" (`tools/deploy/rollback-production.sh [<rilis-sebelumnya>]`, juga bisa dijalankan manual); ketika migrasi memang berjalan, ia berhenti dan mencetak jalur ke "Celah yang diketahui" dan runbook jaminan-backup di bawah alih-alih menebak bahwa rollback kode aman terhadap skema yang mungkin sudah berubah. Setiap baris yang dicetak tooling ini — dan log audit append-only di `${DEPLOY_STATE_DIR:-/var/lib/awcms-one-deploy}/audit.jsonl` — diredaksi lewat `packages/gerbang/lib/redact.mjs` (via `tools/deploy/redact-log.mjs`) sebelum mencapai terminal atau disk, disiplin yang sama yang ditetapkan issue #205 untuk preflight milik `apps/cms` sendiri. `tests/deploy-production.test.mjs` adalah suite skenario hermetis atas setiap jalur kegagalan yang disebutkan di atas — docker/git/curl/ssh/cosign semuanya stub di `PATH` (juga bisa dibind lewat `DOCKER=`/`GIT=`/`CURL=`/`SSH=`/`COSIGN=`, yang dibaca setiap skrip alih-alih nama perintah yang di-hardcode); tidak ada test yang pernah menyentuh kontainer nyata, remote git, atau endpoint jaringan.

Setiap variabel environment yang dibaca skrip-skrip ini (`DEPLOY_STATE_DIR`, `DEPLOY_SKIP_BACKUP`, `DEPLOY_COSIGN_VERIFY_COMMAND`, override perintah, URL smoke-check, `DEPLOY_REMOTE_SCRIPT_PATH`) didokumentasikan di bagian "Server-side production deployment" milik root `.env.example`.

**Setup host pertama kali** (sekali, sebelum deploy pertama):

1. Buat pengguna sistem `deploy` yang khusus alih-alih deploy sebagai root atau akun developer bersama; beri keanggotaan grup `docker` (atau akses Docker/Coolify berhak-istimewa-minimal yang setara) dan tidak lebih luas.
2. Hasilkan kredensial SSH berbasis kunci untuk pengguna itu. Opsional, batasi `~deploy/.ssh/authorized_keys` dengan forced command, sehingga kunci yang bocor hanya bisa menjalankan entrypoint deploy milik repositori ini sendiri:
   ```
   command="/home/deploy/awcms-one/tools/deploy/deploy-production.sh $SSH_ORIGINAL_COMMAND",no-port-forwarding,no-X11-forwarding,no-agent-forwarding ssh-ed25519 AAAA... operator@laptop
   ```
3. `mkdir -p /var/lib/awcms-one-deploy && chmod 700 /var/lib/awcms-one-deploy` (atau arahkan `DEPLOY_STATE_DIR` ke tempat lain) — lock, log audit, dan state rilis-saat-ini hidup di sini.
4. Buat `.secrets/` (sudah di-`.gitignore`kan) dengan file secret BuildKit/backup yang dijelaskan "Secrets" dan "Jaminan backup" di atas, dengan izin yang restriktif (`chmod 600`).
5. Sediakan PostgreSQL — baik servis `postgres` di `compose.production.yaml`, atau instans terkelola dengan tiga peran yang sama dibuat manual (lihat komentar file itu sendiri).
6. Jalankan deploy PERTAMA terhadap basis data yang genuinely baru dengan `DEPLOY_SKIP_BACKUP=true` (belum ada yang perlu dibackup), misalnya `DEPLOY_SKIP_BACKUP=true tools/deploy/deploy-production.sh v1.0.0` — setiap deploy berikutnya berjalan dengan default (backup ditegakkan).
7. Pasang `apps/cms/ops/awcms-jobs.crontab` di host, dengan `AWCMS_RUN_JOB` mengarah ke `ops/run-job-compose.sh` (lihat "Job terjadwal" di atas) — skrip deploy tidak memasang ini untuk Anda.
8. **Daftarkan origin nyata storefront** di `awcms_tenant_domains` — API storefront anonim me-resolve tenant-nya dari header `Origin` browser pemanggil (lihat "Origin storefront tenant yang di-seed harus terdaftar" di atas); deployment yang melewatkan langkah ini mendapat build yang berfungsi dan checkout yang tidak pernah me-resolve tenant.

**Deploy biasa**, setelah host disiapkan: `tools/deploy/deploy-production.sh v1.4.0` (atau digest GHCR yang setara). **Rollback**: `tools/deploy/rollback-production.sh` tanpa argumen mengembalikan ke apa pun yang terakhir dicatat `deploy-production.sh` sebagai rilis sebelumnya; berikan rilis eksplisit untuk rollback ke yang lain.

**Pemulihan basis data ketika rollback tidak kompatibel-skema** — ini adalah satu-satunya jalur yang secara sengaja tidak diotomatisasi `deploy-production.sh`/`rollback-production.sh`, karena menebak salah di sini bisa merusak data. Ketika percobaan deploy menjalankan migrasi lalu gagal (kegagalan health/aktivasi), baris audit skrip sendiri menyebutkan target dan backup pra-migrasi yang sudah diambil langkah itu: pulihkan backup itu dengan perintah manual dan terkonfirmasi `restore-postgres.sh --target=<db> --yes` yang didokumentasikan "Restore drill default ke isolated/disposable" di bawah, ke basis data scratch/staging dulu untuk mengonfirmasinya, lalu ikuti proses change-management organisasi Anda sendiri untuk memutuskan apakah memulihkan ke basis data produksi nyata atau forward-fix dengan migrasi baru sebagai gantinya (aturan `apps/cms/scripts/db-migrate.ts` sendiri: jangan pernah edit-tangan migrasi yang sudah diterapkan).

**Coolify** — jika Coolify adalah orkestrator yang dipilih sebagai pengganti (atau bersama) `docker compose` polos, matikan webhook auto-deploy push-GitHub-ke-produksi miliknya untuk jalur ini; token API/kredensial Coolify sendiri hanya hidup di host deployment, tidak pernah di secret GitHub Actions. Skrip yang memanggil API Coolify melakukannya dengan identitas rilis yang eksplisit dan sudah diresolusi, dan tetap menjalankan `healthcheck-production.sh`/pemeriksaan smoke milik repositori ini sendiri setelahnya alih-alih mempercayai sinyal "deployment berhasil" milik Coolify sebagai kata akhir.

### Mekanisme health/readiness dan rollback

`cms` mengekspos `GET /api/v1/health` (liveness — menjawab 200 bahkan dengan basis data tak terjangkau, sengaja; lihat komentar `apps/cms/Dockerfile.production` sendiri kenapa probe yang me-restart kontainer tidak boleh bergantung pada basis data) dan `GET /api/v1/database/pool/health` (pertanyaan kesehatan dependensi yang nyata, dibaca `apps/cms/ops/synthetic-check.sh` alih-alih orkestrator kontainer). `storefront` mengekspos `GET /healthz`, melaporkan build id yang ditulis `apps/storefront/scripts/write-build-id.mjs` saat waktu build. Setiap image ditandai dengan commit/rilis tempat ia dibangun; rollback adalah men-deploy ulang tag/digest sebelumnya, tidak pernah mengedit kontainer yang berjalan. Migrasi maju-saja dengan checksum immutable (`validateAppliedChecksums` milik `apps/cms/scripts/db-migrate.ts` menolak menerapkan ulang migrasi yang sudah diterapkan yang isinya berubah) — migrasi yang salah dikoreksi lewat migrasi BARU, tidak pernah edit-tangan yang sudah diterapkan.

**Backup/restore:** lihat "Jaminan backup" tepat di bawah — jalur terenkripsi, terautentikasi, tersalin off-site, dan teruji-drill yang kini dipakai topologi produksi repositori ini sendiri, memakai ulang `apps/cms/deploy/backup/*.sh` milik upstream lewat servis `backup`/`restore-drill`/`offsite-copy` milik `compose.production.yaml` sendiri — LANGKAH `backup` YANG SAMA yang dijalankan `deploy-production.sh` secara otomatis sebelum setiap migrasi. (`apps/cms/ops/backup-awcms.sh`/`restore-drill-awcms.sh` adalah pasangan skrip lain yang lebih lama, khusus-host, yang masih dibawa upstream untuk cron deployment lain — bukan yang dipasang topologi produksi repositori ini sendiri; jangan mencampuradukkan keduanya.)

## Record DNS dari sebuah manifest (issue #537)

Record DNS untuk domain sebuah deployment (origin aplikasi, origin storefront, record mail) dapat dideklarasikan dalam berkas yang ikut di-commit dan dibandingkan dengan isi penyedia DNS, alih-alih dibuat dengan tangan di dashboard. `tools/dns-manifest.ts` melakukannya untuk satu penyedia, Cloudflare, di belakang antarmuka penyedia yang kecil (`tools/dns-manifest/provider.ts`); alat ini opsional dan tidak ada alur lain yang bergantung padanya.

**Apa yang sudah dan belum dijalankan.** Alat ini diuji terhadap penyedia in-memory dan tiruan in-memory dari API HTTP Cloudflare (`tests/dns-manifest-diff.test.mjs`, `tests/dns-manifest-cli.test.mjs`). Alat ini **belum** pernah dijalankan terhadap API Cloudflare sungguhan dari repositori ini, yang tidak memegang kredensial DNS maupun zona nyata. Jalankan `dns:plan` dan baca keluarannya sebelum `dns:apply` pertama pada zona nyata.

### Manifest

`tools/dns-manifest/manifest.example.json` menunjukkan formatnya dengan domain contoh terreservasi (RFC 2606) dan alamat dokumentasi saja. Sebuah deployment menyalinnya ke path miliknya sendiri, mengganti setiap nilai dan meng-commit salinan itu; template ini tidak pernah membawa nama zona nyata.

| Field | Arti |
| ----- | ---- |
| `version` | Selalu `1`. |
| `provider` | `cloudflare`. |
| `zones[].name` | Nama domain zona. |
| `zones[].zoneId` | Opsional. Pengenal zona milik penyedia. Dengan field ini alat tidak perlu mencari zona, dan token tidak butuh izin selain mengedit DNS. |
| `records[].type` | `A`, `AAAA`, `CNAME`, `MX` atau `TXT`. Tipe lain ditolak. |
| `records[].name` | `@` untuk apex zona, label relatif terhadap zona (`www`), atau nama lengkap di dalam zona. Nama yang tidak berakhir dengan nama zona dianggap relatif terhadapnya. |
| `records[].content` | Alamat, host tujuan atau teks. |
| `records[].ttl` | `"auto"` (default) atau detik dari 60 sampai 86400. Record yang di-proxy harus memakai `"auto"`. |
| `records[].proxied` | `true` atau `false` (default). Hanya `A`, `AAAA` dan `CNAME`. |
| `records[].priority` | Wajib pada `MX`, ditolak pada tipe lain. |
| `records[].comment` | Catatan satu baris, opsional. Bersama penanda terkelola di depannya harus muat dalam 100 karakter. |

Manifest dengan field tak dikenal, record ganda atau CNAME yang berbagi nama ditolak sebelum apa pun dibaca dari penyedia, dan setiap masalah didaftar, bukan hanya yang pertama.

### Perintah

```
export DNS_MANIFEST_API_TOKEN=...                               # jangan pernah di-commit
bun run dns:plan  -- --manifest <file>                          # cetak diff, tidak mengubah apa pun
bun run dns:check -- --manifest <file>                          # sama, keluar 1 bila ada drift
bun run dns:apply -- --manifest <file>                          # buat dan perbarui, setelah konfirmasi
bun run dns:apply -- --manifest <file> --allow-delete           # ...dan hapus
```

- **`dns:plan`** membaca zona dan mencetak satu baris per record: `+ create`, `~ update` (beserta field yang berbeda), `- delete`, `= unchanged`, `! conflict`. Perintah ini hanya mengirim permintaan baca.
- **`dns:check`** adalah `plan --check`: kode keluar 1 bila ada yang harus dibuat, diperbarui atau dihapus atau ada konflik, 0 bila zona cocok. Cocok untuk pemeriksaan drift terjadwal di host tepercaya.
- **`dns:apply`** mencetak plan yang sama, lalu meminta operator mengetik `apply`. Tanpa terminal ia menolak kecuali `--yes` diberikan. **Penghapusan adalah opt-in terpisah:** tanpa `--allow-delete` penghapusan dalam plan dilaporkan sebagai ditahan dan tidak ada yang dihapus, apa pun konfirmasinya. Perubahan dilakukan satu per satu, penghapusan lebih dulu; permintaan pertama yang gagal menghentikan run, dan menjalankannya lagi aman, karena setiap run berangkat dari pembacaan baru dan zona yang sudah cocok tidak menghasilkan permintaan selain baca.

| Kode keluar | Arti |
| ----------- | ---- |
| 0 | `plan`: tercetak (dengan `--check`: tanpa drift). `apply`: setiap perubahan yang diizinkan sudah dilakukan dan tidak ada record yang konflik. |
| 1 | `plan --check`: drift. `apply`: sebuah permintaan gagal, atau ada record yang konflik. |
| 2 | Perintah tidak berjalan: argumen salah, manifest tidak valid, tanpa token, tanpa konfirmasi. |

### Record mana yang dimiliki alat

Record yang dibuat alat membawa `managed-by:dns-manifest` di **awal** comment sisi penyedianya, diikuti `comment` dari manifest. Awalan itu satu-satunya klaim kepemilikan:

- Record yang comment-nya tidak diawali penanda itu **tidak terkelola**. Record itu tidak pernah diperbarui dan tidak pernah dihapus, termasuk dengan `--allow-delete` dan termasuk saat manifest mendaftar record dengan tipe, nama dan content yang sama.
- Alat tidak pernah mengadopsi record. Record manifest yang terhalang record tidak terkelola (tipe, nama dan content yang sama, atau CNAME yang bertemu record lain pada namanya) dilaporkan sebagai **konflik**: dihitung sebagai drift dan tidak ditulis. Untuk menyerahkan record yang sudah ada, tambahkan penanda itu ke comment-nya di dashboard penyedia, lalu jalankan `dns:plan` lagi; untuk membiarkannya di luar, hapus dari manifest.
- Menghapus penanda dari comment sebuah record di dashboard melepaskannya lagi dari tangan alat.

### Token

`DNS_MANIFEST_API_TOKEN` dibaca dari environment (lihat `.env.example` di root). **Bila tidak diset atau kosong, alat menolak jalan**, untuk `plan` maupun `apply`. Buat token API Cloudflare yang dibatasi pada zona-zona dalam manifest dengan izin Zone / DNS / Edit; itu cukup bila manifest memberi `zoneId` tiap zona, dan mencari zona berdasarkan nama membutuhkan tambahan Zone / Zone / Read. Token hanya dikirim di header `Authorization` pada permintaan ke host API Cloudflare (redirect ditolak) dan dibuang dari setiap baris yang dicetak perintah, termasuk pesan galat penyedia yang menggemakannya; `tests/dns-manifest-cli.test.mjs` menjaganya dengan respons yang sengaja dibuat jahat.

Permintaan berjalan berurutan dan berjarak sedikitnya 300 md. `429` dicoba lagi setelah `Retry-After` dari penyedia; pembacaan yang gagal dicoba lagi; penulisan yang gagal tidak pernah dikirim dua kali oleh run yang sama.

### Tidak dicakup

Operasi registrar, sertifikat, penyedia DNS selain Cloudflare, dan tipe record selain kelima tipe di atas. Record bertipe lain di sebuah zona cukup dianggap tidak terkelola.

## Jaminan backup (issue #213)

`apps/cms/deploy/backup/*.sh` (disinkronkan masuk oleh issue #210, tooling milik upstream sendiri — lihat [ADR-0123](https://github.com/ahliweb/awcms/blob/main/docs/adr/0123-backup-encryption-manifest-authentication.md) dan `README.md` milik direktori itu sendiri untuk apa yang dilakukan tiap skrip dan kenapa) dipakai di sini lewat topologi produksi REPOSITORI INI sendiri, bukan diimplementasikan ulang. `compose.production.yaml` menambah empat servis ber-profile — `backup`, `export-erasures`, `restore-drill`, `offsite-copy` — masing-masing pembungkus tipis: kontainer dibangun dari `docker/backup/Dockerfile` (image `postgres:18.7` yang SAMA dengan yang dijalankan servis `postgres`, ditambah `age`/`rsync`/`openssh-client` — persis yang diminta catatan "Base images ship neither `age` nor a database client by default" milik `apps/cms/deploy/backup/README.md` sendiri) dengan `apps/cms/deploy/backup/` di-bind-mount read-only di `/scripts` dan skrip aslinya dipanggil tanpa modifikasi.

### Identitas basis data (butir cakupan 1)

`backup`, `export-erasures`, dan `restore-drill` sama-sama terhubung memakai `SETUP_DATABASE_URL` — DSN pemilik-migrasi yang SAMA dengan yang sudah dipakai `migrate` di file ini, tidak pernah `awcms_app` (`cms`) atau `awcms_worker` (`jobs`). Daftar penghapusan harus mencakup setiap tenant, dan skripnya menolak role yang disaring row-level security. Untuk dua lainnya ada dua alasan struktural: `pg_dump` harus membaca semua tabel, yang sengaja ditolak dari peran runtime berhak-istimewa-minimal (sql/019/021); dan mode drill `restore-postgres.sh` membuat lalu menghapus basis data scratch-nya sendiri, yang butuh `CREATEDB`. `offsite-copy` tidak butuh koneksi basis data sama sekali — ia hanya memindahkan berkas yang sudah ditulis.

### Secrets (butir cakupan 2)

Empat secret compose berbasis-berkas baru, mekanisme yang SAMA dengan yang sudah dipakai `awcms_api_token` milik `storefront` sendiri (di-mount read-only di `/run/secrets/<name>`, tidak pernah nilai `environment:`, tidak pernah lapisan image, tidak pernah muncul di output `docker inspect` sendiri):

| Secret                  | Variabel env yang menunjuk berkas host-nya | Berisi                                                                      |
| ----------------------- | ------------------------------------------ | --------------------------------------------------------------------------- |
| `backup_age_recipients` | `BACKUP_AGE_RECIPIENTS_FILE`               | recipient publik `age` — aman di host backup                                |
| `backup_hmac_key`       | `BACKUP_HMAC_KEY_FILE`                     | kunci HMAC-SHA256 — dibutuhkan di KEDUA host backup dan restore             |
| `restore_age_identity`  | `RESTORE_AGE_IDENTITY_FILE`                | identitas PRIVAT `age` — HANYA host restore/drill, tidak pernah host backup |
| `offsite_ssh_key`       | `OFFSITE_SSH_KEY_FILE`                     | kunci privat SSH off-site                                                   |

Buat keempatnya persis seperti yang didokumentasikan langkah 1 milik `apps/cms/deploy/backup/README.md` sendiri (`age-keygen`, `openssl rand`), di workstation, bukan host backup itu sendiri; lalu, mis.:

```bash
mkdir -p .secrets
age-keygen -o .secrets/restore-age-identity.key
grep '^# public key:' .secrets/restore-age-identity.key | sed 's/# public key: //' > .secrets/backup-age-recipients.txt
openssl rand -out .secrets/backup-hmac.key 32
cp <kunci privat ssh off-site Anda> .secrets/offsite-ssh-key
```

`.secrets/` sudah di-`.gitignore` (aturan yang sama yang dipakai `AWCMS_API_TOKEN_FILE`). Tak satu pun dari keempat berkas ini, atau nilai turunannya, pernah dicetak skrip mana pun di `apps/cms/deploy/backup/` — lihat tabel "Secrets — what goes where, and what never appears in a log" milik README direktori itu sendiri.

### Tempat artifact hidup, dan salinan off-site (butir cakupan 3-4)

Artifact terenkripsi, sidecar, manifest, dan log evidence restore-drill hidup di volume bernama `awcms-one-production-backups`, di-mount di `/backup` di keempat servis. `offsite-copy` butuh `OFFSITE_SSH_TARGET` (`user@host:/absolute/path`) dan memakai algoritma pemilihan-artifact yang SAMA dengan yang sudah dipakai `restore-drill.sh` (lewat `docker/backup/select-and-offsite-copy.sh`, skrip perekat kecil milik repositori ini sendiri — bukan fork dari `offsite-copy.sh` itu sendiri, yang dipanggilnya tanpa modifikasi) untuk memilih backup terbaru yang eligible plus sidecar-nya, dan daftar penghapusan terbaru dengan sidecar-nya sendiri. Transfer yang gagal setelah percobaan-ulang `offsite-copy.sh` sendiri keluar non-zero dan tidak pernah menghapus salinan lokal — backup yang hanya lokal tidak pernah dilaporkan sebagai salinan off-site yang berhasil (header `offsite-copy.sh` sendiri; diverifikasi dalam validasi issue ini dengan menghentikan target off-site di tengah jadwal).

### Retensi/rotasi (butir cakupan 5)

Retensi lokal adalah `BACKUP_RETENTION_DAYS` (default 14, `0` menonaktifkan), dibaca `backup-postgres.sh` sendiri. Retensi off-site adalah kebijakan apa pun yang diterapkan tujuan di `OFFSITE_SSH_TARGET` — `offsite-copy.sh` hanya menyalin, tidak pernah memangkas tujuan (header-nya sendiri). **Tujuan itu harus menghapus daftar penghapusan sesudah 400 hari,** karena isinya id catatan. Keduanya kebijakan host/tujuan milik operator, bukan sesuatu yang dikelola tooling repositori ini.

### Invokasi terjadwal (butir cakupan 6)

`ops/run-backup-compose.sh <backup|export-erasures|restore-drill|offsite-copy>` adalah bentuk `ops/run-job-compose.sh` (issue #150) diterapkan ke empat profile ini — `docker compose -f compose.production.yaml --profile <task> run --rm <task>`. `ops/awcms-one-backup.crontab` adalah manifest pasang-manual (konvensi yang sama dengan `apps/cms/deploy/cron/awcms.crontab`): daftar penghapusan yang sudah dijalankan setiap jam, backup tiap malam, salinan off-site tepat sesudahnya, restore drill mingguan. Pemulihan membawa kembali apa yang dihapus sesudah backup; daftar itu menyebut apa yang harus dihapus lagi, dan drill gagal bila daftar terbaru lebih tua dari tiga jam (`apps/cms/deploy/backup/README.md`).

### Observabilitas (butir cakupan 7)

Setiap skrip mencetak persis apa yang dilakukannya ke stdout/stderr — tidak ada yang ditelan — jadi crontab host yang mengarahkan ke berkas log (seperti yang dilakukan `ops/awcms-one-backup.crontab`) membuat sukses/gagal terlihat di log, dan exit non-zero dari `ops/run-backup-compose.sh` adalah yang dipakai mailer cron atau setup log-shipping/alerting eksternal. `restore-drill.sh` tambahan menambahkan satu baris JSON per run ke `${BACKUP_DIR}/restore-drill-evidence.jsonl` — timestamp, nama artifact, pass/fail, RTO/RPO terukur, tanpa secret atau isi basis data — aman dikirim ke agregasi log atau dilampirkan ke tiket change-management.

### Restore drill default ke isolated/disposable, secara struktural (butir cakupan 8, syarat keamanan)

`restore-drill` punya `command: ["bash", "/scripts/restore-drill.sh"]` yang di-hardcode di `compose.production.yaml` — tidak pernah `restore-postgres.sh` langsung, dan tidak pernah dengan `--target`. `restore-drill.sh` sendiri tidak punya jalur kode `--target` sama sekali (headernya sendiri menyatakan ini), dan mode drill `restore-postgres.sh` sendiri (tanpa `--target`) membuat basis data scratch-nya SENDIRI (`RESTORE_SCRATCH_DB`, default `awcms_restore_drill`), menolak bila nama itu sama dengan basis data yang terhubung, memulihkan ke dalamnya, memverifikasinya, lalu menghapusnya — basis data yang terhubung/produksi tidak pernah dimutasi. Tidak ada variabel environment, profile compose, atau argumen cron yang membuat servis ini destruktif; restore disaster-recovery yang nyata SENGAJA BUKAN servis compose — ia adalah langkah runbook manual dan terkonfirmasi `docker run ... restore-postgres.sh <dump> --target=<db> --yes` di bawah, satu langkah lebih jauh dari `docker compose up` yang tak sengaja atau baris cron yang di-copy-paste dibanding definisi servis:

```bash
docker run --rm --network container:<kontainer postgres> \
  -v awcms-one-production-backups:/backup \
  -v ./apps/cms/deploy/backup:/scripts:ro \
  -e DATABASE_URL="<DSN owner/setup>" \
  -e RESTORE_AGE_IDENTITY_FILE=/secrets/restore-age-identity.key \
  -e BACKUP_HMAC_KEY_FILE=/secrets/backup-hmac.key \
  postgres:18.7 \
  bash /scripts/restore-postgres.sh /backup/<artifact>.dump.age --target=<db> --yes
```

### Evidence RTO/RPO (butir cakupan 9)

`restore-drill.sh` mengukur keduanya langsung, tanpa data produksi pernah keluar dari drill: `restoreRtoSeconds` adalah durasi nyata verify→decrypt→restore→check secara wall-clock; `restoreRpoSeconds` adalah umur backup yang di-drill, pada saat drill. Memvalidasi issue ini terhadap PostgreSQL disposable dengan data sintetis (satu baris tenant fiktif, tanpa data pelanggan/bisnis nyata), satu drill penuh mengukur **RTO 2-3 detik, RPO 1-615 detik** tergantung berapa lama sejak backup sintetis terakhir — evidence dari mekanismenya, bukan SLA produksi; angka deployment nyata bergantung pada ukuran basis data dan kadensi cron `backup`/`restore-drill`-nya sendiri.

### Restore drill adaptor booking (issue #396, [ADR-0045](adr/0045-booking-commerce-adapter.md))

`restore-postgres.sh` menjawab "apakah skema dan jumlah barisnya kembali". Ia tidak bisa menjawab pertanyaan yang ditambahkan adaptor booking-commerce: **apakah sebuah pesanan dan reservasinya masih saling menunjuk tepat sekali, dan apakah jaminan adaptor masih ada?** Foreign key tidak melihatnya (Booking menyimpan referensi baliknya sebagai pasangan buram `external_ref_type = 'commerce_order'` / `external_ref`), satu indeks yang hilang atau `FORCE ROW LEVEL SECURITY` yang lenyap membiarkan semua baris tetap terbaca, dan drill hulu hanya memastikan bahwa SEBUAH tabel punya FORCE RLS. `bun run commerce:booking:reconcile` (`apps/cms/scripts/commerce-booking-reconcile.ts`) adalah separuh drill milik adaptor. Ia **hanya-baca** (setiap lintasan tenant berjalan dalam transaksi `READ ONLY`, jadi peran yang bisa menulis pun tidak dapat menulis), tidak memperbaiki apa pun, dan paling banyak menulis satu baris JSON bukti.

**Yang diperiksa**, dan apa yang membuat drill gagal (exit code 1):

| Kelas       | Pemeriksaan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Menggagalkan drill                                                                                                                                                                                            |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `structure` | Sekali per basis data: keenam tabel adaptor ada dengan RLS aktif **dan dipaksa**, kebijakan `_tenant_isolation` dan trigger `_guard` (aktif), serta indeks unik yang menjadi tumpuan invarian (`awcms_booking_reservations_external_ref_key` milik Booking, kunci aktif dan kunci klien tautan reservasi, kunci aktif tautan penawaran, kunci tautan dan kunci sumber keputusan refund)                                                                                                                         | ya                                                                                                                                                                                                            |
| `reference` | Kontrol C-38, per tenant: reservasi dari setiap tautan aktif menyebut balik pesanan tautan itu (`back_reference_missing`, `back_reference_mismatch`), tidak ada tautan aktif pada reservasi yang sudah dijadwal ulang (`link_on_rescheduled_reservation`), tidak ada reservasi AKTIF yang menyebut pesanan tanpa tautan aktif (`orphan_back_reference`, juga melaporkan apakah pesanannya ada), dan tidak ada pesanan yang disebut oleh dua reservasi aktif atau dua tautan aktif (`order_multiple_references`) | ya                                                                                                                                                                                                            |
| `ledger`    | Kontrol C-09, per tenant: tautan yang pesanannya sudah melunasi ambang rilis tetapi reservasinya `held`/`expired`/`cancelled`, atau reservasinya sudah terkonfirmasi atau lebih jauh sementara pelunasan kurang dari ambang (pernyataan yang sama dengan `GET /api/v1/commerce/booking/reconciliation`)                                                                                                                                                                                                         | hanya bila tidak ada flag perhatian terbuka pada tautan; yang sudah punya flag terbuka sudah ada di antrean operator sebelum backup, sehingga dilaporkan sebagai `acknowledged` dan tidak pernah menggagalkan |
| `decision`  | Keputusan refund booking terhadap kaki refund, per tenant: keputusan milik pesanan tautannya (`decision_order_mismatch`), return-nya milik pesanan itu (`decision_return_order_mismatch`), kaki aktif return-nya tidak pernah berjumlah lebih dari keputusan (`legs_exceed_decision`), dan return yang `completed` sudah melunasi sekurangnya sebesar keputusan (`legs_short_of_decision`)                                                                                                                      | ya                                                                                                                                                                                                            |
| ekstensi    | `BOOKING_RESTORE_EXTENSION_CHECKS` di `apps/cms/src/modules/commerce/application/booking-restore-reconciliation.ts` **kosong**. Isu pembatalan ([#381](https://github.com/ahliweb/awcms-one/issues/381)) menulis keputusan refund pertama dan mendaftarkan pemeriksaan lanjutan yang bergantung pada apa yang ia tambahkan (misalnya total return sebuah keputusan terhadap pembagian pajak perencana) di sana; tidak ada yang dikarang mendahului kode yang menulis barisnya                                   | ya, setelah didaftarkan                                                                                                                                                                                       |

Keputusan yang punya uang untuk di-refund dan belum punya return adalah keadaan berjalan yang normal: ia dihitung (`decisionsAwaitingLegs`) dan tidak pernah menggagalkan. Sampai isu pembatalan mendarat belum ada baris keputusan, jadi kelas `decision` tidak mengembalikan apa-apa pada data hari ini; itu berarti pemeriksaannya sudah terpasang, bukan dilewati.

**Menjalankannya** di antara restore dan drop. `restore-drill.sh` (dan karenanya layanan compose `restore-drill`) me-restore ke basis data scratch dan **men-drop-nya sebelum ada yang sempat menanyainya**, dan repositori ini tidak menyunting skrip hulu itu. Jadi separuh adaptor adalah langkah manual, dijalankan setelah drill mingguan atau setelah restore sungguhan, hanya dengan flag `--keep` yang tidak destruktif milik `restore-postgres.sh` (tidak pernah `--target`):

```bash
# 1. Restore ke basis data scratch dan pertahankan (docker run yang sama dengan langkah restore sungguhan di atas,
#    TANPA --target/--yes, DENGAN --keep, dan nama scratch yang bukan basis data live).
docker run --rm --network container:<the postgres container> \
  -v awcms-one-production-backups:/backup \
  -v ./apps/cms/deploy/backup:/scripts:ro \
  -e DATABASE_URL="<owner/setup DSN>" -e RESTORE_SCRATCH_DB=awcms_restore_drill \
  -e RESTORE_AGE_IDENTITY_FILE=/secrets/restore-age-identity.key \
  -e BACKUP_HMAC_KEY_FILE=/secrets/backup-hmac.key \
  postgres:18.7 \
  bash /scripts/restore-postgres.sh /backup/<artifact>.dump.age --keep

# 2. Jalankan separuh adaptor terhadap basis data itu sebagai peran owner (layanan `migrate` adalah image jobs dengan
#    DSN owner). --require-links membuat basis data tanpa satu pun tautan reservasi gagal sebagai `empty`, karena
#    drill yang memeriksa nol baris tidak membuktikan apa-apa; lepas untuk tenant yang tidak pernah mengaktifkan `booking`.
SETUP_DATABASE_URL="postgres://<owner>:<password>@postgres:5432/awcms_restore_drill" \
docker compose -f compose.production.yaml --profile migrate run --rm \
  -v awcms-one-production-backups:/backup \
  -e DATABASE_URL="postgres://<owner>:<password>@postgres:5432/awcms_restore_drill" \
  migrate bun run commerce:booking:reconcile --require-links \
  --evidence-log /backup/restore-drill-evidence.jsonl

# 3. Drop basis data scratch (restore-postgres.sh meninggalkannya untuk Anda).
docker compose -f compose.production.yaml exec postgres \
  psql -U <owner> -d postgres -c 'DROP DATABASE awcms_restore_drill WITH (FORCE)'
```

**`SETUP_DATABASE_URL` harus diisi walaupun `-e DATABASE_URL` menimpanya** (Issue #448, ditemukan pada review #440). Layanan `migrate` mendeklarasikan `DATABASE_URL: ${SETUP_DATABASE_URL:?...}`, dan Compose menyelesaikan variabel wajib itu saat membaca `compose.production.yaml`, sebelum `-e` diterapkan saat dijalankan. Tanpa `SETUP_DATABASE_URL` di environment, perintah berhenti dengan "SETUP_DATABASE_URL (the migration-owner DSN) is required to run migrate" dan tidak pernah sampai ke container. Ekspor variabel itu (berkas `.env` di sebelah berkas compose juga bisa) atau awali perintah seperti di atas, arahkan ke DSN scratch yang sama dengan yang diberikan ke `-e DATABASE_URL`, agar DSN owner produksi lama di shell Anda tidak ikut terpakai tanpa sengaja. `-e` tetap ada di perintah supaya maksudnya eksplisit di log.

Gunakan DSN owner atau `awcms_app`; **bukan** `awcms_worker` (layanan `jobs`), yang sengaja tidak diberi Booking hak baca atas reservasinya. `--tenant <uuid>` membatasi eksekusi ke satu tenant, `--json` mencetak laporan lengkap beserta id (ringkasan teks hanya mencetak jumlah dan jenis) dan `--evidence-log <path>` menambahkan satu baris JSON (`startedAt`, `status`, `detail`, `durationMs`, jumlah dan jenis drift; tanpa identifier, jumlah uang, atau nama) ke `restore-drill-evidence.jsonl` yang sama dengan yang ditulis drill hulu, sehingga satu berkas memuat kedua separuh. Bila pengguna image tidak bisa menulis ke volume backup, beri `--evidence-log` path yang bisa, atau tempel keluaran teks ke tiket perubahan. Eksekusi yang tidak bisa terhubung atau menjalankan query melempar error dan juga keluar non-nol; ia tidak pernah melaporkan lulus yang tidak ia peroleh.

**Membaca hasilnya.** Restore adalah citra pada satu titik waktu, jadi basis data yang konsisten ketika `pg_dump` mengambil snapshot-nya tetap konsisten setelah `pg_restore`: temuan `structure`, `reference`, atau `decision` apa pun adalah cacat backup atau restore, atau sesuatu yang sudah ada di sumber. Sebelum menyimpulkan restore merusak sesuatu, jalankan perintah yang sama terhadap basis data live dan bandingkan: temuan yang ada di keduanya mendahului backup. **Tidak ada yang diperbaiki otomatis**; operator memutuskan (flag perhatian C-09 adalah antrean kerja, ini auditnya). Setelah restore sungguhan (`--target=<db>`), jalankan terhadap basis data hasil restore **sebelum** mengarahkan lalu lintas ke sana.

Contoh log drill, dari basis data sintetis dengan dua booking (PostgreSQL 16.15, bukan image produksi 18.6; bukti mekanismenya, bukan angka produksi). Baris pertama adalah backup yang diambil saat konsisten, baris kedua basis data yang sama setelah sebuah reservasi kehilangan referensinya ke pesanannya:

```text
{"startedAt":"2026-10-19T01:47:35.923Z","check":"commerce:booking:reconcile","status":"pass","outcome":"pass","detail":"booking adapter reconciliation found zero drift","durationMs":72,"tenantsChecked":1,"counts":{"offeringLinks":1,"reservationLinks":2,"activeReservationLinks":2,"openAttention":0,"refundDecisions":0,"decisionsAwaitingLegs":0},"drift":{},"acknowledgedLedger":0,"truncated":false}
{"startedAt":"2026-10-19T01:47:43.700Z","check":"commerce:booking:reconcile","status":"fail","outcome":"drift","detail":"booking adapter reconciliation found 1 drifted item(s)","durationMs":70,"tenantsChecked":1,"counts":{"offeringLinks":1,"reservationLinks":2,"activeReservationLinks":2,"openAttention":0,"refundDecisions":0,"decisionsAwaitingLegs":0},"drift":{"reference:back_reference_missing":1},"acknowledgedLedger":0,"truncated":false}
```

`apps/cms/tests/integration/commerce-booking-restore-drill.integration.test.ts` menghasilkan setiap jenis drift terhadap basis data nyata yang termigrasi dan memastikan query menemukan persis itu, di bawah RLS, dengan peran runtime.

### Kaitan dengan topologi produksi saat ini (butir cakupan 10)

`backup`/`restore-drill`/`offsite-copy` adalah servis tambahan di `compose.production.yaml` yang SAMA yang sudah dijelaskan "Runbook produksi" dokumen ini — tanpa perubahan pada `postgres`/`migrate`/`cms`/`jobs`/`storefront`, dan tanpa port basis data baru yang bisa diakses host (aturan keamanan di atas: produksi tetap hanya terjangkau dari jaringan proyek compose sendiri; `backup`/`restore-drill` bergabung ke jaringan yang sama persis seperti yang sudah dilakukan `migrate`).

### Jalur kegagalan yang diverifikasi

Diuji langsung terhadap PostgreSQL disposable (`bun run db:up`) dengan data sintetis, memakai baik skrip mentah maupun servis/image `compose.production.yaml` yang sesungguhnya:

- **Materi kunci enkripsi salah/hilang** — `restore-postgres.sh` menolak sebelum menyentuh basis data mana pun ketika `RESTORE_AGE_IDENTITY_FILE` tidak diset, atau ketika `BACKUP_HMAC_KEY_FILE` menunjuk kunci yang salah (HMAC tidak cocok).
- **Manifest yang di-tamper** — satu field yang diedit di JSON manifest tertangkap pemeriksaan HMAC sebelum dekripsi dicoba.
- **Backup yang korup** — satu byte yang dibalik di ciphertext tertangkap pemeriksaan `artifact_sha256` milik manifest sebelum dekripsi dicoba.
- **Tujuan off-site tak tersedia** — `offsite-copy.sh` mencoba ulang, lalu keluar non-zero, dan salinan lokal tidak tersentuh; tidak ada yang melaporkan backup lokal-saja sebagai off-site.
- **Target restore tidak aman/tidak terisolasi** — `restore-postgres.sh --target=<db>` menolak ketika `<db>` sama dengan basis data yang disebut di DSN koneksi, sebelum mutasi apa pun; servis compose `restore-drill` sendiri sama sekali tidak bisa mencapai jalur kode ini (lihat di atas).

### Tidak diuji

Berkas recipient `age` yang salah/malformed pada saat BACKUP (berbeda dari identitas salah saat RESTORE) teramati sekali, secara insidental, selama validasi issue ini sendiri (berkas recipients sintetis non-bech32 membuat `backup-postgres.sh` gagal tertutup dengan dump plaintext dibiarkan di tempat dan tanpa artifact `.age` ditulis) tetapi tidak dijalankan sebagai kasus uji yang disengaja dan berulang seperti kelima jalur di atas. Host SSH off-site yang benar-benar tak terjangkau (kegagalan DNS, bukan sekadar connection-refused) dan prompt konfirmasi `restore-postgres.sh --target` di bawah TTY nyata tidak diuji terpisah — jalur kode yang mendasarinya adalah yang sama yang sudah dicakup test suite upstream milik `apps/cms` sendiri untuk skrip-skrip ini.

### Apa yang masih belum dibangun (ADR-0019 D7, dipersempit ADR-0020)

Image `runtime`/`jobs` milik `apps/cms` sendiri, sejak issue #187, dipublikasikan `bun run release:images -- --publish` (`tools/release/images.ts`, sejak issue #225/ADR-0023; sebelumnya `.github/workflows/images.yml`) — lihat "Image yang dipublikasikan" di atas; bagian itu dari daftar ADR-0019 D7 sendiri kini tertutup. Yang masih tersisa, dengan sengaja: pipeline CI yang mempublikasikan image per-profil `apps/storefront` ke registry — [ADR-0020](adr/0020-publish-only-the-cms-images-to-ghcr-with-sbom-and-provenance.md) D2 menolaknya langsung, bukan sekadar menundanya (fetch-konten-saat-build dan token owner lewat BuildKit secret — lihat "Image yang dipublikasikan" di atas — membuat image storefront yang dipublikasikan menjadi risiko kredensial-produksi dan keusangan, bukan sekadar kemudahan yang belum dibangun). Konfigurasi reverse-proxy/terminasi-TLS di luar contoh di atas — ingress operator sendiri yang menerminasi TLS. Adapter pembayaran Xendit dan pelacakan kurir (keduanya disebut sebagai tindak lanjut eksplisit ADR-0017). PostgreSQL produksi yang dioperasikan repositori ini sendiri — servis `postgres` `compose.production.yaml` disediakan untuk deployment self-hosted; instans terkelola didokumentasikan sebagai alternatif, tidak dikirim.
