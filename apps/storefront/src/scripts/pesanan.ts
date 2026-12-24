/**
 * `/pesanan` interactivity (issue #30) — reads `?kode=` and a `sessionStorage`
 * phone (or asks for one), fetches the order, and renders status/items/
 * totals/payment instructions/timeline, with a countdown while
 * `pending_payment`, a payment-confirmation form, and a cancel action.
 *
 * The phone NEVER touches the URL — see `checkout.ts`'s `PESANAN_PHONE_KEY`
 * and this file's own read of it below.
 */
import {
  cancelOrder,
  createGatewaySession,
  getOrder,
  submitPaymentConfirmation,
  TokoApiError,
  type Order,
  type OrderStatus
} from "../lib/toko-klien";
import { PESANAN_PHONE_KEY } from "../lib/pesanan-sesi";
import { createPesananRenderer } from "../lib/pesanan-render";
import { isValidGatewayRedirectUrl } from "../lib/gateway-redirect";
import { wirePesananPolling, type PesananPoller } from "../lib/pesanan-poll";
import { penjagaUntuk } from "../lib/kirim-tunggal";
import { buatPengelolaKunci, galatKonflikKunci, PESAN_KONFLIK_KUNCI } from "../lib/kunci-idempotensi";
import { loadFailureText } from "../lib/load-failure";
import { orderRefusalText } from "../lib/order-refusals";

