/**
 * `/daftar` interactivity (issue #88, S1) — name + phone + e-mail →
 * "Kirim kode" → 6-digit code → verify → `simpanSesi` → redirect to `/akun`.
 * Mirrors `src/scripts/masuk.ts` closely; kept as its own file (rather than
 * a shared "two-step OTP form" abstraction) because the two forms collect
 * different fields and branch on different error codes — the duplication is
 * smaller than the abstraction would be.
 */
import { mintaKode, verifikasiKode } from "../lib/akun-klien";
import { simpanSesi } from "../lib/akun-sesi";
import { penjagaUntuk } from "../lib/kirim-tunggal";
import {
  buatPengelolaKunci,
  galatKonflikKunci,
  PESAN_KONFLIK_KUNCI
} from "../lib/kunci-idempotensi";
import { bersihkanSebelumSesiBaru } from "../lib/push-sesi";
import { TokoApiError } from "../lib/toko-permintaan";
import { ROUTES } from "../config/routes";
import { buildWhatsappAccountMessage, buildWhatsappUrl } from "../lib/wa-fallback";

const RESEND_SECONDS = 60;

const root = document.querySelector<HTMLElement>("[data-daftar-root]");
if (root) {
  const form = root.querySelector<HTMLFormElement>("[data-daftar-form]");
  const statusEl = root.querySelector<HTMLElement>("[data-status]");
  const submitErrorEl = root.querySelector<HTMLElement>("[data-submit-error]");
  const submitErrorMessageEl = root.querySelector<HTMLElement>("[data-submit-error-message]");
  const submitErrorLinkEl = root.querySelector<HTMLElement>("[data-submit-error-link]");
  const waFallbackLink = root.querySelector<HTMLAnchorElement>("[data-wa-fallback-link]");
  const nameInput = form?.querySelector<HTMLInputElement>('[name="name"]');
  const phoneInput = form?.querySelector<HTMLInputElement>('[name="phone"]');
  const emailInput = form?.querySelector<HTMLInputElement>('[name="email"]');
  const codeInput = form?.querySelector<HTMLInputElement>('[name="code"]');
  const kirimKodeButton = form?.querySelector<HTMLButtonElement>("[data-kirim-kode]");
  const kirimUlangButton = form?.querySelector<HTMLButtonElement>("[data-kirim-ulang]");
  const countdownEl = form?.querySelector<HTMLElement>("[data-countdown]");

  const whatsappNumber = root.dataset.whatsappNumber ?? "";
  const storeName = root.dataset.storeName ?? "toko";
  const loginHref = root.dataset.loginHref ?? ROUTES.login;

  // `/masuk`'s own `ACCOUNT_NOT_FOUND` message links here with `?email=` —
  // pre-fill it so a shopper who was just told "you have no account" does
  // not have to retype the e-mail they already gave.
  const params = new URLSearchParams(window.location.search);
  const prefillEmail = params.get("email");
  if (prefillEmail && emailInput) emailInput.value = prefillEmail;

  let resendTimer: ReturnType<typeof setInterval> | undefined;
  /** True while the resend countdown owns the resend button's disabled state. */
  let resendBerjalan = false;

  // Issue #513: ONE guard for the whole form, shared by both steps, so "Kirim
  // kode", the resend button and the verify submit can never overlap and a second
  // tap or Enter is ignored (not queued). The resend countdown keeps owning its
  // own button when the guard releases. The verify step sends one
  // `Idempotency-Key` per entered code attempt (the key is rotated after a
  // definitive answer, reused after a dropped connection).
  const guard = penjagaUntuk(form ?? null, {
    tetapNonaktif: (kontrol) => kontrol === kirimUlangButton && resendBerjalan
  });
  const kunciVerifikasi = buatPengelolaKunci();

  function clearFieldErrors(): void {
    form?.querySelectorAll<HTMLElement>("[data-error-for]").forEach((el) => (el.textContent = ""));
  }

  function hideSubmitError(): void {
    if (submitErrorEl) submitErrorEl.hidden = true;
    if (submitErrorLinkEl) submitErrorLinkEl.innerHTML = "";
    if (waFallbackLink) waFallbackLink.hidden = true;
  }

  function showStatus(message: string): void {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.textContent = message;
  }

  function showWaFallback(context: string): void {
    if (!waFallbackLink || !whatsappNumber) return;
    waFallbackLink.href = buildWhatsappUrl(whatsappNumber, buildWhatsappAccountMessage(storeName, context));
    waFallbackLink.hidden = false;
  }

  function showSubmitError(error: unknown, context: string): void {
    clearFieldErrors();

    if (error instanceof TokoApiError) {
      if (error.code === "VALIDATION_ERROR" && error.fieldErrors.length > 0) {
        for (const fieldError of error.fieldErrors) {
          const target = form?.querySelector<HTMLElement>(`[data-error-for="${fieldError.field}"]`);
          if (target) target.textContent = fieldError.message;
        }
        return;
      }

      if (error.code === "PHONE_ALREADY_REGISTERED") {
        if (submitErrorEl && submitErrorMessageEl && submitErrorLinkEl) {
          submitErrorEl.hidden = false;
          submitErrorMessageEl.textContent = "Nomor telepon ini sudah terdaftar pada akun lain.";
          const link = document.createElement("a");
          link.href = loginHref;
          link.textContent = "Masuk ke akun Anda";
          submitErrorLinkEl.innerHTML = "";
          submitErrorLinkEl.appendChild(link);
        }
        return;
      }

      if (error.code === "OTP_INVALID") {
        if (submitErrorEl && submitErrorMessageEl) {
          submitErrorEl.hidden = false;
          submitErrorMessageEl.textContent = "Kode salah atau kedaluwarsa.";
        }
        return;
      }

      if (galatKonflikKunci(error)) {
        if (submitErrorEl && submitErrorMessageEl) {
          submitErrorEl.hidden = false;
          submitErrorMessageEl.textContent = PESAN_KONFLIK_KUNCI;
        }
        return;
      }

      if (error.code === "RATE_LIMITED") {
        if (submitErrorEl && submitErrorMessageEl) {
          submitErrorEl.hidden = false;
          submitErrorMessageEl.textContent = error.message;
        }
        return;
      }
    }

    if (submitErrorEl && submitErrorMessageEl) {
      submitErrorEl.hidden = false;
      submitErrorMessageEl.textContent =
        error instanceof Error ? error.message : "Terjadi kesalahan yang tidak terduga.";
    }
    showWaFallback(context);
  }

  function startResendCountdown(): void {
    let remaining = RESEND_SECONDS;
    resendBerjalan = true;
    if (kirimUlangButton) kirimUlangButton.disabled = true;
    if (countdownEl) countdownEl.textContent = String(remaining);

    if (resendTimer) clearInterval(resendTimer);
    resendTimer = setInterval(() => {
      remaining -= 1;
      if (countdownEl) countdownEl.textContent = String(Math.max(remaining, 0));
      if (remaining <= 0) {
        clearInterval(resendTimer);
        resendBerjalan = false;
        // While a guarded request is pending the guard owns the button; it is released with the form.
        if (kirimUlangButton && guard.keadaan() === "idle") kirimUlangButton.disabled = false;
      }
    }, 1000);
  }

  function showCodeStep(): void {
    const dataStep = form?.querySelector<HTMLElement>('[data-step="data"]');
    const codeStep = form?.querySelector<HTMLElement>('[data-step="code"]');
    if (dataStep) dataStep.hidden = true;
    if (codeStep) {
      codeStep.hidden = false;
      codeInput?.focus();
    }
    startResendCountdown();
  }

  async function sendCode(): Promise<void> {
    hideSubmitError();
    clearFieldErrors();

    const name = nameInput?.value.trim() ?? "";
    const phone = phoneInput?.value.trim() ?? "";
    const email = emailInput?.value.trim() ?? "";

    let hasError = false;
    if (!name) {
      const t = form?.querySelector<HTMLElement>('[data-error-for="name"]');
      if (t) t.textContent = "Nama wajib diisi.";
      hasError = true;
    }
    if (!phone) {
      const t = form?.querySelector<HTMLElement>('[data-error-for="phone"]');
      if (t) t.textContent = "Nomor telepon wajib diisi.";
      hasError = true;
    }
    if (!email) {
      const t = form?.querySelector<HTMLElement>('[data-error-for="email"]');
      if (t) t.textContent = "E-mail wajib diisi.";
      hasError = true;
    }
    if (hasError) return;

    try {
      await mintaKode({ email, purpose: "register", name, phone });
      showStatus("Kode telah dikirim ke e-mail Anda.");
      showCodeStep();
    } catch (error) {
      showSubmitError(error, "mendaftar akun baru");
    }
  }

  kirimKodeButton?.addEventListener("click", () => void guard.jalankan(sendCode));
  kirimUlangButton?.addEventListener("click", () => void guard.jalankan(sendCode));

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Enter in the first step: the browser sends the form although its submit button is still hidden (issue #754).
    if (form.querySelector<HTMLElement>('[data-step="code"]')?.hidden) {
      kirimKodeButton?.click();
      return;
    }

    hideSubmitError();
    clearFieldErrors();

    const email = emailInput?.value.trim() ?? "";
    const code = codeInput?.value.trim() ?? "";

    if (!code) {
      const target = form.querySelector<HTMLElement>('[data-error-for="code"]');
      if (target) target.textContent = "Kode wajib diisi.";
      return;
    }

    await guard.jalankan(
      async () => {
        const body = { email, code, purpose: "register" as const };
        try {
          const result = await verifikasiKode(body, kunciVerifikasi.untuk(JSON.stringify(body)));
          kunciVerifikasi.sesudahBerhasil();
          // ADR-0048 section 7: the OLD session is logged out on the server, and an
          // enrolled browser stops receiving for it, BEFORE the new session is stored.
          await bersihkanSebelumSesiBaru();
          simpanSesi({ token: result.token, expiresAt: result.expiresAt, account: result.account });
          window.location.href = ROUTES.account;
          // The redirect follows: the form stays disabled until the page unloads.
          return true;
        } catch (error) {
          kunciVerifikasi.sesudahGalat(error);
          showSubmitError(error, "mendaftar akun baru");
          return false;
        }
      },
      { kunciBila: (berhasil) => berhasil }
    );
  });
}
