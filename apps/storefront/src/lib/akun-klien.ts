/**
 * The customer-account cross-origin client (issue #88) — the only file that
 * calls `<cms>/api/v1/commerce/storefront/account/*` from the BROWSER, per
 * the #86 contract. One function per endpoint S1 needs now: `mintaKode`,
 * `verifikasiKode` (anonymous), `ambilProfil`, `ubahProfil`, `keluar`
 * (bearer). The addresses/wishlist/orders/reviews/affiliate endpoints #86
 * also documents land with S2/S3 and are deliberately not added here.
 *
 * Every request reuses `src/lib/toko-permintaan.ts`'s `kirimPermintaan` —
 * the same `mode: "cors"` / `credentials: "omit"` / envelope/error handling
 * `toko-klien.ts` already established, so this file adds no second copy of
 * that plumbing. The one thing this file adds on top: a bearer endpoint
 * reads its token from `src/lib/akun-sesi.ts` and, on `401 UNAUTHENTICATED`,
 * clears the session before rethrowing — #86's own rule ("missing/invalid/
 * expired → 401 UNAUTHENTICATED"), applied here so a caller never has to
 * remember to do it at every call site.
 */
import { bacaSesi, hapusSesi } from "./akun-sesi";
import type { Akun } from "./akun-kontrak";
import {
  parseHasilPembatalan,
  parseKuotaPembatalan,
  parseRefundReservasi,
  type DetailReservasi,
  type HalamanReservasiSaya,
  type HasilPembatalan,
  type KuotaPembatalan,
  type PermintaanReservasi,
  type ReservasiDibuat,
  type ReservasiSaya
} from "./booking-kontrak";
import { parsePoinAkun, type PoinAkun } from "./poin-kontrak";
import { kunciHeader } from "./kunci-idempotensi";
import { kirimPermintaan, TokoApiError } from "./toko-permintaan";
import type { Order } from "./toko-klien";

export type OtpPurpose = "login" | "register";

/** `"email"` (default) or `"whatsapp"` — issue #115 (contract: #106 D5). WhatsApp is a LOGIN-only channel: registration always goes out over e-mail, per this issue's own UI copy on `/daftar`. */
export type OtpChannel = "email" | "whatsapp";

export type MintaKodeInput = {
  /** Required when `via` is omitted or `"email"`; irrelevant (and not sent) for `via: "whatsapp"`. */
  email?: string;
  purpose: OtpPurpose;
  /** Only meaningful, and only sent, for `purpose: "register"` — #86's own "registration data is stored on the OTP row and applied at verify". */
  name?: string;
  /** For `purpose: "register"` this is the account's own phone; for `via: "whatsapp"` (login only) this is the number the code is sent to. */
  phone?: string;
  /** Omitted (defaults to `"email"` server-side) unless the shopper picked WhatsApp on `/masuk` — `/daftar` never sends this, matching its own "registration stays e-mail OTP" rule. */
  via?: OtpChannel;
};

export type MintaKodeResponse = { sent: true; expiresInSeconds: number };

/**
 * `POST …/account/otp/request` — anonymous. Always `202 {sent:true,
 * expiresInSeconds}` per #86's own anti-enumeration rule; a caller must
 * never infer "this e-mail/phone has/has not an account" from this call's
 * outcome. `409 CHANNEL_UNAVAILABLE` (an ordinary `TokoApiError`, not
 * special-cased here) is `via: "whatsapp"`'s own failure mode when the
 * tenant has not configured a WhatsApp provider — `/masuk`'s own script
 * decides how to explain it.
 */
export function mintaKode(input: MintaKodeInput): Promise<MintaKodeResponse> {
  return kirimPermintaan<MintaKodeResponse>("/account/otp/request", "POST", input);
}

export type VerifikasiKodeInput = {
  /** Required unless `phone` is given — the WhatsApp login path (#115) verifies by phone instead. */
  email?: string;
  phone?: string;
  code: string;
  purpose: OtpPurpose;
};

