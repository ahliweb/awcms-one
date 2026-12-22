/**
 * The customer notification settings surface (`/akun/notifikasi`), Indonesian:
 * the source catalogue whose shape every other locale satisfies (ADR-0064 D2).
 *
 * `consent` is the versioned consent wording of ADR-0048 section 7. Changing a
 * word means a NEW version here and the same value in the CMS; see the docblock
 * of `TEKS_PERSETUJUAN` in `src/lib/push-pelanggan.ts`.
 */
import { pushErrors } from "./push-errors";

/** Keyed by push purpose; `TEKS_PERSETUJUAN` type-checks it against the closed purpose list. */
const tujuan = {
  order_updates: {
    label: "Pembaruan pesanan",
    deskripsi: "Pesanan Anda diproses, dikirim, selesai, atau dibatalkan, dan barang retur diterima."
  },
  payment_updates: {
    label: "Pembaruan pembayaran",
    deskripsi: "Pembayaran diterima, batas waktu pembayaran habis, atau pengembalian dana selesai."
  },
  support_replies: {
    label: "Balasan dari toko",
    deskripsi: "Ada pesan baru dari toko di kotak pesan Anda."
  }
};

export const push = {
  consent: {
    version: "draft-2026-10",
    tujuan,
    paragraf: (namaToko: string): string[] => [
      `Jika Anda mengaktifkan notifikasi, ${namaToko} mengirim pemberitahuan singkat ke perangkat ini hanya untuk jenis yang Anda pilih di bawah. Tidak ada jenis yang aktif sebelum Anda memilihnya sendiri.`,
      "Layar kunci hanya menampilkan teks umum, misalnya \"Pesanan Anda ada pembaruan\". Kode pesanan, jumlah, nama, dan alamat tidak pernah dikirim lewat notifikasi; rinciannya baru terlihat di akun Anda setelah Anda masuk.",
      "Isi pemberitahuan dikirim terenkripsi lewat layanan notifikasi dari pembuat browser Anda (misalnya Google, Apple, Mozilla, atau Microsoft). Layanan itu tetap mengetahui bahwa ada pemberitahuan untuk perangkat ini, tetapi tidak bisa membaca isinya.",
      "Kami tidak mengirim promosi lewat notifikasi dan tidak mencatat apakah Anda membuka sebuah notifikasi.",
      "Anda bisa mematikan tiap jenis, atau menghapus perangkat, kapan saja di halaman ini. Izin notifikasi di browser hanya bisa dicabut dari pengaturan browser atau perangkat Anda; halaman ini tidak bisa mencabutnya.",
      "Notifikasi berhenti sendiri jika sesi masuk Anda berakhir (sekitar 30 hari tanpa dipakai). Anda tinggal mengaktifkannya lagi dengan satu ketukan."
    ]
  },

  /** What the push-only worker shows when a payload is empty or unreadable. */
  workerFallback: {
    title: "Ada pembaruan dari toko",
    body: "Buka akun Anda untuk melihatnya."
  },

  errors: pushErrors,

  /** Failures of the enrolment flow itself (`src/lib/push-alur.ts`). */
  flowErrors: {
    consentTextUnknown:
      "Teks persetujuan di halaman ini belum cocok dengan versi terbaru toko. Muat ulang halaman, lalu coba lagi.",
    noPurpose: "Pilih minimal satu jenis notifikasi yang ingin Anda terima.",
    keyInvalid: "Notifikasi belum siap di toko ini. Coba lagi nanti.",
    permissionDismissed: "Izin notifikasi belum diberikan. Ketuk Aktifkan Notifikasi lagi, lalu pilih Izinkan.",
    permissionDenied:
      "Izin notifikasi tidak diberikan. Anda bisa mengubahnya lewat pengaturan browser atau perangkat.",
    pushService:
      "Layanan notifikasi pada browser ini sedang tidak bisa dihubungi. Coba lagi beberapa saat lagi.",
    insecure: "Browser menolak mengaktifkan notifikasi di halaman ini. Pastikan Anda membuka situs lewat HTTPS.",
    browser: "Browser ini tidak bisa mengaktifkan notifikasi. Coba lagi, atau gunakan browser lain."
  },

  /** One-shot notices left by a flow that finished without the server's confirmation. */
  notices: {
    sesi_lama_belum_terkonfirmasi:
      "Sesi akun sebelumnya belum bisa dikeluarkan di server karena koneksi terputus. Notifikasi di perangkat ini sudah dimatikan; sesi itu akan berakhir sendiri."
  },

  page: {
    title: "Notifikasi",
    description: (storeName: string) => `Atur notifikasi pesanan dan pembayaran dari ${storeName}.`,
    noscript: {
      lead: "Pengaturan notifikasi memerlukan JavaScript aktif di peramban Anda. Pembaruan pesanan tetap bisa dilihat di",
      ordersLink: "halaman pesanan",
      joiner: "dan",
      inboxLink: "kotak pesan"
    },
    heading: "Notifikasi",
    back: "Kembali ke akun",
    retry: "Coba lagi",
    reload: "Muat ulang halaman",
    signInAgain: "Masuk lagi",
    loading: "Memuat pengaturan notifikasi",
    ordersButton: "Pesanan saya",
    inboxButton: "Kotak pesan",
    guest: {
      heading: "Masuk dulu",
      body: "Anda belum masuk. Masuk ke akun untuk mengatur notifikasi.",
      signIn: "Masuk",
      register: "Daftar akun baru"
    },
    hidden: {
      heading: "Notifikasi belum tersedia",
      body: "Toko ini belum menyediakan notifikasi. Pembaruan tetap ada di halaman pesanan dan kotak pesan Anda."
    },
    blocked: {
      heading: "Akun diblokir",
      body: "Akun Anda sedang diblokir, sehingga notifikasi tidak bisa diatur. Hubungi toko untuk bantuan."
    },
    unverified: {
      heading: "E-mail belum diverifikasi",
      body: "Verifikasi alamat e-mail Anda terlebih dahulu sebelum mengaktifkan notifikasi."
    },
    serverOff: {
      heading: "Notifikasi sedang tidak tersedia",
      notConfigured:
        "Toko ini belum menyiapkan layanan notifikasi. Anda tetap bisa melihat pembaruan di halaman pesanan dan kotak pesan.",
      originNotSupported:
        "Notifikasi tidak tersedia untuk alamat situs yang sedang Anda buka. Pembaruan tetap ada di halaman pesanan dan kotak pesan.",
      brokenKey:
        "Layanan notifikasi toko ini belum siap. Coba lagi nanti; pembaruan tetap ada di halaman pesanan dan kotak pesan."
    },
    unsupported: {
      heading: "Browser ini belum mendukung notifikasi",
      body: (storeName: string) =>
        `Notifikasi tidak bisa diaktifkan di browser ini. Ini umum terjadi pada browser yang terbuka di dalam aplikasi lain (misalnya dari tautan di aplikasi pesan) atau browser yang sudah lama. Buka ${storeName} langsung di Chrome, Edge, Firefox, atau Safari versi terbaru.`,
      stillAvailable: "Pembaruan pesanan dan pembayaran tetap ada di akun Anda."
    },
    iosInstall: {
      heading: "Pasang di Layar Utama dulu",
      intro:
        "Di iPhone dan iPad, notifikasi hanya bisa diterima oleh situs yang sudah ditambahkan ke Layar Utama (iOS atau iPadOS 16.4 atau lebih baru). Tab Safari tidak bisa menerimanya.",
      openLead: "Buka",
      openTail: "di Safari.",
      shareLead: "Ketuk tombol",
      shareButton: "Bagikan",
      shareTail: "(kotak dengan panah ke atas).",
      addLead: "Pilih",
      addToHome: "Tambahkan ke Layar Utama",
      addEnsure: ", pastikan",
      openAsWebApp: "Buka sebagai Aplikasi Web",
      addThenTap: "aktif, lalu ketuk",
      addButton: "Tambah",
      reopen: (storeName: string) =>
        `Buka ${storeName} dari ikonnya di Layar Utama, lalu kembali ke halaman ini untuk mengaktifkan notifikasi.`,
      fullGuide: "Lihat panduan lengkap dengan langkah-langkahnya"
    },
    iosOld: {
      heading: "Versi iOS perlu diperbarui",
      body: "Notifikasi dari situs web memerlukan iOS atau iPadOS 16.4 atau lebih baru. Perbarui sistem Anda lewat Pengaturan → Umum → Pembaruan Perangkat Lunak, lalu coba lagi."
    },
    denied: {
      heading: "Izin notifikasi diblokir",
      body: "Browser ini memblokir notifikasi untuk situs ini. Halaman ini tidak bisa mengubah izin tersebut; Anda perlu mengizinkannya sendiri:",
      iosLabel: "iPhone/iPad:",
      iosSteps: (storeName: string) => `Pengaturan → Notifikasi → pilih aplikasi ${storeName} → Izinkan Notifikasi.`,
      androidLabel: "Android (Chrome):",
      androidSteps: "ketuk ikon di samping alamat situs → Izin → Notifikasi → Izinkan.",
      desktopLabel: "Komputer:",
      desktopSteps: "klik ikon gembok di bilah alamat → Notifikasi → Izinkan.",
      afterChange: "Setelah mengubahnya, muat ulang halaman ini."
    },
    enable: {
      heading: "Aktifkan notifikasi di perangkat ini",
      versionLabel: "Versi teks persetujuan:",
      legend: "Pilih jenis notifikasi yang ingin Anda terima",
      hint: "Browser akan meminta izin notifikasi setelah Anda mengetuk tombol di bawah. Perangkat bersama? Aktifkan hanya di perangkat pribadi. Saat Anda keluar dari akun, notifikasi di perangkat ini otomatis dimatikan.",
      submit: "Aktifkan Notifikasi"
    },
    enabled: {
      heading: "Notifikasi aktif di perangkat ini",
      legend: "Jenis notifikasi",
      none: "Tidak ada jenis yang dipilih, jadi tidak ada notifikasi yang dikirim ke perangkat ini.",
      consentSummary: "Teks persetujuan (versi",
      turnOff: "Nonaktifkan di perangkat ini",
      permissionNote:
        "Izin notifikasi di browser tidak dicabut dari halaman ini; untuk mencabutnya, buka pengaturan browser atau perangkat Anda."
    },
    devices: {
      heading: "Perangkat Anda",
      intro: "Perangkat yang saat ini terdaftar menerima notifikasi untuk akun Anda (maksimum",
      empty: "Belum ada perangkat yang terdaftar."
    }
  },

  /** Everything `src/scripts/akun-notifikasi.ts` writes into the page at run time. */
  script: {
    storeFallback: "toko",
    choosePurpose: "Pilih minimal satu jenis notifikasi.",
    enabling: "Mengaktifkan notifikasi…",
    enabledNotice: "Notifikasi diaktifkan di perangkat ini.",
    purposeOn: (label: string) => `${label} diaktifkan.`,
    purposeOff: (label: string) => `${label} dimatikan.`,
    turnedOff: "Notifikasi dimatikan di perangkat ini.",
    turnedOffUnconfirmed:
      "Notifikasi sudah dimatikan di perangkat ini, tetapi server belum bisa dihubungi, jadi perangkat masih tercantum di daftar. Coba hapus lagi dari daftar perangkat nanti.",
    thisDeviceRemoved: "Perangkat ini dihapus dan notifikasi dimatikan.",
    thisDeviceRemoveUnconfirmed:
      "Notifikasi sudah dimatikan di perangkat ini, tetapi server belum bisa dihubungi. Coba hapus lagi nanti.",
    deviceRemoved: "Perangkat dihapus dari daftar notifikasi.",
    unknownDeviceTitle: "Perangkat tidak dikenal",
    unknownDevice: "perangkat tidak dikenal",
    thisDeviceBadge: "Perangkat ini",
    registeredAt: (date: string) => `Terdaftar ${date}`,
    lastSentAt: (date: string) => `Pemberitahuan terakhir dikirim ${date}`,
    neverSent: "Belum ada pemberitahuan terkirim",
    remove: "Hapus",
    removeThis: "Hapus perangkat ini",
    removeLabel: (summary: string) => `Hapus ${summary} dari daftar notifikasi`,
    removeThisLabel: (summary: string) => `Hapus perangkat ini (${summary}) dari daftar notifikasi`
  }
};

export type PushCatalog = typeof push;
