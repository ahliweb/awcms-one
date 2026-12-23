/**
 * What the shopper reads when the store refuses an order request (issue #695).
 * The API's own messages are English and say what a developer needs.
 */
import { galatKonflikKunci } from "./kunci-idempotensi";
import { TokoApiError } from "./toko-permintaan";

const TEXTS = new Map([
  [
    "ORDER_NOT_PAYABLE",
    "Pesanan ini tidak lagi menunggu pembayaran. Muat ulang halaman untuk melihat status terbarunya."
  ],
  [
    "ORDER_NOT_CANCELLABLE",
    "Pesanan ini tidak dapat dibatalkan lagi. Muat ulang halaman untuk melihat status terbarunya."
  ],
  [
    "BOOKING_ORDER_USE_ADAPTER",
    "Reservasi ini sudah dibayar sebagian atau seluruhnya. Batalkan lewat halaman reservasi di akun Anda, atau hubungi toko."
  ],
  ["INVENTORY_UNAVAILABLE", "Toko sedang tidak dapat memproses stok. Coba lagi nanti, atau hubungi toko."]
]);

/** The sentence for a refusal of the store, or `null` when the page words this error itself. */
export function orderRefusalText(error: unknown): string | null {
  return error instanceof TokoApiError ? (TEXTS.get(error.code) ?? null) : null;
}

/**
 * Checkout only, where the key is the cart: a conflict means that this cart was
 * ordered with other details and the answer never arrived.
 */
export function cartOrderedText(error: unknown): string | null {
  return galatKonflikKunci(error)
    ? "Keranjang ini sudah pernah dipesan dengan data yang berbeda. Hubungi toko untuk memastikan pesanan pertama sebelum memesan lagi."
    : null;
}