export type VerifikasiKodeResponse = { token: string; expiresAt: string; account: Akun };

/**
 * `POST …/account/otp/verify` — anonymous. `401 OTP_INVALID` (wrong,
 * expired, consumed, or attempts exhausted), `404 ACCOUNT_NOT_FOUND`
 * (`purpose: "login"`, no account for this e-mail/phone), `409
 * PHONE_ALREADY_REGISTERED` (`purpose: "register"`, phone bound to another
 * account) — every one of these is a `TokoApiError` a caller switches on by
 * `.code`, per `toko-permintaan.ts`'s own contract. This function does NOT
 * call `simpanSesi` itself: the page decides when a fresh session is stored
 * (after showing/consuming the response), matching `checkout.ts`'s own
 * "the client never has a side effect its caller didn't ask for" posture.
 *
 * `idempotencyKey` (issue #513) is OPTIONAL: one key per entered code attempt,
 * created by the page (`src/lib/kunci-idempotensi.ts`), reused on a retry of
 * the same attempt. Sent as the `Idempotency-Key` header only when given; a
 * server that ignores it behaves as before, and one that honours it replays the
 * same attempt (a registration replay answers success with a fresh session) and
 * answers `409 IDEMPOTENCY_CONFLICT` for the same key with another body.
 */
export function verifikasiKode(
  input: VerifikasiKodeInput,
  idempotencyKey?: string
): Promise<VerifikasiKodeResponse> {
  return kirimPermintaan<VerifikasiKodeResponse>(
    "/account/otp/verify",
    "POST",
    input,
    idempotencyKey === undefined ? undefined : kunciHeader(idempotencyKey)
  );
}

/**
 * The bearer header for an authenticated call, or a `401 UNAUTHENTICATED`
 * `TokoApiError` thrown BEFORE any `fetch` happens when there is no local
 * session at all — the same "fail before the network, name what's missing"
 * posture `toko-origin.ts`'s `requireAwcmsOrigin` already takes for a
 * missing `PUBLIC_AWCMS_ORIGIN`.
 */
function authHeader(): Record<string, string> {
  const sesi = bacaSesi();
  if (!sesi) {
    throw new TokoApiError("Anda belum masuk, atau sesi telah berakhir.", 401, "UNAUTHENTICATED");
  }
  return { Authorization: `Bearer ${sesi.token}` };
}

/** Runs `panggil`, clearing the local session on a `401 UNAUTHENTICATED` from the CMS — a token can go bad server-side (revoked, expired past the CMS's own clock) even when this browser's own copy of `expiresAt` has not caught up yet. */
async function denganPembersihanSesi<T>(panggil: () => Promise<T>): Promise<T> {
  try {
    return await panggil();
  } catch (error) {
    if (error instanceof TokoApiError && error.code === "UNAUTHENTICATED") {
      hapusSesi();
    }
    throw error;
  }
}

/** `GET …/account/me` — bearer. `403 ACCOUNT_BLOCKED` surfaces as an ordinary `TokoApiError`; this function does not treat it specially (a page decides how to explain a blocked account). */
export function ambilProfil(): Promise<{ account: Akun }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ account: Akun }>("/account/me", "GET", undefined, authHeader())
  );
}

/**
 * `GET …/account/loyalty?limit=1` - bearer (issue #363, ADR-0043). Only what
 * checkout needs: the shopper's own points balance and what a point is worth
 * at checkout (`redemption: null` when points cannot be spent). Rejects with a
 * `TokoApiError` - the neutral `404` while the tenant has loyalty off - and
 * with `PoinAkun`-shaped data otherwise; a malformed body is a plain `Error`,
 * so the caller treats it like "not available" rather than trusting it.
 */
export async function ambilPoin(): Promise<PoinAkun> {
  const data = await denganPembersihanSesi(() =>
    kirimPermintaan<unknown>("/account/loyalty?limit=1", "GET", undefined, authHeader())
  );
  const parsed = parsePoinAkun(data);
  if (!parsed) throw new Error("Respons poin loyalitas tidak dikenali.");
  return parsed;
}