const root = document.querySelector<HTMLElement>("[data-pesanan-root]");
if (root) {
  const noCodeEl = root.querySelector<HTMLElement>("[data-no-code]");
  const phoneForm = root.querySelector<HTMLFormElement>("[data-phone-form]");
  const orderErrorEl = root.querySelector<HTMLElement>("[data-order-error]");
  const orderErrorMessageEl = root.querySelector<HTMLElement>("[data-order-error-message]");
  const notFoundText = orderErrorMessageEl?.textContent ?? "";
  const orderBodyEl = root.querySelector<HTMLElement>("[data-order-body]");
  const statusEl = root.querySelector<HTMLElement>("[data-order-status]");
  const orderCodeEl = root.querySelector<HTMLElement>("[data-order-code]");
  const countdownEl = root.querySelector<HTMLElement>("[data-order-countdown]");
  const timelineEl = root.querySelector<HTMLOListElement>("[data-order-timeline]");
  const paymentSection = root.querySelector<HTMLElement>("[data-payment-section]");
  const paymentInstructionsEl = root.querySelector<HTMLElement>("[data-payment-instructions]");
  const gatewayPayButton = root.querySelector<HTMLButtonElement>("[data-gateway-pay]");
  const gatewayStatusEl = root.querySelector<HTMLElement>("[data-gateway-status]");
  const linesEl = root.querySelector<HTMLElement>("[data-order-lines]");
  const summaryEl = root.querySelector<HTMLElement>("[data-order-summary]");
  const confirmSection = root.querySelector<HTMLElement>("[data-confirm-payment-section]");
  const confirmForm = root.querySelector<HTMLFormElement>("[data-confirm-payment-form]");
  const confirmErrorEl = root.querySelector<HTMLElement>("[data-confirm-error]");
  const cancelButton = root.querySelector<HTMLButtonElement>("[data-cancel-order]");
  const cancelErrorEl = root.querySelector<HTMLElement>("[data-cancel-error]");
  const contactWaLink = root.querySelector<HTMLAnchorElement>("[data-contact-wa]");

  const params = new URLSearchParams(window.location.search);
  const orderCode = params.get("kode");

  function readStoredPhone(): string | null {
    try {
      return window.sessionStorage.getItem(PESANAN_PHONE_KEY);
    } catch {
      return null;
    }
  }

  function storePhone(phone: string): void {
    try {
      window.sessionStorage.setItem(PESANAN_PHONE_KEY, phone);
    } catch {
      // Best-effort only — a blocked sessionStorage means the phone form
      // reappears on the next visit, not a functional break.
    }
  }

  const { renderOrder: renderOrderBody } = createPesananRenderer({
    statusEl,
    orderCodeEl,
    countdownEl,
    timelineEl,
    paymentSection,
    paymentInstructionsEl,
    gatewayPayButton,
    gatewayStatusEl,
    linesEl,
    summaryEl,
    confirmSection,
    cancelButton,
    contactWaLink
  });

  function renderOrder(order: Parameters<typeof renderOrderBody>[0]): void {
    if (orderBodyEl) orderBodyEl.hidden = false;
    if (orderErrorEl) orderErrorEl.hidden = true;
    renderOrderBody(order);
  }

  // --- gateway payment: "Bayar sekarang" + live polling (issue #112) --------

  let poller: PesananPoller | undefined;

  function stopPolling(): void {
    poller?.stop();
    poller = undefined;
  }

  /** Starts (or, on a re-render, leaves running) the 5 s poller for a `gateway` order still `pending_payment` — a no-op for every other order. */
  function maybeStartPolling(order: Order, phone: string): void {
    stopPolling();
    if (order.paymentMethod !== "gateway" || order.status !== "pending_payment") return;

    let trackedStatus: OrderStatus = order.status;
    let trackedExpiresAt = order.expiresAt;

    poller = wirePesananPolling({
      getOrderState: () => ({ status: trackedStatus, expiresAt: trackedExpiresAt }),
      fetchAndRender: async () => {
        try {
          if (!orderCode) return;
          const fresh = await getOrder(orderCode, phone);
          trackedStatus = fresh.status;
          trackedExpiresAt = fresh.expiresAt;
          renderOrder(fresh);
        } catch {
          // A transient fetch failure is not a stop condition — the
          // scheduler's own next tick tries again, and the last
          // successfully rendered state stays on screen meanwhile.
        }
      }
    });
  }

  // Issue #513: one single-flight guard per action. The gateway session is
  // idempotent per order server-side, so it needs the guard but no key; a
  // successful session navigates away, so the button stays locked until then.
  const gatewayGuard = penjagaUntuk(gatewayPayButton);
  const cancelGuard = penjagaUntuk(cancelButton);
  const confirmGuard = penjagaUntuk(confirmForm);
  const cancelKeys = buatPengelolaKunci();
  const confirmKeys = buatPengelolaKunci();
  /** The default `transferredAt` is frozen per attempt: a retry must send the SAME body for its key to replay. */
  let confirmDefaultTimestamp: string | null = null;

  gatewayPayButton?.addEventListener("click", () => {
    const phone = readStoredPhone();
    if (!orderCode || !phone) return;

    void gatewayGuard.jalankan(
      async () => {
        if (gatewayStatusEl) gatewayStatusEl.textContent = "Membuka halaman pembayaran…";
        try {
          const session = await createGatewaySession(orderCode, phone);
          if (!isValidGatewayRedirectUrl(session.redirectUrl)) {
            throw new Error(`Gateway returned an unusable redirectUrl: ${session.redirectUrl}`);
          }
          window.location.assign(session.redirectUrl);
          return true;
        } catch (error) {
          if (gatewayStatusEl) {
            gatewayStatusEl.textContent =
              error instanceof TokoApiError ? error.message : "Gagal membuka halaman pembayaran. Coba lagi.";
          }
          return false;
        }
      },
      { kunciBila: (navigasi) => navigasi }
    );
  });

  async function loadOrder(phone: string): Promise<void> {
    if (!orderCode) return;
    try {
      const order = await getOrder(orderCode, phone);
      storePhone(phone);
      if (phoneForm) phoneForm.hidden = true;
      renderOrder(order);
      maybeStartPolling(order, phone);
    } catch (error) {
      if (orderErrorMessageEl) orderErrorMessageEl.textContent = loadFailureText(error, notFoundText);
      if (orderErrorEl) orderErrorEl.hidden = false;
      if (orderBodyEl) orderBodyEl.hidden = true;
    }
  }

  if (!orderCode) {
    if (noCodeEl) noCodeEl.hidden = false;
  } else {
    const storedPhone = readStoredPhone();
    if (storedPhone) {
      void loadOrder(storedPhone);
    } else if (phoneForm) {
      phoneForm.hidden = false;
    }
  }

  phoneForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const phone = new FormData(phoneForm).get("phone");
    if (typeof phone === "string" && phone.trim()) {
      void loadOrder(phone.trim());
    }
  });

  cancelButton?.addEventListener("click", async () => {
    const phone = readStoredPhone();
    if (!orderCode || !phone) return;
    if (!window.confirm("Yakin ingin membatalkan pesanan ini?")) return;

    if (cancelErrorEl) cancelErrorEl.textContent = "";

    await cancelGuard.jalankan(async () => {
      const body = { phone, reason: null };
      try {
        const order = await cancelOrder(orderCode, body, cancelKeys.untuk(JSON.stringify(body)));
        cancelKeys.sesudahBerhasil();
        renderOrder(order);
      } catch (error) {
        cancelKeys.sesudahGalat(error);
        if (cancelErrorEl) {
          cancelErrorEl.textContent = galatKonflikKunci(error)
            ? PESAN_KONFLIK_KUNCI
            : (orderRefusalText(error) ?? "Pesanan belum dibatalkan. Periksa koneksi Anda, lalu coba lagi.");
        }
      }
    });
  });

  confirmForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const phone = readStoredPhone();
    if (!orderCode || !phone) return;

    const data = new FormData(confirmForm);
    const method = String(data.get("method") ?? "manual_qris") as "manual_qris" | "manual_bank";
    const amount = String(data.get("amount") ?? "").trim();
    const bankName = String(data.get("bankName") ?? "").trim() || null;
    const accountName = String(data.get("accountName") ?? "").trim() || null;
    const transferredAtRaw = String(data.get("transferredAt") ?? "");
    confirmDefaultTimestamp ??= new Date().toISOString();
    const transferredAt = transferredAtRaw ? new Date(transferredAtRaw).toISOString() : confirmDefaultTimestamp;

    if (confirmErrorEl) confirmErrorEl.textContent = "";

    await confirmGuard.jalankan(async () => {
      const body = {
        phone,
        method,
        amount,
        bankName,
        accountName,
        transferredAt,
        proofMediaObjectId: null
      };
      try {
        const order = await submitPaymentConfirmation(orderCode, body, confirmKeys.untuk(JSON.stringify(body)));
        confirmKeys.sesudahBerhasil();
        confirmDefaultTimestamp = null;
        renderOrder(order);
        confirmForm.reset();
      } catch (error) {
        confirmKeys.sesudahGalat(error);
        if (error instanceof TokoApiError && error.status > 0 && error.status < 500) confirmDefaultTimestamp = null;
        if (confirmErrorEl) {
          confirmErrorEl.textContent = galatKonflikKunci(error)
            ? PESAN_KONFLIK_KUNCI
            : (orderRefusalText(error) ??
              (error instanceof TokoApiError ? error.message : "Gagal mengirim konfirmasi pembayaran."));
        }
      }
    });
  });
}
