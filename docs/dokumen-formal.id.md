🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](dokumen-formal.md)

<!-- i18n-source-hash: sha256:a1ab38ee03940cb4e33de68f437840ac37256da5341fa91ba5bf983bb0ed4fd8 -->

# Dokumen formal: PDF panduan pengguna dan SOP

`tools/dokumen-formal/` membuat dokumen operasional (panduan pengguna, standar operasional prosedur) sebagai PDF dari **satu sumber konten** dan **profil organisasi**, sehingga konten yang sama dapat dirender untuk organisasi berbeda dan hasilnya dapat diulang (issue [#538](https://github.com/ahliweb/awcms-one/issues/538)). Ini perkakas generik: template menyertakan konten contoh netral dan profil contoh yang hanya memakai nama contoh yang dicadangkan. Produk memiliki salinan konten dan profilnya sendiri (lihat [Memakainya di repositori turunan](#memakainya-di-repositori-turunan)).

## Perintah

- **`bun run docs:formal:guide`:** merender dokumen berjenis `guide`.
- **`bun run docs:formal:sop`:** merender dokumen berjenis `sop`.
- **`bun run docs:formal:all`:** merender semua dokumen.
- **`bun run docs:formal:check`:** gagal bila keadaan hasil tidak lagi cocok dengan konten, profil, atau template. **Tidak** memerlukan browser.

Membuat PDF memerlukan Chromium yang disediakan Playwright (`@playwright/test` adalah dev dependency root, dengan rentang yang sama seperti `apps/storefront`; pasang browsernya sekali dengan `bunx playwright install chromium`). PDF ditulis ke `tools/dokumen-formal/out/`, yang di-ignore git: **PDF hasil adalah artefak build dan tidak pernah di-commit**. Yang di-commit adalah `tools/dokumen-formal/manifest.json`.

Pemanggilan langsung, dengan opsi untuk direktori konten Anda sendiri (`bun tools/dokumen-formal.ts <perintah>`):

- `generate [--kind guide|sop]` dan `check`, seperti di atas.
- `determinism` merender setiap PDF dua kali, berjarak satu detik, lalu membandingkan byte-nya (exit 1 bila berbeda). Jalankan setelah mengubah template atau meningkatkan Playwright.
- `approval-entry --document <id> --approver <nama> --date <YYYY-MM-DD>` mencetak entri `approvals` untuk versi dokumen saat ini dan tidak menulis apa pun.
- `--content-dir`, `--profile`, `--manifest`, `--out` mengalihkan input dan output.

Kode keluar: 0 berhasil, 1 dokumen tidak valid, basi, atau ditolak, 2 pemakaian atau lingkungan (misalnya tidak ada Chromium).

## Sumber konten

Satu berkas JSON per dokumen di direktori konten, ditambah `profile.json`. JSON diurai Bun sendiri, jadi tidak ada dependency baru. Field yang tidak dikenal adalah error, sehingga field yang salah ketik tidak diam-diam hilang dari dokumen. Teks adalah teks polos; generator meng-escape semuanya.

Dokumen punya `id` (kebab-case), `kind` (`guide` atau `sop`), `title`, `version` (`1.0` atau `1.0.1`), `date` (`YYYY-MM-DD`, tanggal yang dicap pada dokumen), dan `sections`. SOP juga memerlukan `purpose` dan `scope`. Satu section punya `id`, `title`, dan salah satu dari `paragraphs`, `steps`, `table` (`columns`, `rows`, `caption` opsional), dan `notes`; `landscape: true` mencetak section itu pada halaman lanskap. Satu langkah adalah `{ "text": "...", "screenshot": { "ref": "orders-list", "alt": "..." } }`.

`profile.json` memuat organisasi (`name`, `unit`), penomoran dokumen (`prefix` dan satu nomor urut per id dokumen, menghasilkan `EXM/UG/001` untuk panduan dan `EXM/SOP/001` untuk SOP), `signatories` yang dicetak pada blok pengesahan, dan `approvals` (di bawah). Setiap dokumen memerlukan nomor urut di profil.

Rujukan screenshot adalah berkas `screenshots/<ref>.png` di samping konten. Bila berkas tidak ada, PDF menampilkan placeholder berlabel; bila ada, berkas disematkan dan hash-nya menjadi bagian hash konten dokumen.

## Versi, status, dan persetujuan

Setiap dokumen membawa versi dan tanggalnya, serta status.

- **Draft** adalah bawaan: draft membawa watermark DRAFT dan "DRAFT" pada header halaman.
- **Approved** hanya bila profil punya entri `approvals` untuk tepat dokumen dan versi itu, dengan nama penyetuju, tanggal, dan `inputHash` konten yang disetujuinya. `approval-entry` mencetak entri itu, dan nama penyetuju dicatat oleh siapa pun yang menempelkannya ke profil. PDF yang disetujui menyebut penyetuju dan tanggalnya.
- **Versi yang disetujui tidak dapat diubah.** `inputHash` mencakup dokumen, profil (tanpa `approvals`-nya, karena mencatat persetujuan akan mengubah hash yang dicatatnya), dan screenshot. Bila salah satunya berubah sementara versi tetap, `check` gagal, dan `generate` menolak berjalan, dengan instruksi memulai versi baru: naikkan `version` di berkas konten. Versi baru berstatus draft sampai punya entri persetujuannya sendiri. Entri persetujuan lama tetap di profil sebagai riwayat.
- Perubahan template (CSS atau renderer) **bukan** perubahan konten: ia membuat manifest basi sehingga Anda membuat ulang, tetapi tidak membuka kembali atau membatalkan persetujuan.

Persetujuan adalah catatan di berkas yang berada di bawah version control, bukan tanda tangan: siapa yang boleh menambah entri ditentukan oleh siapa yang boleh me-merge ke repositori. Tinjauan hukum atas dokumen berada di luar cakupan.

## Manifest dan `check`

`manifest.json` mencatat, per dokumen dan versi, status, sha256 input (`contentHash`: konten, profil, dan screenshot; `templateHash`: renderer dan CSS), dan sha256 HTML hasil render. Versi yang disetujui tetap di manifest sebagai riwayat; draft yang digantikan dibuang. `check` membangun ulang HTML lewat kode, tanpa browser, dan gagal bila salah satu hash berbeda, bila suatu versi tidak punya entri, atau bila input versi yang disetujui berubah. Ia tidak memerlukan PDF, yang tidak di-commit.

## Determinisme

Input yang sama menghasilkan HTML yang sama (fungsi murni, diperiksa lewat hash) dan byte PDF yang sama. Tanggal dokumen adalah `date` milik konten itu sendiri, sehingga tidak ada jam yang dibaca sama sekali. Chromium menyematkan tanggal pembuatan, tanggal modifikasi, dan ID dokumen yang berubah di setiap proses; `normalizePdf` menulis ulang ketiganya menjadi nilai turunan dari tanggal dokumen, dengan panjang yang sama agar berkas tetap valid. Dibuktikan dengan menjalankan `bun run docs:formal:all` dua kali lalu membandingkan berkas, dan dengan perintah `determinism`.

Ada dua batas yang nyata. Byte PDF bergantung pada build Chromium dan font yang terpasang di host (CSS meminta keluarga sans-serif generik), jadi byte identik dijamin untuk satu host dan satu versi Playwright, bukan lintas host. Itu sebabnya manifest mencatat hash HTML, yang portabel, bukan hash PDF. `bun test` root tidak meluncurkan browser; `determinism` adalah pemeriksaan operator.

## Screenshot

Pengambilan screenshot **belum diimplementasikan**. Titik ekstensinya adalah konvensi `screenshots/<ref>.png` di atas: langkah pengambilan akan menulis berkas-berkas itu, dan hanya boleh menyasar lingkungan lokal sekali pakai, tidak pernah lingkungan bersama atau produksi. Sampai saat itu, letakkan gambar di sana secara manual atau biarkan placeholder.

## Memakainya di repositori turunan

Salin `tools/dokumen-formal/contoh/` ke direktori Anda sendiri, ganti konten dan profilnya, lalu jalankan perintah dengan `--content-dir`, `--manifest`, dan `--out` yang menunjuk ke salinan Anda (atau ubah nilai bawaan di `tools/dokumen-formal/cli.ts`). Simpan nama dan nomor asli hanya di repositori Anda: contoh di repositori ini harus tetap memakai nama contoh yang dicadangkan, yang dijaga oleh `bun run audit:data-pribadi` dan `tests/dokumen-formal.test.mjs`. `bun run template:init` tidak menyentuh perkakas ini.