/**
 * `PATCH …/account/me`'s own body — both fields optional so a caller only
 * ever sends the ONE field it is changing (`/akun`'s "Ubah Nama" form sends
 * `name`; its consent toggle, added by issue #115, sends `marketingConsent`
 * alone) rather than round-tripping the whole profile on every edit.
 */
export type UbahProfilInput = { name?: string; marketingConsent?: boolean };

/** `PATCH …/account/me` — bearer. */
export function ubahProfil(input: UbahProfilInput): Promise<{ account: Akun }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ account: Akun }>("/account/me", "PATCH", input, authHeader())
  );
}

/**
 * `POST …/account/logout` — bearer, `204`. The caller (`src/scripts/akun.ts`)
 * ALWAYS clears the local session afterwards regardless of outcome (#88's
 * own "always clears local session even on network error") — this function
 * itself still clears it on a `401` (the token was already invalid) so the
 * two clear-paths agree, but a caller must not skip its own unconditional
 * clear on the strength of that alone.
 */
export function keluar(): Promise<void> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<void>("/account/logout", "POST", undefined, authHeader())
  );
}

// ---------------------------------------------------------------------------
// Issue #90 (S2 of #32) — addresses, the account's own wishlist, orders, and
// reviews. Every function below is bearer-only, wrapped in the same
// `denganPembersihanSesi` a `401 UNAUTHENTICATED` from any of them clears the
// local session through, exactly like `ambilProfil`/`ubahProfil`/`keluar`
// above.
// ---------------------------------------------------------------------------

/** `awcms_commerce_customer_addresses` row shape, per #86's schema summary — field-for-field the same as `toko-klien.ts`'s own `OrderAddressInput` plus the fields an address (not a one-off order snapshot) additionally carries: `id`, a shopper-chosen `label`, and `isDefault`. */
export type Alamat = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  cityCode: string;
  cityName: string;
  districtCode: string;
  districtName: string;
  postalCode: string;
  street: string;
  notes: string | null;
  isDefault: boolean;
};

export type AlamatInput = Omit<Alamat, "id" | "isDefault">;

/** `GET …/account/addresses` — every address on this account, most-recently-added last (the CMS's own order, this file imposes none). Max 10 per #86; `/akun/alamat` enforces the same limit client-side before ever sending a create request. */
export function ambilAlamat(): Promise<{ items: Alamat[] }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ items: Alamat[] }>("/account/addresses", "GET", undefined, authHeader())
  );
}

/** `POST …/account/addresses` — `400 VALIDATION_ERROR` per field, the same envelope every other form on this app switches on by `.fieldErrors`. */
export function tambahAlamat(input: AlamatInput, idempotencyKey?: string): Promise<{ address: Alamat }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ address: Alamat }>("/account/addresses", "POST", input, {
      ...authHeader(),
      ...kunciHeader(idempotencyKey)
    })
  );
}

/** `PATCH …/account/addresses/{id}`. */
export function ubahAlamat(id: string, input: AlamatInput): Promise<{ address: Alamat }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ address: Alamat }>(`/account/addresses/${encodeURIComponent(id)}`, "PATCH", input, authHeader())
  );
}

/** `DELETE …/account/addresses/{id}` — `204`. */
export function hapusAlamat(id: string): Promise<void> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<void>(`/account/addresses/${encodeURIComponent(id)}`, "DELETE", undefined, authHeader())
  );
}

/** `POST …/account/addresses/{id}/default` — marks one address the account's default, per #86's own endpoint list. */
export function jadikanAlamatUtama(id: string): Promise<{ address: Alamat }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ address: Alamat }>(
      `/account/addresses/${encodeURIComponent(id)}/default`,
      "POST",
      undefined,
      authHeader()
    )
  );
}

