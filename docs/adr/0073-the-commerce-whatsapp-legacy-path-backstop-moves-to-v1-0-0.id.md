🇮🇩 Bahasa Indonesia · 🇬🇧 [English (source)](0073-the-commerce-whatsapp-legacy-path-backstop-moves-to-v1-0-0.md)

<!-- i18n-source-hash: sha256:ac40831b306072bb8f0c3fbda2b123e92215a8c9e1f33ce32c0f9e06062b80f1 -->

# ADR-0073 — Batas akhir jalur legacy WhatsApp commerce pindah ke v1.0.0

- **Status:** Diterima
- **Tanggal:** 30 Desember 2026
- **Pengambil keputusan:** ahliweb, pemilik. Penundaan ini, D1, dan D2 adalah pilihan pada 30 Desember 2026 lewat dialog pilihan baku. Selebihnya mengikuti pilihan itu serta aturan ADR-0054 dan ADR-0070.
- **Terkait:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394); draf pull request [#704](https://github.com/ahliweb/awcms-one/pull/704) (penghapusannya, sudah dibangun); [ADR-0070](0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) (tanggal sebelumnya); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (kondisi akhir, buktinya, dan D6 yang meminta ADR ini); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (router mode); ADR-0133 `awcms` upstream bagian 6 di `apps/cms/docs/adr/`

## Konteks

ADR-0070 merencanakan penghapusan jalur legacy pada v0.25.0 dan menetapkan v0.26.0 sebagai rilis terakhir yang bisa menghapusnya. v0.25.0 dirilis dengan jalur itu. Pada 30 Desember 2026 v0.26.0 adalah rilis berikutnya dan bukti yang diminta ADR-0054 D2 masih belum ada: baik #394 maupun #704 tidak memuat pernyataan produk turunan atau catatan deployment referensi. Ini penundaan keempat.

## Keputusan

### D1 — Penghapusan mendarat selambat-lambatnya pada v1.0.0

Penghapusan dirilis bila buktinya sudah ada, dan selambat-lambatnya pada v1.0.0 (keputusan pemilik). Tidak ada rilis minor sebelumnya yang wajib membawa penghapusan ini. Aturan ADR-0070 D1 bahwa rilis mayor mengajukan pertanyaannya lagi diganti oleh tanggal ini.

Seperti di ADR-0070 D1, kedua tabel dihapus di rilis penghapusan itu sendiri, lewat migrasi yang menolak berjalan selama salah satunya masih berisi baris, dan alias API hilang pada rilis minor sesudahnya.

Opsi yang tidak dipilih ialah v0.28.0, dua rilis minor lagi, dan tanpa tanggal sama sekali.

### D2 — Sampai saat itu template membawa jalurnya apa adanya

Ini menjawab pertanyaan yang diminta ADR-0070 D2 pada setiap penundaan berikutnya (keputusan pemilik). `legacy` tetap menjadi default `whatsapp_mode`, juga untuk toko baru. Opsi yang tidak dipilih ialah membekukan jalur itu dan menjadikan antrean upstream default bagi toko baru.

### D3 — Yang tetap berlaku

- **ADR-0054:** D2 (lima kondisi akhir, tak satu pun dilonggarkan), D3 (ADR tanggal tidak mengubah kode), D4 (bukti, dengan tanggalnya diganti D1), dan D5 (yang dilakukan produk turunan sebelum rilis penghapusan).
- **ADR-0070:** D5 (siapa pemilik yang masih kurang), serta keputusan 22 Desember 2026 yang diulang di D3-nya.

ADR ini hanya catatan keputusan. Ia tidak mengubah kode, migrasi, tabel, atau setelan.

### D4 — Pemeriksaan untuk tanggal baru

- Catatan rilis v0.26.0 menyebut ADR ini.
- Daftar "belum ada" di [`docs/status.md`](../status.md) menyatakan tanggalnya dan mengutip ADR ini.
- #704 menautkan ADR ini.

Bila v1.0.0 direncanakan sementara jalurnya masih ada, ADR-0054 D6 berlaku lagi: ADR baru sebelum tag itu.

## Konsekuensi

- Tidak ada yang berubah bagi toko hari ini.
- Template membawa dua antrean WhatsApp selama versinya masih di bawah 1.0.0. Tidak ada lagi rilis minor yang menekan tenggatnya, sehingga penghapusan bergantung pada ada yang mengumpulkan pernyataan produk turunan.
- ADR-0133 `awcms` upstream menghendaki jalur itu hilang pada rilis yang dinyatakan. Rilis itu kini dinyatakan, tetapi lebih lambat daripada aturan upstream dua rilis minor.
