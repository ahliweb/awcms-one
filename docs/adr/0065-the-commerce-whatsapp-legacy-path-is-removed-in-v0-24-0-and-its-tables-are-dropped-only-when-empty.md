🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0065-the-commerce-whatsapp-legacy-path-is-removed-in-v0-24-0-and-its-tables-are-dropped-only-when-empty.id.md)

# ADR-0065 — The commerce WhatsApp legacy path is removed in v0.24.0, and its two tables are dropped by a migration that refuses unless they are empty

- **Status:** Accepted
- **Date:** 22 December 2026
- **Decision maker:** ahliweb. The owner made four choices through the standard choice dialog on 22 December 2026, all recorded on issue #394: the removal is built now for v0.24.0 (D1), the two tables and the mode columns are dropped in v0.24.0 (D6), a deployment that never used the path may show that instead of `mode: upstream` (D8), and the Meta gap is recorded, not closed (D9). D2 to D5, D7 and D10 are the design that follows from those choices, and so is step 3 of D6.
- **Related:** issue [#394](https://github.com/ahliweb/awcms-one/issues/394) (the removal, phase 4); [ADR-0047](0047-commerce-whatsapp-moves-to-the-upstream-queue-through-a-per-tenant-mode-router.md) (the mode router and the guarded cutover this ADR ends, and the known gaps it keeps); [ADR-0054](0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) (D2 the five end conditions, D4 the evidence, D5 what a derived product does); [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) (the dates: v0.24.0 and v0.25.0); upstream ADR-0133 section 6 under `apps/cms/docs/adr/`; [ADR-0024](0024-awcms-one-is-template-only-derived-apps-own-their-backend.md) (derived products own their tenants and runtime); [ADR-0017](0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md) D5 (the commerce-owned outbox this removes for WhatsApp); issue [#675](https://github.com/ahliweb/awcms-one/issues/675) (the Meta provider template identity); issue [#676](https://github.com/ahliweb/awcms-one/issues/676) (the alias routes deleted in v0.25.0)

## Context

Upstream `awcms` ADR-0133 section 6 says that once its five end conditions hold, commerce's WhatsApp compatibility adapter and legacy path "are deleted, not left dormant". [ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) D1 puts the removal release no later than v0.24.0, and the aliases and the table drop no later than v0.25.0.

Issue #394 was raised with "do not start until every condition holds". That sentence could not be met: conditions 4 and 5 and half of condition 1 are the removal's own output, and conditions 2 and 3 are facts about tenants that derived products own ([ADR-0061](0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) D4). The work stayed unstarted through two backstop dates. On 22 December 2026 the owner decided to build the removal now and to hold the release, not the work, for the evidence.

Six facts from the tree on that date shape the design. Each was read from the code, not from a report.

1. **The flip cannot run where WhatsApp was never used.** A flip into `upstream` is refused unless the upstream channel is configured: the flag is on, the `whatsapp_delivery` module is enabled for the tenant, the recipient hash keys parse and a provider is set. `--force` overrides only the drain blocker of a rollback to `legacy`. A deployment that never sent a commerce WhatsApp message and has no upstream channel cannot produce `mode: upstream`.
2. **The purge job cannot be hurried, and it skips inactive tenants.** `commerce:whatsapp:purge` takes no retention option. It deletes delivery attempts older than 30 days and terminal messages (`sent`, `failed`) whose last update is older than 90 days and that have no attempt left, and it visits only tenants whose status is `active`. After a tenant's last legacy message the tables hold its rows for up to 90 days, and the job never purges the rows of a tenant that is no longer active.
3. **The evidence command is deleted with the path.** `commerce:whatsapp:cutover --status` is the record ADR-0054 D4 asks for. It exists from v0.17.0 and is gone in v0.24.0, so the evidence must be taken on a v0.23.x release, before the upgrade.
4. **The storefront flag ignores the mode.** `whatsappOtpEnabled` in the public store settings, which the sign-in and registration pages read at build time, is computed from the legacy provider's environment only. A tenant in `upstream` mode whose deployment unset the legacy variables loses the WhatsApp option at its next storefront build, although the server would send.
5. **Only the legacy path names a Meta template.** With `WHATSAPP_PROVIDER=meta` every commerce message on the upstream path fails terminally, because the four `commerce.*` templates carry no provider template identity (an ADR-0047 known gap; the cutover warns `META_PROVIDER_TEMPLATE_MISSING`). The legacy sender takes the name of the customer OTP template from `COMMERCE_META_WA_OTP_TEMPLATE`. Its tests run against a local fake server, and this repository records no send through Meta itself. [Meta's documentation](https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates/copy-code-button-authentication-templates), read on 22 December 2026, puts the code of an authentication template with a copy-code button in the request twice, in the body and in the button. The legacy sender and upstream's adapter both send the body only. Upstream v11.0.0 does not change this.
6. **One of the four callers does not exist.** Condition 1 lists customer OTP, order paid, campaigns and document delivery. The `commerce.order_paid` template is registered and nothing sends it. Three senders exist.

## Decision

**D1 — The removal is built now and ships in v0.24.0; the release waits for the evidence, the work does not** (owner decision). The instruction in issue #394 to wait for every condition is replaced by this order:

1. The removal pull request is opened as a draft and carries the evidence of conditions 1, 4 and 5, which are its own output.
2. It is merged when it also carries the evidence of conditions 2 and 3 in a form D8 accepts. A known derived product that has not attested by then is named in the pull request as **not covered**, as ADR-0054 D4 already provides.
3. v0.24.0 is tagged after that merge, never before.

Until then only patch releases are cut. A minor release without the removal would be v0.24.0 and would miss the backstop, and ADR-0054 D6 answers a miss with a third postponement ADR before the tag. A change that needs a `minor` bump may be merged and waits for v0.24.0.

**D2 — What is deleted, and what stays.** Deleted in one change:

- the legacy outbox: its writer, dispatcher, purge and message directory, and the three legacy senders (Fonnte, Meta Cloud and `log`) with their port, resolver and configuration;
- the two scheduled jobs `commerce:whatsapp:dispatch` and `commerce:whatsapp:purge`, with their lines in the generated job files;
- the admin screen `/admin/commerce-whatsapp` and its sidebar entry. Upstream's `/admin/whatsapp` is the screen of the one queue that remains; the admin path gets no alias, because condition 4 asks one for API paths only;
- the mode: the router, the mode reader, the guarded flip, the command `commerce:whatsapp:cutover`, and the two columns that held the mode (D6);
- the ten environment variables only the legacy path read: `COMMERCE_WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_WHATSAPP_SEND_TIMEOUT_MS`, `COMMERCE_WHATSAPP_SEND_MAX_RETRIES`, `COMMERCE_FONNTE_TOKEN`, `COMMERCE_FONNTE_API_BASE_URL`, `COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, `COMMERCE_META_WA_OTP_TEMPLATE` and `COMMERCE_META_WA_API_BASE_URL`;
- every registry row that named the legacy path: the data-lifecycle and subject-data descriptors of the two tables, the worker grants in the readiness matrix, the provider register entries for the legacy Meta and Fonnte senders, and the job-scoped secret entries.

Kept: the four `commerce.*` templates and their registration with `whatsapp_delivery`; the upstream enqueue and status code; the OTP channel adapter, now with one path; the column `phone_normalized` on `awcms_commerce_customer_otps`, which the migration that created the outbox also added. The applied migrations `sql/925`, `sql/965`, `sql/1013`, `sql/1027` and `sql/1028` are not edited.

**D3 — One queue and one way in.** Every commerce sender enqueues through the upstream port by one commerce function, and no commerce file names a WhatsApp table or provider of its own. `apps/cms/tests/commerce-whatsapp-upstream-boundary.test.ts` keeps holding the three senders (customer OTP, campaigns, document delivery) to that function, and its allowlist of legacy files is empty, which is the half of condition 1 that only the removal can meet. The `commerce.order_paid` template stays registered; a sender written for it later calls the same function. Nothing is left as a pass-through: a router with one branch is the dormant adapter upstream's end condition forbids.

**D4 — Availability comes from the upstream channel, per tenant, and sign-in is the tenant's own choice.** "WhatsApp is available for this tenant" means that both of these hold:

- the channel is on: `WHATSAPP_ENABLED` is set, the recipient hash keys parse, and the `whatsapp_delivery` module is enabled for the tenant;
- the sender that the queue will choose can carry commerce's messages. A tenant whose tenant-wide sender policy names a default number of its own sends only through that number, which counts while the deployment allows such numbers (`CHANNEL_ACCOUNTS_ENABLED`). Every other tenant sends through the deployment's `WHATSAPP_PROVIDER`.

The deployment's provider counts when it is known and can send commerce's templates. `log` counts outside production only (`APP_ENV`, which both production images set), so a production storefront never offers a channel that only writes a log line. Meta does not count until issue #675 is done (D9). The rule reads the template declarations, so the Meta identities are declared last, once a sign-in code is known to arrive through Meta. A tenant's own number is not judged here. Whether it can send at this moment is the queue's answer for each message, and the storefront reads this answer at build time, where a momentary state would be frozen.

**WhatsApp sign-in also needs the tenant's own switch**, the commerce feature `waSignIn`, which is off by default. The removed path held the only switches that were commerce's own: `COMMERCE_WHATSAPP_ENABLED` and the mode. Without a replacement, a tenant that turned `whatsapp_delivery` on for another module would start to offer WhatsApp sign-in just by upgrading. The phone number of a customer account is typed at registration and never verified ([ADR-0016](0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md) D6), so this sign-in trusts whoever holds the number. An upgrade does not open it for a tenant that never chose it. The migration turns the switch on for every tenant whose mode was `upstream` (D6).

Three places use these answers:

- the OTP request, which still answers `409 CHANNEL_UNAVAILABLE` before it issues an OTP row, now also when the tenant's switch is off;
- `whatsappOtpEnabled` in the public store settings, which is the same answer as the OTP request and keeps its name and type. This fixes context fact 4. A storefront is rebuilt to pick up a changed value, as before;
- the document delivery request, which gives the same `409` before it records a delivery that no dispatcher would send. It has a switch of its own, `documentDelivery`, and does not ask for the sign-in one.

The flip checked the channel once, when a tenant moved, and only warned about Meta. With no flip left, the channel is checked where it matters, on each request.

**D5 — The three API operations answer for one more minor release, then go** (condition 4; ADR-0054 D4: "deleted in the next minor release, never the same one").

- `GET /api/v1/commerce/whatsapp/messages` answers `308` with `Location: /api/v1/whatsapp/diagnostics`, the upstream view of the one queue. The query string is not forwarded: the upstream view is not paged by a cursor and has its own filters. It is a redirect and not a second handler on the old path, because the upstream view covers every module's messages under its own permission (`whatsapp_delivery.messages.read`), and serving it under `commerce.whatsapp.read` would widen what that permission grants.
- `GET` and `POST /api/v1/commerce/whatsapp/mode` answer `410 Gone` with the error code `WHATSAPP_MODE_REMOVED`. Upstream has no mode to redirect to. A constant "mode: upstream" in the old response shape would have to invent the queue figures that shape requires.
- All three keep their existing guards, so the same callers that could reach them before get the new answer and nobody else does. They are marked `deprecated` in the OpenAPI document with the new responses declared.
- v0.25.0 deletes the three operations and the three permission keys that only they still enforce (`commerce.whatsapp.read`, `commerce.whatsapp_mode.read`, `commerce.whatsapp_mode.manage`). Issue #676 tracks it.

**D6 — One migration drops the two tables and the mode columns, and it refuses unless both tables are empty** (owner decision: in v0.24.0, not v0.25.0). The migration is `sql/1072`. In order:

1. **The guard.** It counts every row of `awcms_commerce_whatsapp_messages` and `awcms_commerce_whatsapp_delivery_attempts`, for every tenant. If either holds a row it raises and undoes everything. The whole file is one statement, so this also holds where no transaction surrounds it, for example with `psql -f`. The message gives the row counts by status and names this ADR. It never prints a phone number or a message body.
2. **The count must see every tenant, whatever role runs it.** Both tables are under `FORCE ROW LEVEL SECURITY`. The migration lifts `FORCE` on the two tables inside its own transaction, the pattern `sql/103` and `sql/244` use for cross-tenant work, so the owner role reads all rows. A role that neither owns the tables nor bypasses row-level security fails on that statement, and nothing is dropped. A silent count of zero under a tenant policy is the failure this step exists to prevent.
3. **The tenant's choice is carried over.** For every tenant whose `whatsapp_mode` is `upstream`, the migration turns the feature `waSignIn` on in that tenant's commerce settings and keeps every other setting. This is the last moment the old choice can be read. A tenant still in `legacy` mode gets the default, off; an administrator can turn it on in the commerce settings.
4. **The drop.** The attempts table, then the messages table (indexes, policies and grants go with them), then `whatsapp_mode` and `whatsapp_mode_changed_at` from `awcms_commerce_store_settings`. Every statement is idempotent, as upstream's `sql/099` is, so a second run is a no-op.

The guard is stricter than conditions 2 and 3 taken literally. Condition 3 is met when the retention window has passed, whether or not the job has run; the guard also refuses rows that are merely past retention. That is deliberate. A deployment that holds rows knows something this migration does not, and it is stopped instead of quietly cleaned up. The migration deletes no row under any input.

**This is a restore-class decision** (condition 5). There is no `down` migration. The pre-migration backup that the deploy script takes is the restore path, and the tables it would bring back are empty by the guard. What a return to v0.23.x needs is the old schema: v0.23.x code reads the mode column and the two tables, so after this migration an application rollback means restoring that backup, which loses every write made after it. The deploy script already refuses to roll the application back on its own once a migration has been applied in the same attempt.

**D7 — Two mechanical stops stand in front of an upgrade.** ADR-0061 D5 added no gate on a version number, and this ADR adds none. These two check the deployment's own facts, which is what conditions 2 and 3 are about:

- **The migration guard of D6**, on the database: an upgrade cannot drop a table that still holds a legacy row.
- **The deploy preflight**, on the environment, before the backup and the migration: `commerce:deploy:preflight` fails when `COMMERCE_WHATSAPP_ENABLED` is `true` and commerce could not send afterwards, because that deployment expects WhatsApp: `WHATSAPP_ENABLED` is not on, the deployment's provider cannot send commerce's templates (Meta, D9), or in production it is `log`, which sends nothing. When a removed variable is set and nothing would break, the check passes and names the variables to delete, by name only. Its old check of the legacy provider is replaced by the same check of the upstream channel. There, `log` in production fails only while tenant-owned numbers are off (`CHANNEL_ACCOUNTS_ENABLED`): with them on, `log` is the setting of a deployment that sends nothing itself.

Neither stop sees a deployment whose legacy path was on but idle long enough for the purge to empty the tables, with the flag then removed by hand. That case is what the attestation of D8 is for.

**D8 — What a derived product hands back, and in which forms** (the form in (b) is the owner's decision). The work is the product's own, in its own repository and issue (ADR-0024). The evidence is taken on v0.23.x.

- **(a) It used the legacy path.** It flips each tenant as ADR-0054 D5 describes, then lets the scheduled purge run until both tables are empty. The attestation is the owner, the date and, for each tenant, the `--status` record with `mode: upstream` and `queues.legacy.nonTerminal: 0`, plus the purge runs that emptied the tables. Rows the job cannot reach (a tenant that is no longer active, a row stuck non-terminal) are that product's own decision about its own data; this template's migration does not make it for them.
- **(b) It never used the legacy path.** The flip cannot run there (context fact 1). The attestation is the owner, the date and, for each tenant, the `--status` record with `channel.legacyEnabled: false` and no row in the legacy queue (`queues.legacy.countsByStatus` empty). This reads condition 2 by its purpose, that no tenant still depends on the legacy queue. Upstream's text is not edited; if upstream reads its own condition differently, this paragraph is revisited.
- **(c) It does not adopt v0.24.0 yet.** It is named in the pull request as not covered. It flips before it adopts the release, or it stays on the last release that carries the path (ADR-0054 D5).
- **The reference deployment** gives its own `--status`, from this repository's operator.

A product on a release older than v0.17.0 has no `--status` command. It can state the same two facts of (b) from its environment (variable names only) and a row count of the two tables. Whether any attestation is sufficient is decided by the owner when the pull request is merged; an agent does not record one that the owner did not accept.

**D9 — Meta is a recorded gap, not a blocker of the removal** (owner decision). A deployment that sends commerce WhatsApp through the Meta Cloud API is not covered by this removal: it stays on v0.23.x until issue #675 is done. An identity for the `commerce.*` templates is not enough there: upstream sends a `security` message only under a template of Meta's authentication category, and its adapter does not send the button component of such a template (context fact 5). A deployment that uses Meta only for another module can upgrade. There, commerce WhatsApp is visibly off (D4): the storefront offers no WhatsApp sign-in and a request answers `409`, where a queued message would only fail. The rule does not see a tenant whose own default number is a Meta number. The queue refuses most commerce messages of such a tenant, as the staging runbook in [`docs/deployment.md`](../deployment.md) describes, until the same issue is done. The other known gaps of ADR-0047 are unchanged and are not closed here: marketing consent is not bridged to the upstream consent store, so a campaign skips a recipient without a granted upstream consent; variables are single-line and capped at 1,000 characters; the rate limits are the upstream queue's.

**D10 — The release.** The removal's changeset is `bump: minor`. It breaks public contracts (three commands, three API answers, ten variables, two tables), which the changeset rule would call `major`; under `0.x` a break ships in a minor release, as the removal of the BPS datasets did in v0.22.0, and ADR-0061 D1 names this release v0.24.0. Going to `1.0.0` is a decision nobody has made. The v0.24.0 changelog entry:

- announces the alias period of D5 and its end in v0.25.0;
- gives the steps in order: before the upgrade, on v0.23.x, empty the two tables and take the evidence; after the migration, remove the ten variables from the CMS and jobs environment and install the new crontab, which no longer lists the two jobs;
- says which deployments are not covered (D8 (c), D9) and that they stay on v0.23.x;
- says that WhatsApp sign-in is now a switch in the commerce settings: on for a tenant that was in `upstream` mode, off for every other tenant;
- says that a storefront is rebuilt after the upgrade when `whatsappOtpEnabled` changes.

Until a deployment upgrades, a tenant in `upstream` mode keeps its legacy variables set, or its next storefront build hides the WhatsApp option (context fact 4). Issue #394 carries that note for operators on v0.23.x.

## Implementation record: issue #394

Where the work made a choice the decisions left open, found something, or stops short, it is recorded here.

**Choices the decisions left open**

- **The send function keeps its name.** `enqueueUpstreamWhatsappMessage` (`whatsapp-upstream-enqueue.ts`) is the one function of D3. Only the router above it is gone.
- **The sign-in switch is an ordinary commerce feature.** `waSignIn` is saved from the Features section of the commerce settings, under the permission and the audit event that section already has. Its name must not contain `whatsapp`: the shared settings route refuses a key that reads like personal data or a secret, and because the section sends every switch at once, no switch could be saved. The value the migration writes (D6) leaves no audit event; the migration itself is the record.
- **The preflight asks `whatsapp_delivery`'s own functions** whether the hash keys parse and the provider is configured. It sends nothing.

**What the work found**

- **Meta cannot carry one commerce message, and a tenant can have a number of its own.** The first form of D4 asked only whether the channel was configured. It would have offered a sign-in code on Meta that never arrives. Judging every tenant by the deployment's provider would have switched off tenants whose own numbers work today. The sender condition of D4 answers both.
- **The upgrade itself would have opened WhatsApp sign-in** for a tenant that runs `whatsapp_delivery` for another module. That finding led to the switch and to step 3 of D6.
- **A gate library read the migrations in text order.** `deriveTableRlsStates` put `1072_` before `925_`, so a table that a four-digit migration drops looked as if an earlier file had created it again. It now uses the migration runner's order. Upstream still has the text order; the fix is a candidate to propose there.
- **The first availability rule could promise what the queue refuses.** With `CHANNEL_ACCOUNTS_ENABLED` off, the queue refuses the number of a tenant that has one and picks no other sender, while D4 still answered yes. An independent review found it. D4 now asks for that variable too.
- **The production check read a variable that the images do not set.** Commerce's guards against its `log` adapters read `NODE_ENV`; the images set `APP_ENV`. One function now answers for both guards (`domain/deployment-environment.ts`).
- **A WhatsApp code can no longer be read from a development log.** Commerce's removed `log` adapter printed the code. Upstream's prints the masked number and the template name only. The e-mail channel's `log` adapter still prints its code in development.

**What this does not close**

- The three operations of D5 and the three permission keys that guard them stay until v0.25.0 (issue #676).
- Commerce WhatsApp on Meta, for the deployment's provider and for a tenant's own Meta number (issue #675).
- The phone number of a customer account is still not verified (ADR-0016 D6). The switch decides who offers the sign-in; it does not prove who holds the number.
- A document that was sent through the removed outbox shows no delivery status in its history, because its queue row was purged before the upgrade.
- The attestations of D8 are given by the owner, not by this work.

**Requirement identities**

- `CAP-394-01`: commerce sends WhatsApp through one queue.
- `REQ-394-01`: one function sends, and commerce has no WhatsApp table or provider of its own (`TST-394-01`: `commerce-whatsapp-upstream-boundary.test.ts`).
- `REQ-394-02`: one availability answer per tenant, with the sender condition of D4 (`TST-394-02`: `commerce-whatsapp-channel-availability.test.ts`, `commerce-whatsapp-removed-routes.integration.test.ts`).
- `REQ-394-03`: the migration refuses while any tenant has a legacy row, drops both tables when they are empty, and can run twice (`TST-394-03`: `commerce-whatsapp-legacy-drop.integration.test.ts`).
- `REQ-394-04`: the three old operations answer `308` or `410` behind their guards (`TST-394-04`: `commerce-whatsapp-removed-routes.integration.test.ts`).
- `REQ-394-05`: the preflight stops a deployment whose removed flag is still on and that could not send after the upgrade (`TST-394-05`: `commerce-deploy-preflight.test.ts`).
- `REQ-394-06`: an upgrade does not turn WhatsApp sign-in on for a tenant that did not choose it, and keeps it for one that did (`TST-394-06`: `commerce-feature-toggles.test.ts`, `commerce-whatsapp-legacy-drop.integration.test.ts`).

## Consequences

- The second WhatsApp outbox leaves the tree: one queue, one dispatcher, one retention job, one admin screen, one set of provider credentials. The boundary test's allowlist is empty.
- The upgrade deletes no legacy row: the migration drops the two tables only when they hold nothing.
- WhatsApp sign-in becomes a choice each tenant makes in its commerce settings. A tenant that was in `upstream` mode keeps it. Every other tenant has it off after the upgrade, also when it runs `whatsapp_delivery` for another module.
- Document delivery follows the channel. A tenant with the `documentDelivery` feature on and a working WhatsApp channel can send documents by WhatsApp after the upgrade, also when commerce WhatsApp was never configured there.
- A WhatsApp campaign still does not ask whether the channel is available. On a provider that cannot carry it, its messages are queued and fail, and `/admin/whatsapp` shows them.
- An upgrade is not instant for a deployment that used the path. After its last legacy message it waits up to 90 days for the purge, unless its owner decides otherwise for its own data. This is condition 3 working as written, now enforced by a migration instead of remembered.
- Between the migration and the start of the new containers, v0.23.x code runs against the new schema: a WhatsApp enqueue, a store-settings reset and the two legacy jobs fail for that window. The deploy script runs the two steps back to back, which keeps the window short; an operator upgrades in a quiet hour.
- The host crontab is installed by hand. An old crontab keeps calling two commands that no longer exist; they fail loudly until the new file is installed.
- Rolling the application back to v0.23.x after the migration needs the pre-migration backup. There is no supported path that keeps the writes made since.
- Minor releases wait for the attestations. Until the removal merges, only patch releases are cut; a change that needs a minor bump can merge and waits.
- A Meta deployment has no upgrade path until issue #675 is done.
- The evidence command is gone after the upgrade. A deployment that upgrades without taking the record cannot take it later; the migration guard still proves the tables were empty.
- ADR-0047, ADR-0054, ADR-0061 and ADR-0017 gain a note that points here. Their text is kept as decided. The upstream `awcms` ADR-0133 is not edited.

## Alternatives rejected

- **A third postponement** (ADR-0054 D6). The owner chose removal. A third date would also have had to answer whether the template keeps carrying the path at all.
- **Keep the empty tables and the mode column until v0.25.0.** It keeps an application rollback possible for one more release, but the lifecycle descriptors and the purge job must then stay too, and condition 1 is met only in v0.25.0. The owner chose one release.
- **Let the migration purge.** Deleting rows past retention inside the migration would spare an operator one job run, and it would also delete without the audit record the job writes and decide for a deployment what its leftover rows mean.
- **Refuse only non-terminal rows.** It meets condition 2 and drops terminal rows still inside their retention window, which condition 3 forbids.
- **No switch for sign-in, only the channel's answer.** It is less code. It also lets an upgrade open a sign-in path that trusts an unverified phone number, and leaves a tenant no way to withhold it except turning the channel off for every module.
- **Keep `COMMERCE_WHATSAPP_ENABLED` as that switch.** One environment serves many tenants, and the variable would keep the legacy flag alive under a new meaning.
- **Serve the upstream handler on the old path.** A true alias would show every module's WhatsApp messages to a holder of a commerce-only permission.
- **A gate on the version number.** Rejected twice already (ADR-0054 D7, ADR-0061 D5), for the same reason: it encodes the date a second time. The two stops of D7 test facts, not a number.