/** The account wishlist's own item shape — identical fields to `wishlist-kontrak.ts`'s `WishlistItem` (both are "enough of a product to render a bookmark row"), kept as a SEPARATE type rather than importing that one: this file must stay usable with no `window` (`wishlist-kontrak.ts` is DOM-free too, so this is a naming/ownership choice, not a technical necessity — `wishlist-sinkron.ts` is the one file that converts between the two). */
export type WishlistAkunItem = {
  productId: string;
  slug: string;
  name: string;
  price: string;
  image: { url: string; alt: string } | null;
  addedAt: string;
};

/** `GET …/account/wishlist`. */
export function ambilWishlistAkun(): Promise<{ items: WishlistAkunItem[] }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ items: WishlistAkunItem[] }>("/account/wishlist", "GET", undefined, authHeader())
  );
}

/** `PUT …/account/wishlist` — `{productIds}` union-merges into whatever the account already has server-side; the response IS the merged, authoritative list (#86's own contract) — a caller never has to re-fetch after this call to know the result. */
export function simpanWishlistAkun(productIds: string[]): Promise<{ items: WishlistAkunItem[] }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ items: WishlistAkunItem[] }>("/account/wishlist", "PUT", { productIds }, authHeader())
  );
}

/** `DELETE …/account/wishlist/{productId}` — `204`. */
export function hapusWishlistAkunItem(productId: string): Promise<void> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<void>(`/account/wishlist/${encodeURIComponent(productId)}`, "DELETE", undefined, authHeader())
  );
}

export type AkunPesananHalaman = { items: Order[]; nextCursor: string | null };

/**
 * `GET …/account/orders?cursor=` — keyset-paginated, and ALREADY filtered
 * server-side to `created_at >= historyFrom` (#86's D4) — this function (and
 * every page built on it) trusts that filtering rather than re-applying it
 * client-side; see `/akun/pesanan`'s own docblock for why that distinction
 * matters to how this app's own stub/tests are shaped.
 */
export function ambilPesananAkun(cursor?: string | null): Promise<AkunPesananHalaman> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return denganPembersihanSesi(() =>
    kirimPermintaan<AkunPesananHalaman>(`/account/orders${query}`, "GET", undefined, authHeader())
  );
}

/** `GET …/account/orders/{orderCode}` — owned by this account, no phone required (the session already proves ownership, #86's own point of this route existing beside the phone-gated tracking one). `404 NOT_FOUND` for an order that is not this account's, or from before `historyFrom`. */
export function ambilPesananAkunByKode(orderCode: string): Promise<Order> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<Order>(`/account/orders/${encodeURIComponent(orderCode)}`, "GET", undefined, authHeader())
  );
}

/** One row of `GET …/account/reviews` — a review this account itself submitted, across every order/product, with its moderation `status`. */
export type UlasanAkun = {
  id: string;
  productId: string;
  productName: string;
  orderCode: string;
  rating: number;
  body: string;
  status: "pending" | "published" | "rejected";
  createdAt: string;
};

/** `GET …/account/reviews`. */
export function ambilUlasanAkun(): Promise<{ items: UlasanAkun[] }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ items: UlasanAkun[] }>("/account/reviews", "GET", undefined, authHeader())
  );
}

// ---------------------------------------------------------------------------
// Issue #93 (S3 of #32) — the affiliate program, #86's own D5. Every
// function below is bearer-only, wrapped in the same `denganPembersihanSesi`
// every other function in this file already uses.
// ---------------------------------------------------------------------------

/**
 * `GET/POST …/account/affiliate`'s own affiliate shape (#86's contract):
 * `code` is this file's own `validasiKodeAfiliasi` shape (8-char
 * unambiguous base32), `commissionRate` a `numeric(5,2)` STRING (the same
 * "a numeric column travels as a string" convention `harga.ts`'s own
 * docblock and `StoreSettings.payment.insurance.ratePercent` already
 * follow), `status` the two states staff can put an affiliate in, `link`
 * the CMS's own precomputed referral URL (`/akun/afiliasi` renders this
 * value directly rather than re-deriving it from `code` and `siteConfig`,
 * so a CMS-side change to the link shape needs no storefront change to
 * match).
 */
