---
bump: patch
type: fix
impact: public
---

# The test payment provider is refused in production

`COMMERCE_PAYMENT_GATEWAY=log` is a test provider: it contacts nobody and reports every payment as paid after one minute. The guide says that it is refused in production, but the check read `NODE_ENV`, which the production images do not set. They set `APP_ENV=production`, and the check now reads that.

- A production deployment that still has `log` set loses the online payment option when it starts this release. Set `midtrans`, or leave the setting empty. `commerce:deploy:preflight` already reported `log` as a failure.
- If a production deployment ever ran with `log`, look at the orders whose payment session has the provider `log`. No money was received for them through this provider.
- For the same reason, `COMMERCE_WHATSAPP_PROVIDER=log` no longer counts as a working WhatsApp channel in production, and the storefront stops offering sign-in by WhatsApp there at its next build.
