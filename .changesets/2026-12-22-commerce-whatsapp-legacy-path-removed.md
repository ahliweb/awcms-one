---
bump: minor
type: structure
impact: public
---

# Commerce sends WhatsApp through one queue: its own outbox, providers and delivery mode are removed

Commerce carried a second WhatsApp outbox beside the `whatsapp_delivery` module's queue, with its own provider adapters, dispatcher, purge job and a per-tenant mode that chose between the two. Upstream `awcms` ADR-0133 section 6 put an end date on it, and ADR-0054 and ADR-0061 each moved that date. On 22 December 2026 the owner chose removal in v0.24.0 (issue #394, [ADR-0065](../docs/adr/0065-the-commerce-whatsapp-legacy-path-is-removed-in-v0-24-0-and-its-tables-are-dropped-only-when-empty.md)). Every commerce WhatsApp message (a sign-in code, a document, a campaign) now enters the one queue.

**Breaking for a deployment that used the legacy path.** The steps, in order, are in [the deployment guide](../docs/deployment.md#upgrading-to-v0240-the-commerce-whatsapp-legacy-path-is-removed-issue-394-adr-0065). In short:

- **Before the upgrade, on v0.23.x:** move every tenant to the upstream queue, then keep `commerce:whatsapp:purge` scheduled until `awcms_commerce_whatsapp_messages` and `awcms_commerce_whatsapp_delivery_attempts` hold no row, which can take up to 90 days after the last legacy message. Take the record per tenant with `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`; the command does not exist after the upgrade. Leave the `COMMERCE_WHATSAPP_*` variables set until the upgrade, because on v0.23.x the storefront build reads them.
- **The upgrade:** migration `sql/1072` drops the two tables and the two mode columns of `awcms_commerce_store_settings` only when both tables are empty for every tenant. Otherwise it stops, reports the row counts and changes nothing. It deletes no row in either case. Before the drop it turns WhatsApp sign-in on for every tenant that was in `upstream` mode. `bun run commerce:deploy:preflight` fails when `COMMERCE_WHATSAPP_ENABLED` is `true` and commerce could not send afterwards: `WHATSAPP_ENABLED` is not `true`, the provider is Meta, or in production it is `log`.
- **After the upgrade:** delete the ten variables that nothing reads any more from the CMS and jobs environment (`COMMERCE_WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_WHATSAPP_SEND_TIMEOUT_MS`, `COMMERCE_WHATSAPP_SEND_MAX_RETRIES`, `COMMERCE_FONNTE_TOKEN`, `COMMERCE_FONNTE_API_BASE_URL`, `COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, `COMMERCE_META_WA_OTP_TEMPLATE`, `COMMERCE_META_WA_API_BASE_URL`), and install the new `apps/cms/ops/awcms-jobs.crontab`. An old crontab keeps calling `commerce:whatsapp:dispatch` and `commerce:whatsapp:purge`, which no longer exist.

What else changes:

- **Removed:** the commands `commerce:whatsapp:dispatch`, `commerce:whatsapp:purge` and `commerce:whatsapp:cutover`, the admin screen `/admin/commerce-whatsapp` (the queue is read at `/admin/whatsapp`), commerce's own Fonnte, Meta and log provider adapters, the two tables and the two mode columns.
- **Three API operations answer for one more minor release** and are deleted in v0.25.0 (issue #676). `GET /api/v1/commerce/whatsapp/messages` answers `308` to `/api/v1/whatsapp/diagnostics`, which asks for the permission `whatsapp_delivery.messages.read`. `GET` and `POST /api/v1/commerce/whatsapp/mode` answer `410 WHATSAPP_MODE_REMOVED`. The three permission keys that guard them go in v0.25.0 too.
- **WhatsApp sign-in is now a switch per tenant, off by default:** "Sign in with a WhatsApp code" under Features in the commerce settings (`whatsappSignIn`). An account's phone number is never verified, so an upgrade does not open this sign-in for a tenant that only uses `whatsapp_delivery` for another module. `whatsappOtpEnabled` in the public store settings follows the switch and the channel, so a storefront is rebuilt after the upgrade when that value changes.
- **Whether WhatsApp is available is decided per tenant by the one channel:** `WHATSAPP_ENABLED` is `true`, `WHATSAPP_RECIPIENT_HASH_KEYS` parses, the `whatsapp_delivery` module is enabled for the tenant, and its sender can carry commerce's templates. A tenant with a default number of its own sends only through that number, which needs `CHANNEL_ACCOUNTS_ENABLED=true`; every other tenant sends through `WHATSAPP_PROVIDER` (`log` outside production only, Meta not yet). Document delivery by WhatsApp follows it too.
- **Not covered, and staying on v0.23.x:** a deployment that sends commerce WhatsApp through the Meta Cloud API, until issue #675 is done, and a derived product that has not yet moved its tenants and emptied the two tables.
- **Rolling back** to v0.23.x after the migration means restoring the pre-migration backup, which loses every write made after it.