export type Afiliasi = {
  code: string;
  commissionRate: string;
  status: "active" | "suspended";
  link: string;
  stats: {
    referredOrders: number;
    pendingAmount: string;
    approvedAmount: string;
    paidAmount: string;
  };
};

/** `GET …/account/affiliate` — `{affiliate: null}` for a signed-in shopper who has not enrolled yet. */
export function ambilAfiliasi(): Promise<{ affiliate: Afiliasi | null }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ affiliate: Afiliasi | null }>("/account/affiliate", "GET", undefined, authHeader())
  );
}

/**
 * `POST …/account/affiliate` — `201` enrol. `409 AFFILIATE_PROGRAM_DISABLED`
 * when the tenant's program is off (#86's own "program must be enabled…
 * else `409`") — an ordinary `TokoApiError` this function does not treat
 * specially; `/akun/afiliasi`'s own script decides how to explain it (in
 * practice this should not be reachable at all when `affiliateProgramEnabled`
 * is `false` at BUILD time, since that page renders no enrol button then —
 * this is the belt-and-suspenders case of a program disabled AFTER this
 * static build shipped).
 */
export function gabungAfiliasi(): Promise<{ affiliate: Afiliasi }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ affiliate: Afiliasi }>("/account/affiliate", "POST", undefined, authHeader())
  );
}

/** One row of `GET …/account/affiliate/commissions` — `status` mirrors `awcms_commerce_affiliate_commissions`'s own four states (#86's schema summary); `/akun/afiliasi` labels them Menunggu/Disetujui/Dibayar/Dibatalkan. */
export type AfiliasiKomisi = {
  id: string;
  orderCode: string;
  amount: string;
  status: "pending" | "approved" | "paid" | "void";
  createdAt: string;
};

export type AfiliasiKomisiHalaman = { items: AfiliasiKomisi[]; nextCursor: string | null };

/** `GET …/account/affiliate/commissions?cursor=` — keyset-paginated, newest first (the CMS's own order, this function imposes none), for `/akun/afiliasi`'s own "Muat lebih banyak" list. */
export function ambilKomisiAfiliasi(cursor?: string | null): Promise<AfiliasiKomisiHalaman> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return denganPembersihanSesi(() =>
    kirimPermintaan<AfiliasiKomisiHalaman>(`/account/affiliate/commissions${query}`, "GET", undefined, authHeader())
  );
}

// ---------------------------------------------------------------------------
// Issue #115 (S3 of #33, contract #106 D8) — `/akun/pesan`'s own inbox: a
// signed-in shopper's conversations with the store. Every function below is
// bearer-only, wrapped in the same `denganPembersihanSesi` every other
// function in this file already uses.
// ---------------------------------------------------------------------------

/** One row of `GET …/account/conversations` — #106's own contract shape. `unreadForCustomer` is the count `/akun/pesan`'s list view badges; reading the thread (`ambilPercakapanById`) is what the CMS resets it on. */
export type Percakapan = {
  id: string;
  subject: string;
  status: "open" | "closed";
  lastMessageAt: string;
  unreadForCustomer: number;
};

export type PercakapanHalaman = { items: Percakapan[]; nextCursor: string | null };

/** One message inside a thread — `sender` is who sent it, never this account's own name/label (both sides render from `sender` alone). */
export type PesanPercakapan = {
  id: string;
  sender: "customer" | "store";
  body: string;
  createdAt: string;
};

/** `GET …/account/conversations?cursor=` — keyset-paginated, newest-activity-first (the CMS's own order), for `/akun/pesan`'s own list view. */
export function ambilPercakapan(cursor?: string | null): Promise<PercakapanHalaman> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return denganPembersihanSesi(() =>
    kirimPermintaan<PercakapanHalaman>(`/account/conversations${query}`, "GET", undefined, authHeader())
  );
}

