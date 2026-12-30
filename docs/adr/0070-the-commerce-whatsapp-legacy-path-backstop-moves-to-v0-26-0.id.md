🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md)

<!-- i18n-source-hash: sha256:4cb37b28c025df663cba5e2b284b0f80d1ec2dd32e03da4c6f2bebe4d923c713 -->

# ADR-0070 — Batas akhir jalur legacy WhatsApp commerce pindah ke v0.26.0

**Catatan 25 Desember 2026:** rencana untuk v0.25.0 di D1 terlewat, karena belum ada produk turunan yang memberi pernyataan. v0.26.0 kini rilis terakhir yang bisa menghapus jalurnya. Keputusannya sendiri tidak berubah.

**Diubah oleh [ADR-0073](0073-the-commerce-whatsapp-legacy-path-backstop-moves-to-v1-0-0.id.md) (30 Desember 2026):** penghapusan mendarat selambat-lambatnya pada v1.0.0, bukan v0.26.0. Teks di bawah dipertahankan sebagaimana diputuskan.

- **Status:** Diterima
- **Tanggal:** 23 Desember 2026
- **Pengambil keputusan:** ahliweb, pemilik. D1 dan D2 adalah dua pilihan pada 23 Desember 2026 lewat dialog pilihan baku, tidak lama setelah pilihan untuk merilis v0.24.0 tanpa penghapusan ini. Selebihnya mengikuti kedua pilihan itu serta aturan ADR-0054 dan ADR-0061.
- **Terkait:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394) (penghapusannya, fase 4); pull request [#704](https://github.com/ahliweb/awcms-one/pull/704) (penghapusannya, sudah dibangun, masih draf); [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) (tanggal sebelumnya, v0.24.0); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (lima kondisi akhir, buktinya, dan D6, yang meminta ADR ini); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (router mode dan cutover terjaga); ADR-0133 `awcms` upstream bagian 6 di `apps/cms/docs/adr/`; [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (produk turunan memiliki tokonya); issue [#675](https://github.com/ahliweb/awcms-one/issues/675) (mengirim lewat Meta) dan [#676](https://github.com/ahliweb/awcms-one/issues/676) (alias API)

## Konteks

Commerce bisa mengirim pesan WhatsApp dengan dua cara: lewat outbox miliknya sendiri, yaitu jalur legacy, atau lewat antrean upstream. ADR-0133 `awcms` upstream bagian 6 menghendaki jalur legacy dihapus bila lima kondisi akhir terpenuhi, dan selambat-lambatnya pada rilis yang dinyatakan. [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) menetapkan rilis itu pada v0.24.0.

v0.24.0 sedang dipotong sekarang, dan jalurnya masih ada. Untuk keadaan itu ADR-0054 D6 meminta sebuah ADR sebelum tag. Isinya: tanggal baru, apa yang sudah dibuktikan dan apa yang belum, serta siapa pemilik sisanya. Karena ini penundaan ketiga, ADR ini juga menyatakan apakah template sebaiknya masih membawa jalur itu.

**Mengapa tanggalnya terlewat:**

- **Penghapusannya sudah dibangun, tetapi buktinya belum ada.** Pekerjaannya dimulai pada 22 Desember 2026, saat pemilik memutuskan membangunnya untuk v0.24.0, dan #704 dibuka keesokan harinya. Pull request itu hanya boleh di-merge dengan bukti kondisi 2 dan 3. Keduanya fakta tentang toko yang dijalankan produk turunan.
- **Belum ada yang memberi pernyataan.** Baik #394 maupun #704 tidak memuat pernyataan dari produk turunan atau rekaman deployment acuan.
- **v0.24.0 memuat perbaikan yang tidak semestinya ditunggu toko.** Pada 23 Desember 2026 pemilik memilih merilisnya tanpa penghapusan ini.

Catatan rilis v0.22.0 dan v0.23.0 sama-sama menyebut ADR-0061 beserta tanggalnya, jadi pemeriksaannya berjalan. Tanggalnya diketahui dan tetap terlewat.

## Keputusan

### D1 — Penghapusan dirilis selambat-lambatnya pada v0.26.0, dan v0.25.0 adalah rencananya

Penghapusan dirilis di v0.25.0 bila buktinya sudah ada saat itu, dan selambat-lambatnya di v0.26.0 (keputusan pemilik). Jangkar barunya adalah v0.24.0, rilis yang pertama kali memuat ADR ini. v0.25.0 adalah rilis minor pertama setelahnya dan v0.26.0 yang kedua, sesuai aturan hitung ADR-0133 `awcms` upstream. Rilis patch tidak dihitung. Rilis major akan mengajukan pertanyaannya lagi dalam ADR baru.

Dua langkah diikat ke rilis penghapusan, bukan ke nomor versi:

- **Kedua tabel dihapus di rilis penghapusan itu sendiri,** oleh migrasi yang menolak berjalan selama salah satunya masih berisi baris. Pemilik memilihnya pada 22 Desember 2026 (tercatat di #394). ADR-0061 D1 memberi satu rilis minor lagi untuk langkah ini.
- **Alias API dihapus di rilis minor sesudahnya.** Ini aturan ADR-0054 D4, tidak berubah.

Keputusan ini menggantikan ADR-0061 D1. Opsi yang tidak dipilih adalah v0.25.0 sebagai rilis terakhir yang mungkin: satu pernyataan yang terlambat akan langsung meminta penundaan keempat.

### D2 — Sampai saat itu template membawa jalurnya tanpa perubahan

Ini jawaban atas pertanyaan ADR-0054 D6 (keputusan pemilik). `legacy` tetap menjadi bawaan `whatsapp_mode`, juga untuk toko baru. Tidak ada yang berubah bagi toko yang tidak melakukan apa-apa, dan v0.24.0 tidak menunggu pekerjaan baru.

Opsi yang tidak dipilih adalah membekukan jalurnya dan menjadikan antrean upstream sebagai bawaan toko baru. Itu membutuhkan kode baru di sekitar jalur yang segera hilang: cutover terjaga menolak `upstream` selama kanal upstream belum dikonfigurasi, jadi bawaan baru itu memerlukan aturan sendiri untuk toko tanpa kanal tersebut.

Jawaban ini hanya berlaku untuk tanggal ini. Penundaan berikutnya harus mengajukan pertanyaannya lagi.

### D3 — Apa yang tetap berlaku

- **ADR-0054:** D2 (lima kondisi akhir, tidak ada yang dilonggarkan), D3 (ADR tanggal tidak mengubah kode), D4 (buktinya, dengan tanggal di paragraf terakhirnya digantikan D1) dan D5 (apa yang dilakukan produk turunan sebelum rilis penghapusan).
- **ADR-0061:** D4 (siapa pemilik bukti yang belum ada) dan D5 (tidak ada gerbang pada nomor versi).
- **Keputusan pemilik 22 Desember 2026, tercatat di #394:** deployment yang tidak pernah memakai jalur ini boleh menunjukkan hal itu sebagai pengganti `mode: upstream`. Deployment yang mengirim lewat Meta tetap di rilis terakhir yang masih membawa jalurnya sampai #675 selesai.

ADR ini hanyalah catatan keputusan. Ia tidak mengubah kode, migrasi, tabel, atau pengaturan apa pun.

### D4 — Apa yang sudah dibuktikan dan apa yang belum, pada 23 Desember 2026

Diperiksa terhadap pohon tempat ADR ini di-commit, draf #704 pada `24212af34`, dan issue #394:

1. **Setiap pemanggil lewat router, dan uji batasnya hijau dengan allowlist kosong: sudah dibangun, belum di-merge.** Di pohon ini allowlist `LEGACY_TABLE_FILES` berisi enam entri, karena ia tidak bisa kosong selama jalurnya ada. Di #704 ia kosong.
2. **Setiap tenant di setiap deployment dalam mode `upstream` dengan nol baris legacy non-terminal: belum dibuktikan.** Belum ada pernyataan dari produk turunan dan belum ada rekaman `commerce:whatsapp:cutover --status` dari deployment acuan.
3. **Baris lama sudah melewati retensinya atau sudah di-purge: belum dibuktikan.** Tidak ada purge yang tercatat untuk deployment mana pun.
4. **Job, layar, path API, dan flag legacy sudah hilang, dengan path di-alias lebih dulu: sudah dibangun, belum di-merge.** #704 menghapus kedua job, layar, dan modenya, serta mempertahankan path API lama sebagai alias. Di pohon ini semuanya masih ada.
5. **Sebuah migrasi menghapus kedua tabel, sebagai keputusan kelas-restore: sudah dibangun, belum di-merge.** #704 memuat migrasi itu dan catatan cara memulihkannya.

### D5 — Siapa pemilik yang belum ada

- **Pemilik tiap produk turunan** memegang kondisi 2 dan 3 untuk tokonya. Dua produk diketahui: `ahliweb/web-irmbydus.com` dan repositori kedua yang dibuat dari template ini. Masing-masing menyerahkan satu dari tiga pernyataan: semua tokonya sudah berpindah (dengan rekaman yang dirinci ADR-0054 D4), ia tidak pernah memakai jalur ini, atau ia belum mengadopsi rilis penghapusan.
- **Operator repositori ini** memegang rekaman deployment acuan.
- **Repositori ini, lewat issue #394,** menjaga #704 tetap mutakhir dan me-merge-nya bila buktinya sudah lengkap. Produk yang diketahui tetapi belum memberi pernyataan saat itu dicatat di sana sebagai tidak tercakup, sesuai ADR-0054 D4, dan tetap di rilis terakhir yang masih membawa jalurnya.

### D6 — Pemeriksaan untuk tanggal baru

- Catatan rilis v0.24.0 menyebut ADR ini, rencananya (v0.25.0), dan rilis terakhir yang mungkin (v0.26.0).
- Catatan rilis v0.25.0 mengumumkan penghapusannya, atau menyebut ADR ini dan menyatakan bahwa rilis minor berikutnya adalah yang terakhir mungkin.
- Daftar "belum ada" di [`docs/status.md`](../status.md) menyatakan tanggalnya dan mengutip ADR ini.
- #704 menaut balik ke ADR ini.

Bila v0.26.0 juga terlewat, ADR-0054 D6 berlaku lagi: ADR baru sebelum tag itu, bukan pergeseran diam-diam.

## Konsekuensi

- Tidak ada yang berubah bagi toko hari ini, apa pun modenya.
- Template membawa dua antrean WhatsApp selama satu atau dua rilis minor lagi. Itulah biaya keputusan ini.
- **Produk turunan sebaiknya mengambil buktinya sebelum mengadopsi rilis penghapusan.** Perintah yang menunjukkannya, `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`, ikut dihapus bersama jalurnya.
- Dokumen yang menyebut v0.24.0 kini menyebut tanggal baru: `docs/status.md`, penelusuran Definition of Done, peta standar, dan indeks ADR. ADR-0047, ADR-0054, dan ADR-0061 memuat catatan yang menunjuk ke sini. Catatan rilis yang sudah terbit tidak disunting.
- #704 dan #676 masih menyebut v0.24.0 dan v0.25.0 di beberapa tempat. Keduanya mengikuti ADR ini mulai sekarang dan dibetulkan saat `main` di-merge ke #704.
