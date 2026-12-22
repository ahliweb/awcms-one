/**
 * The sentences `petakanGalat` (`src/lib/push-pelanggan.ts`) answers with, in
 * Indonesian. A file of its own because the sign-out path on `/akun`, which is
 * not translated yet, takes exactly these in every build (ADR-0064 D4).
 */
export const pushErrors = {
  unexpected: "Terjadi kesalahan yang tidak terduga. Coba lagi.",
  network: "Tidak bisa terhubung ke toko. Periksa koneksi internet Anda, lalu coba lagi.",
  sessionEnded: "Sesi masuk Anda sudah berakhir. Masuk lagi untuk mengatur notifikasi.",
  accountBlocked: "Akun Anda sedang diblokir, sehingga notifikasi tidak bisa diaktifkan. Hubungi toko untuk bantuan.",
  accountNotVerified: "Verifikasi alamat e-mail Anda terlebih dahulu sebelum mengaktifkan notifikasi.",
  unavailable:
    "Notifikasi sedang tidak tersedia di toko ini. Anda tetap bisa melihat pembaruan di kotak pesan dan halaman pesanan.",
  deviceLimit: (limit: number) =>
    `Anda sudah memakai ${limit} perangkat, batas maksimum. Hapus salah satu perangkat di daftar di bawah, lalu aktifkan lagi.`,
  endpointNotAllowed:
    "Layanan notifikasi pada browser ini belum didukung. Gunakan Chrome, Edge, Firefox, atau Safari versi terbaru.",
  originNotAllowed:
    "Notifikasi hanya bisa diaktifkan dari alamat resmi toko ini. Buka toko dari alamat utamanya, lalu coba lagi.",
  requestRejected: "Permintaan tidak bisa diproses oleh toko. Muat ulang halaman ini, lalu coba lagi.",
  rateLimited: (wait: string) => `Terlalu banyak percobaan. Coba lagi ${wait}.`,
  waitSoon: "beberapa saat lagi",
  waitSeconds: (seconds: number) => `${seconds} detik lagi`,
  waitMinutes: (minutes: number) => `${minutes} menit lagi`,
  consentUpdated: "Teks persetujuan di halaman ini sudah diperbarui. Muat ulang halaman, baca teksnya, lalu pilih lagi.",
  invalidData: "Data notifikasi tidak valid. Muat ulang halaman ini, lalu coba lagi.",
  notFound: "Notifikasi tidak tersedia di toko ini.",
  tooManyAttempts: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  storeTrouble: "Toko sedang mengalami gangguan. Coba lagi beberapa saat lagi."
};

export type PushErrorsCatalog = typeof pushErrors;