export type BuatPercakapanInput = { subject: string; body: string };

/** `POST …/account/conversations` — `201 {conversation, message}`, the new thread and its own first (customer) message. `400 VALIDATION_ERROR` for an empty subject/body or a body over 4000 characters. */
export function buatPercakapan(
  input: BuatPercakapanInput,
  idempotencyKey?: string
): Promise<{ conversation: Percakapan; message: PesanPercakapan }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ conversation: Percakapan; message: PesanPercakapan }>(
      "/account/conversations",
      "POST",
      input,
      { ...authHeader(), ...kunciHeader(idempotencyKey) }
    )
  );
}

/** `GET …/account/conversations/{id}` — the thread's own header plus every message, oldest first; the CMS marks it read (resets `unreadForCustomer`) as a side effect of this call, per #106's own contract — this function does not do that itself, only reflects the fresh `conversation` the response already carries. `404 NOT_FOUND` for a thread that is not this account's own. */
export function ambilPercakapanById(id: string): Promise<{ conversation: Percakapan; messages: PesanPercakapan[] }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ conversation: Percakapan; messages: PesanPercakapan[] }>(
      `/account/conversations/${encodeURIComponent(id)}`,
      "GET",
      undefined,
      authHeader()
    )
  );
}

/** `POST …/account/conversations/{id}/messages` — `201 {message}`. `409 CONVERSATION_CLOSED` once a thread is closed (the reply form is hidden then too, but a stale tab can still reach this); `400 VALIDATION_ERROR` over 4000 characters; `429 RATE_LIMITED` on abuse, the same field `toko-permintaan.ts`'s own `TokoApiError.retryAfterSeconds` already decodes. */
export function kirimPesanPercakapan(
  id: string,
  body: string,
  idempotencyKey?: string
): Promise<{ message: PesanPercakapan }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ message: PesanPercakapan }>(
      `/account/conversations/${encodeURIComponent(id)}/messages`,
      "POST",
      { body },
      { ...authHeader(), ...kunciHeader(idempotencyKey) }
    )
  );
}

// ---------------------------------------------------------------------------
// Issue #386 (ADR-0045) - the `toko` booking pages. Bearer-only, wrapped in the
// same `denganPembersihanSesi` every other function here uses, so a `401
// UNAUTHENTICATED` clears the stored session.
// ---------------------------------------------------------------------------

/**
 * `POST …/booking/reservations` - holds the stay and creates the order in one
 * idempotent call (`201`, or `200` for a replay of the same key and request).
 * `idempotencyKey` is generated once per attempt by the caller and reused on a
 * retry. The body names no price, amount, deposit or customer (the server
 * answers `400` to any of them): the customer is the bearer session's own.
 * Refusals keep their code: `SLOT_UNAVAILABLE`, `HOLD_LIMIT_EXCEEDED` (`429`),
 * `OFFERING_NOT_LINKED`, `CART_CHANGED`, `PAYMENT_METHOD_UNAVAILABLE`, ….
 */
export function buatReservasiBooking(
  input: PermintaanReservasi,
  idempotencyKey: string
): Promise<ReservasiDibuat> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<ReservasiDibuat>("/booking/reservations", "POST", input, {
      ...authHeader(),
      "Idempotency-Key": idempotencyKey
    })
  );
}

/** `GET …/booking/reservations?cursor=` - the signed-in shopper's own reservations, newest first, keyset-paged. */
export function ambilReservasiSaya(cursor?: string | null): Promise<HalamanReservasiSaya> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return denganPembersihanSesi(() =>
    kirimPermintaan<HalamanReservasiSaya>(`/booking/reservations${query}`, "GET", undefined, authHeader())
  );
}

/** `GET …/booking/reservations/{orderCode}` - one own reservation (the session proves ownership; `404` for anything else, with no hint why). */
export function ambilReservasiSayaByKode(orderCode: string): Promise<
  Omit<ReservasiSaya, "productName" | "nights" | "paymentMethod">
> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<Omit<ReservasiSaya, "productName" | "nights" | "paymentMethod">>(
      `/booking/reservations/${encodeURIComponent(orderCode)}`,
      "GET",
      undefined,
      authHeader()
    )
  );
}

// ---------------------------------------------------------------------------
// Issue #387 (ADR-0045 D4/D6/D9) - the reservation detail and the cancellation.
// Bearer-only like the rest of the booking calls; the Idempotency-Key header and
// the Authorization header are both on the routes' CORS allow-lists.
// ---------------------------------------------------------------------------

/** `GET …/booking/reservations/{orderCode}` with the recorded refund parsed (`null` until cancelled). The neutral `404` covers an unknown, another shopper's and another tenant's code alike. */
export async function ambilDetailReservasi(orderCode: string): Promise<DetailReservasi> {
  const view = await ambilReservasiSayaByKode(orderCode);
  return { ...view, refund: parseRefundReservasi((view as { refund?: unknown }).refund) };
}

/**
 * `GET …/booking/reservations/{orderCode}/cancellation-quote` - the NON-BINDING
 * refund the server computes for cancelling now: the policy that applies, the
 * hours before arrival, the amount paid and the refund. Called when the dialog
 * opens AND again when the shopper confirms (the figure on screen is never the
 * one that is acted on). A body that does not validate is an `INVALID_RESPONSE`,
 * so the dialog shows its error state instead of a guessed number. `409
 * INVALID_STATE` when the reservation can no longer be cancelled.
 */
export async function ambilKuotaPembatalan(orderCode: string): Promise<KuotaPembatalan> {
  const raw = await denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(
      `/booking/reservations/${encodeURIComponent(orderCode)}/cancellation-quote`,
      "GET",
      undefined,
      authHeader()
    )
  );
  const quote = parseKuotaPembatalan(raw);
  if (!quote) throw new TokoApiError("The cancellation quote could not be read.", 200, "INVALID_RESPONSE");
  return quote;
}

/**
 * `POST …/booking/reservations/{orderCode}/cancel` - confirms a quoted
 * cancellation. The body is `{ acknowledgedRefund }` and nothing else: the
 * figure the shopper saw, which the server only COMPARES with the refund it
 * recomputes (a difference is `409 QUOTE_CHANGED` with nothing cancelled; the
 * strict schema answers `400` to any other money field). `idempotencyKey` is
 * generated once per attempt and reused on a retry of the same request.
 */
export async function batalkanReservasi(
  orderCode: string,
  acknowledgedRefund: string,
  idempotencyKey: string
): Promise<HasilPembatalan> {
  const raw = await denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(
      `/booking/reservations/${encodeURIComponent(orderCode)}/cancel`,
      "POST",
      { acknowledgedRefund },
      { ...authHeader(), "Idempotency-Key": idempotencyKey }
    )
  );
  const result = parseHasilPembatalan(raw);
  if (!result) throw new TokoApiError("The cancellation answer could not be read.", 200, "INVALID_RESPONSE");
  return result;
}

// ---------------------------------------------------------------------------
// Issue #431 (ADR-0048 section 6.1) - the customer's OWN Web Push devices and
// consent. Bearer-only, wrapped in the same `denganPembersihanSesi`, so a `401`
// clears the stored session like every other call here. The neutral `404` (the
// `customerPush` flag off, an unresolvable tenant) is an ordinary
// `TokoApiError` with `status` 404: the page hides the control on it, and a
// 404 on a DELETE is read by the caller as "already gone".
//
// What these functions never do: hold the browser's push subscription (that is
// `push-alur.ts`), put the bearer anywhere but the `Authorization` header, or
// return the raw endpoint/keys of a device (the server only ever answers a
// masked endpoint).
// ---------------------------------------------------------------------------

const PUSH_BASE = "/account/push";

