🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0068-private-files-of-commerce-live-in-the-private-bucket-and-are-refused-until-they-are-moved.md)

<!-- i18n-source-hash: sha256:ecae3ead62f11a92a2ae05deefbaf055030aef62748eeca5fae2fddf28983714 -->

# ADR-0068 — Berkas privat `commerce` berada di bucket media privat dan ditolak sampai dipindahkan ke sana

- **Status:** Diterima
- **Tanggal:** 23 Desember 2026
- **Pengambil keputusan:** ahliweb, pemilik. Dipilih pada 23 Desember 2026 lewat dialog pilihan baku: "Bucket privat terpisah (Disarankan)". Dicatat di issue [#647](https://github.com/ahliweb/awcms-one/issues/647).
- **Terkait:** issue [#268](https://github.com/ahliweb/awcms-one/issues/268), yang memperkenalkan berkas privat di sini; `awcms` ADR-0186, yang mengadopsinya di hulu; [ADR-0031](0031-expenses-are-commerce-local-register-linked-petty-cash.id.md) D7 (struk pengeluaran).

## Konteks

`commerce` memberikan dua jenis berkas privat: struk sebuah pengeluaran dan berkas di balik produk berbayar. Issue #268 menyimpannya di bucket media publik dan menandainya privat di registri. Aplikasi tidak pernah menampilkan alamat berkas semacam itu, tetapi bucketnya punya alamat: siapa pun yang mengetahui kunci sebuah berkas bisa membacanya di alamat publik, tanpa masuk dan tanpa izin atau pembelian yang diminta aplikasi.

AWCMS v11 mengadopsi kelas privat dari repositori ini dengan satu perubahan. Berkas privat berada di bucket kedua yang tidak punya alamat publik, dengan pasangan kunci sendiri. Pustaka medianya hanya menandatangani tautan untuk berkas yang tercatat di bucket itu.

Semua berkas privat yang disimpan repositori ini sejauh ini berada di bucket publik.

## Keputusan

### D1 — `commerce` mengikuti aturan hulu, tanpa jalan mundur

Kedua rute bertanya kepada pustaka media apakah berkasnya boleh dilayani, lalu menandatangani dengan pasangan kunci privat. Deployment tanpa bucket privat tidak melayani berkas privat apa pun.

### D2 — Penolakan menyebutkan yang boleh diketahui pemanggil

| Keadaan                                                 | Struk                             | Produk berbayar                                                     |
| ------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------- |
| Tidak privat, belum terverifikasi, atau di bucket lain  | `409 EXPENSE_RECEIPT_UNAVAILABLE` | `409 RESOURCE_MISCONFIGURED` dan peringatan di log server           |
| Deployment tidak punya bucket privat                    | `502 PROVIDER_ERROR`              | `502 PROVIDER_ERROR`, hanya untuk pelanggan yang membeli berkas itu |
| Pelanggan tidak membeli berkas itu, atau haknya dicabut | tidak berlaku                     | `403 ENTITLEMENT_REQUIRED`, apa pun keadaan berkasnya               |

Setiap tautan yang diterbitkan meninggalkan satu kejadian audit berisi hasil dan id berkasnya. Kunci berkas tidak lagi ada di dalamnya.

### D3 — Satu perintah memindahkan berkas yang sudah ada

`bun run commerce:private-media:relocate` membaca dan membandingkan. Dengan `--commit` ia juga memindahkan. Untuk tiap berkas ia:

1. membandingkan aslinya dengan ukuran dan checksum yang tercatat saat unggah;
2. menulis salinan ke bucket privat, membacanya kembali, dan membandingkannya;
3. menghapus aslinya;
4. mengubah bucket di catatannya dan menulis kejadian audit.

Catatan berubah paling akhir. Karena itu catatan yang menyebut bucket privat tidak punya salinan publik, dan proses yang berhenti di tengah jalan diselesaikan oleh proses berikutnya. Berkas yang berbeda dari catatannya, atau yang tidak ada di kedua bucket, dibiarkan dan disebutkan. Jenis yang pertama tetap bisa dibaca di alamat publiknya sampai operator menanganinya; panduan upgrade memuat caranya.

### D4 — Perintah itu memakai login peran web dan kedua pasangan kunci

Peran job `awcms_worker` tidak boleh mengubah bucket sebuah catatan (`sql/870`), dan itu tetap begitu. Setelah `news-media:reconcile`, inilah job kedua yang memegang pasangan kunci privat. Tidak ada jadwal yang menjalankannya.

## Opsi yang dipertimbangkan

- **Bucket privat, berkas lama ditolak sampai dipindahkan** (dipilih). Setelah perintahnya memindahkan semua berkas, tidak ada berkas privat yang bisa dibaca di alamat publik. Di antara upgrade dan perintah itu, struk dan unduhan berbayar tidak tersedia.
- **Bucket privat, berkas lama tetap dilayani dari bucket publik.** Tanpa gangguan. Alamat publik sebuah berkas lama tetap berfungsi sampai seseorang memindahkannya, dan tidak ada yang mendesaknya. Jalur kedua yang menandatangani dengan pasangan kunci publik tetap ada di kode.
- **Tetap satu bucket.** Operator tidak perlu berbuat apa pun. Setiap berkas privat tetap bisa dibaca di alamat publik, dan 14 berkas yang diubah atau ditambahkan repositori ini di dua modul hulu harus digabungkan dengan tangan pada setiap sinkronisasi.

## Konsekuensi

- Operator membuat bucket dan pasangan kunci sebelum upgrade dan menjalankan perintahnya sesudahnya. Panduan upgrade memuat langkahnya, termasuk cache CDN di depan domain media, yang bisa bertahan lebih lama daripada aslinya.
- Mengunggah berkas privat juga memerlukan bucket privat. Tanpanya unggahan ditolak.
- Tautan kini selalu menyimpan berkas, bukan membukanya, karena hulu menandatanganinya sebagai lampiran. Tombol di layar pengeluaran mengatakannya, dan layar itu membedakan berkas yang tidak tersedia dari galat yang mungkin berlalu.
- Kembali ke rilis lama berarti menyalin berkas yang sudah dipindahkan kembali ke bucket publik.
- Perubahan lokal pada pustaka media hulu hilang. Dua berkas ditambahkan di direktorinya: `private-media-relocation.ts`, karena hanya modul pemilik sebuah tabel yang boleh menulis ke sana, dan `media-r2-writer.ts`, karena klien penyimpanan pustaka itu membaca, mendaftar, dan menghapus, tetapi tidak menulis.

## Catatan implementasi: issue #268

- `CAP-268-01`: berkas privat `commerce` hanya bisa dibaca lewat tautan berumur pendek yang diterbitkan aplikasi.
- `REQ-268-01`: struk dan unduhan berbayar ditandatangani untuk bucket privat, dan ditolak bila berkasnya tidak ada di sana (`TST-268-01`: `commerce-protected-media-download.integration.test.ts`, `commerce-register-expenses.integration.test.ts`).
- `REQ-268-02`: tidak ada penolakan dan kejadian audit yang membocorkan kunci atau tautan (`TST-268-02`: dua berkas yang sama).
- `REQ-268-03`: berkas dipindahkan tanpa kehilangan, proses yang berhenti bisa diulang, dan berkas yang tidak cocok dengan catatannya tidak pernah disentuh (`TST-268-03`: `commerce-private-media-relocate.integration.test.ts`).
- `REQ-268-04`: hanya proses web dan dua job yang disebut namanya yang menerima pasangan kunci privat (`TST-268-04`: `media-private-download-route.test.ts`, `jobs-env-scoped-reach.test.ts`).
- `REQ-268-05`: layar pengeluaran tidak menyarankan mencoba lagi untuk berkas yang tidak tersedia (`TST-268-05`: `commerce-expense-messages.test.ts`).