/** `GET …/account/push/subscriptions` - capability, preferences and this account's active devices, as the raw body (`parseStatus` in `push-pelanggan.ts` validates it). */
export function ambilStatusPush(): Promise<unknown> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(`${PUSH_BASE}/subscriptions`, "GET", undefined, authHeader())
  );
}

/** The body of `POST …/subscriptions`: `PushSubscription.toJSON()`'s `endpoint` and `keys`, plus the consent the shopper gave. The server's strict schema answers `400` to any other key. */
export type DaftarPushInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  consent: { purposes: string[]; textVersion: string; textLocale?: "id" | "en" };
};

/** `POST …/account/push/subscriptions` - `201` (new, revived, transferred) or `200` (no-op); both carry `{device, preferences}`. */
export function daftarkanPerangkatPush(input: DaftarPushInput): Promise<unknown> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(`${PUSH_BASE}/subscriptions`, "POST", input, authHeader())
  );
}

/** `DELETE …/account/push/subscriptions/{id}` - `204`. `404` for a device that is not this account's or is already gone. */
export function cabutPerangkatPush(id: string): Promise<void> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<void>(`${PUSH_BASE}/subscriptions/${encodeURIComponent(id)}`, "DELETE", undefined, authHeader())
  );
}

/** `DELETE …/account/push/subscriptions` - every device of this account, `204`, idempotent. */
export function cabutSemuaPerangkatPush(): Promise<void> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<void>(`${PUSH_BASE}/subscriptions`, "DELETE", undefined, authHeader())
  );
}

/** `PUT …/account/push/preferences` - turning a purpose ON needs the consent text version the shopper saw; turning one OFF needs none. `marketing` is refused by the server and is not offered. */
export function ubahPreferensiPush(
  purposes: Record<string, boolean>,
  textVersion?: string,
  textLocale?: "id" | "en"
): Promise<unknown> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(
      `${PUSH_BASE}/preferences`,
      "PUT",
      textVersion === undefined ? { purposes } : { purposes, textVersion, ...(textLocale ? { textLocale } : {}) },
      authHeader()
    )
  );
}

// ---------------------------------------------------------------------------
// Issue #529 (ADR-0055 D3) - the shopper's OWN data-subject rights. Bearer-only
// (wrapped in `denganPembersihanSesi`, so a `401` clears the stored session),
// each call needs a fresh one-time code mailed to the account by `mintaKodePrivasi`.
// The export bundle is returned ONCE and is never stored by the store; this
// client never keeps it either: the caller hands it to the browser as a file.
// An erasure answers `409 ERASURE_REFUSED` (an ordinary `TokoApiError`, its
// `details.refusals` read by `privasi-kontrak.ts`) while something is still open.
// ---------------------------------------------------------------------------

const PRIVASI_BASE = "/account/privacy";

export type JenisPermintaanPrivasi = "export" | "erasure";

/** `POST …/account/privacy/otp` - mails a fresh code for an export or an erasure to the account's own address. */
export function mintaKodePrivasi(jenis: JenisPermintaanPrivasi): Promise<{ sent: true; expiresInSeconds: number }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ sent: true; expiresInSeconds: number }>(`${PRIVASI_BASE}/otp`, "POST", { type: jenis }, authHeader())
  );
}

/** `POST …/account/privacy/export` - the whole bundle, as the raw body (`privasi-kontrak.ts` reads what it needs). `400 OTP_INVALID` for ANY code failure. */
export function eksporDataSaya(code: string): Promise<{ bundle: unknown }> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<{ bundle: unknown }>(`${PRIVASI_BASE}/export`, "POST", { code }, authHeader())
  );
}

/** `POST …/account/privacy/erasure` - needs an `Idempotency-Key`, generated once per attempt by the page and reused on a retry. */
export function hapusDataSaya(code: string, idempotencyKey: string): Promise<unknown> {
  return denganPembersihanSesi(() =>
    kirimPermintaan<unknown>(`${PRIVASI_BASE}/erasure`, "POST", { code }, { ...authHeader(), ...kunciHeader(idempotencyKey) })
  );
}
