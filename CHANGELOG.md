# Changelog

Every entry below is folded from `.changesets/` by `bun run release`, which also tags the release. The version is `MAJOR.MINOR.PATCH`, tagged `vX.Y.Z`; the next version is the largest `bump` declared among the changesets a release folds (see [`.changesets/README.md`](.changesets/README.md)) — never a level chosen at release time from a list of file names.

## [0.25.0] — 2026-12-25

### A scheduled store job goes on with the other tenants when one fails

A scheduled job of the store serves all tenants in one run. Eleven of the twelve stopped at the first tenant whose work failed, so the tenants after it got no expired orders, no messages, no payment check and no clean-up until that tenant worked again (issue #715).

- The run now goes on with the next tenant, prints which one failed and why, and ends with exit code 1. The next run takes up what was missed. This follows what upstream `awcms` did for the jobs of the core.
- `commerce:customer-push:dispatch` already went on, but since the update to AWCMS v11 it ended as a success when a tenant had failed. It now ends with exit code 1 too.
- The summary of each job has a new number, `failedTenants`.
- **For an operator:** exit code 1 no longer means that the whole run stopped. `docs/deployment.md`, "Scheduled jobs", says how to read it.
- The commands that an operator starts by hand still stop at the first error.

### The store menu is grouped by kind

The admin sidebar listed up to thirty store links in one block. They now stand in ten sections that can be folded: Overview, Catalog, Sales, Customers and programs, Booking sales, Promotion, Messages and reviews, Import and export, Storefront, Administration. Inventory, procurement, tax, booking and CRM keep their own blocks between them.

- **No link was added, removed or moved to another address**, and every permission and feature switch hides the same links as before. A section without a visible link is not drawn.
- **Links that looked alike have their own icon now**, for example the overview, product categories, product attributes, loyalty, affiliates, reviews and the promo popup.
- **A shop that saved its own arrangement** under Sidebar menu keeps its names, hidden links and positions, so it sees the sections but not the new order. "Reset to default" gives the new order and discards what was saved.

Part of issue #647, on top of the sections that AWCMS v11 brings to the sidebar.

### Staff see when a payment was refunded, charged back or canceled at the payment provider

A refund made in the payment provider's own dashboard was lost here. Midtrans reports it with the same order and the same status code as the payment itself, so the webhook took the report for a repeat of the payment notice and dropped it. The order stayed paid, and nobody was told ([issue #712](https://github.com/ahliweb/awcms-one/issues/712)).

- The report now puts a mark on the order. The mark shows the amount the provider returned so far next to the amount recorded here. The dashboard counts the orders that wait for a review, and the order list can show only those.
- The mark moves nothing. The order, its payments, stock, points, commissions and downloads stay as they are until a person decides. Closing the mark takes a reason and can be done once.
- A refund that was ordered here opens no mark, and the same refund reported again opens no second one.
- A chargeback puts a mark on the order as well, and so does a payment that the provider cancels or denies after it was recorded as paid here. Before, the first was read as an open payment, and the second stood only in the audit log. An attempt that was denied before another one paid opens no mark.
- A payment is no longer taken for a repeat when an earlier notice about it, sent while it was still open, carried the status code of a payment. Midtrans's documentation shows that code for an open DANA or ShopeePay payment. It also writes the status of that payment in capitals, which are read now as well.
- A mark that came with a notice is a claim until the provider confirms it. `docs/cms.md` lists the steps, also for a report that the provider does not know.
- New for API clients: `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`, the filter `moneyBack=open` and the count `openMoneyBackNotices` on the order list, and `moneyBackNotices` on the order detail.
- **Do this once after the upgrade.** Earlier reports do not come back by themselves. Compare the provider's list of refunds, chargebacks and canceled payments with the orders, and press "Check status" on each order it names (in the order list, under "View gateway status").
- One migration, `sql/1078`. [ADR-0071](docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md) records the decision and its limits.

### A commerce admin screen says that no answer came, not that saving failed

When the answer to a request got lost, most commerce admin screens said that saving had failed, although the change could already be saved. Since issue #699 a second press is safe, so the advice to try again was right and the first sentence could be wrong (issue #706).

- A screen that sends a request with an `Idempotency-Key` now says that the server did not answer, that the change may already be saved, and that pressing again without changes carries it out only once. English and Indonesian.
- After Cancel on "Send it again as a new request?" it says that nothing was sent.
- This includes parking and resuming a sale at the counter.
- Refusals from the server keep their sentences. So do requests without a key, the checkout of the counter and the front desk, which already said that no answer came.
- `commerceFailureText` and `commerceMutateAndReload` in `commerce-send-client.ts` are the two entry points for a new screen; a source test fails on a sending handler that uses neither.

### Expense receipts and paid downloads need the private media bucket

Private files of `commerce` are now served from AWCMS v11's private bucket only ([ADR-0068](docs/adr/0068-private-files-of-commerce-live-in-the-private-bucket-and-are-refused-until-they-are-moved.md), [#268](https://github.com/ahliweb/awcms-one/issues/268)). Files stored so far are in the public bucket and are refused with `409` until they are moved.

- Before the upgrade, create the bucket and set `NEWS_MEDIA_R2_PRIVATE_BUCKET`, `NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID` and `NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY`. Without them private files can be neither uploaded nor opened.
- After it, run the new command `bun run commerce:private-media:relocate --commit`. It checks every copy, removes the public original and can be run again. Without `--commit` it only reports. A file that differs from its record stays public until you deal with it; "Private files" in the upgrade guide says how.
- The link to a receipt or a paid product always saves the file, and its answer is not cached. A receipt whose file is in the trash is now refused with `409` instead of `404`.
- The button on the expenses screen reads "Download receipt". For a file that is not available the screen says so instead of advising another try.

### Store admin screens show the shop's time, count the whole shop and fit a phone

Found by measuring all 32 store screens in a browser with real rows on 23 December 2026 (issue #647, step 4).

- **Times.** Orders, returns, reviews, campaigns, segments, the inbox, the counter and its receipt, WhatsApp, affiliates, the dashboard, export runs and webhook endpoints showed raw timestamps, or the time of the server or the browser. They show the shop's time now, in the language of the screen.
- **Dashboard.** Today begins at midnight in the shop. It used to begin at 07:00, because the database counts in UTC. "Revenue today" adds up the orders that were paid today and not canceled since, as the sales report does. It used to add up every order placed today, also unpaid and canceled ones. The numbers under "Needs attention" count the whole shop and no longer stop at 100 reviews, 50 threads or 100 commissions.
- **Expenses.** Today's date in the form is the shop's. Between midnight and 07:00 the form used to propose yesterday and refuse today.
- **Affiliates.** The figures count the whole shop. They used to count the rows of the visible page, so the filter "Paid" made the pending commissions read 0. The filter stands above the table, and amounts carry their currency.
- **Words, in Indonesian.** An order reads "Pesanan" instead of "Urutan" on the counter receipt, the front desk, documents and affiliates. The button that voids a commission reads "Batalkan" instead of "Dibatalkan". The column with the buttons reads "Tindakan" instead of "Terbuka" on segments, campaigns and the inbox. At the counter, the button that changes a keyboard shortcut reads "Ubah" instead of "Kembalian". The cash register column of the reports reads "Register" instead of "Daftarkan", the button that suspends an affiliate "Tangguhkan" instead of "Suspensi", and a date range ends with "Tanggal sampai" instead of "Ke".
- **Words on the core's screens, in Indonesian.** The store's translation of a few shared words also showed there. A stock change reads "Perubahan" instead of "Kembalian", a goods receipt "Penerimaan" instead of "Struk", and the lines of a purchase order or a tax rule "Baris" instead of "Baris file" or "Baris pesanan".
- **Words, in English.** The switches for whole features in the store settings stand under "Features" instead of "Fitur", and a voucher of a set amount is a "Fixed amount" instead of "Nominal".
- **Loyalty.** Points redeemed, expired or reversed read 0 instead of -0 while there are none.
- **Sales report.** The switch between "Per product" and "Per category" shows one table at a time, and keyboard focus on it is visible. It used to change only its own color, with both tables always on the page.
- **Small screens.** The product list no longer scrolls sideways at 360 pixels, nor a new quotation with a long product name, nor the flash sales with a long sale name, nor the catalog import at 320. In the forms for segments and campaigns every label stands above its field.
- **Report names.** On the sales reports screen, the freshness card of the customer retention report showed the technical key `commerce.customer_retention`, which made the page wider than a 1440-pixel window. It shows the report name now, and so does the table of CSV exports. The caption of that table says what it lists: the ten most recent exports of the reports on the screen, not only of the three sales reports.
- **Filter links** on expenses, documents, registers and stored value are larger and have enough contrast in the dark theme.

### A reload during a short network fault no longer hides the room a shopper holds

The reservation page remembers the room that this browser tab holds, so a reload shows the countdown and the payment button again. When the server could not be asked at that moment, the page forgot the room and showed the booking form. A second booking was then refused, because the shopper held the last room already, or it held a second room.

- The page now says that it could not check the room, keeps it, and offers "Coba lagi" and a link to the shopper's reservations. A blocked account gets the store's WhatsApp link instead of "Coba lagi".
- While booking is switched off, the page says that booking is not available. The tab still remembers the room.
- After a session that ended, the page asks for a sign-in and shows the room again afterwards.

### Sync `apps/cms` to AWCMS v11.0.0

The embedded `apps/cms` moves from upstream `c8beaf22` (AWCMS v10.12.0) to `bba905ea` (AWCMS v11.0.0), 530 upstream commits. **Read "Upgrading to the release that brings AWCMS v11.0.0" in [`docs/deployment.md`](docs/deployment.md) before you deploy:** the release needs new keys before it starts and new logins for scheduled jobs after the migration. Once the migration has run, the only way back is a backup.

- **Migrations.** The numbers of upstream and of this repository interleave now, and the name says who owns a file ([ADR-0066](docs/adr/0066-migration-numbers-of-both-lineages-interleave-and-a-local-migration-is-recognized-by-its-name.md)). Upstream adopted two migrations of this repository under new numbers. `tools/deploy/deploy-production.sh` renames their two ledger rows itself; by hand, run `bun run db:adopted-migrations:rename` before `db:migrate`.
- **Scheduled jobs.** Ten are new. Four more delete or anonymize old rows for good and ship commented out until you have read a dry run. `email:senders:verify` needs a login of its own. With `compose.production.yaml` a job no longer sees the secrets of other jobs or of the web application, and its log names what is hidden; the two social token jobs read theirs from a file on the host.
- **Media clean-up.** Upstream now deletes a trashed media file when nothing refers to it. `commerce` registers its own references (`sql/1076`), so a product image, a receipt, a proof of payment or the QRIS image in use stays.
- **Sessions and passwords.** A staff session ends after 12 hours without activity, or 60 minutes with MFA. A new password needs 12 characters, or 8 with MFA.
- **API.** Five changes under `/api/v1/` that a client may notice are listed in the upgrade guide.
- **Machine credentials.** A credential that may write (`awcms` ADR-0092) writes the catalog only: products, variants, attribute values, images and categories. Until now its permissions and its address range decided alone, so it could also write sales, vouchers and settings. Those routes answer `403` now.
- **Rate limit for staff.** The writes of each staff member are counted now. The limiter starts in `report` mode, which logs and refuses nothing. The contract declares the `429` that 136 staff writes of `commerce` can answer once you switch it to `enforce`.
- **Rate limit for shoppers.** An IPv6 client is counted by its `/64` network.
- **Contract repair.** `PUT /api/v1/commerce/stored-value/programs/{kind}` lists its responses again. The document had lost them in October 2026; the endpoint did not change.
- **Admin screens.** Error messages are readable in the dark theme, and a screen reader announces messages that it used to skip. Checkboxes stand beside their words, and main buttons look like main buttons. Delete on the lists of posts and pages works: the API had refused every request, because the screen sent no reason.
- **Edge cache.** When Varnish refuses the purge token, `edge-cache:purge` keeps its queue and exits 1. It used to drop the queue and exit 0.
- **Images.** The CMS runtime image has no shell any more.
- **Toolchain.** Astro 7.5.2, TypeScript 7.1.2, Playwright 1.66.1 and prettier 3.10.3. Bun stays at 1.4.5.

### `local-ci/security` audits every lockfile, also the one of the CMS production image

`apps/cms/Dockerfile.production` installs from `apps/cms/bun.lock`. `bun audit` never read that file here: inside the workspace it reads the root `bun.lock`, whatever directory it starts in. Three moderate advisories in `css-what` stood in it until the sync to AWCMS v11, and no required check showed them. The OSV scan of the same leg does read both files, but it blocks only high and critical advisories that have a fix.

- The leg now runs `bun audit --audit-level=low` once for each tracked `bun.lock`, with the same dated exceptions. A lockfile below the root is audited on a copy outside the workspace (`tools/ci/lib/lockfile-audit.ts`, issue #723).
- **A new advisory that only the lockfile of `apps/cms` contains now blocks every pull request.** [`docs/alur-kerja-pengembangan.md`](docs/alur-kerja-pengembangan.md) says what to do then.

### A large catalog import stays fast in every shop

An import of products from a CSV file could take many times longer than needed, and stop at the time limit of 120 seconds without a result. It happened in a shop that was empty or small before, and with products that had just been added in bulk (issue #727).

- The import now tells the database how many products there are, once it has added the new ones. The time per row no longer depends on what was in the shop before.
- Two imports that change the same products in a different order now run one after the other. One of them could end with an internal error. An import that waits too long for a product now applies nothing and asks to try again.
- A product that is deleted while the import is running stops the import, and the message names the row. Before, its attributes were saved to the deleted product.
- A file may contain only `sku` and attribute columns, as the import screen says. Such rows were refused with "Provide at least one field to update.".
- An order for a product that the file changes still waits until the import has finished, which can be too long with a large file. The import now finishes its new products first, so that an order no longer waits for those as well.
- **For an operator:** one migration, `sql/1083`. It needs no action. If the log shows `commerce.catalog_import.statistics_not_refreshed` or `commerce.catalog_import.statistics_skipped`, the import was applied, but it may have been slow. The second one appears when two large imports run at the same moment: start them one after the other.

### "Check status" says what the payment provider answered

The button "Check status" in the order list asked the payment provider and then only loaded the page again. Nobody could tell what the provider had said, or whether it had answered at all (issue #720).

- The screen now says it in one sentence, in English and Indonesian: the status the provider reports, that the provider does not know this payment, or that no answer came. The panel of that order opens again and holds the sentence. When the order has left a filtered list, the sentence stands above the list.
- `POST /api/v1/commerce/orders/{id}/payment-gateway/reconcile` answers one field more, `providerStatus`: the provider's own answer, or `null` when there was none. `status` no longer says `expired` for a payment that is still paid.
- A reply of Midtrans that names no transaction status counts as no answer. Until now it counted as "not paid yet", and once the time of the payment page was over, the order expired with it.
- **For an operator:** no setting and no migration. When you check the orders of a refund report, press the button again later on each order for which no answer came.

### A canceled payment is marked also when its cancellation came first after a denied attempt

Midtrans may report that a payment was canceled before it reports the payment itself. The order is then marked for a review as soon as the payment is recorded. This did not work when an earlier attempt on the same payment page had been denied: both notices look alike to the webhook, so the cancellation was dropped as a repeat, and the order stayed paid without a mark ([issue #712](https://github.com/ahliweb/awcms-one/issues/712)).

- The cancellation is now kept with its transaction number, and the payment is compared with it when it arrives. Until then nothing changes on the order.
- No setting, no migration, and nothing to do for an operator. [ADR-0071](docs/adr/0071-money-returned-at-the-payment-provider-marks-the-order-and-moves-nothing.md) (D8) describes the rule.

### Two orders at the same moment no longer end in an error, and a cancel gives its units back once

When two shoppers ordered the last unit at the same moment, the second one got an internal error instead of the message that the cart changed. Orders with the same products in a different order could stop each other, and so could a cancel or a return. When an order was canceled twice at the same moment, its units came back twice (issue #740).

- An order, online or at the till, now locks the stock and the quotas it takes from before it writes anything, and compares them once more. Whoever comes second is told that the cart changed. The rule is in [ADR-0072](docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md).
- An order is canceled once or expires once, and gives its stock, flash-sale quota and voucher use back once. A cancel after a return gives back only what was not returned; before, the returned units came back to the stock again.
- The same product on two lines of a cart, or alone and inside a bundle, is counted together. For a flash sale, the cart shows the smaller one of the quota that is left and the stock.
- The expiry job gives each order its own transaction, so a shopper no longer waits for the whole run. One order that ends with an error no longer stops the others: the job logs it, goes on, and ends as failed. It now also ends as failed when the inventory ledger refuses to take units back. Orders that cannot expire no longer use up a run: the job goes on behind them.
- The payment reconciliation no longer counts an order as expired that stayed open because it holds money.
- Saving a product no longer writes back the stock that was shown when the page was opened. The form sends the number only when somebody changed it.
- **API:** `voucherCode` of an order is `null` when the voucher did not apply, and the cart and the order show the code in upper case. Changing a product or a variant without `stock` keeps the count that the database has at that moment.
- No migration and no new setting.

### An image or a product that the store does not have is refused with a clear answer

A popup, a testimonial, a size chart, a variant and the store settings (logo, favicon, QRIS image) were saved with an image that the store could not show, for example one that was never verified. For the first four, an image number that does not exist was answered with an internal error (issue #722).

- Such an image is now refused before anything is saved. The API answers `400` and names the field, and the screens for the popup, the testimonials and the store settings say what to check. An image that is already saved is not checked again, so a text can still be edited after its image was deleted.
- Linking a protected file answers `404` when the store does not have the product, for example because it was deleted.
- A shopper's payment report that names a proof image is refused with `400`, because a proof image cannot be uploaded yet. Before, any number was stored and counted as a use of that picture, and a text that is not a number was answered with an internal error. The storefront never sends one. Numbers stored earlier stay as they are.
- The database now checks by itself that 49 references between the store's tables stay inside one tenant.
- **For an operator:** four migrations, `sql/1079` to `sql/1082`. The third one stops when an old row names another tenant's record. Look for such rows before the upgrade: [`docs/deployment.md`](docs/deployment.md) has one query for all 49 references and says what to do with a hit.

### What a payment provider answered can be read field by field in the database

The store keeps each notice and each status answer of a payment provider for a person who looks into a payment. The two columns held it as one JSON string, so a query such as `payload->>'transaction_status'` found nothing (issue #721).

- `payload` of `awcms_commerce_payment_events` and `raw_status` of `awcms_commerce_payment_gateway_sessions` now hold the JSON object itself.
- A notice with a character that PostgreSQL's `jsonb` refuses is still accepted. The character is stored as U+FFFD.
- **For an operator:** no migration, and old rows stay as they are. `(payload #>> '{}')::jsonb->>'transaction_status'` reads both forms. See [`docs/skema-basis-data.md`](docs/skema-basis-data.md).

### Calls to Midtrans, RajaOngkir, Fonnte and Meta refuse a redirect and end at their time limit

The store now sends these calls through the core's guard for outgoing requests (issue #719).

- The time limit covers the whole answer, and the connection is closed when it is reached. Until now the limit ended with the first part of the answer, so an answer that stopped halfway could hold a payment, a courier quote or a scheduled job open.
- A redirect is refused. Until now it was followed, and some kinds of redirect sent the customer's data on to the new address.
- A call that is refused or cut off counts like any other failed call. The outcome of a payment or a refund is then unknown, as before.
- An answer from Midtrans or RajaOngkir that is not JSON, for example an error page, counts as a failed call too. After five failed calls in a row the store pauses its calls to that service for 30 seconds.
- **For an operator:** before the upgrade, check that the addresses of these services are public and use `https`. A `COMMERCE_…_BASE_URL` setting that points at a service on your own network stops working in production. If your server sends its requests through a proxy, the proxy now sees an IP address instead of the name of the service, so a proxy that only lets named hosts through refuses the calls. See [`docs/deployment.md`](docs/deployment.md).

### The security leg fails when the code scanner runs out of time

On a busy CI server `local-ci/security` could pass although OpenGrep had not finished: the engine drops a rule after five seconds on a file, only warns about it and exits 0. In a trial run on 24 December 2026 it dropped a rule 71 times, in 53 files, and did not read ten files at all. The leg passed (issue #748).

- Each rule now has a minute per file, times `LOCAL_CI_TIMEOUT_SCALE`. No file is given up, and none is left out for its size.
- The leg, and the command that writes the adoption baseline, refuse a scan with work that ran out of time, or with a warning of a kind that is not known, and name the first three cases.
- The result line of the leg says how many files the engine cannot read in full. That was so before and is not gated.
- **For a repository made from this template:** on a slow or busy machine the leg can now fail where it passed before. Repeat it when the machine is calmer, or raise `LOCAL_CI_TIMEOUT_SCALE`.

### The scheduled jobs reach only the columns they need on four tables of the core

Four migrations of the store had given the database role of the scheduled jobs a right on a whole table where the job needs some of its columns. The core and the store's own tables already go by column (issue #725).

- `sql/1084` narrows the rights of `awcms_worker`: the time zone of a tenant without its feature flags, the settings of the modules without the name of the last editor, the reversal of a tax record without its number and creation time, and a new e-mail template without its HTML body and its active switch.
- The worker still reads the settings of every module of the tenant it works for. A column list cannot name rows.
- A new test asks the database for the refused columns, and the check `security:readiness` compares the column lists with the database in both directions.
- **For an operator:** one migration. It needs no action, and jobs of the previous version keep working after it, because they use the same columns.

### The browser checks run in a network of their own

A browser drops the requests that wait for a connection when an address appears on the host or goes away, and every container that starts or stops on the CI server does that. A storefront test could then fail although the application was right (issue #756).

- **The `local-ci/e2e-*` legs** run Playwright, the stub and the storefront in a network that holds nothing of the host. It needs Linux with `unshare` and `ip`, and a kernel that lets a user make a network. Elsewhere the tests run in the network of the host as before, and the result line of the leg says so and names the reason.
- **Derived repositories** need to do nothing. A browser test that calls the internet fails in such a network, so it has to use the stub.

### Saving a row in the store admin changes only what was edited

Three edit forms of the store admin sent every field back, also the ones that nobody had touched (issue #749). A change was also checked less strictly than a creation (issue #750), and a voucher worth more than the goods broke the tax and the down payment of the cart (issue #751).

- **Flash sales.** The form shows the start and the end in the time zone of the browser. Until now it showed them in UTC and read them back as local time, so in Jakarta every save moved the window seven hours earlier. The form of a running or ended sale shows its real status; until now it showed "Draft" and saved that. Staff who may only read see the times in Jakarta time instead of the raw UTC text.
- **Products.** The form sends only what was edited. Until now a save brought back the stock, the price and every other value that had changed since the form was opened, and it replaced the contents of a bundle even when nobody had edited them. A product in a category that is not among the newest 100 shows that category and keeps it; until now it showed "None" and lost the category.
- **Two changes at the same moment** of the same record both stay. Until now the later one could bring back what the first had just replaced, for example the block of a customer. This covers products with their variants and images, categories, attributes, customers, vouchers, flash sales with their products, sliders, popups, testimonials and loyalty programs. A catalog import that sets a stock now waits for a running inventory job; until now the two could block each other, and one of them failed.
- **Saving without a change** sends nothing and says so. A refused value names its reason. A page that is opened again with the Back button shows what is stored, not what was typed there before (checked in Chromium).
- **API.** A `PATCH` of a flash sale, voucher, slider or popup is checked together with the stored fields. A percentage voucher above 100 answers `400 VALIDATION_ERROR` instead of being stored, and one end of a window that would turn it around answers `400` instead of `500`. A voucher that already breaks a rule can still be switched off. An ended flash sale with a new end goes back to `scheduled`, from which the scheduled job starts it.
- **Tax and down payment.** A voucher worth more than the goods leaves a flat tax of `0.00`, and the down payment is never less than zero. Until now both amounts could be broken text, and the order failed.
- **After the update,** look once at the window of every scheduled or running flash sale and at products without a category: an earlier save may have changed them.

### The quota of a flash sale decides the price of a booking

A room or a time slot can still be booked when its flash sale is used up, at the normal price (issue #740).

- While the quota that is left covers every night, the booking has the flash price and takes its nights from the quota. Otherwise all of its nights have the normal price; a price is never split. Nights that a change of dates adds are priced the same way. The rule is D8 of [ADR-0072](docs/adr/0072-an-order-locks-every-limited-count-before-it-writes.md).
- When two bookings meet and the quota covers only one of them, both are made, one of them at the normal price.
- The storefront compares the total of the held room with the one it had shown. When they differ, it names both before the shopper pays. What a deposit leaves to pay now comes from the held booking too, not from the earlier quote.
- When a hold is refused because the price changed, the page shows the new price and keeps the chosen payment method.
- **API:** no new field. `settlement.total` of a new reservation can differ from an earlier quote; a client should show it before the shopper pays.
- No migration and no new setting.

### The store API contract says what the server does

175 operations of the store now declare which fields every answer carries, show one example answer each, and state `null` where it can occur, so generated types and mocks match the server (issue #724). They cover the catalog, marketing, loyalty, stored value, customers, the shopper account, reports and expenses.

**Two answers of the API changed:**

- A product whose `description` or `digitalNote` is neither a text nor `null` is refused with `400`. The server read such a value as "no text": a change emptied the stored one without saying so.
- A saved address whose `notes` is neither a text nor `null`, or is longer than 1,000 characters, is refused with `400`. It used to be saved without them, or cut.

**The contract changed where it said something else than the server does:**

- **Catalog.** `subscriptionPeriod` and `symbology` may be `null`, and `sizeChartDetails` may be an array of rows, in a request as well. Changing an attribute no longer asks for `key` and `valueType`, which the server refuses. Adding a variant needs `name` and `value`. `bundleDiscountPercent` and the `percent` of a deposit policy may be a JSON number as well as a text. Protected media must have the status `verified`.
- **Marketing.** The products of a flash sale come as `{ items }`, not as a bare array, and never with a `404`. A running sale does not refuse changes. A flash-sale product needs `quota`, a voucher change accepts `code` and `type`, and a testimonial needs no `rating`.
- **Loyalty and customers.** The customer list can answer `400`, the `reason` of an erasure may be `null`, the setting of a point's value offers no unknown field, and the bounds of a point change are stated.
- **Shopper account.** Asking for a sign-in code answers `200`, not `202`, and `expiresInSeconds` is less than 600 when a request repeats one inside the resend window. The affiliate operations have shapes of their own, the profile change requires no field, and the missing `400`, `403`, `404` and `413` answers are declared.
- **Reports and expenses.** The CSV files show their header line, `decision` and the `note` of a decision may be `null`, the query parameters name their defaults and bounds, and an oversized expense body is declared as `413`.
- **Everywhere here.** A change without any field is no longer offered where the server always refuses it.

**For a client that generates types:** four schemas are new, `CommerceAttributeDefinitionUpdateInput`, `CommerceProductVariantCreateInput`, `CommerceAccountAffiliate` and `CommerceAccountAffiliateCommission`.

### Extra nights of a booking no longer change a product's stock

When staff add nights to a booking, the extra nights are sold on an order of their own. That order takes nothing from the stock of the product, because Booking holds the capacity. Still, the stock went up by the number of nights when the order was canceled, expired or taken back.

- None of these changes the stock any more, with the plain stock number and with the inventory ledger.
- A return of such a night is recorded with "Not applicable (service)" for the goods, whatever was chosen. The money goes back as before.
- The API contract now names the two values that a stored return can have and a request cannot send: the kind `cancellation` and, for the goods of a line, `not_applicable`.
- **For a shop that uses Booking:** the stock of a service product can be too high from earlier extra nights. It never decides what can be booked. Correct it once if you use the number for something else.

### A store request with an id that is no UUID is refused as what it is

70 operations of the store API handed an id from the request to the database without looking at its form, and the database refused it. The API answered as for a failure on the server, and four admin screens said "could not be loaded right now" for the whole page (issue #755).

- **In the address** (66 operations). Such an id is answered with `404` and the sentence for an unknown id. The loyalty programs, the loyalty accounts and the product download keep their `400`, which names the value, and removing a wishlist entry keeps its `204`.
- **In the body** (cart quote, order, sale at the till, review). The product or the variant of a line, or the product of a review, is refused with `400 VALIDATION_ERROR` and the name of the field.
- **Admin.** The order screen says that the order was not found. The campaigns, the inbox and the product list appear with nothing opened or filtered.
- **Contract.** `DELETE /api/v1/commerce/products/{id}/protected-media` names the `404`. The ids of those four bodies are declared as `format: uuid`.

### Receipts and barcode labels print complete

Some styles of the store admin never reached what they were written for, because a script adds the element, a ready-made picture brings it, or the security policy of the admin refuses a `style` attribute (issues #758 and #759).

- **Receipt.** The till printed the header, the column names and the totals, but no product and no payment. Every product and every payment is on the paper now, with the amounts on the right. The receipt starts at the top of the paper; until now about 6 cm stayed blank above it, two blank pages followed, and the text was printed at two thirds of its size. A long word in a product name breaks instead of pushing the amount past the edge of the 58 mm paper. It has been like this since v0.7.0.
- **Barcode labels.** The labels were printed without their bars and on the second page, and the label size that was filled in had no effect. They have their bars now, start at the top of the first page and have the size that was asked for. It has been like this since v0.15.0. A preview without labels prints the screen with its message, not an empty sheet.
- **Catalog import.** The report puts each problem of a row on a line of its own and tints a row that has one. Until now, several problems of a row ran together in one line. It has been like this since v0.15.0.
- **Product pictures.** The small pictures in the product form are at most 48 px high. Until now, they were as large as the form allowed. It has been like this since v0.3.0.

### A voucher pays for the goods only

A voucher of a fixed amount took its whole value off the order. When it was worth more than the goods, the rest paid for the shipping and the insurance as well (issue #773). The owner decided on 25 December 2026 that a voucher pays for the goods only.

- **Example.** Goods of Rp30.000, shipping of Rp20.000 and a voucher of Rp50.000: the discount is now Rp30.000 and the shopper pays the shipping. Until now there was nothing left to pay.
- **The same rule everywhere:** in the cart, in the order and in `POST /api/v1/commerce/vouchers/validate`. A voucher for free shipping works as before.
- **Orders that exist** keep their amounts.

### Two security floors no longer hold a package back

The root `overrides` kept `smol-toml` at 1.9.0 and `source-map-js` at 1.2.2, although Astro asks for 1.9.1 and PostCSS for 1.3.0. Bun replaces every request with such an entry, also a newer one (issue #757).

- **Dependencies.** The two entries name the unsafe versions in their key, for example `"smol-toml@<1.9.0"`. The lockfile installs `smol-toml` 1.9.1 and `source-map-js` 1.3.0.
- **Check.** `bun run check:lockfile` fails when `bun.lock` installs a package below what one of its users asks for. An entry with one exact version stays allowed.
- **Lockfile format.** Bun writes `lockfileVersion` 3 for such keys.

### The preview of a customer segment is up to twice as fast

The preview of a segment shows how many customers match and the first ten of them. It applied the rule to every customer twice, once for the count and once for the names (issue #608).

- It now does so once. In a shop with 100,000 customers and 90,000 bookings the heaviest rule went from 1.8 to 0.9 seconds on the same data. A rule that reads nothing but the customer record was fast before and takes a few milliseconds more. The count and the ten customers are the same as before.
- The limit of 5 seconds now holds for the count and the names together. A rule that exceeds it is still refused as too expensive.
- **For an operator:** no migration.

### Storefront: the words that staff entered, pictures in the right size, and an Enter key that follows the visible step

Staff may leave some fields of a slide, a promo popup and a picture empty. The storefront treated those fields as always filled (issue #752). The size of its pictures was wrong as soon as they loaded (issue #753), which no test showed, because the pictures of the test data cannot be loaded. And the Enter key did not follow the steps of a form (issue #754).

- A slide's button shows the text that staff entered. Until now every button said "Lihat produk ini", also when the link led to a category or to the flash sale. Without a text it says "Lihat promo", and a slide without a link shows only "Lihat katalog".
- The remark "Slider dikelola CMS", which was meant for the makers of the site, is gone from every slide.
- A picture without an alternative text no longer lets a screen reader read out its address: a flash-sale card uses the product's name, and a slide and the popup mark the picture as decoration, because their title says the same.
- A slide whose picture is no longer in the media library shows its words without a broken picture, and a popup without a text has no empty paragraph.
- Pictures from the media library have the shape that the design gives them. They used to be as tall as their file: the main picture of an article, 900 px tall, was also 900 px tall on a phone that shows it 320 px wide.
- The promo popup shows its whole picture, and its title and button are in view. The picture used to be cut off and pushed them out of the visible part.
- The QRIS code of an order is up to 320 px wide instead of 68 px, so that another phone can scan it.
- Checkout: Enter in the voucher field shows the summary with the total. It used to place the order at once. Enter in the contact step goes to the address, which it used to skip.
- Sign-in and registration: Enter in the first step asks for the code. It used to do nothing that the shopper could see.
- A form does nothing until its script has arrived and keeps what was typed. Enter used to load the page again with every field in its address, so an e-mail address or a phone number could reach the browser's history and the server's log.
- **For a derived repository:** a form of your own that a script handles needs `method="dialog"`, unless it has an `action`. A test over the built pages names the forms without it.
- **For a derived repository:** `apps/storefront/src/styles/global.css` now holds `img { max-width: 100%; height: auto; }`. A style of your own that relied on the `height` attribute of a picture has to name the height itself.
- **For a derived repository:** the types `Slider`, `FlashSaleProductEntry`, `Testimonial`, `Popup` and `StoreLogo` in `apps/storefront/src/lib/awcms/pemasaran.ts` now name `null` for these fields, as the CMS always could answer it. A page of your own that reads them has to handle it.

### Sync `apps/cms` with twenty more upstream commits

The embedded `apps/cms` moves from upstream `bba905ea` to `056f5ecd`, AWCMS v11.0.0 still. It brings no migration.

- **Failures.** A request that fails on the server answers `500`, or `503` while the database refuses new work. It used to answer `404`, as if the address did not exist.
- **Schedules.** Saving an ad or a homepage section no longer moves its schedule. Check yours once: schedules that earlier saves moved are not corrected.
- **Times and dates.** The admin shows a time as a date with its zone, not the way the database stores it. A date or time that does not exist is refused.
- **Refused input.** Access policies, the redirect import, business-scope assignments and exceptions, and legal holds refuse a field of the wrong type or one they do not know.
- **Phones.** Tables and detail screens of the admin fit a window of 320 px.
- **Scheduled jobs.** A job that takes a lock now asks the server whether it is a PgBouncer, so an unusual port or host name no longer hides one. Only a PgBouncer that is told to accept `statement_timeout` stays unseen.
- **Contract.** `GET /api/v1/commerce/entitlements` no longer lists a `limit`, which it never read.

The upgrade guide in [`docs/deployment.md`](docs/deployment.md) names what a client of the API may notice.

### The WhatsApp legacy path is still here; v0.26.0 is the last release that can remove it

Commerce's own WhatsApp outbox, the legacy path beside the upstream queue, was planned to go in v0.25.0. This release still carries it, because the derived products have not yet stated that their shops no longer use it. [ADR-0070](docs/adr/0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) allows one more minor release: the removal lands in v0.26.0 at the latest.

- **Nothing changes for a shop.** `legacy` stays the default until the removal release.
- **What a derived product does now:** switch each shop to the upstream queue (runbook in [`docs/deployment.md`](docs/deployment.md)), keep the output of `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`, and state the result on [#394](https://github.com/ahliweb/awcms-one/issues/394). The removal release deletes that command.
- **A shop that sends through Meta** stays on the last release that carries the path until [#675](https://github.com/ahliweb/awcms-one/issues/675) is done.

## [0.24.0] — 2026-12-23

### local-ci/check-cms runs upstream's second database suite

`apps/cms` has database-gated test files outside `tests/integration/`, directly under `apps/cms/tests/`. Upstream's CI runs them in a step of their own; `local-ci/check-cms` never did, so every one of them skipped there (issue #682). Two failed as soon as they got a database (issue #681).

- The leg runs them after `tests/integration/`, in a process of their own. The file names come from upstream's own list, which a test already holds to the files on disk.
- The leg fails when that list is empty, or when one of these tests skips although a database is there.

### The go-live check no longer fails on the commerce tables and report views

`bun run security:readiness` failed on every migrated database (issue #685). Fifteen commerce tables take a privilege away from the web application's role on purpose, such as deleting a ledger entry, but the check did not know that and reported them as unreachable. The six views behind the commerce reports were not on its reviewed list.

- The fifteen tables and the grants on the six views are declared. One table lets the web application change a single column; the check now compares that column with its declaration.
- Migration `1074` makes the six views read-only for the web application. It never wrote through them.
- A database that already runs v0.23.x needs only the ordinary `bun run db:migrate`.
- On the six views the check accepts the two application roles only. If you gave another login access to every table, for a reporting tool for example, the check names it: revoke that login's access to the six views.
- An integration test runs both checks in `local-ci/check-cms`, where they did not run against a database before.

### Form controls on the commerce admin screens have names

48 fields on ten commerce screens had no accessible name, so a screen reader announced "edit text" or "combo box" without saying which field it was (issue #679).

- The product, image, variant and attribute forms bind each label to its field. Clicking a label now focuses the field.
- A control in a table row names its column and its row, for example "Sort order: Slider A", in the language of the screen. Four names that were English only are translated too.

### The store's feature switches have names and show "on" without relying on color

The feature switches of `/admin/commerce-settings` (issue #678) were checkboxes without a name, so a screen reader could not tell them apart. The knob of an active switch did not move either, so "on" was visible by color only.

- Each switch is named by its visible text, and clicking the text toggles it.
- Three switch names that were English only are translated: courier rates, returns, and customer push notifications.
- The knob moves when a switch is on and stays visible in high-contrast modes. All switches have the same width.
- The buttons of the save bar wrap at 320 px instead of leaving the card.
- The client asset budget of `apps/cms` rises to 574,900 B (measured 574,749 B) for these style rules.

### The scheduled jobs' database role can no longer read commerce credential hashes

`awcms_worker`, the role the scheduled jobs use, could read five commerce columns that hold a credential hash (issue #681): a shopper's one-time code and session token, the private link of a delivered document, a gift-card or store-credit code, and the token of the payment webhook address. No job reads them, and `bun run security:readiness` failed on every migrated database because of it.

- Migration `1073` limits the role to the columns its jobs need. What the jobs delete, and everything the web application may do, stays the same.
- A database that already runs v0.23.x needs only the ordinary `bun run db:migrate`.
- `security:readiness` now knows the commerce credential columns, nine columns that only look like one, and the lookup policy of the payment webhook.
- An integration test runs those checks in `local-ci/check-cms`, where they did not run against a database before.

### A paid order gives download access again when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, a customer who paid never received access to a protected download (issue #683). The job that grants access was not allowed to write the row, so every delivery failed and ended as a dead letter.

- Migration `1075` lets that role add an active entitlement. It cannot change or revoke one.
- Access is also granted when the order has moved on to processing, shipped or completed before the job reaches it. Such an order was skipped without a message before, on every deployment. An order whose whole payment was returned gets no access.
- **Action needed once:** a new command, `bun run commerce:entitlements:backfill`, repairs orders paid before the upgrade. It counts them first and adds the missing access with `--commit`; `docs/deployment.md` has the steps under "Scheduled jobs".
- A new test compares what the commerce worker commands and event consumers need with what the worker role may do. It found two more gaps, and each has its own entry: payment reconciliation, and the booking consumers together with customer segments that use booking data (issue #684).

### A malformed consent version sent with a push withdrawal is refused, not a server error

`PUT /api/v1/commerce/storefront/account/push/preferences` checked the shape of `textVersion` only when a purpose was turned on. A request that only turned purposes off could carry any string: an empty one or one longer than 32 characters broke the column's CHECK when the first explicit "off" row was written, so the shopper got a server error, and any other string was stored and written to the audit event as it came.

- A version sent with a withdrawal must now be well formed (1 to 32 characters of letters, digits, `.`, `_` and `-`). A malformed one is `422 VALIDATION_ERROR` on `textVersion`, and nothing is stored.
- A stale version is still accepted with a withdrawal, and so is none at all: a page built under an older wording must always be able to turn notifications off.
- The storefront sends no version with a withdrawal, so no shipped page is affected.

### The storefront builds in one UI language, and a customer push consent records its language

`apps/storefront` was Indonesian only, with its text inline in about a hundred files, so a derived application in another market had to rewrite it in place and then conflicted with every template update. The English consent text that ADR-0048 promised for customer notifications also had nowhere to live. Issue #634 and [ADR-0064](docs/adr/0064-the-storefront-ui-language-is-one-locale-per-build-and-a-push-consent-grant-records-its-language.md) add the mechanism and move one surface.

- **`SITE_LOCALE`** (`id`, the default, or `en`) selects the UI language of a build, the way `SITE_PROFILE` selects its profile. Another value fails the build. `apps/storefront/Dockerfile` and `compose.production.yaml` pass it as a build argument, and `template:init` does not write it.
- **A typed text catalogue** under `apps/storefront/src/i18n/<locale>/`, imported as `@i18n/catalog`. Only the language of the build is in a page or a script.
- **One translated surface:** the notification settings page `/akun/notifikasi`, its script, the push flows it calls and the fallback text of the push worker. Every other surface is still Indonesian in every build. On the translated page of an `en` build the shared header, footer and accessibility panel carry `lang="id"`, because they are.
- **A default build is unchanged**: same routes, same text, same language attributes.
- **Migration `sql/1071`** adds `consent_text_locale` (`id` or `en`, default `id`) to `awcms_commerce_push_preferences`. Each language has its own current consent version: Indonesian stays `draft-2026-10`, English is `draft-2026-12`. A correction to one language does not end the grants made under the other.
- **The push API grows by three fields, all additive:** `consentTextVersions` on the capability, an optional `textLocale` on the subscribe and preferences requests, and `consentTextLocale` on a preference, in the audit event and in the shopper's data export. A storefront build made before this change keeps working and is treated as Indonesian.
- **A notification is written in the language of the grant** (ADR-0064 D9), not in the tenant's default locale. Existing grants are recorded as `id`, so a tenant whose default locale is Indonesian sees no change; a tenant with another default locale now sends Indonesian text to the shoppers who agreed to the Indonesian consent text.

Both consent texts are still drafts. Counsel's review, for each language a deployment builds, stays a production gate of the `customerPush` flag in the derived product's own repository. After a rollback to a release older than this one, the older code treats a grant made under the English text as not given and stops sending to it. Grants renewed during that time need one correcting statement before the next roll-forward; it is in [`docs/deployment.md`](docs/deployment.md), under "Rolling back past migration `1071`".

### A browser leg tests its own site, not the one of another run

The three `local-ci/e2e-*` legs used two fixed ports. When a second run started on the same host, its servers could not start, but the harness only asked whether anything answered at the address. The other run's servers did, so the leg tested a site it had not built, and failed when that run ended.

- The runner gives each leg two free ports.
- The harness waits until its own stub and its own preview server say that they are listening. When one of them exits first, the leg stops before the tests and shows the reason, for example `EADDRINUSE`.
- `bun run test:e2e` outside the runner still uses ports 4310 and 4321, or `E2E_STUB_PORT` and `E2E_PREVIEW_PORT`.

The runner's part takes effect after the merge, because the CI host reads `tools/ci/` from the default branch.

### Pressing the button again after a lost answer no longer saves twice

The commerce admin screens drew a new `Idempotency-Key` for every click. When the server had saved the work but its answer got lost, the screen said that saving had failed, and the second press saved it again. A request keeps its key now until it has succeeded, so the second press gets the first result.

- **Saved twice before:** a counter sale, a held sale, an expense draft, a quotation, a work order, a gift card and its loads and adjustments, a loyalty adjustment, a cash movement in the drawer, a part payment on an order, a staff reply in the inbox, a receipt sent to the customer, a request to erase a shopper's data.
- **The counter** has one key per cart. After a lost answer it asks for a second press and then shows the receipt. A cart that was changed in between is refused with an explanation. A new cart is a new sale, and the message warns about that.
- **A return** was recorded again when its form was closed after a lost answer and opened once more. It no longer is. When the code of its store credit got lost with the answer, the form says so.
- **More than two minutes after a lost answer** the same words can mean a new action, such as a second cash-in of the same amount. The screen then asks before it sends anything.
- **A parked cart** was gone when the answer to "Resume held sale" got lost. The second press brings it back.
- **A gift card** whose code got lost with the answer is named on the screen. Its code cannot be shown again: disable that card and issue a new one.
- **The front desk** kept its key after a lost answer, but not when the second press was refused, for example by a busy server. A third press could record the same part payment twice.
- **On a plain-http address** (a shop's own network without a certificate) the browser offers no `crypto.randomUUID`, and these buttons did nothing. They work there now. "Settled outside" on a refund still does not: it opens a panel of the CMS core that has the same defect.
- **`POST /api/v1/commerce/customers/{id}/subject-erasure`**, repeated under the key of a refused request, answers `409 ERASURE_REFUSED` again. It answered `202`, as if the request were waiting for approval.
- The client asset budget of `apps/cms` rises to 575,400 B (measured 575,267 B).

The defects are also in v0.23.1. A reload forgets the key: look at the list before you enter the same work again.

### Bookings, booking campaigns and booking loyalty programs work when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, every booking consumer failed, because that role may not read a reservation (issue #684). A paid booking stayed unconfirmed until its hold ended, and a campaign or a loyalty program restricted to a booking segment reached nobody.

- Migration `1077` adds one read function with an owner role of its own. It returns the schedule, the state and the order reference of a reservation, and on request its number of nights. It never returns the customer reference or the note, and it leaves out reservations that belong to no order. The worker still cannot read the reservations themselves.
- The worker may now write exactly the columns that the consumers write, on three commerce tables.
- `domain-events:dispatch` no longer needs the application login for bookings.
- A no-show that the job records late, for example after a replay, is judged by the moment it was marked. Before, the hours were counted from the moment of the recording, which could change the amount that is kept.
- **Before the upgrade:** cancel a campaign that is stuck in `sending` and out of date, because it goes out on the first run afterwards. Run the migration before the new `cms` image serves.
- `docs/deployment.md` says how to repeat what failed earlier.

### A repeated staff request no longer saves twice

Staff routes that take an `Idempotency-Key` recognized a repeat only when the first request had finished. When the two overlapped, both were saved.

- **Saved twice before:** a counter sale (with its stock), a held sale, an expense draft, a quotation, a work order, a draft cancellation policy, and the e-mail that sends a document to the customer. The second request now waits for the first and gets its answer.
- **A cash movement in the drawer** was saved once, but the second request ended with a `500`. It gets the first answer now.
- **A counter sale refused with `409 IDEMPOTENCY_CONFLICT`** could leave an unpaid order and reduced stock behind. A refused sale leaves nothing behind now.
- **A checkout sent twice at once** (the key belongs to the cart, so two open tabs share it) could get an answer that the storefront cannot read, although the order existed. It gets the order now.
- **A quotation without `validUntil`** can be repeated under its key. The repeat was refused as a different request, because the default date moved with the clock.

On the staff routes this could happen to an API client that sends a request again when no answer comes in time, and behind a proxy that repeats requests. The admin screens drew a new key for every click, so two clicks were never such a pair. The defect is also in v0.23.1. Two records saved this way look like ordinary ones: same person, same content, seconds apart. Check such pairs by hand.

### Payments whose notification was lost are recorded again when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, `commerce:payments:reconcile` failed on every run (issue #683). A customer who paid, and whose payment notification never arrived, kept an unpaid order until somebody checked it in the admin.

- The job now logs in as the web application's role, like the route that receives the notifications ([ADR-0067](docs/adr/0067-the-payment-reconciliation-job-runs-as-the-web-role.md)). The worker role gets no new right: it may delete old payments, so it must not record them.
- `ops/run-job-compose.sh` and `run-job.sh` choose the login. Install the `run-job.sh` of this release; a timer of your own has to give the job the web application's `DATABASE_URL`.
- The first runs also find old payments, up to about 90 days back. An order that has closed in the meantime stays closed and needs a person, and so does an order that somebody settled by hand: `docs/deployment.md` says how to find them.
- If the payment provider is down, an expired session that the job could not ask about now waits for the next run. Until now it was closed without a question. For a session that was asked about and got no answer, the log names the order.

### A customer session no longer keeps a client address that can be recovered

When a customer signs in, the session keeps a fingerprint of the client address. It was a plain hash. There are about four billion IPv4 addresses, so whoever could read the table or a backup could find the address behind it by trying them all.

- The fingerprint is now keyed with `AUTH_IP_HASH_SECRET`, as it is for staff sessions. Without that secret nothing is stored.
- A plain hash from an earlier release is removed when the session is used again. A session that is not used expires within 30 days.

### Require domutils 4.1.0 or later

Issue #696. Six advisories for `domutils@3.2.2`, two of them high, were published on 22 December 2026, and `bun audit --audit-level=low` has failed on `main` and on every pull request since. The package is reached through `apps/cms > astro > svgo > css-select`, whose declared range does not admit the fix. A root `overrides` entry `"domutils": ">=4.1.0"` moves the workspace to 4.1.2.

- `svgo` passes its own adapter to `css-select`, so `domutils` is loaded but not called. `svgo` 4.1.0 writes the same bytes with the old and the new version for the 14 SVG files of this repository and for two files with style selectors.
- `apps/cms` has the same entry in its own `package.json` and `bun.lock`, from which its production images install. It is the fix that upstream merged as ahliweb/awcms#2243 (`dbe53752a`), taken before the next sync by the owner's decision of 23 December 2026, because the security check reads both lockfiles. The sync brings the same entry, so no lasting difference remains.

### A purchased download opens when the order is paid in full, and closes with a cancellation or a full refund

The private file of a product opened as soon as an order's deposit was paid, and it stayed open after the order was canceled or all of its money was returned. Only an administrator could close it, one entitlement at a time ([ADR-0069](docs/adr/0069-access-to-a-purchased-download-follows-the-orders-money.md)).

- Access opens when the whole order is paid.
- It closes as soon as the order is canceled or its whole payment is recorded as returned. After a full refund, only the full price opens it again. A refund made at the payment provider closes nothing until staff cancel the order or book the reversal.
- After a partial refund, or a return that gives no money back, the administrator decides as before, with `POST /api/v1/commerce/entitlements/{id}/revoke`.
- The lists of entitlements say the same: `status` is `revoked` for a canceled or fully refunded order, and `revokedAt` is when access ended.
- This also holds for existing orders from the upgrade on, without a migration. Customers who have paid only the deposit lose access until the rest is paid. Update `cms` before the jobs, or both together. `docs/deployment.md` says how to find these orders, and what to run if the jobs came first.

### Loyalty: the order being paid counts toward its own segment

A loyalty program can be restricted to a customer segment. The rule counts the orders paid up to the moment an order is paid, but it left out that order itself, because its paid time lost the microseconds on the way ([#708](https://github.com/ahliweb/awcms-one/issues/708)).

- **"At least two paid orders" or "at least 1,000,000 spent"** is now met by the order that reaches it. Until now the next order was the first that earned.
- **A reward for the first order** needs the rule "number of paid orders equals 1". "Equals 0" matched the first order until now; it no longer matches any order that earns. If you use it, activate a new program version with the corrected rule after the update.
- **Points missed in the past are not added.** An administrator can add them with a manual adjustment.
- **Nothing changes** for a program without a segment, or while _Loyalty eligibility by segment_ is off, which is the default.

### A shopper who tried too often reads how long to wait

The storefront API counts most requests and checks their form before it looks up the shop. The answers it gave at that point (`429`, a malformed request, a body that is too large, a phone number that cannot exist) left out the `Access-Control-Allow-Origin` header. The browser withheld them, and a shopper who only had to wait read that the store could not be reached.

- **The page that called can read these answers now.** They hold no shop data, credentials are never allowed, and no query is added. A `POST` that a browser sends without a preflight stays unreadable, so that another site cannot use it to count a visitor's attempts; the storefront sends none. After the lookup nothing changes: only an origin that belongs to a shop of the deployment can read the answer. The decision and its limits are in [ADR-0007](docs/adr/0007-cart-and-checkout-stay-static-the-browser-calls-anonymous-commerce-endpoints.md), amendment for #695.
- **The storefront says how long to wait** wherever it shows the answer, in Indonesian. From a minute and a half on the wait is in minutes, because the limits on orders and reservations last an hour. Status codes and bodies are unchanged.
- **"Not found" now means not found.** The order a guest looks up, an order of the account and a conversation said so after every failure, and the reservation form called the dates impossible. A busy store, a store out of reach and a failing store each get their own sentence.
- **A failed connection is reported in Indonesian.** The cart and the account pages showed "Could not reach the store (Failed to fetch)".

### A screen reader is told that a form was refused

When the shop refused a form, a red banner appeared above it. Thirteen of these banners had no `role="alert"`, so a screen reader said nothing and the shopper could not know why nothing happened.

- **Forms:** sign-in, registration, checkout, address book, reviews, messages, the affiliate program, the account page and the order page of an account.
- **Lookups:** an order that was not found, a conversation that was not found, and a cart whose prices could not be loaded.

A test reads every page now and fails on an error banner without the role. It was not tried with a real screen reader.

### The storefront says why an order request was refused

When the store refused a cancellation, a payment report or an order after the request had started, the answer left out the `Access-Control-Allow-Origin` header. The browser withheld it, and the shopper read that the store could not be reached, or nothing at all.

- **Readable now:** `ORDER_NOT_CANCELLABLE`, `BOOKING_ORDER_USE_ADAPTER`, `ORDER_NOT_PAYABLE`, `INVENTORY_UNAVAILABLE`, and `IDEMPOTENCY_CONFLICT` on `POST /api/v1/commerce/storefront/orders`. Status codes and bodies are unchanged.
- **The order page** shows a message when a cancellation fails. It used to show none.
- **Checkout** says that a cart has already been ordered when the shopper changes the details after a lost answer and sends it again.

### The test payment provider is refused in production

`COMMERCE_PAYMENT_GATEWAY=log` is a test provider: it contacts nobody and reports every payment as paid after one minute. The guide says that it is refused in production, but the check read `NODE_ENV`, which the production images do not set. They set `APP_ENV=production`, and the check now reads that.

- A production deployment that still has `log` set loses the online payment option when it starts this release. Set `midtrans`, or leave the setting empty. `commerce:deploy:preflight` already reported `log` as a failure.
- If a production deployment ever ran with `log`, look at the orders whose payment session has the provider `log`. No money was received for them through this provider.
- For the same reason, `COMMERCE_WHATSAPP_PROVIDER=log` no longer counts as a working WhatsApp channel in production, and the storefront stops offering sign-in by WhatsApp there at its next build.

### The WhatsApp legacy path stays for now: removal planned for v0.25.0, no later than v0.26.0 (ADR-0070)

[ADR-0061](docs/adr/0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) promised that commerce's own WhatsApp outbox, the legacy path beside the upstream queue, would be removed no later than v0.24.0. This release still carries it. [ADR-0070](docs/adr/0070-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-26-0.md) (owner decision, 23 December 2026) sets the new dates: the removal is planned for v0.25.0 and lands no later than v0.26.0.

- **Nothing changes for a shop.** `legacy` stays the default until the removal release, also for a new shop.
- **Why it waits:** the removal is built ([#704](https://github.com/ahliweb/awcms-one/pull/704)), but it may only be merged when the known derived products have stated that their shops no longer use the path, or never did. None has yet.
- **What a derived product does now:** switch each shop to the upstream queue (runbook in `docs/deployment.md`), and keep the output of `bun run commerce:whatsapp:cutover --tenant <tenant-uuid> --status`. The removal release deletes that command.
- **In the removal release** the two legacy tables are dropped, by a migration that refuses to run while one of them holds a row. The old API paths keep working as aliases for one more minor release.
- **A shop that sends through Meta** stays on the last release that carries the path until [#675](https://github.com/ahliweb/awcms-one/issues/675) is done.

## [0.23.1] — 2026-12-22

### Hold the local-ci documentation to the leg table

Refs issue #652. `tests/local-ci-docs-parity.test.mjs` fails when the documents that name the twelve `local-ci/*` contexts (`AGENTS.md`, ADR-0021, `docs/pengujian.md`, `docs/alur-kerja-pengembangan.md`, with their mirrors) name a context `tools/ci/legs.ts` lacks, when the context list in `docs/pengujian.md` differs from the leg table, or when `tools/ci/cli/ci-pr.ts` sets an exit code other than the documented `0` and `1`.

- `docs/pengujian.md` (and its mirror) gain the list of the twelve required contexts and the `ci:pr` exit-code table.
- No workflow, runner or leg changes. This repository still has no GitHub Actions (ADR-0021): merging needs the twelve `local-ci/*` statuses from the trusted CI server.

### The held half-open probe no longer times out on a busy host

Closes issue #659. The concurrent half-open test in `apps/cms/tests/commerce-provider-outage.test.ts` holds its single probe on purpose, but used the 60 ms client timeout meant for the timeout tests, so a loaded CI host failed it with no `ok` verdict. That one client now gets a 10 s budget; the timeout tests keep 60 ms. Test-only.

### OpenAPI bundle and conformance tests get a 30 s budget in apps/cms

Closes issue #663. Brings upstream awcms #2073 into the `apps/cms` subtree ahead of the next full sync: the bundle and family-conformance tests that run the bundler took 5-8 s on a loaded CI host and failed bun's 5 s default. Test-only.

### Stay test nights no longer expire

Closes issue #660. `local-ci/check-cms` failed on `main` and every PR from 2026-12-13 because one booking-stay integration test in `apps/cms` hard-coded 2026-12-10..12, which became the past. Upstream fixed it in ahliweb/awcms c43a4b76; this applies that commit unchanged under `apps/cms` ahead of the next subtree sync.

- The test now picks nights 30 and 32 days from today; the security-readiness trigger test gets an explicit 30 s bound.
- Test-only; no production code changes.

### Require css-what 8.1.0 or later

Closes issue #655. `bun audit --audit-level=low` failed on `main`, and so on every PR, on three moderate advisories in `css-what@7.0.0` reached through `apps/cms > astro > svgo > css-select`. A root `overrides` entry `"css-what": ">=8.1.0"` moves the whole workspace to 8.1.0, the latest release and the first with the fixes.

- Root `package.json` and `bun.lock` only; `apps/cms` is untouched and receives the upstream fix (ahliweb/awcms#2070) with its next subtree sync.
- css-what 8 is ESM-only; `svgo@4.1.0` and `css-select@6.0.0` are already ESM.

### Job routing and the production healthcheck no longer race on SIGPIPE

Closes issue #662. Under `set -o pipefail`, `printf ... | grep -q` could fail when `grep` exited on its match before `printf` finished writing, so `ops/run-job-compose.sh` sometimes routed an app-role job to the worker service (and could miss an operator-only refusal), and `tools/deploy/healthcheck-production.sh` could miss an `unhealthy` service. The checks now read a here-string instead of a pipe.

### Job-routing loop tests get a 30 s budget

Part of issue #663. The two `tests/compose-produksi.test.mjs` tests that spawn `ops/run-job-compose.sh` once per crontab target (40+) took longer than bun's 5 s default on a loaded CI host; they now get 30 s. The `apps/cms` subtree also gains upstream awcms #2087 (push half-open probe waits for arrival; consumer-contract and transaction-swallow scans get 30 s). Test-only.

### Non-binding note on AI output quality and external concept adoption

Closes issue #665. Adds `docs/ai-quality-adoption.md` (with its Indonesian mirror and index rows): non-binding guidance on task-specific AI output checks for the template and reference deployment. Concept-only adoption; nothing is imported, and no required check, gate or ADR changes. Docs only.

### Adopt the input validation and sanitization standard

Adds `docs/input-validation-and-sanitization.md` (with its Indonesian mirror and index rows) and a pointer bullet in `AGENTS.md` and `AGENTS.id.md`: the internal cross-portfolio standard (DL-190) on server-side allow-list validation, per-context output encoding and parameterized queries for untrusted input. Documentation only; no code, gate or ADR changes, and nothing under `apps/cms` is touched.

### Require semver 7.8.6 or later

`bun audit --audit-level=low` fails on `main`, and so on every PR (it blocked `local-ci/check-toko` on #666), on one moderate advisory in `semver@7.8.5`: GHSA-rfgr-cjwv-66j6, a regular expression denial of service in range parsing (affects `>=7.0.0 <7.8.6`). It is reached through `@changesets/cli`, `astro > sharp` and `@astrojs/check`. A root `overrides` entry `"semver": ">=7.8.6"` moves the whole workspace to 7.8.6, the first fixed release (same minor and major).

- Root `package.json` and `bun.lock` only; `apps/cms` is untouched and receives the upstream fix with its next subtree sync.

### Local CI accepts GitHub repository names that contain dots

Closes issue #650. `parseGitHubRemoteUrl` rejected a repository name with a dot, such as one named after a domain, so `ci:pr` stopped with "is not a github.com remote" unless `LOCAL_CI_GITHUB_OWNER` and `LOCAL_CI_GITHUB_REPO` were set. Only a trailing `.git` is now stripped.

### Local CI sweeps leftover disposable worktrees at startup

Closes issue #667. A killed run left its worktrees (about 520 MB each) in the temp directory, which is a RAM-backed tmpfs on the work machine. `ci:pr` and `ci:watch` now remove old, unused worktrees of this clone first and run `git worktree prune`; anything that cannot be verified is kept and logged.

- A worktree kept with `--keep` is removed by a later run once it is older than 6 hours.

### Adopt the internal orchestrator section v1.18.0, US English code rule, and development flow v2.21.0

Replaces the stale "Orchestrator & agents" table in `AGENTS.md` (and its Indonesian mirror) with the internal cross-portfolio standard's section v1.18.0: a tier-3 (mid-tier) default orchestrator on the five-tier model hierarchy with need detection and stepwise escalation (EKS-23), EKS-17 to EKS-25 and the US English code rule EKS-27. The `.claude/agents/` set gains `pelaksana-kritis` and the read-only `peninjau-senior`, and the two existing executors are refreshed. The "Language" section now states the US English rule and its scope, and the product development flow section moves from v2.0.0 to v2.21.0 (steps 13-14 for an upstream, requirement identity, AI output quality). Docs and agent instructions only; no code, configuration, or CI changes.

### Move the orchestrator section to template v1.19.0, the current model versions

Moves the orchestrator section of `AGENTS.md` and its Indonesian mirror from template v1.18.0 to v1.19.0 of the internal cross-portfolio standard (DL-205). The section named models that have since been replaced: tier 3, the default, is now Sonnet 5.6 and Gemini Helium, and tier 4 is Opus 5.6 and GPT-6.3 Astra. The five tiers, the escalation triggers and every other rule are unchanged. Agent instructions only; no code, configuration or CI changes.

### Fail a stub build whose output holds a build secret or personal data

Nothing but naming and review kept the build token and personal data out of the static storefront (issue #639). Every stub-backed profile build now scans `dist/`: the stub token in any file, and personal data in `dist/client/` using the `audit:data-pribadi` detector. Findings name path, line and category only.

- `apps/storefront/tests/build-canary.ts`, run by `buildProfile()`; documented in `docs/pengujian.md`.

### `berita` and `landing` builds ship no shop client script

The shared header and the news layout imported the cart count, wishlist button and account link scripts on every build profile, so a news portal or a landing site shipped shop code it never used (issue #642). The scripts now sit in components reached through the `@profil/shop-header-scripts` and `@profil/shop-account-script` aliases, which are empty without the `toko` group.

- `berita` and `landing`: none of the three scripts, and no customer push chunk they loaded, is in `dist/`.
- `toko`: same scripts on the same pages.
- Referral capture (`?ref=`) stays on every profile, as documented in `docs/routing.md`.

### `template:init` leaves a tree that passes `audit:data-pribadi`

`template:init` now leaves a tree that passes `audit:data-pribadi` (issue #651): `.env.example`'s `SEED_OWNER_EMAIL` is the placeholder `owner@<slug>.local` instead of `--kontak-email`, allow-list entries that no longer cover anything are dropped, and the audit is one of the gates the tool runs.

## [0.23.0] — 2026-12-07

### `compose.production.yaml` routes dedicated-role jobs to a role of their own

Closes issue #609. Upstream's `apps/cms/ops/run-job.sh` classifies some scheduled targets as **dedicated-role jobs**: they connect as a database role of their own, through their own DSN variable with no fallback, and that runner withholds `DATABASE_URL`, `WORKER_DATABASE_URL` and `SETUP_DATABASE_URL` from them. This repository's compose wrapper read only the app-client block, so all three such targets ran in the `jobs` service, which holds the worker DSN as `DATABASE_URL`.

- **New service `jobs-dedicated`** (profile `jobs-dedicated`, the same jobs image as `jobs` and `jobs-app`): it sets all three shared DSNs to the empty string, which is the compose equivalent of upstream's withholding — a compose service cannot remove a variable its `env_file` defines, and upstream's own `assertNoSharedLogins` trims before it compares, so a blank value is read as unset. Each job's own DSN arrives from the env file the service reads (the one an operator creates from `apps/cms/.env.example`), as it does under upstream's runner.
- **`ops/run-job-compose.sh`** now reads the `dedicated-role jobs` block as well and routes a listed target there, before the app-client check. Membership is derived at run time, never hand-copied, so a dedicated-role target a future subtree sync adds is routed correctly with no change to the wrapper. It fails closed on a missing or garbled block of either kind and on a target listed in both (upstream cannot both require and withhold `DATABASE_URL`).
- **Operators:** activating one of the three on the compose path is now correct. `payroll:catalog-boundary:job` would previously have exited 1 on every run once its DSN was set, because the worker login was in its environment; `social-publishing:dispatch` and `telegram-engagement:dispatch` would have run beside a broader credential than the role they were given. All three remain no-ops until switched on, so an unchanged deployment behaves exactly as before.
- **One scope limit, deliberately not closed here:** `jobs-dedicated` reads that whole env file, so all three dedicated DSNs are visible to each of the three jobs. That is weaker than upstream's per-job `ops/awcms-jobs.env-scoped` and stronger than the shared login it replaces. Per-job scoping on compose would need a service per role plus a hand-maintained target-to-service map, which is the hand-copied list this wrapper exists to avoid; it is a separate decision, not a follow-up this change implies.
- `tests/compose-produksi.test.mjs` pins the new service's shape, the routing of every generated-crontab target across all three classes, the **set** of dedicated-role scheduled targets (so a new one is reviewed deliberately), and each fail-closed path. `docs/deployment.md`, its mirror and `AGENTS.md` are updated in the same change.

### A gateway session is asked about once more before it is expired

Closes issue #567. Depends on #568 (the forward-only session status) and is merged after it.

`commerce:payments:reconcile` expired every gateway session past its own `expires_at`, and the order with it, **without calling the provider at all**. Issue #113 said so in as many words — "expire sessions whose expires_at has passed regardless of fetchStatus result" — and that rule loses money in precisely the case the job exists for: the shopper paid in the last minute and the webhook that would have settled it was the one that got lost. Expiry destroys state, and the row is never looked at again, because the candidate query only ever matches `created`/`pending`. The captured payment then had no ledger fact anywhere and nothing told an operator.

The same defect sat on the admin **"Cek status"** button, which an operator presses precisely when a payment is in doubt: past `expires_at` it answered `expired` without a single provider call.

- **One last `fetchStatus` before expiry, on both paths**, with no transaction open like every other provider call in that file. A terminal provider fact (`paid`, `failed`, `refunded`) goes through the same `applyFetchedStatus` the webhook route and the step-2 poll use, so there is still exactly one status-mapped outcome however it was learned.
- **Unknown is not `expired`** (ADR-0059 D2: "An unknown outcome is settled by reconciliation (`fetchStatus`, a verified webhook) or by a human"). When the probe cannot be completed — timeout, open breaker, non-2xx — the **session** is still expired, because a hosted-checkout page past its own expiry is dead and leaving it `pending` would hold the order's one live-session slot for ever, but the **order is left `pending_payment`**: its money claim is not destroyed on the strength of a question nobody answered. The order can obtain a new session, its own expiry job still reaches it on its own `expires_at`, and if the provider did capture the money, #568's forward-only rule admits `expired -> paid`, so a late webhook or a later poll still lands on the ledger. No new column and no second migration.
- **`ReconcileTickResult.expiryProbeFailures`** is a field of its own, deliberately not folded into `fetchFailures`: that one means "a poll will be retried", this one means "a session was expired without the provider confirming it and its order was left for a human". The job prints them as separate lines, and a non-zero figure on an otherwise healthy provider is worth looking at.
- **The decision is a pure function** (`domain/payment-expiry-decision.ts`) that quotes ADR-0059 D2 verbatim, so the rule has one home and a unit test can hold its table without a database. Both call sites reach expiry through one shared helper, so the batch tick and the admin action cannot drift.
- **Three places that stated the old rule are corrected in the same change** — the reconcile file's own header, the candidate query's docblock, and the scheduled job's operator-facing description, plus both module READMEs. Each now says why the unconditional form is not a simplification to restore.
- **Tests:** `K1` stops being a `RUN_KNOWN_DEFECTS` skip and becomes an ordinary regression test; `R3` pins the unknown-probe decision end to end (session expired, order still payable, a late webhook still credited once); `R4` and `R5` pin the admin path. `K1` was the last user of the `knownDefect` helper, so the helper and its `RUN_KNOWN_DEFECTS` note are gone.
- **Operators:** a tick now makes one extra provider call per expiring session. The adapter's own timeout and circuit breaker already bound that, and an open breaker simply produces the unknown outcome above rather than a hang.

### A gateway payment session's status only ever moves forward

Closes issue #568. `applyVerifiedWebhookEvent` wrote the provider's reported status straight onto `awcms_commerce_payment_gateway_sessions`, with no predicate on the status the row already held. The replay guard (`UNIQUE (tenant_id, provider, event_key)`) stops the same event being applied twice; it says nothing about two **different** events arriving out of order, which a provider retry does routinely. A `pending` callback delivered after the `paid` one therefore demoted a settled session back to `pending`.

No money moved — the payment-allocation ledger is idempotent on `source_key`, and `pending` is not an actionable order status — but the row then **claimed** the wrong thing, and three readers act on that claim: `fetchLiveSession` treats `pending` as a live session and refused the next balance session of a down-payment order with `session_in_progress` (a shopper who had paid their deposit could not pay the balance), the reconcile job re-polled a payment the provider had already settled, and the next tick past `expires_at` would have written `expired` over `paid`.

- **The rule, as a rank** (new `apps/cms/src/modules/commerce/domain/payment-session-status.ts`, pure): `created` → `pending` → `expired` | `failed` → `paid` → `refunded`. A write to the **same** status stays allowed, because the replay guard is keyed on the event and a redelivery under a new key legitimately re-writes `paid` over `paid`; anything else must reach a strictly higher rank. `expired` and `failed` share a rank, so neither is rewritten as the other.
- **`expired → paid` and `failed → paid` are deliberately allowed.** The provider can capture the money after this deployment has given up; the ledger records it as a late leg and the session row must say `paid` for whoever reconciles it. `paid → refunded` is the one exit from `paid`.
- **`updateGatewaySessionStatus` enforces it as the `WHERE` predicate of its own `UPDATE`**, not as a read followed by a write, so a webhook racing the reconcile tick cannot read a stale status and then write over the winner's. A refused transition is a zero-row update, never an error: nothing is written — not the status, not `raw_status`, not `last_checked_at` — the `failed`/`expired` ledger resolution was already gated on the updated row so it does not run either, and the function now returns a verdict its callers can act on.
- **The webhook route records a refusal in the audit trail** and otherwise proceeds unchanged: the payment event row still says the callback arrived, and the order logic below it is idempotent. The amount-mismatch branch takes the same treatment, so a badly-numbered terminal event cannot un-settle a session the provider has already paid.
- **`sql/1026` is the database floor** — a second `BEFORE UPDATE` trigger carrying the same table, so a future writer, a bug, or an operator at a query console cannot demote a settled session either. It is a new trigger function rather than a re-issue of `sql/1025`'s on purpose: `CREATE OR REPLACE` replaces a function's `SET` clauses too, and `sql/1040` had pinned that function's `search_path`, so re-issuing it from a gap number would silently drop the pin on every already-migrated database while both the static gate (which folds files in migration order) and the DB-backed test (which runs on a fresh database) stayed green. Recorded in `AGENTS.md` and as an amendment to ADR-0037.
- **Tests:** a pure unit test of the transition table, cell by cell, written out rather than derived. The two integration cases that reproduced this defect (`K2`, `K3`) stop being `knownDefect` skips and move beside the other webhook-reordering cases; `W3b` is renamed, because after this change there is no regression left for the reconcile tick to heal. One deposit test reached the reconcile job by forcing a paid session back to `pending`, which the new trigger refuses by design; it now reaches it through a genuinely pending balance session instead, with its own assertions unchanged.
- **No API, contract, permission or configuration change**, and no behaviour change for a deployment whose provider never reorders a callback.

### `local-ci/security` gains a per-ecosystem L1 layer, a verified OpenGrep signature and a Betterleaks pilot

Closes issue #614. Applies the internal cross-portfolio standard DL-122 (layered security leg, on top of DL-098) to the leg ADR-0060 set up. The leg name and its status context stay `local-ci/security`, so branch protection does not change. [ADR-0062](docs/adr/0062-the-security-leg-adds-a-per-ecosystem-l1-layer-a-verified-opengrep-signature-and-a-non-blocking-betterleaks-pilot.md) (Proposed; the owner accepts it) records the decisions.

- **L1 layer.** `tools/ci/l1/` vendors the standard's pinned tool set (OSV-Scanner, zizmor, actionlint, hadolint, ShellCheck, Bandit, PHPStan, with cosign and slsa-verifier as verifiers). `tools/ci/lib/l1-layer.ts` runs it from `runners/security.ts` after `bun audit`, every step under a `stepBudgetMs` budget with a log in the evidence directory. It blocks on a new blocking finding (actionlint any, zizmor high, hadolint error, ShellCheck error, Bandit HIGH with confidence MEDIUM+, PHPStan error) and on an OSV critical or high advisory that already has a fix; exit 1 is a failed gate and exit 2 a tool error, and either fails the leg. Bandit and PHPStan are installed only when git tracks Python or PHP (neither today). The OSV snapshot is an intermediate removed in a `finally`. Adoption found no blocker (OSV 0), so **no baseline and no exception file is created**; both only shrink and no agent adds an entry to pass its own change.
- **OpenGrep signature.** `ensureOpengrepCli` now verifies the release's `.sig` and `.cert` with the pinned cosign against the exact signer identity (`…/rolling-release.yml@refs/heads/main`, issuer GitHub Actions), transparency log checked. A rejected signature fails the leg closed and keeps the binary out of the cache; a cached binary is trusted only with a record bound to its sha256 and the pinned identity, otherwise it is verified in full and recorded. The decision is written to `opengrep-verification.log` in the evidence directory.
- **Betterleaks pilot.** A directory scan with validation off and full redaction after the gates; the count is in the leg summary and a pilot failure never fails the leg. gitleaks stays the one secret gate.
- **Operators of the CI server:** the leg now needs outbound network for the tool install, the Sigstore TUF CDN and Rekor, and the OSV snapshot (about 220 MB for npm), and it is longer than before; it was already a CI-server leg under the 60-second workstation limit. The CI server runs `ci:pr` with the runner code of the default branch, so the first run that includes this layer is after the merge.
- **Template effect:** a repository created from this template inherits the layer with no baseline and no exceptions.
- Tests: `tests/local-ci-opengrep.test.mjs` (the signature paths, with stand-ins for cosign and the signature files), `tests/local-ci-l1-layer.test.mjs` (the glue) and the vendored `tools/ci/l1/*.test.ts`. Four lines of the vendored files are allow-listed in `packages/gerbang/data-pribadi-allowlist.json` with a reason each (public release-signing identities and one synthetic test value). `AGENTS.md`, `README.md`, `SECURITY.md`, `docs/alur-kerja-pengembangan.md`, `docs/pengujian.md` and their Indonesian mirrors describe the leg as it now is.

### Sync `apps/cms` to upstream awcms `c8beaf22` and pin Bun 1.4.5

The embedded `apps/cms` subtree moves from upstream `ff876138` to `c8beaf22` (39 upstream commits, AWCMS v10.12.0 still), pulled with a merge commit, and the repository's Bun pin moves from 1.4.4 to 1.4.5. The two travel together because `apps/cms`'s own `packageManager` is upstream's (it moved in ahliweb/awcms#1549) and upstream's launch-manifest test requires the Bun that runs local CI to equal it. Upstream keeps 40 registered modules (41 here, with `commerce`) and ends at `sql/432`; no migration collides with this repo's `880`-`883` and `901`+ bands.

- **Bun 1.4.5 everywhere it is pinned:** root `packageManager`, the `engines.bun` floor, `apps/storefront/Dockerfile`'s `ARG BUN_VERSION`, and (from upstream) `apps/cms`'s `packageManager` and production image base. A contributor or CI host on 1.4.4 is refused by the pin check until it installs 1.4.5. No dependency changed: `bun.lock` is byte-identical.
- Upstream: a daily payroll catalog check under its own catalog-only database role (`sql/420`), the cross-process invalidation of the ABAC policy cache (`sql/432`), the claim of an external channel-account id on verification (`sql/416`), a realtime wake hint over LISTEN/NOTIFY that is off by default (`sql/418`), a fail-closed challenge seam for pre-session forms with Turnstile as its first provider, the contract-derived fixtures pack with its `api:fixtures:check` gate, a configurable Mailketing v2 auth scheme, the synthetic backup-restore drill, three admin screens (omnichannel assignee picker, `crm_follow_up` rule editor, website-engagement sources), and `CommissionAccrualPort` 2.0.0, whose returned record no longer carries `amount` and `employmentId`.
- `commerce` needed no source change: it submits commissions through the intake port and reads no accrual record, declares no challenge provider, and writes none of the tables the new migrations put triggers on.
- **Operators on the compose path:** `ops/run-job-compose.sh` does not yet route upstream's dedicated-role jobs (issue #609). There are three in the generated crontab: `payroll:catalog-boundary:job`, new with this sync, and `social-publishing:dispatch` and `telegram-engagement:dispatch`, which predate it (the `f476fdbb` sync). All three run in the `jobs` service, which holds a shared database login, and each is a clean no-op until switched on (the payroll check prints `SKIPPED (not activated)` while `PAYROLL_CATALOG_AUDIT_DATABASE_URL` is unset). Do not activate any of them on compose until #609 lands. See [`docs/deployment.md`](docs/deployment.md).
- The storefront consumer contract fixture is re-frozen: upstream tightened two responses the storefront reads (`GET /api/v1/blog/posts`, `POST /api/v1/newsletter/subscribe`) by making fields required and swapping one `$ref` for an equivalent or stricter schema. Nothing the storefront reads was removed and no storefront source changed. The same tightening also reddened the stub-fixture gate `tests/fixture-skema-openapi.test.mjs`: `blog-posts.json` is a declared subset of the full-view post, and nine of the newly required feed fields are not among the eighteen the storefront's `RawPost` reads, so each is now named with its reason in `tests/support/fixture-skema-mapa.mjs`.
- One upstream test gains an explicit 60 s timeout here (`payroll-mutation-masking-and-catalog-job-1095.test.ts`): its import-closure trace takes about 8 s with the commerce lineage.
- One new generated divergent path: `apps/cms/fixtures/api-contract/contract-fixtures.json` is regenerated here because the bundled OpenAPI document carries the `commerce` operations.
- The client asset budget rises to 574,500 B (measured 574,365 B) for upstream's four admin-side additions; `commerce` added no browser byte.
- `AGENTS.md` (and its mirror) record the sync, the divergence verdicts and the lessons.

### An order can still obtain a payment session after a lost acknowledgement

Closes issue #569. Depends on **#568** (the forward-only session status, PR #616) and **#567** (the last look before expiry, PR #617), and is merged after both: #616, then #617, then this.

`createGatewaySession` derives the provider attempt number from **stored** session rows (`countPriorAttempts`). A `createSession` call that succeeded at the provider but whose acknowledgement was lost stores nothing, so the attempt stayed where it was while the provider kept holding `${orderCode}-1`. Midtrans Snap refuses a repeated `order_id` ("order_id has already been taken"), so every retry was refused — **permanently**, not until some timeout. The order could never be paid by gateway again, and nothing told anyone why.

The fix asks the provider which references it is already holding, before asking it for a new one. That needed a prerequisite, which is this change's first commit.

#### Phase 1 — `fetchStatus` can say "there is no such transaction"

A probe is only possible if "the provider has never seen this reference" is distinguishable from "the provider is holding it, unpaid". It was not, and which of the two the Midtrans adapter produced depended on a wire shape nobody here can confirm. Measured against a local stub with the real adapter:

- on a real **HTTP 404**, `guardedFetch` recorded a circuit-breaker failure and threw — **five** ordinary first-time probes opened the circuit and took the gateway down for every shopper;
- on an **HTTP 200 carrying `status_code: "404"`**, the absent `transaction_status` fell through `mapMidtransStatus`'s `default` and the adapter answered **`pending`**, identical to a transaction awaiting payment.

Both shapes are now classified as `unknown_reference`, a member of the new `PaymentGatewayFetchedStatus`. It is deliberately **not** a member of `PaymentGatewayStatus`, which is the gateway session's own vocabulary (`sql/926`'s status CHECK) and the webhook's — "the provider never heard of this" is not a state a session row can hold. Widening only the fetch result is also what makes the compiler useful: every site that funnels a fetched status into a session or order decision has to say what it does with the new value, while the many places that merely construct a `{ status, raw }` pair keep compiling unchanged.

A 404 also stops counting as a breaker failure — it is an answer, not an outage. The exemption is one explicit HTTP status on one call; every other non-2xx stays a failure, a 5xx still trips the breaker, and a timeout never reaches that branch. All three are pinned by tests.

#### Phase 2 — the probe

Before the create, the provider is asked about the reference this attempt would use, through a new **optional** port method `referenceFor(orderCode, attempt)`. `unknown_reference`, `expired` and `failed` mean the reference is free; `pending` means an orphan, so the next attempt is tried, bounded by `MAX_ORPHAN_PROBES`. An adapter that cannot name its reference in advance returns `null` and behaves exactly as before — which is also why it never had the defect: it mints a reference the provider has never seen on every call, so its create is never refused as a duplicate. The `log` adapter is that case (it folds the creation timestamp in); Midtrans is the deterministic one, and its `referenceFor` and `createSession` read the same single expression so they cannot drift.

A probe the deployment cannot complete, or more orphans than the bound, answers `gateway_unavailable` **without advancing the attempt**: minting a new reference while the provider may still be holding the old one is how a shopper ends up with two live payment pages.

**An orphan the provider reports `paid` or `refunded` refuses to create a session**, because offering a second payment page for an order that may already be paid is a worse defect than the one being fixed. The outcome is named `payment_awaiting_reconciliation` and the route answers `409 PAYMENT_AWAITING_RECONCILIATION` with the provider's reference, saying that a payment _appears_ to exist and awaits manual settlement. It deliberately claims no ledger fact: nothing in this deployment can credit that reference, because with no session row the webhook route answers `ignored` and the reconcile job has no row to scan. One audit entry carries the reference so an operator has a surface to work from. No money is written from a shopper's request path — that was never approved, and ADR-0059 D2 forbids guessing.

- **Tests:** `A2c` stops being a `test.todo` and states the liveness property; `A2d` is new and covers the paid orphan including the audit row; `A2`'s second half is updated (the retry now succeeds by stepping to attempt 2 — its first half, that the lost acknowledgement persists nothing, is unchanged) and so is `A2b` (the retry no longer depends on the provider being idempotent on `order_id`). `T1`'s "no cross-tenant provider call" assertion is rephrased as "adds no call of its own", since a create now probes once. The fake provider gained `referenceFor` and answers `unknown_reference` for a reference it never minted.
- **Operators:** one extra provider round trip per session create, inside the shopper's request. The adapter's existing timeout and breaker bound it, and a 404 no longer counts against the breaker.
- No migration, no new permission, and no change for a deployment whose provider never loses an acknowledgement.

### A declarative DNS manifest tool: `dns:plan`, `dns:check`, `dns:apply`

Closes issue #537. A deployment's DNS records were created by hand in a provider's dashboard: nothing recorded what should exist, a change could not be reviewed before it was made, and drift went unseen. `tools/dns-manifest.ts` reads a checked-in JSON manifest (zones and records: type, name, content, TTL, proxy flag, comment), compares it with the provider's records and prints or applies the difference. Cloudflare is the only provider, behind a five-method interface (`tools/dns-manifest/provider.ts`) that is the tool's single network seam; the diff (`tools/dns-manifest/diff.ts`) is pure and knows no provider.

- **Three new root scripts.** `bun run dns:plan -- --manifest <file>` prints create / update / delete / unchanged / conflict and changes nothing; `dns:check` is the same with exit code 1 on drift; `dns:apply` makes the changes after a typed confirmation (or `--yes`), and deletes only with the separate `--allow-delete`.
- **A new environment variable, `DNS_MANIFEST_API_TOKEN`**, documented in the root `.env.example`. Unset or empty, the tool refuses to run (exit 2). It needs only the Zone / DNS / Edit permission when the manifest carries each zone's `zoneId`. It is scrubbed from every line the command prints, provider error bodies included.
- **Ownership is explicit.** A record the tool writes carries `managed-by:dns-manifest` at the start of its comment. A record without that prefix is never updated, never deleted and never adopted; a manifest record it stands in the way of is reported as a conflict.
- **The template ships an example only**, `tools/dns-manifest/manifest.example.json`, with RFC 2606 domains and documentation addresses. No real zone name is in this repository.
- **What is not proven:** the tool is tested against an in-memory provider and an in-memory stand-in for Cloudflare's HTTP API. It has not been run against the real Cloudflare API, because this repository holds no DNS credential; the first run on a real zone should be a `dns:plan` that is read before any `dns:apply`.
- No dependency is added: JSON for the manifest and Bun's own `fetch`. The guide is in [`docs/deployment.md`](docs/deployment.md) ("DNS records from a manifest") and its mirror.

### New gate `audit:instruksi-agen` stops formatter padding from reaching agent instruction files

Closes the gate half of issue #626. From 2026-11-30 every Opus 5.5 and Sonnet 5.5 request in this repository was refused before the model answered ("safeguards flagged this message", `[reasoning_extraction]`). The cause was formatter padding: one cell of a two-column table in `AGENTS.md` grew to about 10,600 characters, the Markdown formatter padded every row of that table to the same width, and the file that every request carries held runs of about 12,100 spaces and hyphens. The tables were turned into lists in the preceding commit; this change keeps the pattern from coming back.

- **`bun run audit:instruksi-agen`** (`packages/gerbang/check-agent-instructions.mjs`, checks in `packages/gerbang/lib/instruksi-agen.mjs`) fails when a git-tracked agent-instruction file — `AGENTS*.md` and `CLAUDE*.md` outside `apps/cms/`, and root `.claude/**` markdown — holds a run of 500 or more identical filler characters (space, `-`, `=`, `_`, `.`) or a Markdown table cell longer than 300 characters (split on pipes that are not escaped). It reports `path:line`, the kind and the length, and never prints the run or the cell. `apps/cms/**` is skipped on purpose: it is the upstream subtree and is tracked there.
- **Wiring:** a step of the `local-ci/check-toko` leg beside the other `audit:*` scripts (`tools/ci/runners/check.ts`). The trusted CI server runs `tools/ci` from `main`, so the step applies to PRs after this change is merged.
- **Rule:** `AGENTS.md` (and its mirror) now states that long text does not go in a table cell, and lists the gate under "The gates" and in the Definition of Done. The prose that counted the root `audit:*` scripts is corrected to six.
- `tests/check-agent-instructions.test.mjs` builds its padded and oversized inputs at run time in temporary git trees it removes afterwards, so no padded fixture is committed: a padded table fails, an over-long cell fails, an escaped pipe does not split a cell, a long list passes, the scope is pinned in both directions, and the current tree passes. `tests/standar-skrip.test.mjs` now covers the new gate's use of the shared reporter.

### Research: controls for Hermes-assisted CRM in commerce (issue #590)

`docs/openbot-hermes-reference-2026-11-25.md` moves to v0.2.0 so that issue #459 has a checked starting point instead of an assumption: which commerce actions an agent may only draft, and which are mutations that an authenticated staff member (or a verified provider event) performs. Research only; no code, dependency, ADR or gate status changes.

- A draft versus mutation matrix, with the permission keys read in the source at `main` `73da2a40e` (upstream `c8beaf22`, AWCMS v10.12.0), and for each mutation whether it takes an `Idempotency-Key`, a step-up, a high-risk verb, a second person, and whether it can be undone.
- The rule that `accepted`, `delivered` and `unknown` are three different states, and that a model must never be the reason a payment or refund is shown as settled.
- A scoped correlation chain (customer message, draft, staff approval, provider send, receipt) with the data, retention and egress notes, and the ownership split of ADR-0024.
- A synthetic test specification (Given/When/Then, no test code) for duplicate send and refund, same key with a different payload, provider timeout, a revoked staff grant, a tenant mismatch and malicious chat content.
- OpenBot stays concept-only: no code, asset, skill or service is reused.

### Research note: agentic engineering loop for the template (issue #629)

Adds `docs/research/agentic-engineering-loop-2026-12-02.md` (with its Indonesian mirror) and its index rows. The note is a research proposal: how an agentic engineering loop maps onto the template's profiles, init and contract parity, a source and standards register with the verification status of each entry, and a synthetic pilot that was not run.

No code, schema, workflow, test, dependency or deployment changed, and the note approves no gate. The "why" for a changeset anyway: it follows the precedent of the other research notes (#598, #601), so a later release note can point at where this question was first written down.

### Commerce bounded-contexts research carries its audit (issue #601)

The audit that issue #601 asks for existed only as a comment on the issue, while [`docs/research-commerce-bounded-contexts.md`](docs/research-commerce-bounded-contexts.md) still said it was "not done". A reader of the repository alone would have concluded the opposite of what was known, so the evidence now lives in the document (v0.3.0).

- Re-pinned to `main` at `73da2a40e` and the `apps/cms` subtree at upstream `c8beaf22a8f4d6f0d05ab659a021399ca3ca25f8` (AWCMS v10.12.0); every count was measured again at that pin.
- The evidence matrix is in the document: layer, HTTP adapter, route, migration, table and port counts, and the seams that are enforced today.
- One list of fifteen logical contexts replaces the ten of v0.2.0, with file counts and the clusters it does not name.
- One gap is stated (nothing verifies a boundary between contexts inside the module) with one proposal, a static check. It is proposed only: no gate, ADR or issue is created, and it needs the owner's approval.
- One claim of the issue comment is corrected: `packages/kontrak` is not imported by `apps/cms`; the dependency runs one way.
- No runtime, SQL, contract or gate change. ADR-0008 (one module) and ADR-0024 (the consumer owns its backend) stand.

### Design-evidence research is complete in its document (issue #596)

The evidence table, the per-artefact verdicts and the synthetic slice that issue #596 asks for were written as a comment on the issue, while [`docs/research-ai-assisted-design-evidence-2026-11-28.md`](docs/research-ai-assisted-design-evidence-2026-11-28.md) still handed that inspection back to the issue. They are now in the document (v0.3.0), checked again at `main` `73da2a40e`.

- Evidence table: what exists (63 design tokens, 11 hand-written and 2 build-time stylesheets, the axe, overflow and profile gates), what is only proposed, and three N/A rows with reasons.
- Verdicts: reuse the existing gates unchanged, propose a `DESIGN.md` narrative, defer a DTCG token file and a pixel baseline.
- The synthetic slice is the `toko` product listing. Negative authorization is marked N/A there because the page is anonymous and its script uses no session; the issue comment had described a revoked customer session that this page never has.
- The slice records the error state as it behaves today: a failed index request degrades to "no results".
- A cost and ownership review is added: no new dependency and no recurring cost; the deferred items are not costed.
- No product code, test, dependency or gate changes.

### PostgreSQL 18.7

Moves the PostgreSQL pin from `postgres:18.6` to `postgres:18.7` (same major) in `compose.yaml`, `compose.production.yaml`, `docker/backup/Dockerfile`, `ops/awcms-one-backup.crontab`, the `local-ci/check-cms` runner and the docs that name the current version. 18.7 (released 2026-11-12) is a large security release that also fixes index-corruption bugs ([release notes](https://www.postgresql.org/docs/release/18.7/)).

- No dump/restore is needed from any 18.x. After upgrading a server that holds data, REINDEX btree indexes on unconstrained `bpchar` columns (not `char(n)`), REINDEX GIN indexes if corruption is suspected, and take a new full backup if incremental backups are used.
- `apps/cms` is untouched: it is the upstream subtree and moves to 18.7 with the next `git subtree pull` (ahliweb/awcms carries the same change upstream).
- `tests/deps-freshness.test.mjs` and `tests/bun-only-deployment-manifests.test.mjs` follow the new pin; the deps-freshness fixtures keep `postgres:18.4` on purpose.

### The per-sync history moves out of AGENTS.md (issue #627)

`AGENTS.md` and its Indonesian mirror are loaded into every agent request, and most of their size (about 168 KB and 178 KB) was one paragraph per `git subtree pull` sync. That history now lives in `docs/subtree-sync-log.md` (with its mirror), moved verbatim and newest first, so the working contract carries rules and not history.

- `AGENTS.md` keeps every rule and divergence entry, the current sync as one line, a short rule for `client-asset-budget.ts` and a new "Lessons every sync applies" list that points into the log.
- `docs/README.md` and its mirror index the new document; mirrors re-stamped with `bun run docs:i18n:stamp`.
- No rule's meaning changes; no code, lockfile or `apps/cms` change.

### CONTRIBUTING states the Bun 1.4.5 floor

The root pin is already Bun 1.4.5 (`packageManager` `bun@1.4.5`, `engines.bun` `>=1.4.5`, `apps/storefront/Dockerfile` `ARG BUN_VERSION=1.4.5`), the latest stable release (19 November 2026). The setup step in `CONTRIBUTING.md` still said `bun --version # >= 1.3.0, per engines.bun`, a floor `engines.bun` no longer has, so a contributor following it could start on a Bun that every `local-ci/*` leg refuses.

- `CONTRIBUTING.md` and its Indonesian mirror: `>= 1.3.0` → `>= 1.4.5`; mirror re-stamped with `bun run docs:i18n:stamp`.
- No code, image, lockfile or `apps/cms` change.

### A formal-document generator: `docs:formal:guide`, `docs:formal:sop`, `docs:formal:check`, `docs:formal:all`

Closes issue #538. Operating documents for a deployed product (a user guide, SOPs) were written and exported by hand, drifted from the screens they describe and had no version history. `tools/dokumen-formal/` builds them as PDFs from structured content files and an organisation profile (name, unit, signatories, numbering, approvals), so the same content renders for different organisations and the result is reproducible.

- **Four new root scripts.** `docs:formal:guide`, `docs:formal:sop` and `docs:formal:all` render PDFs with the Chromium Playwright provides, into a git-ignored `tools/dokumen-formal/out/` (generated PDFs are build artefacts, never committed); `docs:formal:check` needs no browser.
- **A committed manifest.** `tools/dokumen-formal/manifest.json` records, per document and version, the sha256 of the inputs (content, profile, screenshots; renderer and CSS) and of the rendered HTML. `check` fails when content, profile or template changed without regenerating.
- **Draft until approved, then frozen.** A document is a draft (watermark and header) unless the profile holds an approval entry for exactly that document and version, with the approver's name, the date and the hash of what was approved. Changing an approved version's content or the profile makes `check` and `generate` fail and tells the user to start a new version.
- **Deterministic.** The stamped date is the content's own date; the creation date, modification date and document ID Chromium embeds are rewritten to values derived from it. Two runs gave identical bytes. `bun tools/dokumen-formal.ts determinism` repeats that check; the root `bun test` never launches a browser.
- **One dependency entry, no new package.** `@playwright/test` `^1.64.0` (the range `apps/storefront` already uses) is now also a root dev dependency, so root tooling can import it; `bun.lock` gains one line and still holds one `playwright-core`. No existing version changed.
- **The template ships a neutral sample only**, in `tools/dokumen-formal/contoh/`: a guide (draft) and an SOP (approved), with every name marked "(contoh)" and reserved example domains. `template:init` does not touch it.
- **Screenshot capture is not implemented**; the `screenshots/<ref>.png` convention is the extension point, and a capture step must only target a disposable local environment.
- The guide is in [`docs/dokumen-formal.md`](docs/dokumen-formal.md) and its mirror, indexed in `docs/README.md`, with a pointer in `docs/template.md`.

### Gateway outage regression suite, build-profile non-leak check and the upstream adoption record (issue #566)

The resilience work of ahliweb/awcms#1409 (single half-open probe) and #1410 (outcome taxonomy) had been in the tree since the `ff876138` sync, but nothing proved that `commerce`'s own provider clients obey the new breaker rule, and nothing recorded what is and is not adopted. This change adds the proof and the record. No runtime behaviour changes and nothing under `src/` was touched.

- `apps/cms/tests/commerce-provider-outage.test.ts` (no database): for Midtrans, RajaOngkir, Fonnte and Meta, five 5xx answers, timeouts or connection errors open the breaker and the next call never reaches the wire; half-open admits exactly one concurrent caller; a failed probe re-opens; a 4xx about a WhatsApp message hands the probe back; an open breaker is never answered by another provider (WhatsApp, `log` payments, `log` rates).
- `apps/cms/tests/integration/commerce-gateway-outage.integration.test.ts` (PostgreSQL, proven on the CI server): the legacy WhatsApp dispatcher under outage, consent and opt-out decisions unchanged by provider health in upstream mode, and courier lookups served from cache, never poisoning it.
- `apps/storefront/tests/profil-commerce-isolation.test.ts`: the import closure of `berita` and `landing` reaches no shop module beyond seven pinned edges, and the flag-gated push routes are injected for `toko` only. The seven edges (five browser-side, two build-time) are a recorded finding: the shared header and layout mount shop scripts on every profile. They are pinned shrink-only; gating them is a separate storefront change.
- `docs/gateway-resilience-adoption.md` (with its Indonesian mirror): the decision matrix. Upstream #1411 (fault injection, PR #1494) is NOT in the tree yet: the `c8beaf22` sync predates it, so it is recorded as no-go until the next subtree sync.

### The twelve local-ci legs run on the trusted CI server

`AGENTS.md` and `docs/alur-kerja-pengembangan.md` (with their Indonesian mirrors) used to say the `local-ci/*` legs run "on a contributor's own machine, or on AhliWeb's own trusted CI server", as if either host were equally fine. They now name the trusted CI server's runner as the expected host (issue #613), and state three consequences:

- a work machine runs only the cheap gates (typecheck, the contract gates, the root audits, prettier, single unit-test files), and a full `ci:pr` there is a maintainer-recorded exception;
- the runner takes `tools/ci/**` from the default branch, so a PR that changes a leg's runner does not exercise that change in its own run;
- runs are serialised and the runner is shared, so PRs that are ready together go through one integration branch.

No code, gate or branch-protection change.

### Research: readiness verification for the intelligence reference (issue #598)

`docs/research/independent-intelligence-reference-2026-11-28.md` moves to v1.4.0 with an addendum that checks the acceptance criteria of #598 against `main` at `fc60c2c2e`: a fit and gap list per `SITE_PROFILE`, the static-build privacy findings (including that no gate scans the built output for a build token), how a mock contract and regression would cover all profiles, `template:init` and the local-CI legs, the status of the licence register (nothing admitted, nothing pinned), and a recommendation register with status, owner, dependencies, rollback and monitoring.

Research only: no code, schema, test, dependency, ADR or gate status changed, and UAT stays in consumer repositories.

### local-ci/security: the vendored rule set is mandatory, whole and hash-checked

Brings `local-ci/security` up to the 2026-12-06 revision of the internal cross-portfolio standard for the security leg (issue #643). Before, the 203 vendored OpenGrep rules were compared with `tools/ci/sast/rules.lock` only by a unit test, so a leg run on a tree with a missing, altered or extra rule file would still hand the directory to the engine. Now the leg itself refuses.

- The leg checks `tools/ci/sast/rules/` against `rules.lock` before it fetches or runs OpenGrep (`tools/ci/lib/sast-rules.ts`): exactly 203 JavaScript/TypeScript rules and the `LICENSE`, every sha256 equal, and nothing foreign (a fixture, a hand-written rule, a symlink). The nine `yaml/github-actions` rules are required only when the tree has workflows, which it does not (ADR-0021). The baseline generator makes the same check.
- `rules.lock` changes format: a `# commit` header and, per file, a sha256 and the git blob id, both over content with CRLF normalised to LF (a CRLF checkout is not refused; any other change is). The blob ids are unchanged from the old lock, so the files are still byte-identical to upstream's. The lock is read from the checkout that runs the CI code, the directory checked is the tree under test.
- `bun tools/ci/cli/sast-rules-lock.ts` checks by hand; `--write --commit <sha>` regenerates the lock after a deliberate bump and refuses anything but the complete set.
- A rule that fails to load now fails the leg at any level the engine reports it (a "Rule parse error", a schema or YAML error, or any error about a rules-directory file), not only at level `error`.
- `.gitattributes` marks `tools/ci/sast/rules/**` as `-text`.
- No change to `tools/ci/security-baseline.json`. The dispatcher runs `tools/ci/**` from the default branch, so this change is first exercised by a run of `ci:pr` from the PR head the owner chooses to make, and then by the first run after merge.

### The commerce WhatsApp legacy path is removed no later than v0.24.0 (ADR-0061)

This release, v0.23.0, is the first minor release after v0.22.0, which shipped [ADR-0061](docs/adr/0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md). Under that ADR, the removal release for the commerce WhatsApp compatibility adapter and its legacy path ([#394](https://github.com/ahliweb/awcms-one/issues/394)) lands **no later than v0.24.0**, the next minor release. The aliases it introduces, and the migration that drops the two legacy tables, follow no later than v0.25.0.

A derived product that still runs a tenant in `legacy` mode should plan its cutover to `upstream` mode (ADR-0047) before v0.24.0. Every end condition of ADR-0054 D2 stays in force, and `legacy` remains the default until the removal release. This release changes no code, schema or table for it.

## [0.22.0] — 2026-12-01

### The Bun-only gate now covers scripts, the storefront profiles and the queue workers (#469 residuals)

The first #469 gate (`tests/bun-only-deployment-manifests.test.mjs`) covered the root compose files, Dockerfiles and `ops/` scripts and said "Refs", not "Closes", because four things were left out. They are covered now, and a runtime probe exists for the part a static test cannot reach.

- `tests/bun-only-runtime-entrypoints.test.mjs` gates the `package.json` scripts of the root, `apps/storefront` and every `packages/*`: each command is `bun`, `cd`, `bash <file>` or `docker`; a bare package bin only runs as `bun --bun <bin>` (otherwise its node shebang starts Node); `bun run <name>` names a script that exists; no workspace selects Node through `engines.node`, `volta` or a Node `bin`.
- The same file gates the storefront build and serve path for all three `SITE_PROFILE` values: the `serve` script, the `--target=bun` server bundle, every `apps/storefront/Dockerfile` stage on the pinned `oven/bun` image (its `ARG BUN_VERSION` default must equal the root `packageManager` pin), the `SITE_PROFILE` build under `bun run build`, and a CMD equal to the `serve` script.
- The WhatsApp, Mailketing e-mail and Web Push queue workers (plus the commerce, Telegram and domain-event dispatchers) are checked as this repo deploys them: the `apps/cms` script and entry file, the generated crontab line, the `ops/run-job-compose.sh` routing, and the compose `jobs`/`jobs-app`/`migrate` services that build the `jobs` stage of `apps/cms/Dockerfile.production` down to the pinned `oven/bun` image. `apps/cms` is only read, never edited.
- The pure scanners moved to `tests/support/bun-only-scan.mjs` so both gates share one set; `tests/bun-only-deployment-manifests.test.mjs` is otherwise unchanged.
- `bun run deploy:smoke-bun` (`tools/deploy/smoke-bun-runtime.sh`) is an opt-in operator probe: it starts one throwaway container per image and asserts `process.versions.bun` equals the pin and the CMD of the server images starts with `bun`. It needs a Docker daemon and built or pulled images, so it is in no `local-ci/*` leg; `tests/deploy-smoke-bun-runtime.test.mjs` drives its logic against a stub `docker`.

### Weekly systemd timer for the dependency freshness report; the Bun-only manifest gate skips nested agent worktrees

- `tools/ci/systemd/awcms-one-deps-freshness.service` and `.timer` run `bun run deps:freshness -- --strict` every Monday at 06:00 on the trusted host (issue #471), writing the Markdown and JSON record to `~/.local/state/awcms-one-deps/`. A run that is not a clean all-clear leaves the unit failed, which is the weekly signal. An operator installs them like the `ci:watch` units; nothing is installed by this change.
- `tests/bun-only-deployment-manifests.test.mjs` no longer walks `.claude/worktrees/`, the gitignored git worktrees that agent tooling creates inside the checkout. Each is a full copy of the repository, so a local run with such worktrees present failed on upstream's own Dockerfile and compose services under the copies, while CI's fresh checkout stayed green.

### Epic #280: Definition of Done walkthrough

Issue #397 asks for the epic's Definition of Done to be ticked with links. Ticking it blindly would overstate the state of the work, so the new walkthrough gives each of the 20 items a verdict (Met, Met for the template scope, Partial or Not met) with evidence links that resolve in this tree or the embedded upstream tree.

- `docs/aw-business-platform-dod.md` (with its Indonesian mirror) lists the verdicts, what each Partial item lacks, and who owns the remainder: this repository, upstream `awcms`, or the derived product that deploys (ADR-0024). Seventeen items are Met or Met for the template scope; three are Partial (payroll rules, which are upstream design only; the WhatsApp legacy path, due by v0.22.0 under ADR-0054; and staging, UAT and production validation, which belong to the product that deploys).
- Two new evidence pages close what was missing for items 14, 15 and 17: `docs/aw-business-platform-traceability.md` maps every PRD story to its tests and every threat-model control (C-01 to C-41) to its as-built status and regression test, and `docs/aw-business-platform-standards-map.md` maps the components built for the epic to OWASP ASVS, ISO/IEC 27001, PCI DSS and UU PDP with a gap register. Neither is a compliance claim. The largest gap they record, a shopper's data export and erasure path through `commerce`, is tracked as issue #529.
- The threat model no longer says nothing is implemented, and `docs/status.md` no longer calls the epic architecture-only.
- The DoR tracker carries an "Archived" note pointing to the walkthrough; its body is unchanged. The documentation index lists the three new pages.
- No code, migration or setting changes.

### Population and area from the Kepmendagri region decree; BPS removed

The owner stopped the BPS source on 11 November 2026 ("terlalu banyak data yang diperlukan, gunakan Permendagri saja"): one "Dalam Angka" PDF per province, regency/city and district meant tens of thousands of downloads behind Cloudflare, about 39 MB of extracted CSV/JSON already in the repository with most of the country still missing, and hours per province. The figures the platform needs were already vendored and checksummed beside the region dump. [ADR-0053](docs/adr/0053-population-and-area-come-from-the-kepmendagri-region-decree-not-bps.md) supersedes [ADR-0051](docs/adr/0051-bps-population-statistics-are-versioned-global-reference-data-stored-exactly-as-published.md).

**Breaking for anyone who imported BPS figures:** after `bun run db:migrate`, every BPS dataset and figure is deleted, and the age group, religion, occupation, income and expenditure dimensions, the `ribu_jiwa`/`rupiah` units and all district/village figures no longer exist. Nothing in this repository read them (no API, no screen), but a derived application that queried `awcms_idn_population_datasets`/`awcms_idn_population_stats` directly loses them.

- New migration `apps/cms/sql/883_awcms_idn_population_kepmendagri_source.sql` (next free in the `880`-`899` band is now `884`): deletes the BPS rows, replaces `sql/882`'s BPS-only CHECKs with ones for the decree source only, admits an `area` figure in `km2`, widens `value` to `numeric(14,3)` so BIG's three decimals are stored unrounded, and adds `source_files`. `sql/882` is unchanged.
- `bun run idn-population:import` now reads the vendored `wilayah_penduduk.sql` (persons per Kepmendagri No 300.2.2-2138 Tahun 2025) and `wilayah_luas.sql` (area from Badan Informasi Geospasial) offline, after checking both against `manifest.json` and `checksums.sha256`, and writes one dataset: 552 provinces and regencies/cities, 2,208 figures (total, male, female, area). It takes no `--dataset`/`--all-pending` any more; re-running over identical bytes is a no-op. `bun run idn-population:activate` is unchanged.
- To serve the figures: `bun run db:migrate`, then (with an active region dataset) `bun run idn-population:import -- --commit` and `bun run idn-population:activate -- --dataset <code> --commit`.
- Removed: `apps/cms/data/idn-population/` (3,812 BPS datasets), the root `tools/bps-population/` pipeline, its tests and fixtures, and the `BPS_CACHE_DIR`/`BPS_ARCHIVE_REMOTE`/`pdftotext`/`rclone` needs that came with them. About 40 MB of tracked files leave the repository.

### ADR-0054: the commerce WhatsApp legacy-path backstop moves to v0.22.0

Upstream `awcms` ADR-0133 section 6 removes commerce's WhatsApp compatibility adapter and legacy path "no later than the second minor release of the downstream template after the one that first ships `upstream` mode", and requires a new ADR with a new date if the end conditions are not met by then. `upstream` mode and the guarded cutover first shipped in v0.17.0, so the backstop fell due at v0.19.0 and was missed. The conditions (every tenant in `upstream` mode, zero non-terminal legacy rows, retention elapsed, then removal and a final table drop) concern tenants that derived products own, not this template (ADR-0024), so they cannot be evidenced here.

- [ADR-0054](docs/adr/0054-the-adr-0133-whatsapp-legacy-path-backstop-moves-to-v0-22-0.md) records the new date: removal no later than the second minor release after v0.20.0, v0.22.0, with the same five end conditions, the evidence the removal PR (issue #394) must carry, and the procedure a derived product follows before then (`bun run commerce:whatsapp:cutover` per tenant, drain the legacy queue). A miss of the new date needs another ADR, not a silent slip.
- No code, migration, table or setting changes: every tenant keeps working in its current mode, and `legacy` stays the default. Operators of derived products should plan the per-tenant flip against v0.22.0.
- ADR-0047 carries an "Amended by ADR-0054" note beside its backstop text; the ADR index lists the new record.

### A versioned CRM KPI contract awaits owner sign-off before any projection code

Issue #464, docs only. `docs/crm-kpi-contract.md` (with its Indonesian mirror) specifies the lead funnel from `crm_leads` stage categories, conversion from the verified commerce facts of #463, first-touch campaign attribution with a lookback, staff first-response SLA in business minutes, denominators, zero-denominator and small-cell suppression, the no-PII rule, formula-safe CSV exports, and a proposed set of response shapes that is deliberately **not** added to the OpenAPI document (route parity is untouched). Its section 11 is the owner sign-off checklist that gates every projection, route and dashboard. `docs/README.md` and `docs/status.md` link it and list the projections and the dashboard as not here yet. No code, migration, endpoint or screen changed.

### A CRM prospect can be confirmed as a commerce customer, only from verified commerce facts

Issue #463 (ADR-0056, proposed). `commerce` is now the customer authority for upstream `crm_leads` and reaches it through `CrmLeadPort` only (an optional `crm_lead` capability, one composition root in `src/lib/composition/`).

- **Confirm**: `POST /api/v1/commerce/crm-lead-links` needs `commerce.crm_lead_links.create` **and** `crm_leads.conversions.approve` (the port checks nothing, so the route asks for both). The caller names the lead and the customer; the server reads the evidence: a registration whose e-mail the shopper proved by OTP, or a paid order of that customer. A guest row, an unpaid, deposit-only or cancelled order, another customer's order and an erased customer (for either evidence kind) or a fully returned order are refused (`409 CRM_EVIDENCE_NOT_VERIFIED`). Nothing is matched on phone, e-mail or handle, and no consumer converts anything. A replay returns the existing link and publishes nothing; the same evidence for another lead is `409`; another tenant's lead or customer is `404`.
- **Reverse**: `POST /api/v1/commerce/crm-lead-links/{id}/reverse` (`commerce.crm_lead_links.approve`, high-risk, plus the CRM key) reverses the CRM conversion through the port. Three consumers (`order_cancelled`, `refund_settled` only when every line is fully returned, and `payment_reversed` only when the order is now `refunded`) flag a link `reversal_pending`; they run as the worker role, which holds no privilege on the `crm_leads` tables, so a person applies the reversal (the limit is stated in the ADR; a scheduled reconciler is a follow-up).
- **Storage and events**: one table (`sql/1069`: opaque lead and conversion ids, RLS FORCE, guard trigger, never deleted, column-only worker update), three permissions (`sql/1070`, no screen yet), two versioned events (`awcms.commerce.customer.registered`, published for a verified registration only, and `awcms.commerce.customer.converted`, with the lead's first source), both ids only. The table is in the shopper export and erasure registry (exported, retained) and in the retention and subject-data descriptors.
- **Not changed**: no new customer master, no change to segments or campaigns, no CRM table is read or granted from commerce.

Both routes also honour `crm_leads`' own off switches (`503 CRM_LEADS_DISABLED`, `403 INTERACTIVE_SESSION_REQUIRED` for a machine credential, `409 CRM_LEADS_TENANT_DISABLED`) before calling the port. A port `replayed` with no commerce link is refused as `409 CRM_EVIDENCE_REUSED`.

The DB-backed suite `commerce-crm-lead-link.integration.test.ts` passed 12 of 12 against a scratch PostgreSQL 16 and also runs through local CI.

### Shoppers can export and erase their personal data, and staff can on their behalf

Issue #529 (ADR-0055). The upstream subject-data engine cannot bind a commerce customer (ADR-0016 D1: no tenant-user, identity or profile id), so `commerce` owns a subject-rights flow keyed by the customer id. Every customer-keyed descriptor keeps `unreachableBySubject`, and its rationale now names the flow.

- **Shopper**: `/akun/privasi` (toko profile) and `POST /api/v1/commerce/storefront/account/privacy/{otp,export,erasure}`. A bearer session plus a fresh one-time code of its own purpose (`subject_export`, `subject_erasure`). The export is a versioned JSON bundle returned once and never stored (secrets redacted, an `unanswered` section, `Cache-Control: no-store`). The erasure needs an `Idempotency-Key`, deletes personal rows (sessions, codes, wishlists, addresses, campaign recipients, push data), anonymises the identity and the text the shopper wrote with per-row-unique sentinels, marks it `erased_at`, retains orders, documents, returns, refunds and both ledgers, and revokes every session. It is refused (`409 ERASURE_REFUSED`) while an order, booking, stored-value balance, refund or affiliate payout is open, without consuming the code.
- **Staff**: a Privacy column and a requests panel on `/admin/commerce-customers`; `commerce.customer_subject_requests.{read,export,delete,approve}` (migration `sql/1068`); an erasure is maker/checker, each person with a fresh step-up.
- **Storage**: `sql/1066` (the evidence table: counts and codes, immutable once decided, worker `SELECT` for the lifecycle dry-run), `sql/1067` (`erased_at`, the OTP purposes).
- **Contract**: seven operations in `commerce.openapi.yaml`; the three storefront routes are in `CUSTOMER_BEARER_BODY_ENDPOINTS`. The admin client bundle grows (asset budget re-measured).
- **Not settled**: counsel's confirmation of the retention legal bases and the owner's confirmation of the refusal rules (proposals in the ADR); the upstream descriptor-declared subject kind (text in the ADR's appendix A, not opened from here); WhatsApp message rows matched only by a phone value.

The DB-backed integration suite (`commerce-customer-subject.integration.test.ts`) and the real-browser e2e (`akun-privasi.e2e.ts`) run through local CI only and were not executed where this change was written.

Review refinements: the export no longer discloses staff stamps or the staff-typed reason of a request row; the data-request code mail has its own template naming its purpose; the privacy POST routes are rate limited per account; a retried `decide` by the same approver replays; the stored-value refusal also counts disabled accounts; and the e-mail copies in the `email` module's outbound log are named as not reached.

Review follow-ups: an erasure now suspends the shopper's affiliate account so the public referral code stops earning; the shared POS walk-in customer is refused as `NOT_A_PERSON`; the retention projector no longer re-creates an erased shopper's row; every staff stamp is kept out of the export; concurrent requests with one `Idempotency-Key` serialise on an advisory lock; `/akun/privasi` reads a `401` after an ambiguous attempt as "erased".

### Sync `apps/cms` to upstream awcms `f0182930` (six new modules, retired local divergences)

The embedded `apps/cms` subtree moves from upstream `45a139fa` to `f0182930` (still AWCMS v10.11.0), pulled with a merge commit. Upstream now registers 40 modules (41 here, with `commerce`) and ends at `sql/394`; no migration collides with this repo's `880`-`883` and `901`+ bands.

- New upstream modules, all inert or behind their own flags until an operator enables them: `website_engagement`, `social_publishing`, `crm_leads` (with `CrmLeadPort`), `crm_follow_up`, `telegram_engagement` and `omnichannel_inbox` (with operator screens). Also the Meta multi-WABA and StarSender WhatsApp senders on the one queue, multi-Mailketing accounts, the capacity and load-test tooling of ADR-0161, and the worker-callable Booking confirm and cancel (`sql/388`).
- Four local divergences retire because upstream adopted them (ahliweb/awcms#1300, #1302, #1310): the data-lifecycle `::timestamptz` casts, the `numericText` CSV option, the numeric migration-order assertions and axe type alias, and the booking `TRUNCATE ... CASCADE` edits. The commerce refund-compensation table now sits in upstream's validated non-payroll table-name registry instead of a local export. The five commerce date-cursor lifecycle descriptors declare `cursorColumnType: "date"`, which upstream's engine now requires (they stay purge-only).
- Operator note: a host that runs upstream's `run-job.sh` must redeploy it with the regenerated `awcms-jobs.env-global` and `awcms-jobs.env-scoped` (fail closed otherwise); the compose path is unaffected. Booking consumers still need the application role for `domain-events:dispatch` because their reservation READ is not covered by upstream's worker function (ADR-0045 note).
- `AGENTS.md` (and its mirror) record the sync, the retired divergences and the lessons; `ADR-0045` carries a dated update on the worker path.

### Cross-provider WhatsApp acceptance matrix and staging runbook (issue #466, template side)

The template-side half of the tenant-configurable default WhatsApp provider acceptance work. No product code, migration or setting changes.

- `tests/template-tanpa-starsender.test.mjs` proves the template never selects StarSender or ships a provider key: no env example or compose file sets `WHATSAPP_PROVIDER=starsender` or `WHATSAPP_STARSENDER_ENABLED=true`, `template:init` for each of the three build profiles leaves the same true, and the neutral seed profiles name no provider and no real number.
- `apps/cms/tests/integration/commerce-whatsapp-sender-matrix.integration.test.ts` (needs `DATABASE_URL`) drives commerce's `upstream` mode through a mock provider: the sender is pinned on queued rows across a default switch, an unusable or switched-off default is refused with no reroute, another tenant's sender id is refused, and events and audit carry the masked recipient only. `apps/cms/tests/commerce-whatsapp-sender-matrix.test.ts` pins the pure side (a refusal is returned, commerce passes no sender and names no provider).
- `docs/deployment.md` (and its Indonesian mirror) gains the staging runbook: StarSender risk acknowledgement, enrolment, token rotation, disable and rollback, manual Meta selection and fail-closed behaviour. Campaign multi-sender rows stay pending on #458.

### ADR-0059: third-party outage and failover ownership

Records, as documentation only, what `commerce` does when a third-party provider is down (issue #563). The policy is per operation (read-only shipping quote, e-mail and WhatsApp, payment session and refund, inbound webhooks), automatic cross-provider failover stays off by default, and an unknown financial outcome is settled by reconciliation or a human, never by another provider. Ownership is stated: `commerce` owns the Midtrans and RajaOngkir rules and state, upstream `awcms` owns reusable contracts, tests and metrics (its ADR-0169 defers the integration hub), and derived consumer repositories own their adapters, credentials, acceptance testing and rollout.

- ADR-0059 clarifies ADR-0017 without reversing it; a pointer is added to ADR-0017, the ADR index, `docs/status.md` and `docs/arsitektur.md`, each with its Indonesian mirror.
- No code, migration, OpenAPI path, environment variable, flag or service changes. Follow-up verification is tracked in #564, #565 and #566.

### `audit:data-pribadi` — a personal-data scan gate for the git tree

A new root gate, `bun run audit:data-pribadi` (issue #533), scans every git-tracked file for personal data that is usually pasted by accident into fixtures, snapshots, logs and issue text.

- Five generic categories: a national-identity-number-shaped number, a mobile number, an e-mail address outside the placeholder domains, a cloud-drive link carrying a file id, and a tracked spreadsheet/CSV/archive/log/snapshot file.
- Findings print as `path:line` under a category heading and **never the value**, so the gate cannot copy a leak into CI logs.
- False positives live in `packages/gerbang/data-pribadi-allowlist.json`, one entry with a reason each; an entry that covers nothing fails the gate so the list cannot rot.
- `apps/cms/**` (the upstream subtree) is skipped, except for sub-paths a derived product declares in `OWNED_SUBTREE_PATHS`. Patterns, placeholder domains and reserved prefixes are data in `packages/gerbang/lib/data-pribadi-config.mjs`, so a derived product tunes them without editing the scanner.
- `--history` is an opt-in diagnostic over past commits' added lines; it is not part of CI and always exits 0.
- Wired into `local-ci/check-toko` beside the other root audits.

### audit:graf fits derived products: code-only graphs, tracking lists and a subtree allow-list

`bun run audit:graf` assumed a document-and-code graph and a subtree that no derived product ever touches (issue #534). With the template's own tracked graph and no `STATUS.md`, behaviour is unchanged.

- **Code-only graphs.** When `graphify-out/STATUS.md` exists, a hub-name fallback community label is reported as a note instead of a failure. A placeholder label, a missing name or a report/graph mismatch still fails, and a graph without `STATUS.md` fails for a fallback label exactly as before.
- **Tracked artefacts follow the skill's table.** Three explicit lists in `packages/gerbang/lib/graf-checks.mjs`: `graph.json` and `GRAPH_REPORT.md` required; `STATUS.md`, the label sidecar, `manifest.json` and `cost.json` optional (so a product that leaves the last two untracked, as the skill's table says, passes); anything else refused.
- **`SUBTREE_ALLOWLIST`** (default empty): `{ prefix, reason }` paths under `apps/cms/` a derived product owns and may extract into its root graph. One list drives the `.graphifyignore` check (default-deny `apps/cms/*` plus re-includes), the no-subtree-node check and the staleness candidates. The subtree's own graph directory can never be listed.

### A derived product disables CI leg groups through one config file

`tools/ci/legs.ts` kept one fixed table, so a repository derived from the template that did not run a group (for example the `template-*` legs, meaningless once initialised) had to edit the table itself and conflict at every template sync, with nothing pinning the set of posted contexts against its branch protection.

- The inherited table is now `TEMPLATE_LEGS`; `LEGS` is that table minus the groups listed in the new `tools/ci/derived-product.ts` (`DISABLED_LEG_GROUPS`, empty in the template, so `LEGS` and `LEG_CONTEXTS` are unchanged there). An unknown group name throws.
- A disabled leg is absent from `bun run ci` and `ci:pr`, and `--leg <context>` or a `ci:*` shortcut for it stops with `Unknown leg context`.
- `tests/local-ci-legs.test.mjs` pins the template's exact contexts and a filtered configuration.
- Documented in `docs/template.md` and `docs/alur-kerja-pengembangan.md`.

### Commerce operations declare `429`, `Retry-After` and `Idempotency-Key` where their handlers apply them (#557)

Upstream's contract-parity test (ahliweb/awcms#1385) wants the public contract to say `429` (with `Retry-After`) and the `Idempotency-Key` header exactly where a handler applies them. The `commerce` OpenAPI fragment now does, for about a hundred operations, each checked against its handler:

- `429`: an operation whose handler rate-limits declares the shared `RateLimited` response (or `RateLimitedNoRetryAfter` where it sends no header); an operation that already declared an inline `429` keeps its description and gains the `Retry-After` header. `POST /commerce/orders/{id}/payments` and `POST /commerce/pos/orders` describe the stored-value lookup throttle they really answer.
- `Idempotency-Key`: the required `IdempotencyKey` component on the owner operations whose handler requires the header (affiliate commissions, campaign send/cancel, gateway reconcile) and `IdempotencyKeyOptional` on the storefront operations where the key is optional (address create, order cancel, payment confirmation, review, conversation, message, OTP verify). The prose that said the shared component was "required, wider" is replaced.
- `requireIdempotencyKey` in `expense-http.ts`, `documents-http.ts` and `booking-adapter-http.ts` is now a one-line forward instead of a bare `export { x } from`, so the static scan can see the header read of `register-http.ts`. No behaviour change.
- `apps/cms/tests/support/commerce-contract-parity-exemptions.ts` shrinks from about 100 entries to one, `POST /commerce/quotations/{id}/convert`, whose limiter the scan reaches only through a stored-value tender branch that conversion never takes. `AGENTS.md` (and its mirror) record it.

No runtime change. The bundle and the API reference are regenerated.

### Commerce OpenAPI declares the payment-proof and saved-address request bodies (#571)

`apps/cms/openapi/modules/commerce.openapi.yaml` now declares a `requestBody` on `POST .../orders/{orderCode}/payment-proof/upload-sessions` and its `finalize` operation (the shape the storefront client sends; optional, because both handlers answer `503 MEDIA_UNAVAILABLE` today and read no body), and a real `CommerceAccountAddressRequest` schema on `POST .../account/addresses`, derived from `validateAccountAddressInput` (required `label` and `postalCode`, the length bounds the validator enforces). The bundle and the API reference are regenerated. No runtime change.

### Freeze the storefront's browser calls as a consumer contract

Issue #556 extends the frozen consumer-contract slice of #555 (ADR-0058 D2, audit F-01) from the storefront's build-time reads to the operations it calls in the browser. `apps/cms` and `apps/storefront/tests/fixtures/` are untouched.

- `tests/fixtures/storefront-consumer-contract.json` (schema version 2) gains 53 `phase: "browser"` operations from `apps/storefront/src/lib/**` and `src/scripts/**`: 49 `kirimPermintaan` calls, the three newsletter calls and the page-view beacon. Per profile: `toko` 53, `berita` 4, `landing` 1.
- Responses keep the additive-superset rule. Request bodies and parameters follow the reverse rule: the provider must keep accepting what the storefront sends, so a new required field or parameter, a removed property or a narrowed type, enum, format or bound fails the gate.
- Each browser operation records its auth, the query and header parameters it sends, its Idempotency-Key behaviour and its negative cases (`204`, `401`, `404`, `409`, `429`) with evidence in the storefront source. A `429` the bundle does not declare is marked pending upstream (awcms#1385, issue #557), not invented.
- The source scan fails on a new `kirimPermintaan` call, a new direct transport, any other `fetch`, `sendBeacon` or `XMLHttpRequest` in the storefront source, and a bearer call that left the session-clearing wrapper.
- The two payment-proof upload operations send a body that the bundle does not declare; they are named in `REQUEST_BODY_UNDECLARED`, and the gate fails when the bundle starts declaring it so the exemption cannot go stale.
- Mutation tests prove each new check can fail. Docs: the audit report and `docs/pengujian.md` (with Indonesian mirrors).

### Freeze the storefront's build-time reads as a consumer contract

The storefront's build-time reads of the CMS were checked against nothing: a response change arriving in a subtree sync reached `astro build` before anyone saw it (audit F-01). Issue #555 freezes them (ADR-0058 D2, at the repository root, `apps/cms` untouched).

- `tests/fixtures/storefront-consumer-contract.json` freezes the 20 operations the storefront reads while building, per profile (`toko` 20, `berita` 13, `landing` 5), with their transitive schemas. `tests/storefront-consumer-contract.test.mjs` (in the root `bun test`, so `local-ci/check-toko`) checks them against the committed OpenAPI bundle with the additive-superset rule of `api:consumer-contract:check`: the provider may add, never remove or narrow.
- A source scan of `apps/storefront/src` fails when a new build-time read appears that is not in the slice, so the slice cannot drift silently. `GET /theming/{tenantCode}/tokens.css` is named as out of the bundle (audit F-07) with a reason; no schema is invented for it.
- `bun run contract:storefront:check` runs the same checks; `bun run contract:storefront:generate --reason "<why>"` re-freezes deliberately, and the reason belongs in the PR.
- Two differences from `apps/cms`'s script, on purpose: only the consumed methods are frozen, and documentation-only keys are ignored so rewording is not a contract change.
- The format carries `phase: "build"` per operation so issue #556 can add browser calls to the same file.

### Gate: storefront stub fixtures are judged against the OpenAPI response schemas

Issue #553 (audit finding F-02, ADR-0058). Every file under `apps/storefront/tests/fixtures/awcms` is now validated against the matching response schema of the committed OpenAPI bundle (`apps/cms/openapi/`, read only) by `tests/fixture-skema-openapi.test.mjs`, which the root `bun test` of `local-ci/check-toko` runs. No database, no network, no build.

- An explicit reviewed map (`tests/support/fixture-skema-mapa.mjs`) names the operation of each fixture; an unmapped fixture, or a mapped operation missing from the bundle, fails. Subset fixtures name the required fields they omit and why; lookup tables are judged as the responses the stub builds from them; stub configuration and the raw CSS file are listed as not-a-response with a reason.
- An undeclared property is an error (the schemas rarely close their objects, so the gate closes them with `unevaluatedProperties`).
- Known violations stay green only as dated, reasoned exceptions that point at #554 (F-03 to F-05) and fail once they match nothing or pass their review date (15 December 2026). The first run also found two violations the audit did not list: `own_work` in `media-objects.json` and four `videoNews` fields the spec does not declare in `blog-posts.json`; both are recorded as exceptions N-01 and N-02 for the owner to triage.
- New root `devDependency`: `ajv@^8.20.0` (already in `bun.lock` transitively; `ajv/dist/2020` for the OpenAPI 3.1 bundle). The YAML bundle is parsed with Bun's built-in `Bun.YAML.parse`, so no YAML package is added.

### The landing profile builds without CMS credentials

A `SITE_PROFILE=landing` storefront build with `AWCMS_API_URL` unset no longer fails: one helper, `buildsWithoutCms()` (`apps/storefront/src/lib/awcms/tanpa-cms.ts`), answers true only for that combination, and the build-time readers the landing profile reaches return their empty value without a network call: the static page list (empty) and a single page (`null`), the site identity (defaults plus `SITE_NAME` / `SITE_DESCRIPTION`), the store settings (empty settings) and the media public origin (unconfigured). The page set is the profile's own pages and `/csp.json` is still derived.

- No change for `toko` and `berita` (a missing `AWCMS_API_URL` still fails with the existing message) or for `landing` with a CMS configured; `client.ts` is untouched.
- `PUBLIC_AWCMS_ORIGIN` stays required on every profile because it is also the CSP `connect-src`.
- `apps/storefront/tests/tanpa-cms.test.ts` pins the helper and each reader's early return with every `fetch` forbidden.

### A hung local-CI step now times out instead of hanging the run

`tools/ci/lib/exec.ts` ran every step with no wall-clock limit, so one step that never ended (a container that never became healthy, a browser that never exited) hung `bun run ci` / `ci:pr` forever, held the run lock and left no status posted. The `check-cms` leg, the longest, was the most exposed.

- `run()` takes an optional `timeoutMs`. On expiry the step's whole process group (it now leads its own group) gets `SIGTERM`, then `SIGKILL` after a grace period, and the result carries `timedOut`. A step with no budget behaves exactly as before.
- Every runner passes a generous budget per step (for example 60 minutes each for `apps/cms`'s `bun run check` and its integration suite) and fails the leg with `<step> timed out after N s`. The leg still returns an outcome, so the `local-ci/*` failure status is posted, the lock is released and `check-cms` removes its container.
- `LOCAL_CI_TIMEOUT_SCALE` multiplies every default for slow machines; it is documented in the root `.env.example`, and an invalid value is refused rather than read as "no limit".
- The gitleaks step checks `timedOut` first: its exit code 124 would otherwise have been read as "no leaks" under its 0/1/2 convention.

### Tests for unknown gateway and refund outcomes

Issue #564 adds deterministic failure tests on real PostgreSQL (two tenants, FORCE RLS) for payment-gateway session creation, status polling, webhook settlement and gateway refunds, with zero-double-financial-effect invariants: timeouts before and after provider acceptance, lost acknowledgements, 429/5xx/malformed answers, concurrent duplicates, late paid webhooks after expiry, reordered and duplicate events, a crash after a refund provider accepted, and cross-tenant denial. One production fix: a Midtrans refund answered with `status_code` "202" ("Refund denied by the bank") was booked as succeeded, settling the refund leg and reversing the ledger for money the customer never received; now only "200" is succeeded, "201" pending, and every other code a failure.

- `apps/cms/tests/support/fake-payment-gateway.ts` is a stateful fake provider that remembers what it did, so a test can tell "the caller saw a failure" from "the provider did nothing".
- The Midtrans refund mapping fix (case K4) is covered by an active regression test. Three further reproduced cases are recorded as skipped tests (`RUN_KNOWN_DEFECTS=1` runs them) with follow-up issues, not fixed here: a provider-paid session is expired without asking the provider (K1), and a late `pending` webhook regresses a paid session, blocking a balance session (K2, K3).
- `docs/pengujian.md` (and its Indonesian mirror) gains a short section on running them.

### The release step can rewrite declared version mirrors

An image built from a subfolder alone cannot read the root `package.json`, so a product version shown inside it needs its own copy, and a hand-edited copy drifts. `tools/rilis.mjs` now reads `tools/version-mirrors.json` (issue #536): each declared mirror is a file plus a regular expression with one capture group, and `--apply` rewrites the captured text to the new version after the root `package.json` bump, in the same release change.

- The template ships an empty list, so its release flow and output are unchanged.
- Every rewrite is planned in memory first, in the preview too. A missing file, a pattern that matches nothing or more than once, or a captured value that is not `X.Y.Z` refuses the release with the tree untouched.
- `tests/version-mirrors.test.mjs` fails when a declared mirror differs from the root version. The logic lives in `packages/gerbang/lib/version-mirrors.mjs`; see [`docs/rilis.md`](docs/rilis.md).

### A stale-bearer 401 on checkout, gateway session and review clears the stored session

`createOrder`, `createGatewaySession` and `submitReview` send an optional bearer but sat outside the session-clearing path, so an expired token showed a generic error and stayed in `localStorage`, contrary to the bearer-session rule. Issue #570 routes a `401 UNAUTHENTICATED` of these three calls through the same clearing (`hapusSesi`) as the `akun-klien.ts` calls, only when a bearer was actually sent; guest checkout is unchanged.

- Unit tests per call in `apps/storefront/tests/toko-klien-sesi-401.test.ts`: bearer plus 401 clears, no bearer plus 401 leaves the session, success unchanged.
- The #556 consumer-contract slice now states `session-cleared` for the three 401 cases with evidence in `toko-klien.ts` (it pointed at `akun-klien.ts`, which these calls never went through); the fixture is regenerated.

### Storefront fixtures and types follow the OpenAPI schema (F-03 to F-05)

Issue #554, after the gate of #553. The stub fixtures and storefront types no longer claim what the provider does not send: `downloadLink` is gone from the products fixture and from `CommerceProduct`; `store-settings-public.json` gains `payment.tax.mode` and loses `shipping.courier` (the live route sends only `courierEnabled`, so the `courier?` type member goes too and the stub quotes every courier it has rates for); the regions fixture uses `regionType: "regency"`, which is what the provider emits for a city; `media-objects.json` uses `copyrightStatus: "owned"`.

The exceptions F-03, F-04, F-05 and N-01 are deleted from the gate's map. N-02 (`videoNews` fields `title`, `caption`, `durationSeconds`, `sourceLabel`) stays as the one exception: the provider emits and the storefront renders them, so it is an upstream spec gap to be reported to `ahliweb/awcms`, not a fixture defect.

### Sync `apps/cms` to upstream awcms `ff876138` (single-probe circuit breaker, contract lint, narrowed worker grants)

The embedded `apps/cms` subtree moves from upstream `765e52c7` to `ff876138` (53 upstream commits, AWCMS v10.12.0 still), pulled with a merge commit. Upstream keeps 40 registered modules (41 here, with `commerce`) and ends at `sql/415`; no migration collides with this repo's `880`-`883` and `901`+ bands. No Bun change (`apps/cms` stays on `bun@1.4.4`).

- Upstream: the circuit breaker reserves one half-open probe per call (`canAttempt` is gone, `tryAcquire`/`wouldAllowAttempt` replace it); `/login` gains the second-factor and pre-session MFA enrolment steps; the worker's `UPDATE` on `awcms_email_messages` is narrowed to the dispatcher's columns (`sql/415`); `api:contract:lint` (ajv) and a `nullable`-without-`type` hygiene gate join `bun run check`; `429`/`Retry-After`/`Idempotency-Key` must be declared where a handler applies them; the payroll look-alike registry, the delivery-queue health view, the typed third-party outcome taxonomy, the deployment brand token override and the held-back dependency register arrive.
- `commerce` follows the breaker change: the Fonnte, Meta WhatsApp, Midtrans and RajaOngkir clients reserve the probe per call and release it in a `finally`, the WhatsApp and customer-push dispatch gates only peek, and the customer-push dispatcher defers a send the breaker refused (no attempt row, no retry spent) instead of booking it as a failed attempt.
- `commerce`'s OpenAPI fragment declares six nullable `$ref` fields as `oneOf: [{ $ref }, { type: "null" }]`; they were silently not nullable under OpenAPI 3.1 and `api:contract:lint` rejected them.
- One new standing divergence: about a hundred `commerce` operations do not yet declare `429`, `Retry-After` or `Idempotency-Key` where their handlers apply them (issue #557). They are pinned by exact name in `apps/cms/tests/support/commerce-contract-parity-exemptions.ts`, which must be empty again when #557 lands.
- The client asset budget rises to 560,600 B (measured 560,462 B) for upstream's `/login` steps; `commerce` added no browser byte.
- `AGENTS.md` (and its mirror) record the sync, the divergence and the lessons.

### ADR-0061: the commerce WhatsApp legacy-path backstop moves to v0.24.0

ADR-0054 (above, first released here) set the removal of commerce's WhatsApp compatibility adapter and legacy path at no later than v0.22.0 and required a new ADR, before the v0.22.0 tag, if the five end conditions were not evidenced by then. They are not: issue #394 is open and not started, no derived product has attested that its tenants are in `upstream` mode with a drained and purged legacy queue, and ADR-0054 itself was not on `main` when v0.21.0 was published, so the v0.21.0 release notes never carried the notice its D7 promised.

- [ADR-0061](docs/adr/0061-the-commerce-whatsapp-legacy-path-backstop-moves-to-v0-24-0.md) (owner decision, 1 December 2026) moves the backstop: the removal release lands no later than v0.24.0, the second minor release after this one, and the API aliases and the migration that drops the two legacy tables follow no later than v0.25.0. **One more minor release (v0.23.0) remains before the backstop release.**
- It records, condition by condition, what is evidenced and what is not, and who owns the missing evidence: each derived product for its own tenants (ADR-0024), this template for the removal work of issue #394. The five end conditions, the evidence the removal PR must carry and the per-tenant procedure of ADR-0054 are unchanged.
- This supersedes the sentence in the ADR-0054 entry above that tells operators to plan the per-tenant flip against v0.22.0: plan it against v0.24.0 (`bun run commerce:whatsapp:cutover`, runbook in `docs/deployment.md`).
- No code, migration, table or setting changes: every tenant keeps working in its current mode, and `legacy` stays the default. A third postponement would also have to decide whether the template keeps carrying the legacy path at all (ADR-0054 D6).
- ADR-0054 and ADR-0047 carry an "Amended by ADR-0061" note; `docs/status.md`, the Definition of Done walkthrough, the standards map and the ADR index state the new date.

## [0.21.0] — 2026-11-28

### Customer-bearer storefront account routes are reachable behind the body-authentication middleware

`apps/cms`'s middleware refuses every body-carrying `/api/` request unless it holds a staff session or a machine credential (`refuseUnauthenticatedApiBody`). A shopper's `cs_` bearer session (ADR-0016) is neither, so the fifteen mutating `customerBearer` operations under `/api/v1/commerce/storefront/account/` (addresses, wishlist, profile `PATCH`, push subscriptions and preferences, conversations and messages, affiliate, logout) were answered `401 AUTH_REQUIRED` before their handlers ran. Handler-level tests and `api:spec:check` never saw it.

- Declared in a new `CUSTOMER_BEARER_BODY_ENDPOINTS` registry (`api-body-auth-boundary.ts`), not in `SESSION_FREE_BODY_ENDPOINTS`: eight of those handlers read the body before their own session check, so exempting them would have opened body parsing to anonymous callers.
- `middleware.ts` authenticates them with the new `refuseUnauthenticatedCustomerBody`: tenant resolved as the storefront routes do, a read-only live-session lookup (`findLiveCustomerSession`, split out of `requireCustomerSession`), `401 UNAUTHENTICATED` carrying the storefront CORS headers otherwise, so the browser can read the status and clear the stored session.
- `apps/cms/tests/customer-bearer-body-boundary.test.ts` holds the registry equal to the OpenAPI `customerBearer` body operations and the route files; a new customer route that is neither registered nor session-free fails the test.
- The DB-backed check (`commerce-customer-auth.integration.test.ts`, `findLiveCustomerSession`) is gated on `DATABASE_URL` and was not executed where this change was written.

AGENTS.md records the new local divergence in `apps/cms`.

### Take the astro advisory fixes

`bun audit --audit-level=low` reddened `local-ci/check-toko` and `local-ci/security` for every PR. Two astro advisories were behind it (a third, picomatch `GHSA-fc5q-39xc-vjpf`, was first mitigated here by a local patch and was then withdrawn upstream; see the 32863de8 sync changeset).

- **astro `GHSA-mh32-jxcr-mh9f`** (low, XSS via attribute injection in dynamic tag names, `<=7.4.4`) and **`GHSA-r3h5-4585-7x3w`** (moderate, `@astrojs/node` image endpoint reads a case-variant sibling of the output directory, `<=11.1.11`) are closed by bumping within the major: `apps/storefront` now declares `astro` `^7.4.12` and `@astrojs/node` `^11.1.13`, and the root `bun.lock` resolves `astro@7.4.12` and `@astrojs/node@11.1.13` for the whole workspace.

### A reading-preferences panel on every public page of every profile

The storefront (`toko`, `berita` and `landing`) now carries a small floating button at the bottom-left that opens a "Pengaturan Aksesibilitas" panel (issue #539, ADR-0057). A visitor can choose a larger or extra-large text size, high contrast, monochrome, dyslexia-friendly text (a plain sans font with WCAG 1.4.12 spacing), underlined or highlighted links, and reduced motion, or reset everything. It is a set of display preferences, not an overlay: it never rewrites content, loads no third-party code, makes no request and claims no compliance. The choices live only in the visitor's `localStorage` (`awcms-a11y`) and are never sent to the server.

- A new same-origin classic file `apps/storefront/src/pages/a11y-early.js.ts` applies the stored choices before first paint, so there is no flash; the CSP is unchanged (no inline script or style, no new origin).
- With nothing stored, `prefers-reduced-motion` and the new `prefers-contrast: more` apply through CSS, so a visitor without JavaScript gets them too; high contrast is never applied under `forced-colors: active`.
- The OS reduced-motion rule in `global.css` now stands down once the visitor has an explicit stored choice; the two smooth-scroll calls (`/produk`, `/cari` pagination) and the news ticker's pulse obey the choice.
- At the largest text size, and with dyslexia spacing, on a 360 px phone the layout defects that appeared are fixed: the header search field, the newsletter form's grid column (footer and sidebar), the width of form controls, long unbreakable words and no-wrap buttons. The home slider's secondary button (1.48:1 text contrast, previously masked by the promotional popup in the old axe scan) now uses `--text-primary`. Nothing else changes for a visitor who never touches the panel.
- Only felt while developing: new unit tests (`a11y-preferences`, `a11y-early`, `a11y-css`), build-smoke assertions on every page of every profile, and a Playwright suite (`a11y-panel.e2e.ts`) with axe scans of the panel; `docs/aksesibilitas.md` is updated to the real state. `apps/cms` is untouched and receives upstream's own version through the next ordinary subtree sync.

### apps/cms synced from ahliweb/awcms main at f476fdbb (reading-preferences panel, six new modules)

Brings 124 upstream commits as one merge commit on top of the picomatch branch (#541): the public reading-preferences panel (ahliweb/awcms#1369 and #1370, ADR-0166), the SLA test clock fix (#1372), six new modules (`crm_leads`, `crm_follow_up`, `omnichannel_inbox`, `social_publishing`, `telegram_engagement`, `website_engagement`), descriptor-declared e-mail categories and WhatsApp templates with a data-driven worker allow-list (#1361, ADR-0164, `sql/410`), brand-scoped WhatsApp message cancel and diagnostics (#1362), the append-only ledger hardening (#1344, #1348, #1360), the load-test harness, the license, SBOM and provider-changelog dependency gates, and the `astro` 7.4.12, `@astrojs/node` 11.1.13, `@playwright/test` 1.65.1 and `prettier` 3.10.1 ranges.

Owner decisions of 2026-11-18 (ahliweb) that shaped it:

- **Worker e-mail guard, "Option A".** `sql/1033` re-issued the guard function with a hard-coded body; on a fresh database it ran after upstream's table-driven `sql/410` and overwrote it (the `crm.follow_up_*` categories and their recipient and variable checks were lost), and on an existing database it left `derived.commerce_campaign` out of `awcms_email_worker_categories`. New `sql/1064` restores `sql/410`'s body and seeds the commerce row (`sql/1033` stays byte-identical), the commerce e-mail categories (`workerInsert` on the campaign one) and WhatsApp templates are declared in the commerce descriptor, the two side-effect imports of `email-dispatch.ts` and `whatsapp-dispatch.ts` are gone, `commerce-campaigns-dispatch.ts` installs the extension-point source, and `1033` and `1064` are the two reasoned entries of `GUARD_REISSUE_EXCEPTIONS` in upstream's re-issue gate. `commerce-worker-email-guard-order.test.ts` simulates the fresh and the existing migration order and replaces `commerce-email-worker-guard.test.ts`.
- **Customer-bearer POST regression: the fix of PR #530 is ported.** Commit `a341509240` of that PR (cherry-picked with `-x`, author kept) authenticates the fifteen mutating `customerBearer` storefront account operations with a customer-session check before the body is parsed; the staff-only check refused every shopper's `cs_` token. `customer-bearer-named-routes.test.ts` pins `account/logout`, `addresses` and `push/subscriptions` by name, next to a staff-only body POST that still gets the staff check. Five public `security: []` commerce operations that upstream's parity gate found unreachable were added to `SESSION_FREE_BODY_ENDPOINTS` as well.
- **Catalogue wording kept as upstream's.** 22 msgids existed in both lineages and were de-duplicated on `(msgctxt, msgid)` keeping upstream's; four read differently in Indonesian on commerce screens afterwards: `Channel` is now `Kanal` (was `Saluran`), `Conditions` is `Kondisi` (was `Syarat`), `Not sent` is `Tidak dikirim` (was `Tidak terkirim`), and `Could not save the change. Please try again.` is `Perubahan tidak dapat disimpan. Silakan coba lagi.` (was `Tidak dapat menyimpan perubahan. Silakan coba lagi.`).

Other changes:

- `apps/cms` now registers 41 modules (upstream's 40 plus `commerce`); every counting document says so. Upstream's migrations stop at `sql/414` and collide with neither this repo's `880`-`899` band nor the `commerce` band; `apps/cms` holds 425 migration files with `1064` and `1065`.
- Upstream took four of this repo's former local divergences (the `AxeViolation` alias, the `numericText` CSV option, the `date`-cursor handling of the data-lifecycle engine, the numeric sort of migration names) and its parser-based `omes-control-execution-boundary.test.ts` replaces the grep-based test of the same name from #212. `commerce`'s one payroll-name exception is registered in upstream's own #1276 mechanism, and commerce's five date-cursor lifecycle descriptors declare `cursorColumnType: "date"`.
- `commerce` adapts to `WhatsappDeliveryPort`'s four additive refusal reasons (`CONSENT_SCOPE_REQUIRED` maps to `RECIPIENT_SUPPRESSED`, the others to `TEMPLATE_UNAVAILABLE`), the mode-flip drain reads the whole tenant queue with an explicit `scopeKeys: null`, and the document e-mail suppression lookup passes its purpose (`transactional`).
- Found by the `local-ci/check-cms` integration run against a real PostgreSQL (the static checks cannot see these): the worker's table-level `SELECT` on `awcms_tenant_modules` (`sql/1031`) collided with upstream's column-only pin of the same row (`sql/330`, L-5), so new `sql/1065` revokes it and grants `(tenant_id, module_key, enabled)` again, the customer-push dispatcher's module gate uses `resolveModuleEnabled`, and the pin matrix lists commerce's column-level `UPDATE (updated_at)` on `awcms_inventory_locations`; the campaign dispatcher's e-mail enqueue is now a worker-role twin, `email/application/direct-address-worker-enqueue.ts` (a new file, transactional categories only), because upstream's `enqueueDirectAddressEmail` writes the `purpose` column the worker's grant deliberately lacks; and the payroll catalog layer's suffix list gains `fk`, `not_null`, `tenant_isolation` and `append_only` so the objects of `awcms_commerce_refund_compensations` inherit its registered exception.
- `tools/ci/gitleaks.toml` allowlists five exact upstream paths whose matches were each read and are not credentials (the omes-control compatibility `PIN.json` of fixture SHA-256 digests, and four test files with made-up app secrets and a template key); no pattern was broadened and no upstream file was edited to annotate them.
- Generated files (catalogue, preview overlay, jobs env files and `run-job.sh`, OpenAPI bundle, API reference, work-class registry, composition, repo, scripts and PROJECT_STATE inventories, single-flight audit) were regenerated, not merged by hand; `asyncapi/awcms-domain-events.asyncapi.yaml` was merged block by block so both lineages' events are present. `APP_BUDGET_BYTES` is 552,000 B, measured 551,921 B on the merged build.
- Four commerce rows were added to the provider register (Meta WhatsApp legacy sender, Fonnte, Midtrans, RajaOngkir) with `lastReview` `null`; the license gate reads the isolated-linker store and the root `bun.lock`.
- Operator: six new scheduled jobs are in the generated crontab (`crm-follow-up:dispatch`, `email:senders:verify`, `omnichannel-inbox:sla`, `social-publishing:dispatch`, `social-publishing:retention:purge`, `telegram-engagement:dispatch`). `omnichannel-inbox:sla` and `email:senders:verify` run as `awcms_app` on purpose, so on the compose path they are routed to `jobs-app` (the pinned app-role set in `tests/compose-produksi.test.mjs` and `docs/deployment.md` now lists three); each does nothing until its flag is on. `social-publishing:dispatch` and `telegram-engagement:dispatch` run under their own database roles and key rings, see the generated `ops/awcms-jobs.env-scoped`. The new migrations `sql/325`-`414` and `1064` apply on `db:migrate`; a database that applied `sql/1033` earlier ends table-driven with the commerce row.
- Root `bun.lock` follows the new `apps/cms` ranges.

### Footer links meet the WCAG 2.2 minimum target size

The footer links of every profile (`toko`, `berita`, `landing`) were about 20 px tall, below WCAG 2.2 SC 2.5.8 (Target Size, Minimum), for example "Pasang di Layar Utama" (issue #542). Each footer link is now at least 24 px tall, through a new `--target-min` token used by `.site-footer a` and `.footer-berita a`; the columns, wording and colours are unchanged and nothing moves for a visitor except slightly more room between lines of links.

- The whole-page axe scan of every key page (`aksesibilitas.e2e.ts`) now uses the WCAG 2.2 AA tags and passes on all three profiles.
- `docs/aksesibilitas.md` (and its Indonesian mirror) states the real state.
- `apps/cms` is untouched.

### apps/cms synced from ahliweb/awcms main at 32863de8; picomatch GHSA-fc5q-39xc-vjpf mitigation removed

GitHub and OSV withdrew `GHSA-fc5q-39xc-vjpf` on 2026-11-18 (the maintainers: not a library vulnerability; the fix PR was closed unmerged and no release followed). `bun run deps:audit:check` in `apps/cms` then reported the exception as stale, which reddened `local-ci/check-cms` on every pull request. The owner decided (2026-11-19) to remove the mitigation entirely in all three repositories.

- Subtree sync, two upstream commits (ahliweb/awcms#1373, #1374), one merge commit: upstream deletes its `patches/picomatch@*.patch`, the `patchedDependencies` field, `picomatch-local-patch.test.ts` and the audit exception, and the `apps/cms` list is `[]` again.
- Root remnants removed in the same change: `patches/picomatch@4.0.7.patch` and `patches/picomatch@2.3.2.patch`, the root `patchedDependencies` (`package.json` and `bun.lock`), the root picomatch patch test, and the root audit exception (`tools/ci/dependency-audit-exceptions.json` is `[]`). Resolved `picomatch` versions are unchanged (the patch changed files, not versions).
- AGENTS.md, SECURITY.md and `docs/alur-kerja-pengembangan.md` (and their Indonesian counterparts) describe the real state: both exception lists empty, no local picomatch patch.

### apps/cms synced to ahliweb/awcms v10.12.0; UAT is not run in upstream repositories

Owner decision of 2026-11-19: the upstream repositories (`awcms`, `awcms-astro`, `awcms-one`) run no UAT; UAT (step 14 of the development flow) is run in the implementing or derived project repositories, and this repository is treated as upstream (a template).

- Subtree sync of `apps/cms` to `ahliweb/awcms` tag `v10.12.0` (`765e52c7aca35e91a57ed24fc04a035176a32c95`), four upstream commits, one merge commit. Upstream's own change is documentation only (its ADR-0166 amendment, the design-system note, the release commit); no code, migration or dependency change. Conflicts: only the generated section 2 table of `apps/cms/docs/PROJECT_STATE.md` and `.id.md` (this repo's counts kept, then regenerated and re-stamped).
- ADR-0057 gains an amendment (the original text is untouched): usability testing of the reading-preferences panel with real readers is not a prerequisite of this repository's release-readiness gate; it belongs to the UAT of each derived repository that adopts the template. The decision itself is unchanged.
- `docs/aksesibilitas.md` states the same, `AGENTS.md` records the rule next to the code-ownership rule, and the ADR index notes the amendment (English and Indonesian). The device UAT of customer Web Push (ADR-0048 D8) is a per-deployment activation gate and stays as written.

### ADR-0058: owner decisions on contract parity (issue #547 follow-up)

Adds ADR-0058 (with its Indonesian mirror and index rows) recording the owner's decisions of 20 November 2026: fixtures plus a schema check first, the storefront consumer-contract slice at the root `tests/` rather than in the `apps/cms` subtree, and `429 RATE_LIMITED` plus the optional idempotency header reported upstream (ahliweb/awcms#1385) instead of patched locally. Section 8.1 of the audit report now points at the ADR.

The "why": the slice location and the upstream routing decide which repository carries the cost at every subtree sync, and a later reader should find that reasoning in one place. Backlog issues #553 to #557 exist and wait for gate 9; no code, schema, workflow or test changed.

### The `local-ci/security` leg pins the CodeQL query pack to its CLI

`tools/ci/runners/security.ts` downloaded `codeql/javascript-queries` without a version and analysed with an unversioned suite reference. On 2026-11-20 the registry's latest pack became 2.5.1, which is built for CodeQL CLI 2.27.5 and ships JSON-with-comments data extensions. The pinned CLI 2.27.1 rejects them ("Invalid data extension file", `codeql resolve extensions-by-pack` exit 2), so every PR's security leg failed for a reason unrelated to the code under review.

- `CODEQL_JS_QUERY_PACK = "codeql/javascript-queries@2.5.0"` sits next to `CODEQL_CLI_VERSION` in `tools/ci/lib/codeql-cli.ts`; 2.5.0 is the newest pack that runs on CLI 2.27.1.
- Both `codeql pack download` and the `database analyze` suite reference use the versioned name. The package cache keeps every version ever downloaded, and an unversioned reference resolves to the newest one there, so pinning only the download would not be enough.
- Moving to a newer pack means bumping the CLI with it (and re-verifying its checksum), deliberately.

### Research report: CMS and storefront contract parity across the three profiles (issue #547)

Adds `docs/audit-paritas-kontrak-cms-storefront.md` (with its Indonesian mirror) and its index rows. The report is findings only: an evidence matrix of every operation the storefront calls for `toko`, `berita` and `landing`, a protocol that keeps TypeScript types apart from HTTP behaviour, sixteen classified findings against baseline `66b9985ad753d815ad8f85f6392487087f4a8e8f`, and the mock-versus-fixture ownership question.

No code, schema, workflow, test or deployment changed. The "why" for a changeset anyway: the report's main finding is that the storefront's tests run against a hand-written stub that nothing compares with the OpenAPI document, and a later release note should be able to point at where that was first written down.

### Footer column headings are visible in light mode

In light mode the footer column headings ("Ikuti Kami", "Informasi", "Bantuan", "Kanal", the shop name) were `#0f172a` on a `#0f172a` background, a 1:1 contrast ratio, on `landing`, `toko` and the store-footer pages of `berita` (issue #551). `.site-footer-column h2` set `--text-primary` over the on-inverse colour that `.site-footer h2` already declares; the stray `color` is removed, so the headings use `--text-on-inverse` in both colour schemes.

- The axe gate (`aksesibilitas.e2e.ts`) missed it because axe files identical-colour text under `incomplete` (`equalRatio`), not `violations`; the gate now fails on that case too.
- A static test (`footer-kontras.test.ts`) fails when a footer rule colours text with a surface-side token.
- `docs/aksesibilitas.md` (and its Indonesian mirror) records the gap. `apps/cms` is untouched.

### The translation gate and stamper now see invalid and duplicate `i18n-source-hash` markers

`MARKER_REGEX` only matched `<!-- i18n-source-hash: sha256:<64 hex> -->`, so a hand-written `<!-- i18n-source-hash: sha256:placeholder -->` line was invisible twice over: `docs:i18n:stamp` did not remove it (it stacked a second, real marker on top), and `audit:translation` did not notice it.

- `docs:i18n:stamp` removes every marker-comment line whatever its value, then writes one valid marker. A line only counts when the whole line is the comment, so a mention of the marker in prose or inline code is left alone.
- `audit:translation` fails a mirror with more than one marker, or with a marker whose value is not `sha256:<64 hex>`, and names the fix.
- Tests in `tests/docs-i18n-checks.test.mjs` cover a placeholder dropped by the stamper, a duplicate rejected and an invalid marker rejected.
- Sixteen mirrors under `docs/` lost a stray marker line (fifteen `sha256:placeholder`, one `sha256:0`) and the blank line beside it. `apps/cms` is untouched.

### The local CI stops leaking CodeQL databases and postgres volumes

`~/.local/state/awcms-one-ci/evidence` grew from about 26 GB to 71 GB in four days, and unnamed Docker volumes added another 12-15 GB every few days, until the operator's disk reached 92%. Two legs caused it.

- `tools/ci/runners/security.ts` created the CodeQL database inside the evidence directory (about 1.2 GB per run) and never removed it. It is now removed in a `finally` as soon as analysis ends, pass or fail. The SARIF and the create/analyze logs remain as the evidence; the database is an intermediate and is not needed after the SARIF is written.
- `tools/ci/runners/check-cms.ts` removed its `postgres:18.6` container with `docker rm -f`. That image declares `VOLUME /var/lib/postgresql`, so every run left an anonymous volume behind. It is now `docker rm -f -v`.

### Research note: AI-assisted design and specification evidence (issue #596)

Adds `docs/research-ai-assisted-design-evidence-2026-11-28.md` (with its Indonesian mirror) and its index rows. The note is a research proposal: a rapid review of public sources, a boundary for the template, a proposed evidence contract and a proposed lifecycle coordination mapping. References that could not be verified are marked as such.

No code, schema, workflow, test, dependency or deployment changed, and the note approves no gate. The "why" for a changeset anyway: it follows the precedent of the contract parity audit (#547), so a later release note can point at where this evidence question was first written down.

### Research: commerce bounded contexts and upstream architecture fitness (issue #601)

Adds `docs/research-commerce-bounded-contexts.md` (with its Indonesian mirror) and an index section in `docs/README.md` and its mirror. The document is proposed research only: a candidate logical context map for commerce, the module layout it must start from (the embedded `apps/cms` registers more modules than ADR-0008 describes), and a proposed adoption workflow. Its references were checked on 2026-11-28; three DOI links could not be opened and are marked as not verified.

No code, schema, workflow, test, dependency or deployment changed, and no ADR is amended. The "why" for a changeset anyway: a later release note should be able to point at where the module-layout mismatch with ADR-0008 was first written down.

### Research note: independent intelligence capabilities for the template (issue #598)

Adds `docs/research/independent-intelligence-reference-2026-11-28.md` (with its Indonesian mirror) and its index rows. The note is a research proposal: original-capability requirements, a licence admission register, a reference register with the verification status of each entry, and proposed safety and acceptance tests. Nothing is approved and no dependency is admitted; references that could not be verified are marked as such.

No code, schema, workflow, test, dependency or deployment changed, and the note approves no gate. The "why" for a changeset anyway: it follows the precedent of the contract parity audit (#547), so a later release note can point at where this question was first written down.

### The `local-ci/security` leg runs OpenGrep instead of CodeQL

CodeQL is no longer run anywhere in the portfolio, public repositories included (owner decision of 2026-11-27, internal cross-portfolio standard DL-098): the repositories created from this template are usually private, where the CodeQL terms forbid the CLI without a paid GitHub Advanced Security licence. Since then the leg could not run, so `local-ci/security` could not be posted green for any PR (issue #603). [ADR-0060](docs/adr/0060-sast-with-opengrep-replaces-codeql-in-the-security-leg.md) records the decision and the blind spots it accepts.

- The leg runs OpenGrep `v2.1.0` (`opengrep_linux_x86`, sha256-pinned, downloaded to a `.part` file and verified before use, re-verified from the cache), gitleaks and `bun audit` (both unchanged). The context name stays `local-ci/security`.
- Rules: 203 `.yaml`/`.yml` rules under `javascript/` and `typescript/` vendored from `opengrep/opengrep-rules` at `f1d2b562b414783763fd02a6ed2736eaed622efa`, with the upstream `LICENSE` and `tools/ci/sast/rules.lock` (git blob id per file, checked by `tests/local-ci-opengrep.test.mjs`). That directory keeps its own licence (Commons Clause over LGPL-2.1), not the repository's MIT.
- The gate fails only on an ERROR finding outside `tools/ci/security-baseline.json` (rule id + path); WARNING and INFO are counted, not gated. Offline scan (`--disable-version-check`, `SEMGREP_SEND_METRICS=off`, no `--metrics`), `--jobs` from `CI_LOKAL_CPUS` (default 5), no upload to code scanning.
- The adoption baseline was generated once on the CI server with `bun tools/ci/cli/sast-baseline.ts` at commit `3ab6849` (OpenGrep `v2.1.0`, 8771 files, 278 s): 27 ERROR findings in 21 (rule id, path) entries, 1250 WARNING and 770 INFO counted only. Every entry is recorded as a pre-existing finding that is not yet triaged; `BASELINE_CEILING` in `tests/local-ci-baseline.test.mjs` is 21, and the baseline only shrinks from here. The CodeQL-era entries (CodeQL rule ids) are gone; their reasoning stays in `SECURITY.md`.
- Removed: `.github/codeql/codeql-config.yml`, the `codeql-cli.ts` and `sarif.ts` modules under `tools/ci/lib/` (with the CLI and query-pack pins), the SARIF upload and the `--upload-sarif` option of `bun run ci`. The local-CI token needs `statuses:write` only.

## [0.20.0] — 2026-11-11

### Booking-derived CRM segment rules (rule schema 2)

Issue #390 (epic #280 item 7, second half), [ADR-0052](docs/adr/0052-booking-derived-segment-rules-are-rule-schema-2-read-live-through-the-booking-links-and-never-stored.md). The segment rule vocabulary gains five conditions about a customer's bookings, as a new **rule schema version**, so that a store that sells stays can ask "who stayed and has not been back for a year", "who booked in the last 90 days", "who no-showed twice" without a second copy of anyone's booking history.

- New fields: `booking_count`, `stay_count`, `last_stay_date`, `no_show_count`, `cancellation_count` (a cancellation by staff is never counted against a customer). Same bounds, windows, small-group suppression and masking as every other field.
- Old rules keep evaluating unchanged: `sql/1060` adds `awcms_commerce_segment_versions.rule_schema_version` (default 1 = every existing version) and a stored version is always read under the schema it was written under; new versions are written under schema 2. The API shows `ruleSchemaVersion` on each version.
- Read live, never stored: the facts are aggregated at evaluation time from the booking links, their orders and the cancel / no-show decisions, joined to Booking's reservation status and arrival date (one new `SELECT`-only reader of a Booking table, two columns, pinned by a test). No new table, no new index, no event.
- Access: defining a rule that uses them needs the `booking` feature and `commerce.booking_reservation_links.read`; counting, listing, exporting, aiming a campaign or restricting a loyalty program at a saved one needs the permission.
- The segment screen offers the five conditions only to a viewer who may use them; its page script is 38 bytes smaller, so the client asset budget is unchanged.
- The M7 benchmark (`bun run bench:commerce-load --only segment`) now seeds booking links and decisions and measures ten rule shapes: preview p95 1.94 s on 100,000 customers, 340,000 orders and 90,000 booking links (target 3 s).

### OMES-Web case study, post-init checklist, and a CHANGELOG reset that sticks (issue #476)

`docs/template.md` (and its Indonesian mirror) gains a case study of the first derived product, OMES-Web, with anti-duplication rules and compatibility and upgrade guidance, and `template:init` now ends by printing a post-init checklist. Reading the product's repository to write the case study also exposed a defect in the tool, fixed here.

- **Case study.** What OMES-Web owns, what it consumes, and the evidence it produced (stale identity prose, a hardcoded host version, an aged changeset backlog, a missing merge-commit-only setting, a 155-commit sync backlog). Everything is read from `ahliweb/omes-web`; open items are marked open. Nothing in the template names the product.
- **Anti-duplication rules** for what a derived product must not copy, fork or restate, and **compatibility guidance** for subtree sync (ancestry, main-only remote without tags, merge commit only), repository settings, changesets and the CHANGELOG after a fork, and adopting later template releases.
- **Post-init checklist.** `template:init` prints seven governance areas and says which parts it rewrites and which stay manual (the README title and body, `AGENTS.md`, `CONTRIBUTING*`, `compose.production.yaml` and others still name awcms-one). It is generated from `tools/template-init/checklist.mjs`, and `tests/template-init.test.mjs` checks every automatic claim against the real plan and that no manual file is rewritten.
- **Fix: the CHANGELOG reset was silently undone.** The doc-citation cleanup read `CHANGELOG.md` from disk instead of the reset text and wrote it back over the reset, so a derived repository kept every template release under a `package.json` at `0.1.0`. The reset text is now the starting point, and the test asserts a single `## [` heading is left. `tests/rilis-catatan.test.mjs` no longer requires the template's own `v0.1.0` history in a derived repository.
- **Leakage test widened.** The values `template:init` owns in `.env.example` and `apps/storefront/.env.example`, and the reset `CHANGELOG.md`, are now scanned for BjekMart strings for all three profiles.
- A repository initialised before this fix may still carry the template's history in `CHANGELOG.md`; the case study describes the relabel OMES-Web used.

### Booking revenue: refunds on a decision basis, tax-aware allocation, cash view and CSV

Implements the owner decisions for #450 (metrics section 3.9, ADR-0045) in the `commerce.booking_revenue` projection. Migration `sql/1055`, additive, no down migration. The descriptor goes from version 1 to 2 (the issue said "v2 to v3"; the booking descriptor was at version 1), so a tenant that already sold bookings runs one rebuild of `commerce.booking_revenue`.

- **A refund counts when it is decided.** The Refunds step is built from the order's return records: three parts that add up (paid back, payable, uncollected balance) and a new companion column, the refund still payable. Settling a refund leg moves cents from payable to paid back and never moves net. All parts still land on the original paid day.
- **Tax-aware allocation.** Each refund and each uncollected amount is allocated across goods, shipping, insurance and tax in integer cents with the largest-remainder function the returns module uses (an exact split on a return record wins). Only the goods share is in the Refunds step; the others lower their own companion columns, so a full refund of a taxed order gives net 0 and tax 0, never a negative net.
- **Control identity.** `net + shipping + insurance + tax (each after its refunded share) = settled - refund payable + outstanding - surplus`, per order and in the reconciliation's control totals (new keys: refund payable, net, companions, surplus).
- **New routes**: `GET /api/v1/reports/commerce/booking-revenue-cash` (the cash view of refunds by the day they were paid out, labelled `basis: "cash"`) on `reporting.dashboard.read`, and `GET /api/v1/reports/commerce/booking-revenue.csv` (the waterfall as a formula-neutralised CSV, audited as `booking_revenue_report.export`) on its own export permission `commerce.report_booking_revenue.export` (migration `sql/1062`, the convention of the operational and retention CSVs; not implied by `reporting.dashboard.read`, and the screen shows the link only to a holder; assign the key to the roles that export reports). The report JSON gains `refundsPayable`, `refundPayableBalance` and `basis`; the companions are now after their refunded share. The `/admin/commerce-reports` panel shows the three parts, the companions, the refund payable, a CSV link and the cash table, and says the figure is an operational sales measure, not a financial-statement figure.
- **Rollout.** The migration seeds the goods shares of existing rows from their money columns so a tenant that has not rebuilt reads as before; `POST /api/v1/reports/projections/commerce.booking_revenue/rebuild` re-derives every row (equal to the live table byte for byte, repeatable). Run the rebuild right after the migration: before it, a late live event on an older taxed-and-refunded order can set a spurious `restated` flag, which the rebuild clears.
- Not here (decided in #450): ADR and RevPAN as stored figures, channel and segment slices.

### Bun 1.4.4 is the documented root pin (#470)

Bun moved to 1.4.4 in PR #457, but the omnichannel and CRM requirement docs
still stated the root pin as 1.4.3. RUN-BUN-01 is a normative requirement, so
a reader following it would have pinned the old runtime. The affected sentences
now state 1.4.4 (EN and ID). The dated 24 October baselines keep their
historical value, with the post-#457 state added beside them.

- `docs/bun-omnichannel-delivery-realtime.md` and its `.id.md` mirror: the root pin.
- `docs/omnichannel-crm-ui-ux.md` and its `.id.md` mirror: the version baseline.
- `docs/crm-omnichannel-requirements.md` and its `.id.md` mirror: RUN-BUN-01.

### Customer Web Push: event-driven fan-out with send-time safety

[Issue #432](https://github.com/ahliweb/awcms-one/issues/432), the sending half of [ADR-0048](docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md), stacked on #430 (PR #493). A customer who explicitly turned a purpose on now receives a generic browser notification for the transactional commerce events, and the checkout, payment and webhook paths never wait on a push service: a domain-event consumer writes outbox rows (database only) and a separate scheduled job sends. **Still nothing is on by default:** the per-tenant `customerPush` feature stays off, `PUSH_ENABLED` must be set, and production activation stays gated (counsel's review of the consent wording, VAPID and key ring, the operator test matrix, device UAT; ADR-0048 D8). The acceptance test against the real browser push services needs a real VAPID pair and a browser on the trusted host and is not part of this change.

- New consumer `commerce.customer_push_enqueuer`: `order.paid` and `order.expired` and `refund.settled` become `payment_updates`; `order.status_changed` (only `processing`, `shipped`, `completed`), `order.cancelled` and `return.recorded` become `order_updates`; the new `conversation.store_replied` becomes `support_replies`. One outbox row per active device, only for an account with the purpose enabled under the current consent wording, a live enrolling session and a still-valid storefront origin. The event-to-purpose map is closed; marketing has no path. Generic catalogue text (English and Indonesian) and fixed storefront paths only: no order code, amount or name is in a payload or URL.
- New domain event `awcms.commerce.conversation.store_replied` (ADR-0048 Q4), appended by `postStoreReply` in the same transaction as the stored reply, payload `conversationId` only. Registered in `events.publishes`, the event-type registry and the AsyncAPI file.
- New job `commerce:customer-push:dispatch` (every minute, single-flight; job-scoped `PUSH_VAPID_PRIVATE_KEY` and `PUSH_AUTH_SECRET_ENCRYPTION_KEYS`): claims with a lease, re-checks eligibility at send time (revoked device, withdrawn or stale consent, blocked account, ended session, changed owner, removed domain, expiry, off-catalogue text all cancel with no provider call), applies the 12 per hour and 40 per day per-account cap (a notification is one event however many devices it reaches; over the cap a send is deferred), sends through the upstream Web Push provider with a `TTL` and an `Urgency` header, treats `404`/`410` as a gone device (credentials destroyed, other messages cancelled, audited), backs off exponentially on other errors, and records every attempt. `sent` means the push service accepted the request, never "delivered".
- `sql/1061`: the worker gets a column-only `INSERT` on the outbox and its table-level `UPDATE` is narrowed to the status machine and the provider result, so it can no longer redirect or rewrite an existing message. Security-readiness matrix and column grants updated; the per-account cap lock is now an advisory lock.
- `commerce:customer-push:maintenance` also expires waiting messages past their lifetime (also while the feature is off). Diagnostics gain `messages.byReason` (fixed `last_error` codes, never provider text); OpenAPI regenerated.
- Docs (English and Indonesian): ADR-0048 implementation record, `cms`, `api`, `kamus-data`, `skema-basis-data`, `deployment` (worker schedule, secrets, monitoring, kill switches), `status`, `SECURITY`, the commerce module README, the omnichannel delivery page.

### Customer Web Push: tenant-isolated device subscription APIs

[Issue #430](https://github.com/ahliweb/awcms-one/issues/430), the first implementation step of [ADR-0048](docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md). A shopper's browser can now be enrolled, listed and revoked for push notifications, and consent is recorded per purpose. **Nothing is sent yet and nothing is on:** the per-tenant `customerPush` commerce feature defaults to off (every route then answers the neutral `404`), the storefront UI and service worker are #431, the consumers and the dispatch loop are #432, and production activation stays gated (counsel's review of the consent wording, VAPID and key ring, the operator test matrix, device UAT; ADR-0048 D8).

The "why" of the shape: a customer is not a tenant user, so upstream's staff push tables cannot carry a customer recipient without a shadow user, and the browser endpoint is personal data (UU PDP) and a bearer-grade capability. `commerce` therefore owns four additive tables (`sql/1056`–`1059`, FORCE RLS, composite tenant keys, least-privilege worker grants) and writes no upstream table.

- New routes under `/api/v1/commerce/storefront/account/push/` (`subscriptions` GET/POST/DELETE, `subscriptions/{id}` DELETE, `preferences` GET/PUT), bearer only; and `GET /api/v1/commerce/customer-push/diagnostics` behind the new permission `commerce.customer_push.read` (aggregate counts only). OpenAPI regenerated.
- The endpoint and the auth secret are stored only as AES-256-GCM envelopes under the existing `PUSH_AUTH_SECRET_ENCRYPTION_KEYS` ring with customer-specific AAD purposes, shown only masked, and destroyed on revoke, logout, block and session end. Only a known browser push service host is accepted (Google, Mozilla, Apple, Microsoft); the new operator setting `COMMERCE_CUSTOMER_PUSH_EXTRA_ENDPOINT_HOSTS` can extend that list, a tenant or request cannot. Five devices per account; 12 notifications per hour and 40 per day per account in the outbox repository.
- Registration is idempotent; registering another account's endpoint is an atomic, audited transfer. Logout and the admin customer block revoke devices in their own transaction. Audit events: `commerce.customer_push.{device_registered,device_transferred,device_revoked,preferences_changed,data_erased}`, ids only.
- The customer bearer lookup now names the tenant in the query (`findSessionByTokenHash`), on top of FORCE RLS.
- New jobs `commerce:customer-push:maintenance` (every 15 minutes: ended-session and blocked-account sweep, 30-day purge) and `commerce:customer-push:rekey` (manual). New `customerPush` flag in `/admin/commerce-settings`.
- Customer push data is registered for subject erasure and export (`eraseCustomerPushData`, `exportCustomerPushData`); the data-subject engine cannot reach a customer account, so the descriptors say so.
- Docs (English and Indonesian): ADR-0048 implementation record, `cms`, `api`, `kamus-data`, `skema-basis-data`, `deployment`, `status`, `SECURITY`, the commerce module README.

### `bun run deps:freshness`: a read-only, root-owned dependency freshness report

Issue #471. `apps/cms` already has upstream's `deps:freshness` (ahliweb/awcms #1181) but it only sees `apps/cms`; nothing watched the rest of this workspace, the Bun pin, or the images this repository builds and tests with. `bun run deps:freshness` (`tools/deps-freshness.ts`, pure logic in `tools/lib/deps-freshness.ts`) reports, in upstream's output shape:

- direct dependencies of the root `package.json`, `apps/storefront` and `packages/*` (`bun outdated`; never `apps/cms`), each with a disposition — `candidate`, `held` or `needs-decision`;
- the root `overrides` against the version `bun.lock` resolved;
- advisories (`bun audit --json`, the same blocking rule as the audit gates);
- the Bun pin against the latest Bun release (GitHub first, npm as fallback) and against the storefront Dockerfile's `ARG BUN_VERSION`;
- every container image in the storefront and backup Dockerfiles, the compose files and the local-ci tool images (`postgres:18.4`, the digest-pinned gitleaks, whose tag is recovered from the registry), and floating tags;
- a held-back register, `tools/deps-held-back.json` (owner, reason, review date), seeded with TypeScript 7 (outside `@astrojs/check`'s peer range).

It is advisory: read-only, registry lookups are `GET`s with a timeout, an unreachable registry makes that section `UNKNOWN` (never a pass, never a failure), and the exit code is 0 unless `--strict` is passed. It is deliberately not part of `check` or of any `local-ci/*` leg, so there is no 13th required context and branch protection is unchanged. The register is validated offline by the root `bun test`, and an entry past its `reviewDate` fails it.

- `docs/alur-kerja-pengembangan(.id).md` "Dependency updates" gains the report, the register and the staged upgrade gates (upstream first, one atomic PR, all three build profiles, pinned images and rollback).
- `tests/deps-freshness.test.mjs` pins the parsers and the policy with fixtures under `tests/fixtures/deps-freshness/`; no test touches the network.

### Front desk: check-in, check-out and balance collection at the till

Issue #388 (epic #280, item 16; UX surface D). The POS booking API of #383 had no screen. `/admin/commerce-pos` now has a **Front desk** tab (`?tab=front-desk`) that finds a reservation by its code together with the customer's phone or e-mail, shows the reservation card with the server's total, paid so far and balance due, collects the balance with split tenders and a change preview, and checks the guest in and out. No server code, route, permission or migration changed.

- **The check-in policy is followed, not decided.** The tab reads the lookup card's own `policy` and `actions.checkInBlockedReason` (the tenant setting `checkinRequiresSettlement` of #383, default block): with a balance owed and the default, **Check in guest** is `aria-disabled` with the reason beside it; there is no override control. The default stays pending the owner's confirmation (PR #443, residual R3).
- **Why a separate tab and not new POS screens:** it is the same register session, tender planner and ledger as the sale screen, so a balance taken here lands in the shift's cash-up; a second screen family would have meant a second place to keep those rules.
- **Keyboard and assistive technology.** Keyboard-only from the first field (a scanner's Enter moves from the code to the contact), the sale screen's shortcut map reused, focus moved on purpose after every outcome, refused values `aria-invalid` and tied to their message, unavailable controls `aria-disabled` with a visible reason, no browser dialogs, labels that contain their visible text. Layout verified at 360px and 1280px in both themes by a Playwright spec that runs on the trusted host's e2e legs.
- **No browser persistence of a lookup.** The card and the typed contact live in memory only; the contact field is emptied once the card shows. There is no arrivals list and no search, as the lookup control requires.
- **Cost.** The tab's script is a separate chunk loaded only on that tab. `APP_BUDGET_BYTES` rises; the measurement is in the constant's docblock. `AGENTS.md`'s divergence line needs the new figure at integration.
- Strings are in `locales/en.po` and `locales/id.po` (69 new); the three till permission keys left the admin screen coverage ledger's `NOT_YET_SCREENED` list.

### Root deployment manifests are gated to Bun-only (#469)

The root compose files, Dockerfiles, `ops/` and `tools/deploy/` scripts were
checked by nothing but convention. A `node`, `npm` or `npx` launch, or a Bun
image that drifted from the `packageManager` pin, would have passed every gate
and reached production. `tests/bun-only-deployment-manifests.test.mjs` now
discovers each of those manifests and fails on a Node-ecosystem launcher, on an
`oven/bun` pin that differs from `packageManager` (read at run time, never
hard-coded), and on a Dockerfile whose final stage is not that pinned image.

- Explicit exemptions (the bash-only backup runner, the PostgreSQL service) each
  carry their reason and fail the gate if they go stale.
- `apps/cms` stays with its upstream gate, `apps/cms/tests/bun-only-launch-manifests.test.ts`.

### Commerce storefront CORS exposes `Retry-After`

A cross-origin storefront could see a `429` from `/api/v1/commerce/storefront/*` but not read how long to wait: `Retry-After` is not a CORS-safelisted response header, so `headers.get("retry-after")` returned `null` and the shopper only saw "try again later". Found by the notification settings page of Issue #431.

- Every granted commerce CORS answer now carries `Access-Control-Expose-Headers: retry-after` (same-origin and refused answers are unchanged: still only `Vary: Origin`).
- Still no `*` and no `Access-Control-Allow-Credentials` in this family; a new unit test pins all three.

### Storefront: opt-in notification settings, a push-only service worker and safe sign-out

[Issue #431](https://github.com/ahliweb/awcms-one/issues/431), the storefront half of [ADR-0048](docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md), stacked on the subscription APIs of #430. A signed-in shopper can now turn on order, payment and support notifications for their own browser, see and remove their devices, and sign out without leaving a subscription behind. **Nothing is on by default and nothing is sent yet:** the feature needs the new build flag `PUBLIC_CUSTOMER_PUSH` (off, `toko` profile only) *and* the tenant's `customerPush` feature in the CMS (off: the neutral `404`, the control is hidden); sending is #432; production activation stays gated by counsel's review of the consent wording and physical-device UAT (ADR-0048 D8).

The "why" of the shape: a service worker is the one artefact the storefront deliberately kept out of every shopper's browser, so shipping one is an explicit per-deployment build decision, and the worker is held to push-and-click only. Customer push needs a worker on the storefront origin because the CMS origin's worker cannot serve it and a worker is never registered cross-origin.

- New page `/akun/notifikasi` (Indonesian, `noindex`, not in the sitemap or navigation) and a card on `/akun` that stays hidden until the CMS reports the capability. States: signed out, feature off (hidden), blocked or unverified account, server not configured / origin not supported, unsupported browser or web view, iPhone Safari tab (Add to Home Screen guide for iOS 16.4+), permission denied (how to re-enable), opt-in, active. Consent is explicit and per purpose, nothing ticked by default, with the consent text and its version (`draft-2026-10`, a draft) shown; the page refuses to enrol against a version it has no text for. The browser permission prompt only ever starts from the "Aktifkan Notifikasi" click.
- One service worker, `/sw-notifikasi.js` (scope `/`, `max-age=0`): shows the generic title and body of the payload, opens only `/akun`, `/akun/pesanan` or `/akun/pesan` on its own origin; no `fetch` handler, no cache, no network, no token, no icon from the payload. No CSP change.
- Sign-out and login over a stored session now revoke on the server before the stored session is cleared or replaced when the browser is enrolled; an unconfirmed sign-out is shown with a retry and an explicit "Keluar di perangkat ini saja" instead of clearing silently. A browser that never enabled notifications behaves exactly as before.
- Every error code of the push routes has an Indonesian message and a next action (device limit moves focus to the device list; `Retry-After` is shown when the browser can read it).
- `tests/storefront-tanpa-service-worker.test.mjs` is amended on purpose: from "no service worker in the storefront" to "exactly this push-only one, nothing else". New unit, build-smoke (all three profiles, flag off and on) and Playwright tests; the e2e replaces the browser's push stack with a mock and runs on the trusted host. `compose.production.yaml` now passes `PUBLIC_INSTALL_HELP` (which it was missing) and `PUBLIC_CUSTOMER_PUSH` as build arguments; the storefront Dockerfile declares the latter.
- Docs (English and Indonesian): `ui-ux`, `template`, `deployment` (flag and activation checklist), `pengujian` (evidence and the UAT gate), `arsitektur`, `status`, ADR-0048's implementation record, ADR-0049 D2, the storefront skill.
- A notification click focuses and navigates only a window already under `/akun`; any other open tab of the store (checkout, a product page) is left alone and the target opens in a new window.

### Reject BPS district PDFs whose cover names another district

Some BPS publication pages for Nusa Tenggara Timur yielded PDFs for a different kecamatan. The extractor previously trusted the page title and could produce internally consistent figures under the wrong region code. It now compares a readable PDF cover title with the selected district and refuses a mismatch before writing a dataset. The misattributed NTT dataset pairs were removed from the pending batch.

### The commerce commission adapter is live through `hr_commission`'s intake queue (#391)

The adapter that reports a paid counter (POS) sale to `hr_commission` and reverses it on cancel or refund shipped dormant (#451, `sql/1053`) because the worker that runs event consumers may not touch payroll tables. Upstream's intake queue (ADR-0147) is the sanctioned path, so the three consumers are registered again and now **submit** to `CommissionIntakePort`; the job `hr-commission:intents:post`, running as `awcms_app`, posts. No grant on any `awcms_hr_*` table is re-issued, and the one local entry in the payroll sensitive-read registry is removed.

- **Behaviour.** `queued` is recorded, not accrued; a business refusal (no rule, closed period, source conflict) appears only in `GET /api/v1/hr-commission/intake/exceptions`. Commerce keeps its own insert-only record of what it submitted, `awcms_commerce_commission_submissions` (`sql/1063`, ids and codes only, no amount, no person), and voids exactly those lines. Audit actions are now `commerce.commission.submitted`, `.attribution_rejected`, `.reversal_submitted` and `.reversal_needs_attention`; `.attributed`, `.attribution_refused` and `.reversed` are no longer written.
- **Unavailable intake.** Intake switched off or full fails the delivery (rolled back, retried with the runtime back-off, then a replayable dead letter) instead of dropping the sale; a malformed request is audited and not retried; a cancel or refund with no person cannot be submitted and is audited for a human.
- **API.** `PUT /api/v1/commerce/commission/settings` no longer answers `409 COMMISSION_ADAPTER_DORMANT`; `GET` and `PUT` return `readiness` (`state`, `hrCommissionModuleEnabled`, `lastSubmittedAt`).
- **Operator.** Switch `hr_commission` on, then its commission intake with a system actor (`PUT /api/v1/hr-commission/intake/settings`), publish a rule and link the cashiers, and only then enable the commerce setting. `commerce` now consumes the `commission_intake` capability instead of `commission_accrual`. Under `compose.production.yaml` the poster job must connect as `awcms_app`, not the worker (see `docs/deployment.md`).

### Compose production path: scheduled jobs run under the database role their code needs

`compose.production.yaml`'s `jobs` service gives every job the `awcms_worker` DSN as `DATABASE_URL`, so the upstream job `hr-commission:intents:post` (ADR-0147, every minute) would have connected as the worker and failed each run: it calls `awcms_hr_commission_intake_non_idle_tenants()`, which only `awcms_app` may execute. The host-cron path through upstream's `ops/run-job.sh` was never affected.

- New `jobs-app` service (profile `jobs-app`, same image and `env_file` as `jobs`, `DATABASE_URL` = the app DSN `cms` already uses; no new variable). `ops/run-job-compose.sh` now routes each target from the block `targets that need DATABASE_URL` that upstream generates into `apps/cms/ops/run-job.sh`: a listed target runs in `jobs-app`, every other in `jobs`, so a worker-client job never receives the app DSN and the reverse. It fails closed (missing or garbled block, upstream's operator-only targets, a non-script-name target) and has an `AWCMS_RUN_JOB_PRINT_SERVICE=1` dry run.
- `tests/compose-produksi.test.mjs` asserts each service's role wiring, routes every generated-crontab target through the real wrapper, and pins the set of scheduled app-role targets (today only `hr-commission:intents:post`) so a future upstream sync that schedules another app-client job fails until the wiring is reviewed.
- Operator: no configuration change; the crontab still points `AWCMS_RUN_JOB` at `ops/run-job-compose.sh`. Keep the checkout and the pulled jobs image on the same release. `docs/deployment.md` (and the Indonesian mirror) list which jobs run under which role. Refs #391 (hr-commission intake still needs enabling per tenant with an intake actor before the commerce adapter is switched on).

### Registration and login are safe against double submit (server side)

A customer who taps "Daftar" twice, or whose phone retries a slow request, no longer risks a `500`, a false "phone already registered", two sessions from one code or two e-mails (Issue #513, work unit B; the storefront guard is unit A).

- **The OTP is single-use under concurrency.** The consume is one `UPDATE ... WHERE ... AND consumed_at IS NULL RETURNING`; before, a verify that started before the first one committed also matched the already-consumed row, so two concurrent verifies of one code both succeeded and issued two sessions. The second is now `401 OTP_INVALID`.
- **Race-safe registration.** Registrations are serialised per e-mail and per phone (advisory locks), and `createAccountForCustomer` throws a typed `CustomerAccountUniqueViolationError` (savepoint) that `verifyCustomerOtp` resolves to the existing account. Concurrent registrations for one phone used to end in a raw unique-violation `500`; now the loser is `409 PHONE_ALREADY_REGISTERED`. A registration whose e-mail already has an account is a login, never `PHONE_ALREADY_REGISTERED`.
- **Optional `Idempotency-Key` on `POST .../account/otp/verify`** (`[A-Za-z0-9_-]{16,128}`, otherwise `400 IDEMPOTENCY_KEY_INVALID`). The same key and request within 10 minutes answers `200` with `data.replayed: true` and a FRESH session for the same account; a different request under the key is `409 IDEMPOTENCY_CONFLICT`. Stored in the shared `awcms_idempotency_keys` as `(tenant, HMAC of the key, HMAC request digest, {outcome, accountId})`: never the raw key, the code or a session token. No migration.
- **Resend window on `POST .../account/otp/request`.** A repeat for the same registration inside 60 seconds is a no-op success (same response shape, no second e-mail or WhatsApp message, no new audit row). Rate limits are unchanged.
- OpenAPI, the commerce README (EN + ID), `docs/api.md` (EN + ID, with the classification of every mutating storefront endpoint) and `docs/cms.md` (EN + ID) describe the real behaviour.

### Storefront: one in-flight guard and an idempotency key for every mutating form

[Issue #513](https://github.com/ahliweb/awcms-one/issues/513), work unit A (the storefront client; the server half is units B and C). A shopper who tapped **Daftar** twice, pressed Enter during a slow request or whose browser retried on a weak network sent the request twice; the first created the account and the second answered "Nomor telepon ini sudah terdaftar pada akun lain." for an account the same person had just made. Every storefront form that sends a POST, PUT, PATCH or DELETE now goes through one shared single-flight guard (`apps/storefront/src/lib/kirim-tunggal.ts`): a second tap or Enter while a request is pending is ignored (not queued, no error), the controls are disabled, the form carries `aria-busy="true"` and a visually hidden polite status in the layout says "Memproses..." (no layout shift, focus kept); a success that redirects keeps the form disabled until the redirect, and a back-button restore from the bfcache releases it.

The "why" of the shape: a client guard stops the accidental double tap but never a retry, a reload or a second tab, so where a repeat would do the thing twice the page also sends an opaque `Idempotency-Key` (`crypto.randomUUID()`, `[A-Za-z0-9_-]{16,128}`, in memory only) that is stable across retries of the same attempt and rotated after a definitive answer (`apps/storefront/src/lib/kunci-idempotensi.ts`). The key is optional on the wire and carried by the OTP verify (register and sign-in), address create, starting and replying to a conversation, the anonymous payment confirmation and the anonymous order cancel; naturally idempotent operations are guarded but get none. `409 IDEMPOTENCY_CONFLICT` shows a clear message. Checkout, booking and the reservation cancel keep the keys they already had and adopt the shared guard.

- A new source-contract test fails the root suite when a script reaches a mutating call without importing the guard.
- **Release order:** the cross-origin `Idempotency-Key` header needs `idempotency-key` in the CMS routes' CORS preflight allow-list (issue #513 units B and C) before this client is deployed against them, or a browser blocks those requests.
- The new Playwright specs (`daftar-ketuk-ganda`, `checkout-ulang-jaringan`) were written without a browser and run on the trusted host.

### The other mutating storefront endpoints are safe against double submit (server side)

A shopper who double-taps "Simpan alamat", "Kirim", "Konfirmasi pembayaran", "Batalkan pesanan" or "Kirim ulasan", or whose phone retries a slow request, no longer ends up with a duplicate record or a confusing error (Issue #513, work unit C; unit B did registration, unit A the storefront guard).

- **Optional `Idempotency-Key` on six routes:** `POST account/addresses`, `account/conversations`, `account/conversations/{id}/messages`, `orders/{code}/payment-confirmations`, `orders/{code}/cancel` and `reviews`. Same shape as `otp/verify` (`[A-Za-z0-9_-]{16,128}`, else `400 IDEMPOTENCY_KEY_INVALID`). The same key and request within one hour answers the original success again with `data.replayed: true`; the same key with a different request (another order, conversation, phone or text) is `409 IDEMPOTENCY_CONFLICT`, never the stored answer. Scoped per tenant, per route and, for the bearer routes, per account; concurrent same-key requests create one record. A replay does not spend the per-account message limit and writes one `commerce.storefront.idempotency_replayed` audit event (never the key). Stored in the shared `awcms_idempotency_keys` (no migration): the key only as an HMAC, the request as an HMAC digest, a marker or the owner's own `201` body, never a token.
- **Cancelling an already-cancelled order is a success.** It answered `409 ORDER_NOT_CANCELLABLE` to a retrying customer, and two concurrent cancels both ran the transition (two `cancelled` events, two audit rows, a second restock). The order row is now locked while it is cancelled and a repeat answers `200` with the order; any other refusal is unchanged.
- **Concurrent first address no longer ends in a `500`.** Two simultaneous address creates for a customer with no address raced into the default-address unique index; creates are now serialised per customer, so the 10-address limit also holds under concurrency.
- **`POST reviews`:** the unique index already prevented a duplicate row; a keyed retry now replays the `201` with the same review id instead of `409 REVIEW_NOT_ALLOWED`. Without a key nothing changes.
- **CORS:** every one of the six routes lists `idempotency-key` in its preflight (never `*`, no allow-credentials header); a browser blocks the header otherwise.
- OpenAPI, `docs/api.md` (EN + ID, with the classification of each route) and the commerce README (EN + ID) describe the real behaviour.

### apps/cms synced from ahliweb/awcms main at 45a139fa (hr_commission intake queue, channel accounts, single flight, media compression)

Brings the commission intake queue of ahliweb/awcms ADR-0147 (the `commission_intake` port, `awcms_hr_commission_intents` with an `INSERT`-only grant for the worker, and the `hr-commission:intents:post` job that an `awcms_app` login runs; `sql/316`, `317`, `321`), the tenant-scoped `channel_accounts` registry of ADR-0148 (`sql/318`-`320`, inert behind `CHANNEL_ACCOUNTS_ENABLED`), the shared admin data-page primitives (ADR-0149), `astro` 7.4.4, `@astrojs/node` 11.1.9 and `prettier-plugin-astro` 1.1.2, and ADRs 0147-0156, as one merge commit on top of the #505 integration branch. The commission intake queue is the sanctioned worker path that the dormant `commerce` commission adapter (#391) was waiting for; this change only syncs and does not move the adapter onto it.

- `apps/cms` now registers 35 modules (upstream's 34 plus `commerce`); every counting document says so. Migrations `316`-`321` are upstream's and collide with neither this repo's `880`-`899` band nor the `commerce` band; a database built from scratch applies 370 files.
- Four shared registries took both lineages (`security-readiness.ts`, `subject-data-coverage-check.ts`, `validate-env.ts`, `data-lifecycle-table-coverage.test.ts`), the jobs-reach test lists `commerce`'s request-hashing callers beside booking's, and the generated files (OpenAPI bundle, API reference, work-class registry, composition, repo and scripts inventories, jobs env files, catalogues) were regenerated, not merged by hand. `APP_BUDGET_BYTES` is 513,800 B, measured 513,770 B on the merged build.
- Operator: `hr-commission:intents:post` is now in the generated crontab (every minute; it claims nothing until a tenant turns `commission_intake_enabled` on) and must run as `awcms_app`. `compose.production.yaml`'s `jobs` service injects the worker DSN as `DATABASE_URL` for every job, so under `ops/run-job-compose.sh` this one job would connect as the worker and fail each run; a job-to-role routing for the compose path belongs with the #391 adapter (see `docs/deployment.md`). `channel-accounts:secrets:rekey` has no timer.
- Root `bun.lock` follows the new `apps/cms` dependency ranges; `bun audit --audit-level=low` is clean.

Advanced in place to upstream `45a139fa` (AWCMS v10.11.0) on the integration branch `integration/wave2`, nine further commits and one more merge commit:

- Upstream: the 2 MiB default image upload cap with browser-side compression and its review fixes (#1221, #1223, #1228), single flight by default for every admin and public form (#1224, #1225, #1227), sender-aware routing on the one WhatsApp queue (#1141, #1230; `sql/322`-`324`; `WhatsappDeliveryPort` 1.1.0), the channel-accounts scope-containment fixes (#1219), ahliweb/awcms ADR-0149 to ADR-0155 accepted, and the `v10.11.0` release. Migrations `322`-`324` collide with neither the `880`-`899` band nor the `commerce` band (`1063` is the highest local number in use).
- Operator: `NEWS_MEDIA_R2_MAX_UPLOAD_BYTES` now defaults to 2,097,152 (2 MiB, was 10 MiB); a deployment that sets it is unaffected. Oversize JPEG/PNG/WebP are compressed in the browser before upload, a GIF over the cap is refused, and the server enforces the cap whatever the browser did.
- Local adoption of the single-flight contract: nine `commerce` admin bindings (the booking override and reschedule dialogs, order payment and reversal, POS checkout, hold and resume, store settings and feature toggles, barcode save, catalog import Validate, the returns wizard and refund buttons, the products bulk actions, the front-desk controls) now bind through `onSubmit`/`onAction` of `admin-form-client.ts`; two reviewed exceptions sit on the local allow-list of `apps/cms/scripts/lib/single-flight-audit.ts` (listed in `AGENTS.md`). `commerce`'s `WhatsappNotQueuedReason` gained the three sender-aware refusals so the adapter typechecks. `APP_BUDGET_BYTES` is 525,100 B, measured 525,002 B on the merged build.
- Derived files (catalogues, preview overlay bundle, jobs env files, OpenAPI bundle, API reference, inventories, composition and work-class registries, single-flight audit tables) were regenerated, not merged by hand.

### Neutralise references to the owner's internal standard

Source citations in `AGENTS.md`, `AGENTS.id.md`, the embedded deploy skill and the skills-check script and test now name the owner's internal cross-portfolio standard in plain text instead of a repository path. The same edit is made upstream in `ahliweb/awcms`, so the next `apps/cms` sync stays conflict-free on these lines. No behaviour change.

### Upgrade third-party versions (PostgreSQL 18.6, @astrojs/check 0.9.12)

Moves the PostgreSQL pin from `postgres:18.4` to `postgres:18.6` (same major) in `compose.yaml`, `compose.production.yaml`, `docker/backup/Dockerfile`, the `local-ci/check-cms` runner and the docs that name it. Raises `@astrojs/check` to `^0.9.12` in `apps/storefront`. Bun is already `1.4.4`.

- `astro`, `@astrojs/node` and `@playwright/test` are **held**: their versions in `bun.lock` are shared with `apps/cms`, which is upstream-owned, so raising them here would change what `apps/cms` resolves. They move with the next subtree sync.
- `typescript` 7 is a major jump and is deliberately not taken (candidate only).
- `apps/cms` is untouched; its resolved dependency closure is identical before and after.

### Document CarikBot-inspired conversation flow as template research

Records a channel-neutral menu/button/form architecture, its comparison with existing upstream CRM, Hermes and provider adapters, security gates and proposed consumer tests. Updates docs index and Indonesian translation. No runtime or API changes.

Document FastPlaz concept-only developer-experience review for the existing `template:init` architecture. Reuse upstream AWCMS and existing issue #476; no runtime or API change. Issue #521.

## [0.19.0] — 2026-11-11

### Versioned population statistics per region from BPS "Dalam Angka" (issue #497)

Adds a neutral, global reference-data capability beside `idn_admin_regions` ([ADR-0051](docs/adr/0051-bps-population-statistics-are-versioned-global-reference-data-stored-exactly-as-published.md)). The point is official, auditable figures per Kemendagri region code, stored exactly as published (value plus unit, level, reference year, basis, source table and page) rather than converted or merged across bases.

- New migration `apps/cms/sql/882_awcms_idn_population_stats.sql` (the `880`-`899` local band): `awcms_idn_population_datasets` and `awcms_idn_population_stats`, global, no RLS, no DELETE for any role; one active dataset per publication series and covered region.
- New operator commands `bun run idn-population:import` (dry run by default; validates region codes and the arithmetic of the figures) and `bun run idn-population:activate`. Run `bun run db:migrate` before using them.
- New root tooling `tools/bps-population/` (discover, fetch, extract) that reads BPS publications politely and never bypasses a challenge; needs `pdftotext`.
- Reviewed datasets under `apps/cms/data/idn-population/datasets/`, starting with Kalimantan Tengah. The MIT licence covers the code and format only; the figures remain BPS's under each publication's terms, so commercial serving needs the operator's own assessment or BPS's written permission (`NOTICE.md`).
- `suppressSmallCells` (religion under 10 persons, any dimension under 10 at village level) is ready for the future read API; there is no HTTP endpoint or admin screen yet.
- Developers: one new local-divergence item in `AGENTS.md` (registry rows and three upstream test edits); keep ours on a subtree conflict, then re-run the generators.

### Point AGENTS.md at product development flow v2.0.0

Adds a "Product development flow v2.0.0" section to `AGENTS.md` (and its Indonesian mirror) and a one-line pointer in `docs/alur-kerja-pengembangan.md`. Upstream `ahliweb/awcms` adopts the flow in ADR-0156: UX/UI is validated at step 4 before the ERD, step 11 runs per slice as frontend (against a mock from the contract), backend, then integration, and a screen with no data source in the contract fails gate 9.

- States what 11.1/11.2/11.3 mean here, since this repo owns its backend (ADR-0024): storefronts and apps, `apps/cms` modules, then integration.
- Records that `apps/cms/docs/awcms/alur-pengembangan.md` is upstream's copy and shows v1 numbering until the next subtree sync; `apps/cms` is untouched.

## [0.18.0] — 2026-10-25

### Booking adapter admin screens: closing pass, deposits paging, focus after reload (issue #385, ADR-0045)

Behind the tenant's `booking` feature (a tenant that never turns it on sees no change). The offering-link, deposit-policy, cancellation-policy-version screens, the refund-override dialog and the sidebar entries were delivered in parts by #423, #441, #381 and #382; this closes issue #385 (DoR residual R2) with what a pass over them in a real browser, with real data, found. No migration, route, permission or event.

- **The deposits list no longer stops at 200 rows without saying so.** It is keyset-paged by product name (50 per page) with "Next page" and "First page" links and a visible line while more follow; each row links to that product's cancellation policy versions. The cancellation-policy scope selector keeps its 200-product cap and now says when it is cut. A cursor that cannot be read is the first page.
- **Focus after a reload.** The "this product has no cancellation policy" notice on the links screen and the "refund set" line on the order detail take focus when they appear after the page reloads, so a screen reader reads them and a keyboard user continues from them. A value the browser-side check refuses is marked `aria-invalid`, tied to its error and focused.
- **Screens that were rendered by markup no stylesheet covered:** the link filter (three links jammed together, the current one visible only to assistive technology) is the shared segmented control; the deposit kind radios no longer render as stretched text fields; labels sit with their controls in the link, scope and draft forms; stacked tables at 360px keep their caption and their empty states readable; a window added to or removed from the draft editor keeps keyboard focus in the form. Required fields say "(required)" in the label.
- **Real-browser evidence.** `apps/cms/tests/e2e/admin-commerce-booking.e2e.ts` turns the feature on, seeds the rows and drives the screens by keyboard: axe (no critical or serious finding) in both themes at 360px and 1280px, no sideways scroll, the confirm dialog (no raw browser dialog), the override dialog refusing an amount above what was paid and returning focus on Escape, the sidebar entries absent while the feature is off. The server's own refusal of such an amount (`409 REFUND_EXCEEDS_PAID`) stays covered by the route integration suite.
- **Client asset budget** raised to 489,900 B, measured 489,891 B on the build (487,529 B on the `main` it was branched from): +2.4 kB of script and stylesheet for the above. The arithmetic is in the docblock of `APP_BUDGET_BYTES`.
- The override dialog stays on the booking panel of the order detail: Booking's own reservation screen cannot know the amount paid and must not import commerce (documented in ADR-0045 and the UX spec, section 11.5).

### Booking adapter hardening from the wave C review (#448)

Low-severity findings of the wave C review, each verified against the code first. Two items of the issue (the deposits screen limit and the focus after a reload, from #423) are left to their own follow-up.

- The guest cancel route's per-phone rate limit is keyed on the phone plus the order code, with a coarser per-phone ceiling (ten times the budget), so a stranger who only knows a phone number can no longer exhaust the guest's own budget for their reservation. Bearer cancels are unaffected.
- `sql/1054` narrows the register-session ledger guard: the booking-balance exception now also needs the `posbal:<link id>:` marker the balance route writes, naming an active link of the same order.
- A reschedule that would plan refund legs (fewer nights) also needs `commerce.booking_refund_decisions.create` (403 before any write); same-length and longer moves still need `.update` only.
- Storefront availability for an offering link that names no resource now answers a neutral 404 for a resource that is not an active resource of the tenant in the offering's mode, as the bound path does; a bound resource that was since retired is the same 404.
- An active link on a cancelled or expired booking order stays active by design (the late-payment flagger and the reconciliation read it); documented and pinned by a test.
- Tests: a parallel same-key hold-to-order test, the cancel limiter, the POS guard marker, the reschedule permission and the availability resource check. Docs: ADR-0045 implementation notes (en and id), the restore-drill runbook note about `SETUP_DATABASE_URL`, and the benchmark commit reference.

### Wave C review follow-ups: commission delayed delivery, WhatsApp rollback and checkout idempotency namespace

The low-severity findings of the commission (ADR-0046) and WhatsApp cutover (ADR-0047) reviews, plus the checkout idempotency namespace of the loyalty redemption review (ADR-0043). The commission adapter is still dormant (ADR-0046 D10), so the commission fixes take effect when it is re-enabled; the WhatsApp and checkout changes are live.

- **WhatsApp rollback (`upstream` to `legacy`) counts only commerce's own rows.** A booking reminder in the shared upstream queue no longer blocks it; other modules' rows are reported in `queues.upstreamScope`. A status holding more than one page of the operator read counts its remainder as commerce's (fail closed).
- **New, audited rollback override.** `force: true` on `POST /api/v1/commerce/whatsapp/mode` and `--force` (with `--operator`) on `bun run commerce:whatsapp:cutover`, rollback only, bypass the drain check and nothing else, under the same permission, step-up and idempotency key as any real flip. Audited as `whatsapp_mode.flip_forced` with the number of messages bypassed; the bypassed messages stay with the upstream dispatcher (late, not lost, not duplicated).
- **The environment warning is in the HTTP response.** `GET` and `POST /api/v1/commerce/whatsapp/mode` carry `channelEnvironmentNotice`: the channel facts are read from the web server process, not the dispatchers. The CLI prints it on stderr. API change is additive (`force`, `queues.upstreamScope`, `force`, `channelEnvironmentNotice`); `queues.upstream` now counts commerce's non-terminal rows only.
- **A signed-in storefront checkout's idempotency record is keyed to that customer** (`user:customer:<id>`), so another visitor cannot claim its key or replay its order. A retry that straddles the deploy still replays through a bounded fallback that honours only the identical request on the customer's own order; remove it after the idempotency table's 30-day retention.
- **Commission, for re-enablement:** the beneficiary is the employment linked when the sale was paid, not when a delayed delivery runs; the attributor skips lines already fully returned and serialises with the reversers on a per-order lock; the voider identity is unchanged and recorded as an owner question (ADR-0046 D12).
- Documentation: ADR-0046 D11-D12, ADR-0047 D16-D17, ADR-0043 D12 (English and Indonesian), the API reference, the deployment runbook, the commerce module README, `docs/status.md`.

### apps/cms synced from ahliweb/awcms main at 5e29084 (AWCMS v10.10.2)

Brings job-scoped secrets for the scheduled-job environment (ahliweb/awcms#1120: `ops/awcms-jobs.env-allowlist` becomes the generated pair `awcms-jobs.env-global` and `awcms-jobs.env-scoped`), the VAPID and Telegram hash keys on the jobs allowlist (#1119, #1121), Astro 7.4.0, Prettier 3.9.10, Playwright 1.64.1 and axe-core 4.14 with the Label-in-Name fixes it forced (#1130), ADR-0146 on LynxJS persona apps (#1133, Proposed), the attendance Idempotency-Key replay test fix (#1136) and the v10.10.0 to v10.10.2 releases. The embed keeps its 34 registered modules and gains no migration. Closes #452.

- `commerce`'s provider secrets are classified for the new gate in `apps/cms/scripts/jobs-env-allowlist.ts`: the two WhatsApp tokens are scoped to `commerce:whatsapp:dispatch`, `WHATSAPP_RECIPIENT_HASH_KEYS` is also granted to `commerce:campaigns:dispatch` and `commerce:whatsapp:cutover` (without it an upstream-mode campaign message is refused `MISCONFIGURED` on a host that scopes secrets), and the Midtrans and RajaOngkir keys stay global because the module registry reaches their resolvers from about 70 scripts. Two standing divergences, listed in `AGENTS.md`.
- Operator: no change on the compose path (the `jobs` service reads the whole `.env` through `env_file:`). A host running upstream's `run-job.sh` must deploy both generated env files beside it; see `docs/deployment.md`.
- The #427 note that called the missing `PUSH_VAPID_*` names an upstream gap is updated: it is closed upstream.
- ADR-0050 gets a dated note: consistent with upstream's ADR-0146, no revision. The `dependency-audit-exceptions` divergence is gone (upstream emptied its list too).
- Label-in-Name sweep of `commerce`'s admin screens: no widget whose accessible name omits its visible text, so no screen change.
- GHSA-587h-7wmj-h5pm (high, `launch-editor <=2.14.1`, reached only through `@changesets/cli`) failed `deps:audit:check` on the merged tree. The merged lockfile resolves `launch-editor` 2.14.2, inside the declared `^2.14.1`, so it is closed in `bun.lock` only (the same fix as #453), with no `overrides` entry.
- Client asset budget raised to 487,700 B (measured 487,611 B; the shared `AdminLayout` CSS and catalogue, no new script); see `AGENTS.md`.
- Rollback: roll forward. There is no migration to undo; on a `run-job.sh` host, redeploy the previous `awcms-jobs.env-allowlist` together with the previous `run-job.sh`.

### launch-editor 2.14.2 clears a high-severity advisory

`launch-editor` 2.14.1, which `@changesets/cli` pulls in for `apps/cms`'s release tooling, matched three new advisories: GHSA-587h-7wmj-h5pm (high), GHSA-r825-w8mm-5pxw and GHSA-698v-4r3x-3vcv. `apps/cms`'s `deps:audit:check` refuses an unhandled high-severity advisory, so `local-ci/check-cms` was red on `main` and on every branch. 2.14.2 is inside the existing `^2.14.1` range, so only `bun.lock` moves, regenerated with `bun update launch-editor`, and no exception entry is needed.

- `bun audit` reports no vulnerabilities, and `deps:audit:check` passes with zero registered exceptions.

### apps/cms advanced to ahliweb/awcms main at aa047da; root Bun pin raised to 1.4.4

PR #457 (issue #452) now syncs `apps/cms` to `aa047da` instead of `5e29084`: eleven further upstream commits, still AWCMS v10.10.2, the same 34 registered modules and no migration. It carries the Bun 1.4.3 to 1.4.4 move (ahliweb/awcms#1176), per-job secret grants narrowed by splitting env resolvers (#1132: twelve grants gone from `ops/awcms-jobs.env-scoped`), hardened exemption lists (#1131 L4), the host/image drift refusal in `ops/run-job.sh` with the env files shipped in the jobs image (#1131 L5), the Bun-only launch-manifest gate (#1170), the read-only `deps:freshness` report and governance (#1173), a manual booking soak workflow (#1087) and a reference-only admin UI/UX redesign proposal under `apps/cms/design/`. Closes #452 and delivers the root-pin part of #470 (its staging rollout and timeout/memory review are operational and stay open).

- **Root Bun pin 1.4.3 to 1.4.4 (the established pattern of #416), forced by the sync.** `apps/cms/tests/bun-only-launch-manifests.test.ts` asserts, when `CI` is set, that the running Bun equals `apps/cms`'s `packageManager`; local CI sets `CI=true` and `enforceBunPinOrThrow` pins the running Bun to the root, so a root on 1.4.3 turns `local-ci/check-cms` red. Moved together: `package.json` (`packageManager`, `engines.bun >=1.4.4`), `apps/storefront/Dockerfile` `BUN_VERSION`, `apps/storefront`'s `@types/bun ^1.4.4`, the test fixtures and `bun.lock` (regenerated by `bun install`; only `@types/bun` and `bun-types` move). No `overrides` entry.
- Two advisories published since the last sync failed the audit gates on the merged tree: `undici` 8.10.2 (GHSA-xjj6-f33q-929c, high) and `fast-uri` 3.1.8 (storefront tree, moderate and low). Closed with `bun audit fix` (to 8.12.2 and 3.1.9, inside the declared ranges), so only `bun.lock` changed.
- `media_library`: upstream moved the credential-free R2 settings into `media-r2-public-config.ts`; this repo's private-object (issue #268) presigned-GET TTL setting, clamp and `visibility` check are re-applied on top. One new standing divergence, listed in `AGENTS.md`.
- Operator: no change on the compose path. A host that runs upstream's `run-job.sh` must install the jobs image's copies of `run-job.sh`, `awcms-jobs.env-global` and `awcms-jobs.env-scoped` together on every release or every job refuses to run (fail closed); see `docs/deployment.md`. Production images move to `oven/bun:1.4.4`.
- Rollback: roll forward. There is no migration to undo. On a `run-job.sh` host, redeploy the previous image together with that image's three host files.

### ADR-0048 accepted: customer Web Push design, Q1 to Q12 answered

Docs only: no code, migration, OpenAPI path or flag change. The owner adopted the recommended answer to every open question of ADR-0048, so the status moves from Proposed to Accepted and the design questions that blocked #430, #431 and #432 are closed.

- Decided: option C (a thin `commerce` outbox beside the upstream provider and crypto, no upstream table written); one auth-secret key ring with a customer-specific AAD purpose; customer push unsupported when storefront and CMS share an origin; push-service host allowlist with an operator-only override; initial limits of 5 devices and 12 per hour and 40 per day per account; built-in generic text only; aggregate-only diagnostics behind `commerce.customer_push.read`; marketing push and click tracking out of v1.
- Decided with a gate: the 30-day retention windows are accepted, and the consent and privacy wording ships as a versioned draft. Counsel's review of that wording is a production-activation gate for the `customerPush` flag (ADR-0048 D8), not a gate for building #430 to #432.
- Added ISO/IEC 27034 (application security) to the regulatory mapping. English and Indonesian ADR texts and the ADR index are updated together.
- #430 to #432 are still gated on #427 (the subtree sync); nothing is implemented.

### Booking revenue slice: owner decisions for #450

Docs only: no code, migration or OpenAPI change, and nothing under `apps/cms/**` is touched. The owner adopted the recommended answer to the four questions #389 left open, recorded as metrics section 3.9 and an "Owner decisions" section of ADR-0045 (English and Indonesian).

- A refund counts when it is decided, not when the reversal leg settles. The Refunds step becomes paid back, refund payable and uncollected balance; the cash reading moves to the labelled by-refund-day view.
- A refund of a taxed order nets the tax companion pro rata, so a full refund gives net 0 and tax 0 instead of a negative net (tax collected is not revenue, IFRS 15.47).
- The retention anchor stays the order's first paid transition.
- Scheduled: the cash view by refund day and the waterfall CSV. Not scheduled: ADR and RevPAN as stored figures (derive at read) and channel or segment slices.
- The waterfall is stated to be an operational sales measure, not statutory revenue (PSAK 72 / IFRS 15), and commission is stated never to be a waterfall step.
- The build is tracked by #478 and starts after the subtree sync that owns `apps/cms/**`. Until it lands, #389's behaviour is the documented interim behaviour.

### Reference-only commerce admin redesign under `design/`

Adds `design/redesain-ui-ux-2026-10/`: a commerce dashboard with a channel
filter and a 14-day revenue chart, and an orders screen with status tabs and an
order detail timeline, plus the family analysis. It exists so the commerce
navigation (32 screens in seven sub-groups) and the tenant accent can be
discussed before anything changes in `apps/cms`, which is a subtree of
`ahliweb/awcms`.

- The pages load `apps/cms/public/fonts` and the storefront favicon by relative
  path; no runtime code, build or gate reads the new folder.

### Storefront: reservation detail with its deposit state, and the cancellation and refund dialog

`/akun/reservasi?kode=<orderCode>` now shows one own reservation (issue #387, epic #280 item 16; `docs/booking-ux-flows.md` surfaces B and C): the stay, the status and payment pills, the deposit and balance rows exactly as the server's settlement returns them, the refund line, "Bayar uang muka" / "Bayar sisa pembayaran" through the existing gateway session, and "Batalkan reservasi".

- **The refund is the server's, shown before confirming.** The cancel dialog (a native `<dialog>`; no `confirm()`) reads `GET …/cancellation-quote` and shows the amount paid, the policy window, the refund and what is retained. Nothing is cancelled by opening it.
- **The quote is read again on confirm.** A changed refund is shown and needs a fresh confirmation; an unchanged one is sent as `acknowledgedRefund`, the only body field, under one `Idempotency-Key` per figure. A cancel whose answer was lost is replayed with the same key instead of asking for a new quote. No guest control sets an amount.
- **Refusals in the words of the spec:** 409 `QUOTE_CHANGED` / `INVALID_STATE` / `IDEMPOTENCY_CONFLICT`, 400/422, 429, 401, 404 and a dropped connection each have their copy and next action.
- **Accessible:** focus moves into the dialog and returns to the opener, `Escape` closes without cancelling, results are announced in `role="status"`, refusals in `role="alert"`, and the dialog fits 360px. Checked with axe and a 360px overflow test in `apps/storefront/tests/e2e/booking.e2e.ts`.
- **No CMS change.** The routes and OpenAPI entries of #381 are used as published. The stub CMS gains the cancellation quote and cancel routes for the e2e suite.
- **Not covered:** per-allocation payment history, the policy table before paying, the concrete cut-off date, and real-device screen-reader checks (see `docs/booking-ux-flows.md`).

### AGENTS: record the 490,000 B client asset budget set by the #482 integration

The standing-divergence entry for `apps/cms/scripts/client-asset-budget.ts` in `AGENTS.md` (and its Indonesian mirror) stopped at the #452 sync's 487,700 B. The #482 integration of #454, #455, #456 and #474 on top of the #457 sync raised `APP_BUDGET_BYTES` to 490,000 B (measured 489,973 B on the merged build); the constant's docblock already says so, and the divergence list now does too, so the next subtree sync resolves the conflict against the current figure. Docs only; no code, gate or budget value changes.

## [0.17.0] — 2026-10-20

### ADR-0041: gateway deposit sessions and mixed tenders on one order

Docs only (ADR-0040 D7): no code, migration or OpenAPI path. Resolves issue #353, cross-spec finding X2 and threat-model control C-07, and revisits the ADR-0025 D7 deferral.

- Each gateway session will carry a server-computed `expected_amount` and a `purpose` (`full`, `deposit`, `balance`), and the amount guard compares the provider figure to it in integer cents; whole-total orders keep exactly today's guard and behaviour.
- Deposit policy is per product (percentage or fixed, unset = full payment, no tenant default); points earn only at full settlement on deposit orders; points and a deposit cannot be combined and rental security deposits are out of v1 (owner answers Q2, Q3, Q5, Q8).
- The order keeps `dp_paid` with an explicit balance due between the deposit and the balance.

### Booking-commerce adapter RBAC / ABAC / RLS matrix (DoR artifact 5)

Docs only (ADR-0040 D7): no permission registered, no code, migration or OpenAPI path. Resolves issue #357 (stacked on #356).

- Persona by resource by action matrix for the commerce-side roles that touch bookings (customer, cashier, scheduler / receptionist, tenant admin, finance), with ABAC conditions, step-up, audit events and the RLS shape of each proposed adapter table. Proposed permission keys are marked "proposed (not registered)".
- Owner answer Q10: only a manager or finance permission (`commerce.booking_refund_overrides.approve`, proposed) may override a policy-computed refund, with step-up, a mandatory reason, an audit event, and never above the amount paid; cashier and front desk cannot.
- Records that no commerce route calls the platform step-up today, and that the threat model has no controls beyond C-24.

### Booking-commerce adapter OpenAPI and AsyncAPI contract drafts (DoR artifact 7)

Docs only (ADR-0040 D7): no live OpenAPI path, no AsyncAPI file, no handler, permission or migration, so `ROUTE_PARITY_EXEMPTIONS` stays empty. Resolves issue #358 (stacked on #357).

- New `docs/booking-commerce-adapter-contracts.md` drafts, as fenced OpenAPI 3.1 and AsyncAPI 3.0 YAML marked "draft — not in the live spec", the adapter routes: offering-to-product link, hold-to-order with idempotency, deposit and balance gateway sessions per ADR-0041, a deposit-aware settlement view, cancellation quote and confirm with a server-computed refund, the manager/finance refund override (step-up, `403 STEP_UP_REQUIRED`), reschedule, no-show and POS check-in with balance collection.
- Drafts the events consumed (Booking's provisional reservation events, including the upstream `awcms` ADR-0135 `stays[]` field, plus `order.paid`) with proposed consumer names and idempotency modes, and the events emitted (order settled, refund decided, attention raised).
- Explains how the drafts become live under the contract-first rule, and lists the open points the adapter ADR must settle. The DoR tracker marks artifact 7 as drafted.

### Booking-commerce adapter: proposed ERD and data dictionary

Docs only (ADR-0040 D7): no migration, table, route or OpenAPI path. Resolves issue #356, DoR artifact 4 for the booking-commerce adapter and cross-spec finding X7.

- New `docs/booking-commerce-adapter-data-model.md` proposes six `awcms_commerce_*` tables with an ERD and column-level dictionary: offering-to-product link, reservation-to-order link, per-product deposit policy, versioned cancellation policy with its windows (product row or tenant default), and an append-only refund decision record carrying the manager/finance override fields. Migration numbers are left to implementation from `sql/1001` (ADR-0037).
- The customer of a reservation is derived through the linked order and stored on no adapter table; Booking holds no price, deposit or payment field.
- Reflects the owner answers of 10 October 2026 (Q1 to Q4, Q8 to Q10) and ADR-0041. Pointers added to the schema and data-dictionary pages; the DoR tracker marks artifact 4 as partly satisfied.

### Booking UX flows (DoR artifact 8)

Docs only: a design specification, not built. `docs/booking-ux-flows.md` (with its Indonesian mirror) specifies the storefront stay-booking flow (half-open date range, nights as quantity, hold countdown, availability errors), deposit payment and the order view, the cancellation and refund view (per-product windows with a tenant default, refund shown before confirming, staff-only override), and cashier check-in with balance collection, with screen states, copy, WCAG 2.1 AA and 360px requirements and behaviour under the three build profiles. Resolves issue #359.

### DoR gate check (A9) and control cross-references

Issue #339. `docs/aw-business-platform-dor.md` rolls up the epic #280 Definition of Ready after W1 to W9 landed: `awcms` ADR-0135 (nightly stays, ahliweb/awcms#931) resolves finding X1 and decision W0, the threat-model addendum resolves X4, and the upstream packs now record the owner answers (X9). The ADR-0040 D7 gate is evaluated criterion by criterion: it holds conditionally, with three named residuals (R1 to R3) proposed as explicit owner waivers.

- The booking access matrix, UX flows and adapter contracts cite threat controls C-25 to C-41 and drop their "does not exist on this base" caveats.
- Documents that cited `awcms` ADR-0135 by GitHub URL link the local copy in `apps/cms/docs/adr/`.
- Docs only: no module, migration or OpenAPI path. Indonesian mirrors are updated and re-stamped.

### AW Business Platform: PRD and metric-contract amendment

Docs only (ADR-0040 D7). Resolves issue #355 and cross-spec findings X3, X5, X6 and X8.

- Records the owner's answers of 10 October 2026 to PRD Q1 to Q10 and accepts every default of metrics Q1 to Q7.
- Loyalty on deposit orders earns only at full settlement; whole-total orders are unchanged (consistent with ADR-0041 D7).
- Metrics gain a deposit-order revenue rule (section 3.7), loyalty figures (section 12) and a glossary (section 13).
- Corrects statements made stale by the AWCMS v10.7.0 sync and upstream `awcms` ADR-0135.

### apps/cms synced from ahliweb/awcms main at ad35d12f

A documentation-only sync, still AWCMS v10.7.0. It brings ADR-0135, which admits day-granularity (nightly) stays into Booking v1 as the owner asked for the hotel/villa/rental vertical (ahliweb/awcms#931), and the booking and hr_payroll design packs with the awcms-one owner answers O4–O12 recorded (ahliweb/awcms#932). Both unblock the epic #280 DoR documents that depended on #931.

- No code, migration, OpenAPI or permission change in `apps/cms`.
- The only conflicts were the generated counts in `PROJECT_STATE.md` and `repo-inventory.md`, regenerated.

### Threat model addendum: segments, loyalty redemption, POS service context, reschedule and no-show

Closes cross-spec finding X4 (issue #354). `docs/aw-business-platform-threat-model.md` gains flows F8 to F11 with STRIDE tables and controls C-25 to C-41 in the existing control-mapping format, so the Wave B issues (#360 to #363) have threat rows to implement against. The PRD owner answers Q4 and Q6 to Q10 (point value, points-plus-deposit exclusion, refund override, segment vocabulary, reschedule pricing, cancellation windows) are recorded in the decision provenance table and bound to controls.

- Docs only: no module, migration, OpenAPI path or DDL is added; every control is "planned".
- The Indonesian mirror is updated and re-stamped.

### ADR-0045: booking-commerce adapter

Docs only (ADR-0040 D7): no code, migration, permission or OpenAPI path. Resolves issue #376 and ends the "pending" status of the four booking-commerce drafts (data model, access matrix, contracts, UX flows), whose open-points sections now point to the ADR.

- One active product per offering and vice versa; composite foreign keys to Booking with a verification precondition; the customer stays derived through the order and Booking's `external_customer_ref` stays unset.
- Cancellation refund legs ride a new returns `kind = 'cancellation'`; the deposit policy row is the only deposit authority and `allow_dp` becomes a mirror; no active policy refunds nothing (owner may revise).
- The refund override is an inline parameter of the staff cancel, behind step-up; a customer cancel plans refund legs under a system actor; the adapter-owned error codes and the six `commerce.booking_*` consumer names are frozen.
- A reschedule keeps the stay length in v1 (difference zero; a supplementary order is the decided vehicle for later); check-in with an unpaid balance is a tenant setting, default allowed (owner may revise). Control C-20 re-run: pass.

### Campaigns can target a CRM segment (issue #362)

A campaign can now take a CRM segment as its audience (Wave B of epic #280; PRD S3 and S4; threat-model controls C-12, C-28, C-29), **behind a new per-tenant `campaignSegmentAudience` feature that defaults OFF** (it also needs `campaigns` and `segments`). A tenant that never opens Features sees no change, and existing campaigns and their audience filters behave exactly as before.

Why it is shaped this way (ADR-0042 Amendment): no second customer store. The existing resumable, claimable dispatcher still pages through the recipient ledger; the segment's rule is evaluated under the same bounds as a preview, and the customer's consent, active account and channel address are part of the page query. So membership never implies consent - an opted-out member is refused when the campaign is enqueued and again at dispatch - and walk-in, blocked and erased customers are never targeted, even by a `NOT` rule.

- Migration `sql/1007`: `segment_id`, `segment_version`, `segment_as_of` on `awcms_commerce_campaigns` (composite FK to the immutable segment version). The campaign records the version it was pinned to and the as-of the audience was evaluated at, so a past send is explainable.
- API: `segmentId` / `segmentVersion` on campaign create and update; the campaign preview and send routes evaluate a segment audience within the segment bounds (`422 SEGMENT_TOO_EXPENSIVE`, `429 SEGMENT_EVALUATION_BUSY`, `409 FEATURE_DISABLED`); a count under five is withheld. Choosing a segment needs `commerce.segments.read`; its count needs `commerce.segment_previews.read`. No new permission key.
- Dispatch: a refused page (busy, too expensive, flag off) is deferred and the campaign stays `sending`, never `sent`.
- Admin: a segment picker on the campaign create form (only when the flags are on and the viewer may read segments), the pinned segment and as-of in the detail panel, and a "Send campaigns to a customer segment" toggle in Features.
- Fixed: `PATCH` of a campaign's audience stored the filters as a JSON string, which the dispatcher could not read.

### CRM segments: versioned rules, preview and evaluation (issue #360)

A tenant can now define a named customer segment from a closed rule vocabulary, count how many customers match, and — with permission to read customers — list or export them. This is Wave B item 7 of epic #280 (PRD stories S1, S2, S4; outcome M7), allowed under the ADR-0040 D7 commerce-only carve-out, and it is **behind a new per-tenant `segments` feature that defaults OFF**: a tenant that never opens Features sees no change.

Why the design is what it is (ADR-0042): a segment turns a rule into a list of people, so the risks are disclosure and evaluation cost. Rules are a closed, versioned JSON vocabulary mapped to fixed parameterised SQL templates (no client SQL, no free strings, bounded depth/nodes/windows); membership is derived on demand and **never stored**; versions are immutable at the database and a delete keeps every version a past consumer recorded; every evaluation is bounded (5 s statement timeout, per-tenant and per-actor concurrency, page and export caps) with stable refusal codes.

- Migrations `sql/1001`–`1004`: `awcms_commerce_segments` and `awcms_commerce_segment_versions` (FORCE RLS, composite FKs, immutability trigger, no UPDATE/DELETE for the app role on versions), one partial covering index on `awcms_commerce_orders`, seven permission keys, worker grants.
- Seven resource-split permissions: `commerce.segments.{read,create,update,delete}`, `commerce.segment_previews.read` (count only, no customer permission), `commerce.segment_members.{read,export}` (each also requires `commerce.customers.read`). Existing tenants do not gain them retroactively.
- New endpoints under `/api/v1/commerce/segments`: list/define, get/rename-and-version/retire, `preview`, `{id}/members`, `{id}/export.csv`. A count under five is withheld; the as-of instant is the server's; walk-in, blocked and erased customers are never members; consent stays independent of membership.
- Admin screen `/admin/commerce-segments` and a _Customer segments_ toggle under Features; sidebar entry hidden while the feature is off.
- Measured on 100,000 customers (about 250,000 paid orders): preview p95 between 0.3 s and 1.2 s against the 3 s target (M7).
- Not built here: wiring a segment into a loyalty program version (#361) or a campaign audience (#362), booking-derived fields (after Wave C), domain events.

### Loyalty programs can be restricted to a customer segment (issue #361)

A loyalty program version can now be restricted to a CRM segment, so only that segment's members earn points under it (PRD L1/S3, Wave B item 9 of epic #280). It is **behind a new per-tenant `loyaltySegments` feature that defaults OFF**, on top of the existing `loyalty` and `segments` features: a tenant that never opens Features sees no change, and with the feature off a program that names a segment pays everyone exactly as before.

Why the design is what it is (ADR-0042 amendment): the ledger rules of ADR-0026 are unchanged — the program version in force at the order's `paid_at` decides, earn stays on `order.paid` through the existing consumer, reversal is untouched. The program records the **segment id and the pinned segment version** (migration `sql/1005`, composite foreign key, immutable once the program leaves draft), so editing or retiring the segment later never changes what a past earn used. Membership of ONE customer is decided with the same fixed templates as a full evaluation, narrowed to that customer, as of the order's `paid_at`; walk-in, blocked and erased customers never earn, and channel consent is neither read nor changed.

- Migration `sql/1005`: two nullable columns, a pair `CHECK`, a composite FK to `awcms_commerce_segment_versions`, a draft-only trigger, a partial index. No grants change.
- API: `eligibilitySegmentId` / `eligibilitySegmentVersion` on `POST` and `PATCH commerce/loyalty/programs` and on every program read; setting one needs the two features and `commerce.segments.read`; `422 SEGMENT_NOT_FOUND` for an unknown, foreign, retired or non-existent segment or version. No new route.
- Admin: the Loyalty screen's create form gains an optional segment picker and the programs table an Eligibility column; a _Loyalty eligibility by segment_ toggle under Features.
- Not built here: booking-originated earn (L2, after X3) and campaign audiences (#362).

### Commerce customer-retention report (commerce-only projection)

Issue #364 (epic #280, Wave B), [ADR-0044](docs/adr/0044-customer-retention-is-a-per-customer-recompute-projection-on-the-reporting-engine.md). The 90-day repeat rate of customer cohorts, built as a `reporting` projection over commerce orders - no second analytics store.

- A cohort is the `Asia/Jakarta` month of a customer's first qualifying paid order; the repeat must be a distinct order within 90 x 24 hours of it. A cohort is "to date" until its window has elapsed, shows counts and no percentage under 20 customers, and is flagged restated when a late event changes it after 35 days.
- Recompute, not increment: a refunded first purchase or a cancelled repeat moves the customer correctly, and a rebuild reproduces the live table byte for byte. Migrations `1020`-`1021`.
- `GET /api/v1/reports/commerce/retention` (and `.csv`) under the new `commerce.report_retention.read|export` permissions, behind the per-tenant `retention` feature, which defaults OFF. A panel on `/admin/commerce-reports`.
- The booking input, a CRM win-back list and a configurable window are not here.

### Fix: campaign `audience.levels` failed to bind

A campaign's `audience.levels` filter bound its JS array as a bare parameter, so any non-empty price-level selection failed with "insufficient data left in message" on both preview (`countCampaignAudience`) and dispatch (`resolveCampaignAudiencePage`). It is now bound as a typed text array and cast to `int[]`, with an integration test covering one and several levels (#402).

### Fix: campaign dispatch runs as the least-privilege `awcms_worker` role

`awcms_worker` lacked `INSERT` on `awcms_email_templates`, `awcms_email_messages` and `awcms_commerce_whatsapp_messages`, so `commerce:campaigns:dispatch` worked only as `awcms_app` and failed in production, where jobs run as the worker. Migration `sql/1013` grants exactly those three `INSERT`s, mirrored in `WORKER_ROLE_GRANTS`, with an integration test running one dispatch tick as the real worker role on both channels (#403). Run `bun run db:migrate` on deploy.

### Loyalty points can be spent at checkout and the POS (issue #363, ADR-0043)

Closes the redemption item ADR-0026 deferred. Behind a new per-tenant commerce feature toggle, `loyaltyRedemption`, that **defaults OFF** and is independent of `loyalty`; and unavailable until a tenant sets a point value, which has **no default** (owner answer Q6).

- A signed-in shopper at checkout (`loyaltyRedemption: { points }` on `POST /storefront/orders`, bearer session, no cookie) or a cashier at the POS (the same field on `POST /pos/orders`, needing `commerce.loyalty_redemptions.create` in addition to `commerce.pos.create`) sends **only whole points**. The server prices a discount line: `points × rupiah-per-point` in integer cents, bounded by the goods (`subtotal − voucher discount`) and the tenant's optional cap; shipping, insurance and tax stay payable in money. Any other key in the object is a `400`.
- The ledger debit, the write-once `awcms_commerce_loyalty_redemptions` record and the order's `loyalty_discount` commit in one transaction under the account row lock; replay returns the same order and debits once, the same key with a different request is a conflict, an overdraw is refused whole, and two parallel redemptions of one balance have exactly one winner. Refusals are stable `409` codes found before any order row is written.
- Cancelling or expiring an order gives the points back in the same transaction, and a settled refund gives back the proportional share, each by a compensating `restore` ledger row with its own identity (`restore:order:<id>` / `restore:refund:<id>`), exactly once.
- Points and a refundable deposit cannot share an order (a `409` and a database CHECK); points paid for are not rewarded again; an issued invoice's discount and the returns refund share include the points discount.
- New: `GET/PUT/DELETE /api/v1/commerce/loyalty/redemption-settings` and a "Point value" panel on `/admin/commerce-loyalty`; the storefront account loyalty read gains `redemption`; the POS screen gains a "Spend loyalty points" field; the storefront checkout gains an optional points field for a signed-in shopper.
- Migrations `1010`–`1012` (`1013`–`1014` held), ADR-0043, OpenAPI fragments, i18n (en/id), subject-data, data-lifecycle and worker-grant registrations.
- Not here yet (ADR-0043): the cashier own-account guard (needs a customer-to-identity link), refunding a fully points-paid order, and the points discount in the sales-report `discount` figure.

### Gateway deposit sessions and mixed tenders over time on one order (issue #379, ADR-0041)

A down-payment order (`payment_method = 'dp'`, `dp_amount` below the total) can now take its deposit, and later its balance, through the payment gateway as well as at the counter, in any order. A tenant that never creates a deposit session sees **no change**: the whole-total gateway path is the code that existed before, every existing test for it passes unchanged, and no whole-total order can obtain a deposit or balance session.

- A hosted-checkout session carries a `purpose` (`full`, `deposit`, `balance`) and a server-computed `expected_amount` (`sql/1025`, frozen by a trigger). `POST /api/v1/commerce/storefront/orders/{orderCode}/payment-gateway/sessions` takes an optional `purpose` (default `full`); the client never supplies an amount (a body naming `amount`, `expectedAmount` or `grossAmount` is `400`), the server computes it under the order-row lock from the ledger and sends exactly that to the provider. The `201` adds `purpose` and `expectedAmount` for a deposit/balance session only. New `409` codes: `PURPOSE_NOT_ALLOWED` (`details.allowed`) and `SESSION_IN_PROGRESS` (one live session per order).
- **Control C-07.** The webhook and reconcile guard compares the provider's `gross_amount` with the session's frozen expected amount in integer cents, in both directions; a mismatch is recorded as `amount_mismatch`, audited, and credits nothing. A `full` session is still checked against the order total. A replayed webhook, a re-delivery under a new event key and the reconcile job racing the webhook credit once; a cash payment that lands while a session is live is recorded, and any excess surfaces as `overpaid`.
- The order detail and the order payments read add the derived `deposit`, `balanceDue` and `settledAt` to `settlement`; the admin order screen shows the deposit and the date the order was fully settled.
- **Loyalty.** A deposit order earns points only at full settlement (owner answer Q5): the ledger write that makes the outstanding amount zero emits the new `awcms.commerce.order.settled` event once, the earner subscribes to it, and a deposit alone earns nothing. A whole-total order emits no settled event and earns at `order.paid` as before.
- Migration `1025`, OpenAPI and AsyncAPI updates, en/id strings, and ADR-0041's implementation record. The `awcms.commerce.order.settled` name and the deposit-session error codes are the ones the booking adapter drafts were waiting for.
- Not here yet (ADR-0041): the per-product deposit policy and the order-time `dp_amount` derivation (a `dp` order still uses the store-wide down-payment percentage), a staff-started deposit/balance session route, and storefront and POS wording for the in-between state.

### Paid counter sales are reported to the `hr_commission` ledger (issue #391, ADR-0046)

A reusable `commerce` adapter for the employee-commission ledger that arrived with the #409 sync. **Ships dormant** (ADR-0046 D10, migration `1053`): upstream's payroll boundary (ahliweb/awcms#1015) lets only `awcms_app` hold privileges on `awcms_hr_*` tables, so the `awcms_worker` grants on them were revoked, the three commission consumers are exported as `DORMANT_COMMISSION_CONSUMERS` rather than registered with `domain-events:dispatch`, and `PUT /api/v1/commerce/commission/settings` with `enabled: true` answers `409 COMMISSION_ADAPTER_DORMANT`. It activates when upstream provides a sanctioned worker path; the bullets below describe the adapter as built. **Off by default**; the tenant authors its rule in `hr_commission` and names the rule key in the new settings. Nothing consumer-specific lives here (ADR-0024).

- The `commerce.order_paid_commission_attributor` domain-event consumer (descriptor-declared, default `runtime_effect_once`) reports each line of a **paid POS sale** through the neutral `CommissionAccrualPort`: source `(sourceType, order id, order-line id)`, base = the line's net after its pro-rata share of the order discounts, currency `IDR`, dated in the tenant's own time zone. A replay, a redelivery and racing deliveries are one accrual per line (the ledger's unique key).
- **The beneficiary is never a client field.** It is the employment linked to the login the server stamped on the order as its cashier, through a commerce-owned staff link (an opaque employment id, no foreign key, retired never deleted, one live link per login and per employment). A storefront order, an unstamped sale and an unlinked login are not attributed.
- New API (OpenAPI, no admin screen yet): `GET|PUT /api/v1/commerce/commission/settings`, `GET|POST /api/v1/commerce/commission/staff-links`, `POST .../staff-links/{id}/retire`; four permissions `commerce.commission_settings.{read,manage}`, `commerce.commission_staff_links.{read,manage}` (`manage` is high-risk and audited). The ledger's refusals (no rule in force, employment not eligible, source type or currency mismatch) are audited outcomes, never exceptions, and no audit row carries an amount.
- Commerce reads no commission table and imports `hr-commission` code in exactly one file (the port seam); `hr_commission` is an optional consumed capability, not a lifecycle dependency. `apps/cms/tests/commerce-commission-boundary.test.ts` enforces this. Migrations `1030`–`1031` (the latter gives `awcms_worker` the narrow grants the port's posting core needs, including a column-level `UPDATE (id)` for its `FOR SHARE` reads).
- **Reversal is the second half** (`2026-10-18-391-commission-void.md`, ADR-0046 D9): the port had no `void` when this adapter was written (D8). Also not here: a way to re-drive a sale refused for a missing rule, the two admin screens, and recomputing "paid" from the payment ledger.
- **The source identity is frozen once an attribution exists (issue #413 review, ADR-0046 D9).** Migration `1052` adds the insert-only `awcms_commerce_commission_attributed_sources` marker, written by the consumer in the same transaction as the accrual under a shared tenant advisory lock. The settings `PUT` takes the exclusive lock and answers `409 COMMISSION_SOURCE_LOCKED` (audited as `commerce.commission.settings_refused`) for a changed `sourceType` or `ruleKey` once a marker exists, so a later void or redelivery cannot key a different identity. Unchanged values and `enabled` stay free.

### Commerce WhatsApp: a per-tenant mode routes new messages to the upstream queue

Phase 2 of upstream ADR-0133 section 6, issue #392, decided in ADR-0047. `enqueueWhatsappMessage` keeps its signature and becomes a router over a new per-tenant mode, `awcms_commerce_store_settings.whatsapp_mode` (`sql/1027`, default `legacy`).

- `legacy` (every tenant today) is unchanged: the same INSERT into `awcms_commerce_whatsapp_messages`, drained by `commerce:whatsapp:dispatch`. The function body moved to `whatsapp-enqueue-legacy.ts` without edits.
- `upstream` enqueues through `WhatsappDeliveryPort` into the `whatsapp_delivery` queue in the caller's transaction, with the four `commerce.*` templates registered there (customer OTP `security` with an expiry, order paid and documents `transactional`, campaigns `marketing`). No dual write and no row copying.
- Nothing sets the mode yet: the guarded flip and the drain report are issue #393. Before a tenant is flipped, read the known gaps in ADR-0047 (marketing consent is not bridged to the upstream consent store, upstream variables are single-line and capped at 1,000 characters, Meta needs a provider template identity).
- The legacy dispatcher, purge, admin screens and API paths stay. The adapter has a dated end: the second minor release after the one that first ships this mode (ADR-0133 section 6 backstop).
- `resetStoreSettings` also keeps the settings row live while the mode is `upstream`, so retention cannot purge the mode.
- Recorded divergence: `apps/cms/scripts/whatsapp-dispatch.ts` carries one side-effect import of the template registration (`AGENTS.md`).
- The migration is additive (two columns on the settings table); no data is moved. `sql/1028` is held for #393.

### apps/cms synced from ahliweb/awcms main at 4f061a5

Still AWCMS v10.7.0, but this sync is not documentation only: it brings four new upstream modules into `apps/cms`, taking the embed to 33 registered modules and `sql/001`–`189`. Tracking issue: #409.

- `whatsapp_delivery` (ahliweb/awcms#963, ADR-0133 phase 1): a generic WhatsApp queue with consent/opt-out/suppression, a lease-based dispatcher, Fonnte / Meta Cloud / log providers, an `/admin/whatsapp` screen and the `whatsapp:dispatch` and `whatsapp:queue:purge` jobs. It ships inert behind `WHATSAPP_ENABLED`.
- `booking`, foundation and availability only (#937, #938). The allocator, holds and public APIs (upstream #939–#941) are not upstream yet.
- `hr_workforce` (with shifts) and `hr_commission` (rules, accruals and the sale-attribution port, #951), API only, no admin screen yet.
- The shared field-encryption helper (ADR-0137), and ADR-0136 to ADR-0140.

No commerce route, table, screen or permission changes. The new modules are not wired into `commerce`. This sync is the prerequisite for #391 (`hr_commission` sale attribution) and #392 (`whatsapp_delivery` instead of commerce's own WhatsApp outbox), and a partial step toward #377, which still waits for ahliweb/awcms#941.

The conflicts were the generated and counted surfaces (module and migration counts in the architecture/state documents, `en.po`/`id.po` with both lineages kept, the compiled catalogue, the bundled OpenAPI document and the asset budget), each resolved by keeping both lineages and regenerating. No new standing divergence from upstream.

### Commerce WhatsApp: a guarded per-tenant cutover with a drain check

Phase 3 of upstream `awcms` ADR-0133 section 6, issue #393, decided in ADR-0047 "Cutover". A tenant can now be moved between commerce's own WhatsApp outbox (`legacy`) and the upstream `whatsapp_delivery` queue (`upstream`) by an operator, and only when it is safe: a tenant is in exactly one mode at a time.

- One function, `flipWhatsappMode`, is the only writer of `whatsapp_mode`. Under the exclusive per-tenant mode lock it refuses (`409`) while the queue being left holds a non-terminal row (legacy: `queued`, `sending`; upstream, for the reverse flip: also `retry_wait`), while the queue being entered cannot send (its enable flag is off, the `whatsapp_delivery` module is off for the tenant, no recipient-hash key ring, no provider), and, into `upstream`, until the ADR-0047 known gaps are acknowledged. An enqueue racing the flip either lands before the count (the flip refuses) or waits and reads the new mode, so no legacy row can appear after the drain check.
- `bun run commerce:whatsapp:cutover --tenant <id> (--status | --to upstream|legacy --reason "<why>" [--dry-run] [--ack-warnings] [--wait <seconds>])` prints a JSON evidence record (queue counts per status, oldest age, blockers, warnings, audit event id) for the runbook; exit 0 / 1 refused / 2 usage. Applying is the default, `--dry-run` writes nothing.
- `GET` / `POST /api/v1/commerce/whatsapp/mode` are the same decision over HTTP: `commerce.whatsapp_mode.read` / `.manage` (high-risk, `sql/1028`), a real flip needs a recent step-up and an `Idempotency-Key`, a refusal is `409` with the evidence in `error.details`. Existing tenants run `bun run identity-access:permissions:backfill`.
- Audited: a flip writes `whatsapp_mode.flip`, a refused attempt writes only `whatsapp_mode.flip_refused`, a dry run writes nothing.
- No tenant changes mode on deploy; every tenant stays `legacy` until an operator flips it. Runbook: `docs/deployment.md`. No admin screen (recorded in the admin-screen coverage ledger).
- Corrects a comment from #392: the legacy table has no `retry_wait` (a retrying row is `queued` again); `retry_wait` belongs to the upstream queue.

### Raise the root-owned Bun pin to 1.4.3

Bun 1.4.3 is the latest stable release. The root-owned pin moves together, as AGENTS.md's "Configuration and toolchain" requires:

- `package.json`'s `packageManager` is `bun@1.4.3` and `engines.bun` is `>=1.4.3` (still a floor).
- `apps/storefront/Dockerfile`'s `ARG BUN_VERSION` goes from a stale `1.4.0` to `1.4.3`, so the storefront image's `oven/bun` base matches the runtime that gates the code.
- `@types/bun` in `apps/storefront` is `^1.4.3`; `bun.lock` was regenerated, not hand-edited.
- Test fixtures and doc examples that used the old version string follow.

`apps/cms` is untouched: its own `packageManager` and `Dockerfile.production` base tag are upstream's, bumped in `ahliweb/awcms` and arriving by subtree sync.

### Commerce statements whose errors are caught now run in savepoints

A failing statement aborts its PostgreSQL transaction; where a commerce handler caught the error (a duplicate register, barcode, expense-category, category, product, voucher, popup, flash-sale or attribute code answered as `409`/`400`, a customer or order-code collision retried, a bundle trigger refusal) and then let the transaction commit, the `COMMIT` was answered with `ROLLBACK`. Bun 1.4.2 hid that and silently dropped earlier writes of the same transaction; Bun 1.4.3 throws `ERR_POSTGRES_COMMIT_ROLLED_BACK`. Every such statement now runs in `tx.savepoint(...)` (the convention of upstream's `db:transaction-swallow:check` gate, doc 16 "Catching a failed statement inside a transaction"), so only the savepoint rolls back; the functions that open one take `tx: Bun.TransactionSQL`. HTTP codes, rows and audit are unchanged on Bun 1.4.2. New regression test `commerce-caught-error-savepoints.integration.test.ts`; the rule is documented in the commerce README.

### apps/cms synced from ahliweb/awcms main at 1b688c8 (AWCMS v10.8.0)

Brings Booking to its finished upstream shape and the security sweeps that came with it, taking the embed to 34 registered modules. Closes #377.

- `booking`: the allocator and holds (ahliweb/awcms#939), stays and blocks (#940), the reservation APIs and `BookingPort` (#941), nine `awcms.booking.reservation.*` domain events, reporting projections (#944), reminder intents (#943), admin screens (#942) and the staff-availability consult (#949). The commerce adapter on top of `BookingPort` is not built here yet (#378 onwards); no commerce route, screen or permission changed.
- `hr_workforce` reporting and geolocation, a `telegram_delivery` module with its delivery port, `hr_payroll` catalog-boundary hardening.
- Upstream sweeps that changed `commerce` internally: idempotency records are actor-scoped (ADR-0145), so every commerce idempotency call names its actor; new migration `sql/1032_awcms_commerce_trigger_function_search_path.sql` pins `search_path` on 42 commerce trigger functions; `sql/1033_awcms_commerce_campaign_worker_email_category.sql` re-allows the campaign e-mail category that the new worker-insert guard on `awcms_email_messages` refused and narrows the worker's e-mail INSERT back to columns; `sql/1034_awcms_commerce_lifecycle_surrogate_id.sql` gives thirteen projection and settings tables the `id` the data-lifecycle purge deletes by (their retention had never run); the commerce CSV exports use the shared formula-neutralising writer (the orders export had no neutralisation); `awcms_commerce_refund_compensations` is registered as not payroll data.
- Client asset budget raised to 458,800 B (measured 458,746 B on the merged build). `apps/storefront`'s `@playwright/test` moves to `^1.64.0` so the lockfile holds one `playwright-core`. The `http-cache-semantics` audit exception is removed (fixed in 4.3.0).

New standing divergences from upstream are listed in `AGENTS.md`: the payroll name exception, the CSV `numericText` option and test registry entries, and the emptied audit-exception list.

### Booking-commerce adapter: tables, offering links, deposit policy and the service-account setting (issue #378, ADR-0045)

The data and configuration layer of the adapter that sells a Booking reservation as an ordinary commerce order. A tenant that never turns on the new `booking` feature (**default OFF**) sees **no change**: no adapter route answers (`409 FEATURE_DISABLED`), `allow_dp` stays editable by hand, and no existing table, route or screen behaves differently.

- **Six tables** (`sql/1035`-`1038`, all FORCE RLS with composite tenant foreign keys, an `id` primary key, no `DELETE` for the application role): the offering link, the reservation link (identifiers, a lifecycle flag and an attention flag only), the per-product deposit policy, the versioned cancellation policy and its windows, and the append-only refund decision (a final refund can never exceed what was paid; an override needs its reason, approver and step-up time together). **The customer of a reservation is derived through the linked order and stored on no adapter table**; two customers of one tenant cannot read each other's links. Frozen-column triggers pin identity columns, the one-way statuses, the immutable active cancellation policy and the single settable `return_id`.
- **Routes** behind the `booking` feature, with five new permission keys (`commerce.booking_offering_links.{read,create,update}`, `commerce.booking_deposit_policies.{read,update}`; `sql/1039`) and audit events: `GET`/`POST /api/v1/commerce/booking/offering-links`, `GET`/`PATCH .../{id}` (link, list, get, unlink) and `GET`/`PUT /api/v1/commerce/products/{id}/deposit-policy`. Linking refuses an offering that confirms without payment (`OFFERING_NOT_LINKABLE`), a non-service product, a mismatched `quantityBasis` and a second active link on either side. The deposit-policy write keeps `allow_dp` in step; while `booking` is on, a product write that changes `allow_dp` by hand is `409 ALLOW_DP_MANAGED_BY_POLICY`. New OpenAPI paths and schemas, handlers in the same change.
- **Service-account tenant user** (`sql/1040`, `awcms_commerce_store_settings.booking_service_tenant_user_id`, set through `bookingServiceTenantUserId` on `PUT /api/v1/commerce/store-settings`): the user the adapter acts as for system, guest and consumer calls into the `BookingPort`. Linking is refused until an active one is named. `PUT store-settings` now also accepts `affiliateCommissionRate` without rejecting it as an unknown field of the settings blob.
- `sql/1040` also grants `awcms_worker` `SELECT, DELETE` on the six tables for the retention engine and pins `search_path` on the gateway-session guard of `sql/1025`. Lifecycle and subject-data descriptors for every table; a trigger-function `search_path` pin on every new function.

Not here: hold-to-order, the cart/quote deposit rule, consumers, the cancellation quote and refunds, reschedule, no-show, check-in with a balance and every screen. Booking is read for three facts of an offering through one `SELECT` (the `BookingPort` has no offering read; needs upstream port U1) and is never written. Docs: `docs/skema-basis-data.md`, `docs/kamus-data.md`, `docs/api.md`, `docs/status.md`, the commerce README, the data-model page (section 9 lists the deviations) and the ADR-0045 implementation notes (including the D17 wording amendment).

### Booking-commerce adapter: hold-to-order, deposit-threshold confirm and the booking consumers (issue #380, ADR-0045)

A shopper or a staff member can hold a Booking slot or stay and get the commerce order from it in one idempotent call, and the two stay in step. A tenant that never turns on the `booking` feature (**default OFF**) sees **no change**: the new routes answer `409 FEATURE_DISABLED` (staff) or the neutral `404` (storefront), and no ordinary cart, order, quote or return behaves differently - a tenant with no deposit-policy row keeps today's store-wide down-payment rule byte for byte.

- **Routes** (`sql/1041` registers `commerce.booking_reservation_links.{read,create}`): `POST /api/v1/commerce/storefront/booking/reservations` (anonymous guest or `customerBearer`) and `POST /api/v1/commerce/booking/reservations` (staff) write the hold, the order and the reservation link in ONE transaction; `GET /api/v1/commerce/booking/reservations/{id}` (staff), `GET /api/v1/commerce/storefront/booking/reservations/{orderCode}` (the shopper's own, by bearer or phone) and `GET /api/v1/commerce/booking/reconciliation` (threat control C-09: paid-without-confirm, confirmed-without-deposit). The price is the linked product's, never the client's (a body naming a price, amount, deposit or customer is `400`); the order expires with the hold; the `Idempotency-Key` is namespaced by who asks and replays the same order; refusals are returned values that write nothing; the product's stock counter is not moved. Booking sees the acting staff member, or the tenant's service-account user for a shopper.
- **Deposit rule** (decision G10): the cart quote derives `dp_amount` from the product's deposit policy (percent of the taxed line, or a fixed amount per night), policy row first.
- **Five consumers**: the order is confirmed when it reaches its release threshold; a Booking `expired` or `cancelled` event closes the UNPAID order; an unpaid booking order cancelled through the generic path frees its hold; a payment landing on a dead reservation is flagged. An order that holds money is **never auto-cancelled**: an attention flag and the new event `awcms.commerce.booking_reservation_link.attention_raised` ask an operator instead (control C-08).
- **Guards**: a product with an active offering link cannot be sold through the ordinary cart, storefront order, quotation or POS path; a booking order that holds money is refused by the generic admin cancel, customer cancel and returns with `409 BOOKING_ORDER_USE_ADAPTER`.
- **Operators:** the consumers call `BookingPort`, which `awcms_worker` cannot, so `domain-events:dispatch` must run with the application role (no least-privilege `WORKER_DATABASE_URL`) until upstream offers a worker-callable confirm and cancel.

Not here: storefront availability and offering reads (upstream port addition U1), the POS variant, cancellation and refunds, reschedule, no-show, check-in and every screen. Docs: `docs/api.md`, `docs/status.md`, the contracts page, the ADR-0045 implementation notes and the commerce README.

### Booking orders earn loyalty points at full settlement: integration proofs (issue #384, ADR-0045)

No behaviour change. A real-PostgreSQL integration suite proves that an order created from a Booking hold with a deposit policy earns nothing at the deposit, earns once on the whole total at full settlement (key `earn:order:<id>`, ledger shape unchanged), earns once however often `order.paid` or `order.settled` is replayed, is reversed by a compensating `reversal:refund:<id>` row on refund, and can never carry points together with a deposit (Q8, C-33). The booking `cancellation` return kind and its loyalty coverage stay with issue #381.

### Booking-commerce adapter: admin screens for offering links and deposit policies (issue #385, ADR-0045)

The adapter gets its first admin screens, all behind the tenant's `booking` feature (**default OFF**; a tenant that never turns it on sees no new sidebar entry and no change). The UX spec (states, Indonesian and English copy, WCAG 2.1 AA, 360px) is `docs/booking-ux-flows.md` section 11, written first as DoR residual R2 asked.

- **`/admin/commerce-booking-links`**: list, create and unlink the links between Booking offerings and service products (`commerce.booking_offering_links.{read,create,update}`); each server refusal has its own message, the unlink goes through the shared confirm dialog, and a link created for a product with no cancellation policy shows a non-blocking notice.
- **`/admin/commerce-booking-deposits`**: a service product's deposit as full payment, a percent or a fixed amount per unit (`commerce.booking_deposit_policies.{read,update}`). The screen sends the policy, never an amount.
- **Commerce settings**: a "Booking service account (user ID)" field, shown only while `booking` is on.
- **Sidebar**: two entries with `requiredFeature`; `NOT_YET_SCREENED` loses the five matching permissions; the client asset budget is raised with its measurement in the constant's docblock.

Not here, specified in section 11 and waiting for their APIs in #381: the cancellation-policy versions screen and the refund-override dialog (which cannot submit above the amount paid; the server enforces the same bound).

### Load and concurrency benchmarks for hold-to-order, deposit races, loyalty redemptions and segment preview (issue #395)

`bun run bench:commerce-load` (in `apps/cms`) is a new, opt-in benchmark target, deliberately outside `bun run check` and the normal integration run. Against a throwaway migrated PostgreSQL under the production roles it measures and asserts four things: N concurrent holds converting to orders on one unit pool (exactly `capacity` orders, no double allocation, a same-key replay storm creates one order); the C-08 expiry-versus-payment race at volume with the booking reaper, payment settlement and the domain-event dispatcher all running at once (every order ends in one of three consistent terminal states, none auto-cancelled while it holds money); concurrent loyalty redemptions on one account (no double spend, the balance never negative, the ledger sums to the balance); and the segment preview on a 100,000-customer tenant (PRD M7: p95 at most 3 s).

The measured numbers, the machine they were taken on and the invariant results are recorded in `docs/benchmarks-commerce-load.md`, with an Indonesian mirror; `docs/pengujian.md` and the docs index say how to run it. No production code changes. It reuses `percentile` from upstream's `apps/cms/tests/bench/booking-bench.ts`, which stays unmodified.

### apps/cms synced from ahliweb/awcms main at c6a04a9 (AWCMS v10.9.0)

Brings the transaction-swallow gate and its savepoint convention (`bun run db:transaction-swallow:check`, ahliweb/awcms#1099), Bun 1.4.3 as `apps/cms`'s own `packageManager`, encryption of the push subscription `auth_secret` at rest (`sql/313`-`314`, `push:auth-secret:backfill`) and the `hr_workforce` self-service screens, taking the embed to the same 34 registered modules. Closes #424; resolves item 3 of #420.

- The gate refuses a `catch` that swallows a failed statement of an open transaction unless that statement runs in `tx.savepoint(...)`. `commerce` now complies: the savepoint helper of #417 is folded into upstream's own form, so `application/savepoint.ts` is gone and the statements whose errors are caught call `tx.savepoint(async (sp) => ...)` directly. The functions that open one now take `tx: Bun.TransactionSQL` (a helper called from inside a savepoint receives `sp as Bun.TransactionSQL`), and 64 route catches that only map an application error carry a reviewed `// tx-swallow-ok:` marker. No behaviour change on Bun 1.4.2 or 1.4.3.
- The repository's root Bun pin stays at 1.4.2 (that bump is #416); `apps/cms/package.json`'s `packageManager` follows upstream and does not govern this workspace.
- Client asset budget unchanged in kind: see `AGENTS.md` for the measured figure.

No new standing divergence from upstream; the list in `AGENTS.md` is unchanged.

### Booking-commerce adapter: cancellation policy, refund quote and confirm, refund override (issue #381, ADR-0045)

Behind the tenant's `booking` feature (**default OFF**; a tenant that never turns it on sees no change). A booking order can now be cancelled with a refund the server computes from the tenant's cancellation policy, and a manager or finance user can set a different figure with a step-up and a recorded reason.

- **Policy versions** (`commerce.booking_cancellation_policies.{read,create,approve}`): a tenant default and a per-product policy, each a list of "at least N hours before arrival refunds P%" windows. A version is a draft until approved, then immutable; an edit is a new draft, and a booking keeps the version in force when it was made. `/admin/commerce-booking-policies` is the screen.
- **Quote and cancel**: `GET .../reservations/{id}/cancellation-quote` and `POST .../reservations/{id}/cancel` (staff), and the two storefront equivalents for the guest. The refund is computed on the server from the original start, the original policy version and the amount actually paid; a guest never sends an amount (a strict schema refuses `final_refund`, `amount` and any extra key). The decision is idempotent (`Idempotency-Key`, namespaced by the actor) and written in ONE transaction with the Booking cancel, the refund legs and the link release.
- **Refund legs** are planned `pending` as a return of the new kind `cancellation` through the existing allocation ledger, so their sum can never exceed what was paid; they are settled on the existing returns and refunds screens with their own permissions. A paid order is not edited or cancelled; an unpaid one is.
- **Override** (`commerce.booking_refund_overrides.approve`, distinct from approving an offline refund): an inline parameter of the staff cancel, behind a fresh step-up and a reason of 10 to 500 characters, capped at the amount paid (`409 REFUND_EXCEEDS_PAID`), with one critical audit event. The order detail gets a booking panel with the cancel button and the override dialog, and a native step-up dialog (never `window.prompt`).
- **Schema** (`sql/1043`, `sql/1044`): the returns kind, reason and disposition widened for `cancellation`; the decision gets `client_key` and `request_hash`; the policy gets author and approver; seven permission keys. New event `awcms.commerce.booking_refund.decided`. `NOT_YET_SCREENED` loses `commerce.booking_reservation_links.read`; the client asset budget is raised with its measurement in the constant's docblock.

Not here: the check-in with an unpaid balance variant (#383), no-show handling and automatic settlement of the legs.

### Booking pages for the `toko` storefront (`/booking`, `/booking/pesan`, `/akun/reservasi`)

A shopper can now search a stay, see the server's nights, price, deposit and balance, hold the room with a countdown, hand off to payment through the existing gateway session, and see their own reservations. Closes #386 (epic #280, Wave C).

- **Pages, `toko` profile only.** `/booking` (service, two date inputs, guest count, a quote panel; "Penuh" when no resource is free), `/booking/pesan` (the hold, a countdown from the server's clock, the expired and confirmed states, the payment handoff: gateway deposit, balance or full session, or `/pesanan` for a manual tender) and `/akun/reservasi` (own reservations behind the bearer session; a `401` clears it). Static (`output: "static"`, no `prerender = false`); `berita` and `landing` build none of the pages and link to none; the derived CSP is unchanged.
- **Four CMS reads, no migration.** `GET commerce/storefront/booking/offerings`, `.../availability` (the anonymous `BookingPort.availability` of contract 1.1.0: validated and bounded, rate limited, `no-store`, an allow-listed body with no PII and no resource name, one `404` for any offering that is not sold), `.../quote` (nights, total and deposit from the same quote the hold re-checks) and `GET .../reservations` (the bearer's own list, keyset). All sit behind the tenant's `booking` feature (off = the neutral `404`). Every reservation body gains `serverNow`, so the countdown never trusts the device clock. This resolves the "availability needs U1, deferred" note of #380.
- **Known limitation.** The offering link carries no resource, so `offerings` lists the ids of the tenant's active resources of the right booking mode and the page probes them in turn; a tenant selling several room types from separate resources of one mode would see every type under every offering. The fix (a nullable `resource_id` on the link, migration `1050`) is recorded in ADR-0045 and not built here.
- **Not here.** Cancellation and refund (#381), reschedule, no-show, check-in, a calendar grid, a hold extension (the CMS has no endpoint), and a header link (`PROFILE_NAV` stays as it was; a deployment that sells stays adds one line).
- **Rollback.** No schema change: revert the commit. A tenant that never enables the `booking` feature sees no difference (the three routes answer "Pemesanan tidak tersedia", and the reads are the neutral `404`).

### A cancelled or refunded counter sale voids its commission (issue #391 second half, ADR-0046 D9)

The reversal half of the `commerce` employee-commission adapter, on top of upstream's `CommissionAccrualPort.void` (contract 1.1.0, ahliweb/awcms#1109). Nothing changes for a tenant that never enabled the adapter.

- Two descriptor-declared domain-event consumers, default `runtime_effect_once`: `commerce.order_cancelled_commission_reverser` (`awcms.commerce.order.cancelled`, every line of the order) and `commerce.refund_settled_commission_reverser` (`awcms.commerce.refund.settled`, each line of the completed return that is now fully returned). They void by the same source identity `(sourceType, order id, order-line id)` the accrue used, read the database and never the payload, and try every employment the login was ever linked to (a link retired between the sale and its refund does not strand the accrual). Replays are one void, one transition, one `awcms.hr.commission.voided` event.
- **A partly returned line keeps its accrual** until the last unit is returned: the port voids a whole accrual and a voided accrual is never resurrected, so the conservative option is chosen and the case is flagged, not silent.
- **`period_closed`** (the accrual is already `payable` or `paid`) is never retried and never thrown: one `commerce.commission.reversal_needs_attention` warning audit row (counts only, no amount, source reference, accrual or employment id) is the work item for a person. A new void writes `commerce.commission.reversed`.
- The voider stamped on the ledger is the tenant user who last saved the commission settings (a consumer has no acting user; none means `actor_required` and the reversal waits for a person). A reversal needs `hr_commission` on and the adapter configured once, not `enabled`.
- Migration `1051` gives `awcms_worker` `UPDATE (status, voided_at, voided_by, void_reason_code)` on the ledger's accruals and nothing else: it still cannot approve, pay, rewrite an amount or delete. Commerce still reads no commission table, and the AGENTS.md divergence list does not grow. (Revoked again by migration `1053`: the adapter ships dormant, ADR-0046 D10.)
- Not here: a clawback of a closed-period accrual, a pro-rata reversal of a partly returned line, the admin screens.

### apps/cms synced from ahliweb/awcms main at 3c7fc29

Brings the installable iOS Home Screen admin (ahliweb/awcms#1105), the declarative Web Push payload with a dual-reader service worker (`PUSH_PAYLOAD_FORMAT`, #1106), the push operator test matrix and runbook (#1107), the push and Telegram key re-rotation jobs (#1098/#1104), `BookingPort` 1.1.0 (`checkIn`, `checkOut`, `markNoShow`, `get`, `getOffering`, `listOfferings`, `availability`) and `CommissionAccrualPort.void` (capability `commission_accrual` 1.1.0). The embed keeps its 34 registered modules and gains one migration, `sql/315`. Closes #427; resolves items 1 and 2 of #420 and unblocks #381-#383, #386 and the second half of #391.

- Push stays one foundation: the same `push_delivery` module, VAPID keys and queue. The admin manifest and `/push-sw.js` are served on the CMS origin only; `apps/storefront` registers no service worker, now pinned by `tests/storefront-tanpa-service-worker.test.mjs`. Configuration, origin separation and the Chrome and Safari closed-app test cases are in `docs/deployment.md`.
- `commerce` needed no code change: it does not call `BookingPort` (so the new `CHECK_IN_TOO_EARLY` and `NO_SHOW_TOO_EARLY` refusals reach no exhaustive switch here), it already complies with the transaction-swallow gate, and gitleaks found no new fixture to allowlist.
- Client asset budget raised to 466,300 B (measured 466,168 B; upstream +6,644 B for the four icon PNGs); see `AGENTS.md`.
- Rollback: roll forward. `sql/315` only adds a nullable column, so no database step is needed to roll the image back; set `PUSH_PAYLOAD_FORMAT=legacy` or `PUSH_ENABLED=false` first if a push defect appears.

No new standing divergence from upstream; the list in `AGENTS.md` is unchanged.

### ADR-0048 proposes the customer Web Push identity, subscription model and cross-origin contract (issue #429)

Docs only. Nothing is built: no migration, table, route, consumer, job, service worker or UI changes. Implementation stays blocked until the owner accepts the ADR.

- [ADR-0048](docs/adr/0048-customer-web-push-identity-subscription-and-cross-origin-contract.md) (Proposed, with its Indonesian mirror) is the Definition of Ready for #430, #431 and #432. It compares the three options of #429 and recommends commerce-owned customer devices, consent and a thin outbox that imports the upstream provider, crypto and retry code and writes none of upstream's tables.
- It fixes the principal (derived from the `cs_` bearer only), the device binding (account, enrolling session, validated storefront origin), shared-browser transfer and logout semantics, storefront-origin click targets, CORS/CSP/CSRF/rate-limit posture, the ERD and data dictionary for four additive commerce tables, the RLS and authorization matrix, the `GET/POST/DELETE` contract, a threat table, a test matrix with four proof obligations, rollout and recovery, and a regulatory mapping.
- Six commerce events were verified in code as notification sources; the customer-inbox reply has no event today and is a conditional seventh.
- Twelve open questions and five proposed upstream issues are listed for the owner; none was filed.
- The ADR index and `docs/status.md` (and their mirrors) point to it.

### Storefront manifest hardening and iOS Home Screen install help (#428)

The existing `/manifest.webmanifest` is extended, not replaced, for every build profile (`toko`, `berita`, `landing`); ADR-0049 records the decisions.

- The manifest gains a stable `id` (`/`), `lang`, a per-profile `categories` hint and a `short_name` of at most 12 characters; `name` still comes from the site identity, so nothing BjekMart-specific enters the template.
- PNG icons at 192 and 512 (plus a maskable 512) and an `apple-touch-icon` are generated at build time from the site's first letter and theme colour, so `template:init` needs no new rewrite target.
- Every page gets the iOS web-app meta tags and `theme-color` (static markup, no script).
- New opt-in help page `/pasang-aplikasi` for adding the site to an iPhone Home Screen, behind the build flag `PUBLIC_INSTALL_HELP` (off by default; absent from the build when off, with no JavaScript, CSP or SEO impact). It never requests a notification permission and states that a browser tab cannot receive closed-app notifications.
- No service worker and no push subscription are added; the CMS keeps its own admin PWA on its own origin.

### Booking-commerce adapter: reschedule with the price difference carried by the order and refund paths, and staff no-show (issue #382, ADR-0045)

Behind the tenant's `booking` feature (**default OFF**; a tenant that never turns it on sees no change). Staff can now move a confirmed booking to new dates, and mark a guest who did not arrive, without the order ever being edited.

- **Reschedule** (`commerce.booking_reservation_links.update`): `POST .../reservations/{id}/reschedule` and a non-binding `GET .../reschedule-quote` (staff only; a customer asks, staff move it). The order keeps TWO references that move together in one guarded transaction - the old reservation link is superseded, a new one points at the same order and line, Booking carries its own reference - and a Booking refusal (the new dates are taken) or an unsellable supplement rolls everything back to the untouched original. The request never carries a price (`amount`, `price`, `refund`, `orderId` and the like are `400`); the server prices the difference in integer cents: the same length changes nothing, more nights become a supplementary order paid through the ordinary payment paths (no new payment flow), fewer nights become pending refund legs of a return of kind `cancellation`, limited by the policy version of the ORIGINAL booking from the ORIGINAL arrival, so a chain of reschedules can neither extend the window nor change the version. The paid order, its lines and its payment allocations are never edited. It is idempotent (`Idempotency-Key`, namespaced by the actor), and a concurrent reschedule and cancel of one booking queue on the order lock.
- **No-show**: `POST .../reservations/{id}/no-show` (the two keys a cancel needs; a cashier cannot). Booking measures the arrival plus the grace (`409 NO_SHOW_TOO_EARLY`). What is kept is the `no_show_retention` rule of the policy version in force when the booking was made; NO refund leg is ever created (the decision's refunds are zero by a CHECK and a trigger refuses to give it a return). One audit event records the amount paid, the amount retained and the policy version.
- **Order detail**: the booking panel gains a reschedule dialog (the earliest date comes from the server's clock; "Check the price" shows only the server's answer), the reschedule history with its extra orders, and a no-show control with a confirm dialog that says nothing is refunded.
- **Schema** (`sql/1045`): the append-only `awcms_commerce_booking_reschedules` record, `retained_amount` on the refund decision, the permission key, the worker grant. New event `awcms.commerce.booking_reservation.rescheduled`; consumers `commerce.booking_rescheduled_link_reconciler` (repairs a reschedule made in Booking's own screen to two references) and `commerce.booking_no_show_decision_recorder`; three new reconciliation findings. The client asset budget is raised to 487,000 B with its measurement in the constant's docblock.

Not here: a customer reschedule request, the POS check-in (#383), and automatic refund of a paid supplementary order when the booking is cancelled.

### Booking-commerce adapter: lookup, check-in, check-out and balance collection at the till (issue #383, ADR-0045)

Behind the tenant's `booking` and `pos` features (a tenant that never turns booking on sees no change); the three writes also need the `register` feature, because each is bound to the caller's own open register session. Server and POS API only: the front-desk screens are issue #388. The one browser change is a checkbox on the commerce settings screen.

- **Lookup** (`POST /api/v1/commerce/pos/booking/lookup`, `commerce.booking_reservation_links.read`): the exact reservation code AND the customer's phone or e-mail, nothing else - no search by name, date or part of a code, no list of arrivals. An unknown code, a wrong customer and another tenant's code are one neutral `404`, byte for byte; wrong guesses draw down a small per-actor budget and the lookup has a per-actor rate (`429` with `Retry-After`); every lookup is audited with a digest of the identifier, never the identifier; the contact in the answer is masked; every till response is `Cache-Control: no-store`.
- **Three separate permissions** - `commerce.booking_check_ins.create`, `commerce.booking_check_outs.create` and `commerce.booking_balance_payments.create` - for `POST .../reservations/{id}/check-in`, `.../check-out` and `.../balance-payments`. None is the generic POS or payment permission, and each needs an open register session the caller holds (`409 REGISTER_SESSION_REQUIRED`, `REGISTER_SESSION_CLOSING`, `NOT_SESSION_CASHIER`) and an `Idempotency-Key`.
- **The balance is the ledger's, and the money path is the existing one.** The balance is read from the order's payment ledger and the service line is the order line the product priced; a body naming a balance, price, order or customer is a `400`. The tenders (cash with change, QRIS, bank transfer, gift card, store credit, split tenders, a part payment) go through the POS tender planner and the ordinary payment-ledger primitive - no new money mechanism. The legs are stamped with the till's session, so the shift's cash-up, its close variance, the per-register tender report and the cash-up report include the booking balance; a cashier who pockets it shows as a variance.
- **Check-in and check-out are Booking's transitions** (`BookingPort.checkIn` / `checkOut`, idempotent, `409 CHECK_IN_TOO_EARLY`); the POS stores no reservation or balance state.
- **Check-in with an unpaid balance is a tenant setting with both variants built** (`checkinRequiresSettlement`, `GET`/`PUT /api/v1/commerce/store-settings`, a checkbox on the commerce settings screen). **The default is BLOCK** (`409 BALANCE_NOT_SETTLED`, nothing written), which supersedes the ADR-0045 D19 recommendation of allow; **the owner must confirm this default before the issue merges (residual R3).** Turning it off lets the guest in with the balance visible and collectable, and the audit row records that it was waived.
- **Schema** (`sql/1046`): the three permission keys, the `checkin_requires_settlement` column (default true) and a re-issued payment-ledger guard that lets a `pos` payment on a booking order name the till's open session - and only when the leg is recorded by that session's own current cashier (a tenant user), so the cashier binding is enforced by the database too. No table. The client asset budget is 487,500 B (measured 487,465 B).
- **Hardening from the security review of this change.** Turning the check-in policy off now needs a fresh step-up (`403 STEP_UP_REQUIRED`, nothing written; the settings screen asks for the authenticator code) and every change of the policy is audited (`commerce.booking_pos.check_in_policy_changed`, `warning` when turned off). Two cashiers who send the same `Idempotency-Key` no longer share a balance leg. A throttled lookup is audited once per window instead of once per request. A till write refused because the actor is not the register session's cashier is audited at `warning` (`commerce.booking_pos.not_session_cashier`). Known limit, documented: the lookup miss budget is per process (or a Redis fixed window), fails open if Redis is unreachable and is N times the budget on N replicas without Redis; a database-backed counter is a follow-up.

Not here: the cashier / front-desk screens (#388), a list of the day's arrivals, a walk-in service sale with no reservation, points redemption and a refundable deposit at the till, and the unmasked contact.

### Booking-commerce adapter: booking-sourced revenue waterfall, hold pipeline, no-show figures and the booking anchor of retention (issue #389, ADR-0045)

Behind the tenant's `booking` feature (**default OFF**; a tenant that never turns it on sees no change, and the retention booking anchor only matters to a tenant that sells bookings). Commerce half of epic #280 items 10 and 18; Booking's own occupancy and utilisation stay upstream (`ahliweb/awcms#944`). On the `reporting` engine, no second analytics store, migration `sql/1047` only.

- **Revenue waterfall** (`commerce.booking_revenue`): revenue follows the commerce order and the payment ledger only. Per booking-sourced paid order (an order with a reservation link, or the supplementary order of a stay that grew) one row is RECOMPUTED from the order, the ledger and the adapter's refund decisions, so a day is the sum of its rows: gross recognised once on the Asia/Jakarta day of the first paid transition (a deposit order's whole gross on the deposit day), discounts, Refunds as the money paid back plus the unpaid balance of a cancelled or no-show order ("uncollected balance, no money moved") on the ORIGINAL day, net, the shipping / insurance / tax companions, and the balance still outstanding beside the waterfall. A late refund or a no-show restates the original day; a day older than 35 days that a late event changed is flagged `restated`. A rebuild equals the live table byte for byte.
- **No-show figures** joined through the order (count, retained amount, rate against the stays of the day) and the **hold pipeline** (held nights and slots, their value, the oldest hold, the next expiry) as a live read-only query, not a projection.
- **Retention booking anchor**: a paid order carrying a reservation link is ONE booking event; a reschedule's replacement and the supplementary order of a stay that grew are the same stay (not a repeat), a cancelled stay is no event, a no-show still is one. The cohort report gains `bookingAnchored` and the retention panel a "Began with a booking" column. The descriptor is version 2: a tenant that already sold bookings runs one rebuild of `commerce.customer_retention`.
- **Reading**: `GET /api/v1/reports/commerce/booking-revenue` (`?from&to`) and `GET .../booking-pipeline` on `reporting.dashboard.read` (no new permission), `200 enabled: false` while `booking` is off, and a panel on `/admin/commerce-reports`. The per-day aggregates are also written by the generic projection export. The three rows of the metrics deposit example and the villa week (net 5,150,000) are asserted to the cent against the real adapter flows.
- **Schema** (`sql/1047`): `awcms_commerce_report_booking_orders`, `awcms_commerce_report_booking_restated`, the `awcms_commerce_report_src_booking_legs` view, two columns on the retention row, the worker grants.

Not here: a CSV route for the waterfall, the by-refund-day cash view, ADR and RevPAN as stored figures (they take Booking's nights), channel and segment slices, and the owner's answer on whether a pending refund leg counts before it settles.

### Booking adapter: post-restore reconciliation for the restore drill (issue #396, ADR-0045)

An operator can now prove, after restoring a backup, that the booking-commerce adapter came back intact. `bun run commerce:booking:reconcile` is a **read-only** CLI (no migration, route, permission or event; a tenant that never enabled `booking` sees nothing) to run against a restored database as the owner role or `awcms_app`. It exits 0 only on zero drift.

- **What it checks:** the adapter tables kept FORCE row-level security, their tenant-isolation policy, guard trigger and unique indexes (upstream's drill only asserts that some table has FORCE RLS); the zero-or-two-references reconciliation between reservation links and orders (threat control C-38: every active link's reservation names the order back, no link on a rescheduled reservation, no live reservation naming an order without a link, no order named twice); the existing C-09 settlement-versus-reservation comparison (a finding already in the operator queue, with an open attention flag, is reported and not failed); and booking refund decisions versus refund legs (order and return ownership, legs never above the decision, a completed return settled at least the decision).
- **Operators:** upstream's `restore-drill.sh` drops its scratch database before anything can query it and is not edited here, so the adapter half runs between `restore-postgres.sh --keep` and the drop; `--evidence-log <path>` appends one counts-only JSON line to the same `restore-drill-evidence.jsonl`, and `--require-links` fails a database with no reservation link (a drill that checked nothing). The commands are in `docs/deployment.md` ("Booking adapter restore drill"). Not for `awcms_worker`, which Booking gives no read of reservations.
- **Developers:** `BOOKING_RESTORE_EXTENSION_CHECKS` is the empty extension point the cancellation issue (#381) registers its own post-restore checks in. No refund decision exists until then, so that check is in place and returns nothing on today's data.

Docs: `docs/deployment.md` (+ Indonesian mirror), ADR-0045 implementation notes, `docs/status.md`, the commerce README.

### Booking links screen: the resource(s) an offering sells (issue #437)

`/admin/commerce-booking-links` takes an optional "Resource IDs" field (the room type this offering sells: up to ten resource IDs from Booking, Resources, separated by commas; empty keeps the old behaviour of offering every active resource of the same kind) and shows the bound resources in a new "Resources" column ("All active resources" for a link that names none). The server proves every ID; its refusals (`RESOURCE_NOT_FOUND`, `RESOURCE_MODE_MISMATCH`, `RESOURCE_NOT_ACTIVE`, `VALIDATION_ERROR`) each have their own copy in English and Indonesian. The app client-asset budget is raised from 480,800 B to 480,900 B (measured 480,827 B). Spec: `docs/booking-ux-flows.md` section 11.1.

### Booking: an offering link can name the room(s) it sells (issue #437)

A tenant that sells several room types from separate resources of one booking mode no longer shows every type under every offering. An offering link can now name the Booking resource(s) it sells, and the `toko` storefront's `/booking` offers a bound offering only with its own resource(s). **A tenant that changes nothing sees no change:** a link with no resource named, which is every link made before this change, keeps offering the tenant's active resources of the matching booking mode, exactly as before.

- **Migration `1050`**: the child table `awcms_commerce_booking_offering_link_resources` (composite tenant foreign keys to the link and to the Booking resource, FORCE RLS, no `UPDATE` or `DELETE` for the application role, worker `SELECT, DELETE` for the retention engine). A child table rather than a column because the offering link stays frozen by its guard trigger and one offering can sell several rooms (at most ten).
- **`POST /api/v1/commerce/booking/offering-links`** takes an optional `resourceIds`; each id must be a live resource of the tenant (`404 RESOURCE_NOT_FOUND`, the same answer for unknown, another tenant's and deleted), active (`409 RESOURCE_NOT_ACTIVE`) and in the booking mode the offering needs (`409 RESOURCE_MODE_MISMATCH`). The link body of create, get, list and unlink gains `resourceIds`. OpenAPI and the API reference are updated in the same change.
- **Storefront**: `GET commerce/storefront/booking/offerings` lists only a bound link's live resources (a bound link whose resources are all inactive is not listed, never the whole pool), `availability` for a resource the link does not name is the neutral `404`, and the hold on one (storefront or staff) is refused with `404 RESOURCE_NOT_FOUND` before anything is written.
- No new permission, event, price, deposit or cancellation behaviour. To change a binding, unlink and link again. Docs: ADR-0045 implementation notes, the data-model page (section 4.1a), `docs/skema-basis-data.md`, `docs/kamus-data.md`, `docs/api.md` and the commerce README.

### ADR-0050: Lynx for separate persona apps, Astro stays

Docs only. ADR-0050 (with its Indonesian mirror) records the approved direction from issue #445: LynxJS/ReactLynx is the preferred candidate for persona apps (customer, courier, driver, partner, warehouse) in separate repositories, while the AWCMS admin and every public profile (`toko`, `berita`, `landing`) stay Astro and the storefront stays static SSG. It is the template-specific elaboration of upstream ahliweb/awcms#1133, with the per-surface table, API boundary, PoC gate and trade-off analysis.

- AGENTS.md, status.md and template.md (and their mirrors) say the direction is approved and Lynx integration is NOT implemented.
- `tests/lynx-direction.test.mjs` guards that no workspace depends on Lynx and no document claims a shipped Lynx client.

## [0.16.3] — 2026-10-10

### AW Business Platform Wave A documents and owner decisions

The owner answered decisions O1 to O12 for epic #280 on 10 October 2026. They also chose an upstream Booking v1 scope change for nightly stays (W0, ahliweb/awcms#931). The awcms-one Wave A documents were written from these decisions:

- `docs/aw-business-platform-prd.md`: platform blueprint and PRD for the awcms-one-owned parts (A6, #336).
- `docs/aw-business-platform-metrics.md`: metric contracts for revenue, occupancy, utilization, retention and productivity (A7, #337).
- `docs/aw-business-platform-threat-model.md`: adapter threat model, privacy analysis and regulatory applicability notes. It makes no compliance claim (A8, #338).
- `docs/aw-business-platform-dor.md`: records the answers and the A9 cross-spec review (#339).
  - Verdict: the ADR-0040 D7 full gate is not passed. DoR artifacts 4, 5, 7 and 8 are tracked in #356 to #359, with #353 to #355 as further prerequisites.
  - Under the D7 carve-out, the commerce-only Wave B issues #360 to #364 are open.
  - #339 stays open as the gate tracker.
- The `awcms-one-commerce` skill now says that commerce domain-event consumers are declared in the module descriptor (ADR-0134 in `apps/cms/docs/adr/`), not in upstream's `consumer-registry.ts`.

This change is documentation only: it adds no code, module, migration or OpenAPI path (ADR-0040 D7).

### Sync apps/cms to AWCMS v10.7.0 and adopt descriptor-declared domain-event consumers

Subtree sync of `apps/cms` from upstream `66c74273` (AWCMS v10.7.0, 7 commits; issue #347). No new migration.

- Upstream ADR-0134 (ahliweb/awcms#926): consumers are declared in `ModuleDescriptor.domainEventConsumers` (module contract 4.2.0) and the runtime builds its registry from the composed module list; the new `domain-events:consumers:check` gate is in the `apps/cms` check chain.
- This repo's standing divergence in `domain-event-runtime/infrastructure/consumer-registry.ts` is **retired**: upstream's file is taken unchanged and the four `commerce` consumers (`commerce.order_paid_entitlement_grantor`, `commerce.order_paid_loyalty_earner`, `commerce.order_cancelled_loyalty_reverser`, `commerce.inventory_stock_cache_projector`) are declared in the commerce module descriptor with unchanged names. The `domain_event_runtime -> commerce` module-boundary exception is gone.
- Wave A design packs for booking, hr_payroll and delivery plus provisional cross-domain AsyncAPI events arrive as documentation.
- `AGENTS.md` / `AGENTS.id.md` "Last sync" row and divergence list, and `docs/aw-business-platform-dor.md` DoR item 9, are updated.

## [0.16.2] — 2026-10-08

### ADR-0040 accepted by the owner

Owner decision O0 on issue #335 accepted ADR-0040 (AW Business Platform capability ownership and boundaries) as written: D1, D2 and D4 stand unamended, so Booking, the `hr_payroll` family and generic delivery stay upstream-first in `ahliweb/awcms` (#915 to #918).

- ADR-0040 and its Indonesian mirror are set to Accepted with a decision record; the ADR index row follows.
- `docs/aw-business-platform-dor.md` drops the answered O0 row and marks Wave A item A1 done. O1 to O12 remain open, and A6 to A8 stay blocked on them.
- Documentation only: no code, module, migration or OpenAPI path is added (ADR-0040 D7).

### Sync `apps/cms` to upstream AWCMS v10.6.0

`apps/cms` now embeds `ahliweb/awcms` `main` at `61507bb7` (AWCMS v10.6.0), two commits past the previous sync (`a0dabcd9`).

- `idn-admin-regions` dataset rollback (ahliweb/awcms#914, #922): `now()` is the transaction start, so the active dataset could be stamped equal to or earlier than the one it superseded, and the strict `activated_at <` filter then found nothing to roll back to. Rollback now takes the latest superseded dataset by `(activated_at, id)` with no comparison. Covered by a new integration test.
- Version bump to 10.6.0 with upstream's `CHANGELOG.md` and `PROJECT_STATE` updates. No new migrations, no dependency changes.
- No standing local divergence was resolved or added. The only conflict was in `apps/cms/docs/PROJECT_STATE.md` and its Indonesian mirror (upstream's version and release-note rows against this embed's module and migration counts); both lineages were kept and the mirror restamped.

## [0.16.1] — 2026-10-08

### AW Business Platform: capability ownership ADR and DoR tracker (epic #280, Wave A)

Documentation only; no code, migration or module is added. ADR-0040 (Proposed) re-validates the epic's reuse/extend/new matrix against the current tree and places each capability: upstream `ahliweb/awcms` first (Booking, `hr_payroll`, generic delivery), awcms-one adapters after the upstream sync, consumer repositories for vertical semantics. It also records that ADR-0029 already settles the invoice boundary.

- New: `docs/adr/0040-aw-business-platform-capability-ownership-and-boundaries.md` and its Indonesian mirror; ADR index rows added.
- New: `docs/aw-business-platform-dor.md` (and mirror), the ten DoR artifacts with owner repository, status and owner decisions, plus the proposed Wave A child issues.
- `docs/status.md` "Not here yet" and `docs/README.md` point to the tracker.

### Commerce orphan detection reads balances through the inventory port

`listLedgerOrphans` (the `orphans` section of the stock reconciliation) no longer `SELECT`s `awcms_inventory_balances` directly. It pages `InventoryLedgerPort.listBalances` (synced from upstream awcms#913) and classifies each page against commerce's own tables in one query, so commerce no longer reads any inventory table. The report is unchanged: same reasons, same ordering, same `ORPHAN_LIMIT` cap.

- The walk is bounded at `ORPHAN_SCAN_MAX_PAGES` (100 pages of 500 balances); stopping at that cap sets `truncated: true`, which the old unbounded query never needed.
- The `sql/947` worker `SELECT` grant on `awcms_inventory_balances` is now unused by commerce and is deliberately left in place.
- ADR-0038's "Orphan detection" paragraph and the commerce README are updated.

### apps/cms synced to ahliweb/awcms a0dabcd9

`apps/cms` now carries upstream `main` at `a0dabcd9`: the `sharp`, `shell-quote` and `source-map-js` advisory fixes (ahliweb/awcms#920) and `InventoryLedgerPort.listBalances`, a paged, read-only listing of ledger balances (ahliweb/awcms#913). No new migration, no conflict beyond the regenerated `apps/cms/docs/awcms/repo-inventory.md`.

## [0.16.0] — 2026-10-07

### Commerce bundles: item kits stocked through their components (issue #290, ADR-0036)

A shop can now sell a set - "two coffees and a syrup at one price" - without a stock counter on the set that somebody keeps in step by hand. A bundle is a **product with `kind = 'bundle'`**: no variants, no stock of its own, not a service product, not flash-sale eligible, and made of 1-20 component lines (a product, a variant when that product has live variants, and a quantity per bundle). **Nesting is refused by trigger**, so a cycle cannot exist. Decision and rejected alternatives: `docs/adr/0036-bundles-are-component-stocked-products-sold-as-one-line.md`.

- New: `sql/953` to `sql/955` under `apps/cms` - `kind` / `bundle_pricing` / `bundle_discount_percent` on `awcms_commerce_products`, `awcms_commerce_bundle_components` (composite tenant FKs, FORCE RLS, the nesting/variant/flash-sale triggers), the append-only `awcms_commerce_order_item_components` snapshot, and the `awcms_worker` grant the expiry restock needs. Existing tenants need no backfill; every product is `standard`.
- Pricing is `fixed` (the product's own price) or `derived` (the components' list prices x quantity, less a percent, half-up to the cent). Availability is `min floor(component stock / quantity)` and is reported as the bundle's `stock`, so the storefront, POS search and barcode scan need no new field.
- A bundle sells as **one order line** with an immutable component snapshot (units, text as sold, the line value split across components to the cent). The components - never the bundle - move stock: a counter decrement after locking and re-quoting in `counter` mode, a `sale` per component with source line `<orderItemId>:c<position>` through the inventory adapter in `ledger` mode. Cancel, expiry and a whole-bundle return put exactly those components back from the snapshot; editing the bundle afterwards changes nothing about an old order. Tax is one line by the bundle's own category.
- API: `POST`/`PATCH /api/v1/commerce/products` accept `kind`, `bundlePricing`, `bundleDiscountPercent` and `bundleComponents` (ids or SKUs); product reads gain `kind`, `bundlePricing`, `bundleDiscountPercent` and `bundle`; a cart quote line for a bundle carries `bundle.components`. No new permission (`commerce.products.*`).
- Admin: a Bundle toggle, pricing strategy, discount and a `SKU x quantity` contents textarea on the product form. Storefront: an "Isi paket" list on the product page.
- Not here (recorded in the ADR): per-component tax classes, partial component return, a bundle report, nested bundles, a cart-level combined component check in `counter` mode.
- **Backward compatible.** Nothing changes for an existing product or order.

### Commerce stock on the upstream inventory ledger (issue #282, ADR-0038)

A tenant's commerce stock was one integer on each product and variant. Upstream AWCMS now ships a multi-location stock ledger (module `inventory`, embedded by the v10.5.0 sync), and a store can move onto it **without a second source of truth**: in the new `ledger` mode the ledger is authoritative and `stock` becomes a write-through cache of it, so the storefront, cart quote, POS, barcodes and admin lists read exactly what they read before. The default, `counter`, is today's behaviour byte for byte. Decision and rejected alternatives: `docs/adr/0038-commerce-stock-is-a-write-through-cache-of-the-inventory-ledger.md`; operator runbook in `docs/deployment.md`.

- New: `apps/cms/sql/947_awcms_commerce_inventory_adapter.sql` — `inventory_mode` / `inventory_location_id` (composite FK to the inventory location) / `inventory_mode_changed_at` on `awcms_commerce_store_settings`, two `commerce.inventory.{read,configure}` permissions, and the `awcms_worker` inventory grants the expiry job and the cache projector need (a column-level `UPDATE (updated_at)` on locations, never a table-level one). Existing tenants run `bun run identity-access:permissions:backfill` to receive the permissions.
- New: `bun run commerce:inventory:cutover --tenant <id> --location <id> [--commit]` — dry-run by default; one transaction posts an `opening` per stock unit, flips the mode and verifies, behind an exclusive per-tenant mode lock. A second run is refused.
- In `ledger` mode an order or POS sale posts `sale`, a cancel/expiry restock and a return's restock post `sale_return`, through the ledger port inside the caller's transaction, sorted against deadlocks and in a savepoint: an out-of-stock cart is still `409 CART_CHANGED` / `PosCartChangedError` with nothing written, and eight parallel orders for the last unit sell exactly one. Any other ledger refusal is `409 INVENTORY_UNAVAILABLE`.
- A movement made by something else (a receipt, an adjustment, a transfer) reaches the cache through the new `commerce.inventory_stock_cache_projector` consumer, which re-reads the ledger and never trusts the payload. This is a recorded local divergence in `consumer-registry.ts` (see `AGENTS.md`).
- A product/variant edit, a create with stock, or a CSV stock change that would change a count is `409 STOCK_MANAGED_BY_INVENTORY` in `ledger` mode (the unchanged value is accepted).
- New endpoints: `GET /api/v1/commerce/inventory`, `GET …/inventory/reconciliation`, `POST …/inventory/resync`, `POST …/inventory/rollback` (`commerce.inventory.read` / `.configure`). `commerce` now declares a dependency on `inventory`.
- Low stock is upstream's `inventory.low_stock` projection, not a commerce report (supersedes the ADR-0035 D1 note for #282).
- **Backward compatible, opt-in per tenant.** Nothing changes until an operator runs the cut-over; `POST …/inventory/rollback` returns a tenant to the counter.

### Procurement feeds commerce stock (issue #283, ADR-0038 addendum)

Upstream `awcms`'s `procurement` module (suppliers, receiving, supplier returns, requisitions, transfers; upstream ADR-0128) already posts to the inventory ledger. This change makes it work with commerce stock on a tenant in `ledger` mode, with no new table or migration:

- **Convention.** A procurement line stocking commerce goods uses `itemType` `commerce.variant` (variant uuid) or `commerce.product` (uuid of a product with no live variant), unit `unit`, at the sales location (or another location and then a `transfer`). New `GET /api/v1/commerce/inventory/items?q=<sku or name>` (`commerce.inventory.read`, keyset-paged, at most 50) resolves a SKU or name to `{ itemType, itemRef, sku, name, variantName, unitCode }`.
- **Orphan detection.** `GET /api/v1/commerce/inventory/reconciliation` now also returns, on its first page, `orphans`: non-zero `commerce.*` ledger balances at the sales location naming no live unit (`not_found`, `product_has_variants`, `wrong_unit`, `unknown_item_type`), capped at 100 with `truncated`.
- **Counter mode.** A procurement receipt on a `counter` tenant stays in the ledger and does not change commerce stock - cut over to `ledger` first (runbook in `docs/deployment.md`; existing tenants run `identity-access:permissions:backfill` for `procurement.*`).
- **Reporting.** Upstream's `procurement.receiving` / `procurement.suppliers` projections are the receiving reports (supersedes the ADR-0035 D1 note for #283).
- **Backward compatible.** The `orphans` field is additive; nothing changes for a tenant that never uses procurement.

### Commerce tax moves onto the `tax` module, per tenant (issue #293, ADR-0039)

Until now a store's tax was one number, `payment.tax.percent`, applied once to `subtotal - voucher discount`. Upstream AWCMS's generic `tax` module (`awcms` ADR-0127, arrived with the v10.5.0 sync) can express what that number cannot — a rate that changes on a date, exempt and zero-rated categories, prices that already include tax, and a refund that takes back exactly the tax that was charged. This change is the adapter, behind a per-tenant mode so nobody moves until an operator moves them: `flat` (the default) is the existing arithmetic byte for byte, `engine` asks the module.

- New: `awcms_commerce_store_settings.tax_mode` / `tax_profile_code`, `awcms_commerce_products.tax_category_code` and `awcms_commerce_orders.tax_snapshot_id` (a composite FK to the tax snapshot ledger), all in `apps/cms/sql/948_awcms_commerce_tax_adapter.sql` — nullable or defaulted, nothing backfilled. `commerce` now declares `tax` in its module dependencies.
- In `engine` mode the cart, POS and quotation quote use the module's calculator (the store's `Asia/Jakarta` business date picks the effective-dated version); a voucher is allocated across the lines in cents so, with the same percentage, the engine equals the flat figure exactly — proven by a seeded property test. A storefront or POS order finalises exactly one tax snapshot in its own transaction and stores its id; a return reverses the returned units' tax, and a cancelled or expired order the rest, from the ORIGINAL snapshot, never from today's rule. A tax the engine cannot answer blocks checkout instead of selling untaxed.
- New ops-only `bun run commerce:tax:cutover` (dry-run by default; `--commit`, `--tenant`, `--sample`, `--since`, `--rollback`): derives the `store-default` version from the current settings, re-prices the tenant's recent orders in shadow and **refuses to flip unless every one matches to the cent**. The flip and its rollback are audited (`tax_mode.update`). Runbook: `docs/deployment.md`, including `bun run identity-access:permissions:backfill` so existing tenants' owners hold the `tax.*` permissions.
- Additive API shapes: the cart quote's `tax` gains `mode`, `inclusive`, `error` and `engine`; admin store settings `GET` gains the read-only `taxMode` / `taxProfileCode`; product create/update/admin read gain `taxCategoryCode`. The product form has a Tax category field; store settings shows the mode.
- `awcms_worker` gains `INSERT, UPDATE` on `awcms_tax_snapshots` so the expiry job can reverse an expired engine order's tax (the append-only trigger still refuses real updates); a settings reset no longer stamps an engine-mode row for purge.
- Not here, by decision: no commerce tax report (the module's snapshot ledger and reconciliation report are the tax report, superseding ADR-0035 D1's note for #293); no country profile or rate (a rate change is a new effective-dated version authored in `/admin/tax`); no change to refund arithmetic (a return still does not repay tax to the customer — it is reversed in the tax ledger only); Coretax / e-Faktur export is an upstream follow-up.

### Sync the AWCMS subtree to v10.5.0 (`1558faa`)

`apps/cms` now embeds `ahliweb/awcms` at v10.5.0 (14 upstream commits since
`cfc2df9a`): three new upstream modules — `inventory` (multi-location stock
ledger, `sql/169`–`170`), `tax` (jurisdiction-neutral tax calculation,
`sql/171`–`173`) and `procurement` (supplier, receiving and transfer
documents, `sql/174`–`175`) with their admin screens — the `Idempotency-Key`
header as one shared OpenAPI parameter component, and a focusable named
`.data-table-scroll` region on every admin table. Merged with a merge commit,
as every subtree sync must be.

- The new modules are available in `apps/cms` but not yet wired into
  `commerce`; the adapters stay tracked in #282, #293 and #283.
- Commerce OpenAPI fragments reference upstream's shared `Idempotency-Key`
  parameter instead of declaring their own, and every commerce admin data
  table gained the focusable named scroll region.
- **Operator action:** run `bun run db:migrate` — seven new upstream migrations
  (`sql/169`–`175`) apply; no renumbering is needed (this repo's media-library
  migrations already sit in the `880` band).
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` is 433,800 B
  (measured 433,723 B on the merged build).
- `apps/cms/tests/openapi-bundle.test.ts`'s idempotency test carries an explicit 60 s
  timeout: two bundles of the merged document exceed bun's 5 s default under
  the full-suite load.

### Public store-settings tax field now discriminates between flat and engine tax modes

Issue #324 — the `payment.tax` field in the public store-settings DTO (`GET /api/v1/commerce/store-settings/public`) is now a discriminated union based on the tenant's tax mode (ADR-0039):

- **Flat mode** (default): `{ mode: "flat", active: boolean, percent: number }` — additive `mode` field; existing consumers remain unaffected.
- **Engine mode**: `{ mode: "engine", inclusive?: boolean }` — omits `active` and `percent` fields, exposes only the mode discriminator.

A storefront that needs to display the tax rate should check the `mode` field and render the percent only for `mode: "flat"`. The OpenAPI schema for `CommerceStoreSettingsPublic` is updated to describe this discriminated union.

### A return refunds the tax on the returned units (issue #323, ADR-0033 addendum)

A return's `refund_total` was goods less discount plus shipping, pinned by a `CHECK` with no tax term. The customer was never given back the tax charged on the units they returned (flat mode), and in engine mode (ADR-0039) the tax ledger reversed an amount the refund money did not include. A return now carries a `tax_refund` component and `refund_total` is `goods_gross - discount_share + shipping_refund + tax_refund`.

- New: `sql/1000_awcms_commerce_returns_tax_refund.sql` (the first number of the four-digit continuation band, ADR-0037 amended). It adds `awcms_commerce_returns.tax_refund` (default `0.00`, so every existing return stays valid), re-adds the amounts `CHECK` by name with the extra term, adds `tax_refund` to the immutable columns of the update guard, and makes the insert guard refuse a return that would refund more tax than the order was charged.
- Flat mode (and an engine-mode order with no tax snapshot): the order's tax is prorated per unit with the same decomposition as goods and discount (`allocateOrderTax` reuses `allocateOrderDiscount`; units carry leftover cents first), so the parts of every return of an order add up to the order's tax to the cent and the order's whole total is back once every unit is returned.
- Engine mode, exclusive pricing: `tax_refund` is exactly the reversal snapshot's tax total, so the money refunded and the tax ledger agree. Inclusive pricing adds nothing (the tax is inside the goods value already refunded); the ledger still reverses it.
- The reversal now happens before the refund is planned and, in engine mode, inside a savepoint that a refused refund rolls back, so a refusal leaves no reversal snapshot behind. A replayed `Idempotency-Key` still reverses and refunds nothing twice.
- The refund legs, the payment-ledger reversals, the loyalty and affiliate compensations, the sales-report projections and the returns report (`returnedValue` equals `refundedTotal`) all follow `refund_total`; no projection table changed.
- API: return records and `awcms.commerce.return.recorded` gain `taxRefund`; `refundTotal` now includes it. Admin: the returns panel shows "Tax refunded". No new client script.
- Not changed: the insurance fee is still not refunded; `return_lines.refund_amount` stays goods less discount.
- **Backward compatible** for stored data. A client that recomputed `refundTotal` as goods - discount + shipping must add `taxRefund`.

### `apps/cms` synced to upstream `526b3bbf`: four-digit migration prefixes

Issue #329: the embedded AWCMS moves one commit past v10.5.0 to `526b3bbf` (ahliweb/awcms#911, upstream ADR-0130). `db-migrate` now accepts a three- or four-digit prefix and applies files in numeric order. Existing three-digit order is unchanged.

Per ADR-0037 D3, `apps/cms/tests/commerce-migrations-range.test.ts` widens the commerce band to `900`–`9999` in the same change. A commerce migration that cannot take a gap number continues at `1000`. No existing file is renamed, and no deployed database needs a ledger change.

### Root `overrides` close four new transitive advisories

Advisories published on 6–7 October 2026 turned `bun audit` and `apps/cms`'s `deps:audit:check` red on every branch, `main` included. Each is closed by a root `package.json` `overrides` entry, which is the only place a Bun workspace honours overrides:

- `sharp` `^0.35.5` (GHSA-wq5f-xc86-pv6w, high, via `astro`)
- `shell-quote` `^1.12.0` (GHSA-pqg4-j6r4-53mv, critical, via `@changesets/cli` › `launch-editor`; development-only)
- `source-map-js` `^1.2.2` (GHSA-68fv-2mgg-jv7q, high, via `astro` › `unifont`)
- `smol-toml` `^1.9.0` (GHSA-r4xh-jqrq-34v2, moderate, via `@astrojs/internal-helpers`)

`apps/cms/package.json` is upstream's own file and is not edited. The same entries are worth proposing upstream to `ahliweb/awcms`, after which the root entries can go.

## [0.15.0] — 2026-10-04

### Close the devalue/fast-uri advisories; accept the unfixable http-cache-semantics one with a date

New advisories against transitive dependencies turned `main` red on
`local-ci/check-toko` (`bun audit`) and `local-ci/check-cms`
(`deps:audit:check`) without any change in this repository — every open PR
inherited the failure.

- `devalue` 5.9.2 → 5.9.3 and `fast-uri` 3.1.7 → 3.1.8, both inside every
  dependent's declared range, so `bun audit fix` closed them in `bun.lock`
  alone.
- `http-cache-semantics` (`GHSA-ch52-4w7c-c8xp`) has no fixed release at all.
  Its only consumer is `astro`'s build-time remote-image cache, never a shared
  request-time cache, so it is accepted as a dated, reasoned exception (review
  by 2026-11-03) in `apps/cms`'s `deps:audit:check` list and in a new root
  `tools/ci/dependency-audit-exceptions.json`, which `local-ci/check-toko` and
  `local-ci/security` (the two legs that run `bun audit`) now pass to
  `bun audit --ignore`, and which fails either leg once an entry's review date
  has passed.

### Typed catalog attributes, safe attribute filtering, validated CSV import/export

Issue #291 (epic #281, OSPOS parity). The catalog gains tenant-defined, **typed** custom attributes, attribute filtering that cannot be turned into SQL injection, and a CSV import/export that validates before it writes. Everything is inside the existing `commerce` module (ADR-0008) and takes migrations `960`–`964` of the reserved range (ADR-0015). The decisions and the measured query plans are in [ADR-0027](docs/adr/0027-catalog-custom-attributes-are-typed-and-allowlisted.md).

- **Attributes are typed columns, not a JSON blob.** Definitions (`key`, labels, a closed per-type constraint schema, searchable/filterable/visibility flags, product/variant applicability) and values (text, whole number, decimal, boolean, date, choice list) with a strict ASCII grammar: `1234.5` is a number, `1,5` is a 400 — a persisted number never depends on a locale.
- **Filtering is allowlisted by construction.** `attr=<key>:<op>:<value>` resolves the key to a definition id in the database, parses the operand with the same typed grammar, and maps each (type, operator) pair to one literal SQL template with bound parameters. There is no code path from a request to a SQL identifier or expression, and a test throws injection payloads at keys, operators and values.
- **The storefront API only ever sees public attributes.** Additive `attributes[]` on products and variants, `filterable && visible_public` filtering, and `q` search over searchable attributes of the same audience; existing fields are untouched.
- **Import is dry-run → report → apply, all-or-nothing and replay-safe.** Same planner for both, one savepoint, `Idempotency-Key`, `expectedSha256` to bind apply to the reviewed file, matched on `sku`, no media column, no network. Export neutralises spreadsheet formulas.
- A new **`import`** access action (high-risk, beside `export`), permissions `commerce.attributes.read|manage` and `commerce.products.import|export`.
- Operators: run `bun run db:migrate` (adds five migrations, no data change). Grant the new permissions to the roles that manage the catalog; existing tenants do not gain them automatically.
- **Review hardening.** The admin `q` search and the CSV export only reach non-public attributes for a caller who holds `commerce.attributes.read`; the import accepts exactly `text/csv` (no CORS-safelisted `text/plain`); an apply claims its Idempotency-Key before writing, so concurrent applies replay or 409 instead of failing with a 500.

### Held sales, quotations, work orders, and numbered receipts/invoices (issue #286, ADR-0029)

The sale had no documents around it: no way to park a cart, quote a price, track a service job, or print a numbered receipt or invoice, and the OSPOS way of getting those (one overloaded sale row) was ruled out. They now exist as **separate records** around the unchanged order, with seven tables (`awcms_commerce_document_sequences`, `…_held_sales`, `…_quotations`, `…_quotation_versions`, `…_work_orders`, `…_work_order_events`, `…_documents` — migrations `980`–`982` under `apps/cms/sql/`, starting at `apps/cms/sql/980_awcms_commerce_documents_schema.sql`). The "why", the invoice-versus-accounts-receivable boundary and the options weighed are in [ADR-0029](docs/adr/0029-commerce-documents-are-separate-records-and-numbered-documents-are-immutable-order-snapshots.md).

- New: park a POS cart and resume it (lines only — no price, **no stock reserved**, owned by the cashier, expires after 24 hours by default, single-use resume); create a priced, versioned quotation with a validity period, accept it (which pins the version shown) and convert it into an order through the ordinary POS path (created at today's price with the balance due; a changed total is refused unless accepted; exactly one order per quotation, race-safe and idempotent); run work orders through a status machine with an append-only history, optionally from an accepted quotation; issue a numbered, **immutable** receipt or invoice for a finalized order (`INV-2026-000042` — gapless per tenant, type and UTC year, allocated in the same transaction as the row) and render it as JSON, a 42-column plain-text receipt, or a print-ready, script-free HTML page under a locked-down CSP. All mutations take an `Idempotency-Key`; events `awcms.commerce.quotation.{accepted,converted}`, `awcms.commerce.work_order.status_changed`, `awcms.commerce.document.issued`; admin screen `/admin/commerce-documents` and hold/resume controls on `/admin/commerce-pos`.
- No second monetary authority: a document's money is a copy a database trigger verifies against the order, and a quotation never writes an order itself. A commercial document is **not** an accounts-receivable invoice — that stays a future, separate record that will reference a document.
- Thirteen new permissions, none implied by `commerce.pos.create` or by each other: `commerce.held_sales.{read,create,update,approve}`, `commerce.quotations.{read,create,update}`, `commerce.quotation_conversions.create` (a conversion also needs `commerce.pos_due.create`), `commerce.work_orders.{read,create,update}`, `commerce.documents.{read,create}`. Existing tenants do not gain them retroactively.
- **Backward compatible, opt-in.** The whole surface is behind the new `documents` feature flag (commerce settings → Features), which defaults OFF: with it off every new route answers `409 FEATURE_DISABLED`, the sidebar entry is hidden, and checkout, POS and the order APIs behave exactly as before (no existing table gained a column).
- Hardening: `awcms_app` loses `DELETE` on all seven tables (and `UPDATE` on versions, events and documents); composite tenant-safe FKs; guard triggers freeze identity/provenance and allow only legal status moves; `security-readiness.ts` asserts the exact privilege sets.
- Not here yet (ADR-0029 Deferred): an accounts-receivable invoice and credit notes, voiding or replacing a document, a receipt per payment, e-mail/WhatsApp/PDF delivery, a tenant-timezone numbering year, stock reservation by a quotation.

### Loyalty points: an append-only ledger with earn, redeem, expiry, reversal and reconciliation (#289)

`commerce` gains a loyalty/rewards capability designed as an auditable points **ledger**, not a mutable points column ([ADR-0026](docs/adr/0026-loyalty-points-are-an-append-only-ledger.md)). The "why": the epic's rules (#281) are exact arithmetic, no destructive edits, payments and points as separate ledgers, idempotency on every high-risk write — so a balance is the _sum_ of immutable facts, kept in the same transaction as each insert under a row lock, and every correction is a compensating row.

- Migrations `sql/950`–`952`: `awcms_commerce_loyalty_programs` (versioned, effective-dated earn rules), `_accounts` (projected balance) and `_ledger` (append-only — `awcms_app` is revoked `UPDATE`/`DELETE`, a trigger rejects every `UPDATE`; per-tenant unique idempotency key; composite tenant-safe foreign keys), FORCE RLS, worker grants, four permissions.
- Earn and reversal are driven by the `order.paid` / `order.cancelled` domain events (two new `domain_event_runtime` consumers), so **no order, POS, pricing or payment-webhook code changed**. Exactly once per order, from the order row's `subtotal - discount` in integer cents with FLOOR rounding, under the program version effective at `paid_at`. Walk-in customers never earn.
- `commerce:loyalty:expire` (hourly, append-only, idempotent) and a read-only `commerce:loyalty:reconcile` (daily); an audited repair that rewrites only the projection.
- Owner API (programs, accounts, ledger, redeem, adjust, summary, reconcile), a bearer-secured customer balance/history endpoint, and the `/admin/commerce-loyalty` screen. OpenAPI and AsyncAPI updated.
- **Behaviour change to know about:** a sixth feature flag, `features.loyalty`, **defaults to off** — nothing changes for a tenant until it opts in.
- Permissions are `commerce.loyalty.{read,manage}`, `commerce.loyalty_adjustments.create` and `commerce.loyalty_redemptions.create`, not `loyalty.adjust|redeem`, so the upstream-owned `AccessAction` union is not widened (a new subtree divergence).
- `awcms_worker` gains `SELECT` on `awcms_module_settings` (the earn consumer reads the feature flag).
- Deferred, with reasons in the ADR: redemption into checkout pricing/POS tender (needs #285), tiers, per-line return compensation (#287), campaign eligibility (#280), a storefront balance page.
- **Review hardening.** Reconcile repair now rewrites only complete ledger histories (an account whose early rows were purged is reported `unrepairable_history_purged`), and an earn whose key belongs to another account is a recorded `skipped_conflict` instead of an endless retry.

### Commerce payments become an append-only allocation ledger (issue #285, ADR-0025)

An order's payment was one column (`payment_method`) plus a `payment_status` the status machine overwrote to `paid`. It is now a ledger — `awcms_commerce_payment_allocations` (migrations `940`–`943` under `apps/cms/sql/`, starting at `apps/cms/sql/940_awcms_commerce_payment_allocations_schema.sql`) — so one sale can be settled by several tenders, left partly due, and refunded by compensating rows, with settlement DERIVED from the rows and `payment_status` kept as a cache of it, independent of the order lifecycle. The "why" is in [ADR-0025](docs/adr/0025-payments-are-an-allocation-ledger-separate-from-order-status.md).

- New: staff record a payment (`POST /api/v1/commerce/orders/{id}/payments`, `commerce.payments.create`) or a reversal (`.../payments/{paymentId}/reversals`, `commerce.payments.revoke`) under `Idempotency-Key`; `GET .../payments` and `GET /api/v1/reports/commerce/{tender-mix,outstanding-balances}` (`commerce.payments.read`); events `awcms.commerce.payment.{recorded,reversed}`.
- New: POS accepts an explicit `tenders[]` (split QRIS + cash + bank transfer; change computed from the cash leg only) and, with the separate permission `commerce.pos_due.create`, `allowDue` for an explicit balance due. The legacy single-tender `payment` payload keeps working unchanged. The order detail screen shows the ledger with record/reverse forms; the POS screen takes split tender lines and prints every tender; the reports screen shows tender mix and outstanding balances.
- **Behaviour changes to know about:** accepting a storefront manual-transfer confirmation now records a ledger leg instead of flipping the order — a confirmation for less than the total leaves the order `pending_payment` / `partially_paid` with the balance explicit (a down-payment order is still released on its down payment, now shown as `dp_paid`); a manual `PATCH .../status -> paid` on an order that has ledger legs but is not settled is refused with `409 PAYMENT_NOT_SETTLED` (record the payment instead), while on an order with no leg at all it records one full-amount manual leg (audited, idempotent) and releases the order, so COD / offline tenants keep working; a storefront gateway session is refused with `409 ORDER_PARTIALLY_SETTLED` for an order that already holds received money; the expiry job never expires (or restocks) such an order; a reused `Idempotency-Key` against another order or with a different payload is `409 IDEMPOTENCY_CONFLICT` at the ledger level too; `orders.payment_status` gains `partially_paid`; the Midtrans webhook/reconcile paths and `createGatewaySession` now write the ledger (a pending leg at checkout, resolved idempotently by the verified outcome).
- Hardening: `awcms_app` loses `DELETE` on the ledger and a trigger freezes every column but the pending-gateway-leg resolution; composite tenant-safe FKs; every writer locks the order row (`FOR NO KEY UPDATE`).
- Migration: `sql/943` backfills one deterministic `backfill` leg per already-paid order (idempotent; a down-payment order's cached status is corrected to `dp_paid`).
- Not here yet (ADR-0025 Deferred): store-credit/gift-card tenders, automatic provider refunds, a gateway leg for less than the whole total.

### POS register sessions, drawer movements and cash-up (issue #284, ADR-0028)

POS could ring up and settle a sale (ADR-0025) but could not answer "does the drawer hold what it should?". It can now: six tables (`awcms_commerce_registers`, `…_register_sessions`, `…_register_movements`, `…_register_close_requests`, `…_register_close_lines`, `…_register_corrections` — migrations `970`–`973` under `apps/cms/sql/`, starting at `apps/cms/sql/970_awcms_commerce_register_schema.sql`) model a till, a shift on it, its drawer movements, the count-and-close attempts and post-close corrections. The "why" is in [ADR-0028](docs/adr/0028-pos-register-sessions-and-cash-up.md).

- New: staff define registers (`/api/v1/commerce/registers`), open a session with a counted float (`POST /api/v1/commerce/register-sessions`, one active session per register — two concurrent opens, exactly one wins), record cash in / cash out / safe drop / expense / transfer / correction movements, hand the drawer over, close it by counting each tender, approve or reject a close whose variance exceeds a tenant-set threshold, correct a closed session, and download the cash-up as CSV (formula-neutralised). All mutations take an `Idempotency-Key`; events `awcms.commerce.register_session.{opened,movement_recorded,closed,corrected}`; admin screens `/admin/commerce-registers` and `/admin/commerce-registers/{id}`, and a register banner on `/admin/commerce-pos`.
- The expected closing amount per tender is DERIVED from the payment-allocation ledger (opening float + the session's stamped cash legs + movements for cash; payments − reversals for the rest) via a new `register_session_id` stamp on POS orders and ledger legs — a cash-up never rewrites a sale or a payment. A closed session is immutable (trigger); a correction is a compensating row and the session becomes `corrected`. The approval threshold is `cashUp.approvalThreshold` in the commerce module settings (default `0.00`: any discrepancy needs a supervisor).
- Ten new permissions, none implied by `commerce.pos.create`: `commerce.registers.{read,create,update}`, `commerce.register_sessions.{read,create,update,export}`, `commerce.register_cash_ups.{create,approve}`, `commerce.register_corrections.approve`. Existing tenants do not gain them retroactively — grant them to the cashier and supervisor roles that need them.
- **Backward compatible, opt-in.** The whole surface is behind the new `register` feature flag (commerce settings → Features), which defaults OFF: with it off POS behaves exactly as before and nothing is stamped. With it on, `POST /api/v1/commerce/pos/orders` requires a `registerId` whose register has an open session of the acting cashier (`409 REGISTER_SESSION_REQUIRED | REGISTER_SESSION_CLOSING | NOT_SESSION_CASHIER`); naming a `registerId` while the flag is off is `409 FEATURE_DISABLED`. The POS 201 gains `registerSessionId`.
- Hardening: `awcms_app` loses `DELETE` on all six tables (and `UPDATE` on the three append-only ones); composite tenant-safe FKs; `security-readiness.ts` asserts the exact privilege sets.
- Not here yet (ADR-0028 Deferred): the expenses domain (#294) and its typed reference on an expense movement, a "recorded after close" figure for late ledger activity, a per-register threshold, a cashier picker for handover.
- **Review fixes.** Separation of duties is now the default on a cash-up: the closer holding `commerce.register_cash_ups.approve` no longer self-approves a variance above the threshold, and `close-decision` refuses an approval by the user who requested the close (`409 SOD_MAKER_IS_CHECKER`) unless the tenant sets `cashUp.allowSelfApproval` (commerce settings, default `false`; a single-operator shop opts in). The reversal API accepts an optional `registerSessionId` (an open session of the caller) so a cash refund for a sale from an earlier, closed shift lowers the drawer that actually paid it out (migration `apps/cms/sql/974_awcms_commerce_register_reversal_stamp.sql` lets a reversal name a session other than its order's); a counter/admin payment on a sale whose session is `closing` is refused (`409 REGISTER_SESSION_CLOSING`) instead of falling into no cash-up.

### Petty cash and register-linked expenses (issue #294, ADR-0031)

A shop could record a drawer payment only as a free-text `expense` movement (ADR-0028): no category, no approval, no receipt, no way to undo it without rewriting a shift. It can now keep expenses properly: two tables (`awcms_commerce_expense_categories`, `awcms_commerce_expenses` — migrations `990`–`993` under `apps/cms/sql/`, starting at `apps/cms/sql/990_awcms_commerce_expenses_schema.sql`) plus a typed `expense_id` on the register movements they produce. The "why" — and the decision that this is **commerce-local petty cash, not a general ledger/AP system**, absorbable by a future upstream finance module through an adapter — is in [ADR-0031](docs/adr/0031-expenses-are-commerce-local-register-linked-petty-cash.md).

- New: staff define expense categories, record an expense (category, exact amount, payment method, date, reason, optional payee, optional private receipt, and — for cash — the open drawer session it came out of), post it, and reverse it. A posted drawer expense appends ONE register `expense` cash-out movement; a reversal appends a compensating `correction` cash-in (to the same session if open, else the open session of the same register; refused with `409 REGISTER_SESSION_REQUIRED` if none). A cash-up total is never edited — the derived expected cash moves because the movement exists, exactly once (row lock + `expense:<id>:post` source key + a partial unique index). Endpoints under `/api/v1/commerce/expense-categories` and `/api/v1/commerce/expenses` (`.../{id}/post`, `/decision`, `/reverse`, `/cancel`, `/receipt`, `/receipt-url`, `/summary`, `/export.csv`); every mutation takes an `Idempotency-Key`; events `awcms.commerce.expense.{posted,reversed}`; admin screen `/admin/commerce-expenses`.
- Approval: the tenant setting `expenses.approvalThreshold` (commerce module settings; default `0.00` — every expense needs a second person, so a single-owner shop should set it). Above it only a poster who holds `commerce.expense_postings.approve` and did NOT create the expense posts in one step; otherwise it waits `pending_approval` for an approver who is neither its creator nor its submitter (`403 SEGREGATION_OF_DUTIES`, also a schema CHECK). A rejection needs a note and returns the expense to a draft. `workflow_approval` was evaluated and not used (ADR-0031 D4).
- Receipts reuse the media library's PRIVATE visibility class and presigned GET (PR #278): attach a verified private object you uploaded; read it back only through `GET .../receipt-url` under its own `commerce.expense_receipts.read` permission (not implied by reading expenses), `no-store`, audited as `media.download`, re-verified on every call. Employee scope: only a draft's creator or a supervisor may edit, discard or attach to it.
- Twelve new permissions, none implied by `commerce.register_sessions.update` or `commerce.pos.create`: `commerce.expense_categories.{read,create,update}`, `commerce.expenses.{read,create,update,export}`, `commerce.expense_postings.{create,approve}`, `commerce.expense_reversals.approve`, `commerce.expense_receipts.{read,create}`. Existing tenants do not gain them retroactively — grant them to the roles that need them.
- **Backward compatible, opt-in.** The whole surface is behind the new `expenses` feature flag (commerce settings → Features), which defaults OFF (a drawer expense also needs `register`). One deliberate behaviour change, applying ONLY while `expenses` is on: `POST .../register-sessions/{id}/movements` with `movementType: "expense"` is refused with `409 EXPENSE_REQUIRES_EXPENSE_RECORD`, because a raw one would bypass the threshold. With the flag off nothing changes. Reporting: `GET .../expenses/summary` and a formula-neutralised CSV export (`commerce.expenses.export`, 366 days / 10,000 rows).
- Hardening: `awcms_app` loses `DELETE` on both tables; composite tenant-safe FKs; a lifecycle trigger refuses illegal transitions and freezes a non-draft expense's content; `security-readiness.ts` asserts the exact privilege sets.
- Not here yet (ADR-0031 Deferred): a general ledger / AP / vendors / taxes (non-goals), a typed payee/party reference, several receipts per expense and an upload control on the screen (attach by media object id), recurring expenses, per-category thresholds.

### Gift cards and store credit as a closed-loop liability ledger (issue #288, ADR-0030)

Commerce had no way to sell value ahead of goods. It does now, as a LIABILITY ledger rather than a mutable balance field or a discount: three tables (`awcms_commerce_stored_value_programs`, `…_accounts`, `…_ledger` — migrations `985`–`988` under `apps/cms/sql/`, starting at `apps/cms/sql/985_awcms_commerce_stored_value_schema.sql`) hold the per-tenant configuration, the cards/credits and the append-only signed entries (`issue`, `load`, `redeem`, `refund`, `adjust`, `expire`, `disable`, `enable`). The "why", the threat model, the privacy and the regulatory boundary are in [ADR-0030](docs/adr/0030-stored-value-is-a-closed-loop-liability-ledger.md).

- New: staff configure a program per kind, ISSUE a card or credit (the code is shown once, in the issuing response, and printed on a receipt from it — it is never stored), load value onto it, adjust it with a reason, disable/enable it, and run an expiry sweep and a consistency check; a liability report (`GET /api/v1/reports/commerce/stored-value`) shows issued, loaded, redeemed, refunded, adjusted (up and down kept apart), expired and what is outstanding. Admin screen `/admin/commerce-stored-value`; a "Gift cards and store credit" toggle in the commerce Features section; event `awcms.commerce.stored_value.entry_recorded`.
- Redemption is a TENDER on the payment ledger (ADR-0025): `gift_card` and `store_credit` joined the tender types, POS `tenders[]` and `POST …/orders/{id}/payments` accept them with a `storedValueCode`, and the payment leg and its mirror ledger entry are written in one transaction (a database trigger and a deferred constraint trigger refuse either half alone). Change never applies to a card; a card that is unknown, disabled, expired or too poor refuses the whole sale before any row is written; concurrent redemptions of one card can never overdraw (the database refuses it, whatever the application does). A reversal of such a payment credits the SAME account back, or is `409 PAYMENT_NOT_REVERSIBLE` when the program disallows it — there is no cash-out and no transfer in this design.
- The code is 100 bits from the platform CSPRNG (an unambiguous 32-symbol alphabet plus a check character); only a tenant-scoped sha256 and its last four characters are stored; it appears in no log, audit attribute, event payload, idempotency row or response after issue (an integration test reads every table as text to prove it). Failed lookups are one neutral `404 STORED_VALUE_NOT_FOUND` and are throttled per user. No public lookup or redeem endpoint exists.
- Seven new permissions: `commerce.stored_value_programs.{read,update}`, `commerce.stored_value.{read,create,update}`, `commerce.stored_value_adjustments.create` (separate from issuing), `commerce.stored_value_reconcile.approve`. Existing tenants do not gain them retroactively. Redeeming needs only the existing `commerce.pos.create` / `commerce.payments.create`.
- **Backward compatible, opt-in.** The whole surface is behind the new `storedValue` feature flag, which defaults OFF: with it off every owner route answers `409 FEATURE_DISABLED`, the sidebar entry is hidden and a card tender is refused before anything is written; existing POS/payment payloads, hashes and responses are unchanged (the payment record gains an additive `storedValue: null`).
- Heads-up for reviewers merging sibling branches: `sql/986` drops and re-adds `awcms_commerce_orders_payment_method_check` (adding `gift_card`, `store_credit` to the legacy summary hint), the same constraint any other branch that widens `payment_method` touches; and `commerce-features.ts` / `commerce-admin-labels.ts` / the permission-count test gain lines next to other branches' flags.
- Not here yet (ADR-0030 Deferred): a scheduled expiry job, a customer-facing balance view or any public redeem, refund to a lapsed card, selling a card as a catalogue product, store credit issued from a return.

### The release tool honours the same dated audit exceptions as local CI

`bun run release --apply` ran a plain `bun audit --audit-level=low` and would
refuse every release on the accepted, unfixable `http-cache-semantics`
advisory (`GHSA-ch52-4w7c-c8xp`) that `local-ci/check-toko` and
`local-ci/security` already skip. It now runs `bun audit` through
`tools/ci/lib/audit-exceptions.ts` like both legs do — the same
`tools/ci/dependency-audit-exceptions.json`, and the same refusal once an
entry's `reviewDate` has passed.

### Sync the AWCMS subtree to v10.4.0 (`cfc2df9a`)

`apps/cms` now embeds `ahliweb/awcms` at v10.4.0 (18 upstream commits since
`8e9bce0c`): the admin UI/UX parity work (ConfirmDialog, SettingsSaveBar,
ReasonPanel; `.admin-stat-card`/`.admin-status-pill` adopted by every screen;
the legacy `.stat-card`/`.status-badge` classes retired), an axe-core
accessibility smoke and a responsive overflow sweep, the OMES Mission Control
screens (migration `sql/168`), and dependency overrides. Merged with a merge
commit, as every subtree sync must be.

- Five commerce admin screens moved off the retired `.status-badge`/
  `.stat-grid` classes onto `.admin-status-pill`/`.admin-stat-card-grid`.
- `commerce-confirm-dialog-client.ts` no longer falls back to the browser's own
  confirm when no dialog is available (upstream now forbids it); it refuses,
  the same fail-closed posture as upstream's `confirm-dialog-client.ts`.
- **Operator action:** upstream took `sql/168`, so this repo's media-library
  migrations moved (contents byte-identical, so checksums unchanged) to
  `sql/880_awcms_news_media_objects_visibility.sql` and
  `sql/881_awcms_media_library_media_download_permission.sql`, a new `880`-`899`
  band for local non-commerce divergences. A database that already applied the
  old names must run, once, before its next `db:migrate`:
  `UPDATE awcms_schema_migrations SET migration_name = '880_awcms_news_media_objects_visibility.sql' WHERE migration_name = '168_awcms_news_media_objects_visibility.sql';` and
  `UPDATE awcms_schema_migrations SET migration_name = '881_awcms_media_library_media_download_permission.sql' WHERE migration_name = '169_awcms_media_library_media_download_permission.sql';`.
  A fresh database needs nothing.
- `APP_BUDGET_BYTES` re-measured on the merged build: 344,000 B (343,962 B).
- The `apps/cms` `http-cache-semantics` audit exception is now upstream's own
  and no longer a local divergence; the root `tools/ci/dependency-audit-exceptions.json`
  entry stays.

### Deliver receipts, invoices, quotations and work-order notices by e-mail and WhatsApp (issue #295, ADR-0034)

A receipt could be printed but not sent. It can now be delivered to the customer by e-mail or WhatsApp **without a new notification subsystem**: a delivery is an append-only request row (`awcms_commerce_document_deliveries` — migrations `965`–`967` under `apps/cms/sql/`, starting at `apps/cms/sql/965_awcms_commerce_document_deliveries_schema.sql`) in front of the two outboxes that already exist, whose dispatchers keep calling the providers outside any transaction. The options weighed, the transactional-versus-marketing decision and the one deviation (the three source references are a trigger, not foreign keys, because this issue's migration range sorts before the tables they reference) are in [ADR-0034](docs/adr/0034-commercial-documents-are-delivered-through-the-existing-outboxes-as-transactional-messages-built-from-immutable-sources.md).

- New: `POST /api/v1/commerce/document-deliveries` (idempotent; a new key is an explicit, attributable re-send; five per document per rolling hour) and `GET /api/v1/commerce/document-deliveries?targetType=&targetId=` (the history, with each outbox row's live status, provider message id, retry count and last error); a **Deliver** dialog on `/admin/commerce-documents`; an opt-in private link to a receipt's print view (`GET /api/v1/commerce/storefront/document-links/{token}` — opaque, hashed at rest, expires within 168 hours, audited). Event `awcms.commerce.document.delivery_requested`.
- The message is built from a stored source only: a document's snapshot (hash re-verified), a quotation version, or a work order's status and target date. An order edited after issue cannot change a re-send; money in a message is the snapshot's own string.
- Transactional, not marketing: marketing consent is not required, the e-mail suppression list is honoured, the recipient defaults to the customer the document names, and any other recipient needs its own permission and is stored masked. No address, name or message body is stored in the delivery table, its audit events or its logs.
- Three new permissions, none implied by the document, quotation or work-order keys: `commerce.document_deliveries.{read,create}` and `commerce.document_delivery_overrides.create`. Existing tenants do not gain them retroactively.
- **Backward compatible, opt-in.** Behind the new `documentDelivery` feature flag (commerce settings → Features), which defaults OFF and also needs `documents`; a channel additionally needs `EMAIL_ENABLED` / `COMMERCE_WHATSAPP_ENABLED` and its dispatcher scheduled, as it already did. New optional env `COMMERCE_DOCUMENT_LINK_BASE_URL` (falls back to `APP_URL`). No existing table gained a column; one partial index was added to the WhatsApp outbox for the correlation-id join.
- Not here yet (ADR-0034 Deferred): customer-requested resend, PDF, a push channel, automatic delivery on payment or status change, a WhatsApp opt-out list, link revocation.

### Returns, refunds and exchanges with inventory and payment compensation (issue #287, ADR-0033)

Commerce could record that money went back and could cancel a whole order, but had no RETURN: nothing tied "two of five units came back" to stock, money, loyalty points, affiliate commission and the sales reports. It does now, as new rows that compensate through the ledgers that already exist: four tables (`awcms_commerce_returns`, `…_return_lines`, `…_refunds`, `…_refund_compensations` — migrations `994`–`997` under `apps/cms/sql/`, starting at `apps/cms/sql/994_awcms_commerce_returns_schema.sql`). The "why", the options weighed (incl. the inventory boundary), the threat model and the deferrals are in [ADR-0033](docs/adr/0033-returns-refunds-and-exchanges-are-additive-records-that-compensate-through-the-existing-ledgers.md).

- New: staff record a return or exchange from the order detail ("Returns and refunds" panel and a three-step wizard): units per order line with a mandatory reason and a stock disposition (`restock` puts units back into sellable stock; `damaged` and `quarantine` are recorded and move none), bounded by what remains eligible — under the order-row lock and by a database trigger, so two concurrent returns of the last unit cannot both succeed. Value is exact to the cent (several partial returns of a line add up to the line). The refund is planned along the ORIGINAL payments newest first, each capped at what it can still give back (a trigger caps refund legs and, new here, payment-ledger reversals), and every leg that can settle now is settled in the same transaction: cash (optionally out of the caller's open register), a manual QRIS/bank refund, value back onto a gift card, or store credit (a new account's code is shown once and never stored). Nothing finalised is edited — no order, order line or payment row is ever updated.
- Gateway refunds call the provider with NO transaction open, keyed by the refund leg's id so a retry can never refund twice (`PaymentGatewayProvider.refund` is an optional port method; the log adapter and Midtrans implement it). A leg the provider cannot make is settled offline under the new high-risk `commerce.refunds_offline.approve` with a stated reason.
- Compensations are proportional and idempotent: loyalty points reversed (`reversal:refund:{id}`), affiliate commission given back (`adjusted_amount`; a paid commission becomes a clawback), and the sales-report projections net the return on the stream they already read (live equals rebuild; a cancel after a partial return nets to zero).
- Five new permissions, existing verbs only: `commerce.returns.{read,create}`, `commerce.refunds.{read,create}`, `commerce.refunds_offline.approve`; a refund also needs `commerce.payments.revoke`. Existing tenants do not gain them retroactively. New endpoints under `/api/v1/commerce/orders/{id}/returns` and `/api/v1/commerce/returns*`; events `awcms.commerce.return.recorded` and `awcms.commerce.refund.settled`.
- **Backward compatible, opt-in.** The whole surface is behind the new `returns` feature flag, which defaults OFF: with it off every owner route answers `409 FEATURE_DISABLED` and the order detail shows no panel. Heads-up for reviewers: `sql/995` narrows the loyalty ledger's "one reversal per earn" unique index to non-refund reversals and adds `source_type = 'refund'`; `awcms_commerce_order_events` gains a nullable `return_id`; `awcms_commerce_affiliate_commissions` gains `adjusted_amount`.
- Not here yet (ADR-0033 Deferred): multi-location stock movements for damaged/quarantine units (#282), automatic tax/insurance refund, customer-initiated return requests, a scheduled refund job, voiding an open return, a returns report.

### Fix: customer e-mail OTPs, conversation replies and campaign e-mails were sent with empty variables (#311)

`email:dispatch` runs as its own process and renders each queued message at send time. `commerce` registered its `derived.commerce_*` e-mail categories only as an import side effect of application files that process never loaded, so `renderEmailTemplate` treated them as unknown and substituted nothing: the customer e-mail OTP went out without its code (login and register by e-mail were broken), and conversation replies and campaign e-mails lost their variables. WhatsApp OTP was unaffected.

The three registrations now live in one dependency-free file, `apps/cms/src/modules/commerce/domain/email-template-categories.ts`, imported by the existing application files and by `email/application/email-dispatch.ts` (one recorded upstream divergence in `AGENTS.md`). The allow-list semantics are unchanged: an unregistered category still renders no variables. Regression tests spawn a fresh process importing only the dispatcher, and an integration test drains a real OTP e-mail through `dispatchEmailQueue` into a capturing provider.

### Barcodes, label printing, scanner input and a keyboard-first cashier layer (issue #292, ADR-0032)

The POS screen had no barcode support: a cashier searched by name or SKU and clicked. Products and variants can now carry a **barcode**, a USB keyboard-wedge scanner works on the POS screen, labels can be printed, and the repeated cashier actions have configurable keyboard shortcuts. The "why", the options weighed (security, performance, accessibility, UX, compatibility, operational complexity) and what was left out are in [ADR-0032](docs/adr/0032-barcodes-are-a-derived-identifier-and-the-cashier-keyboard-layer-is-chord-only.md). Migrations `975`–`976` under `apps/cms/sql/`, starting at `apps/cms/sql/975_awcms_commerce_barcodes_schema.sql`.

- New: a nullable `barcode` on `awcms_commerce_products` and `awcms_commerce_product_variants` — 1 to 48 printable characters, unique per tenant among live products **and** variants (two tenants may share a code); an 8/12/13/14-digit numeric code is a GTIN and needs a valid check digit, anything else is a free Code 128 internal code, and the symbology is derived, never stored. `GET /api/v1/commerce/barcodes/lookup?code=` resolves a scan (one neutral `404` for unknown, deleted and other-tenant codes), `GET`/`PUT /api/v1/commerce/barcodes` browse and assign. Screen `/admin/commerce-labels`: assign codes and print label sheets (columns, copies, label size, name/price/SKU) rendered on the server with a built-in Code 128 / EAN-13 / EAN-8 encoder — no new dependency, no client script on the print path, tenant text escaped.
- POS: a _Scan a barcode_ field (`3*CODE` for a quantity), a global fast-burst scanner detector that never fires inside a text field and swallows its own Enter, inline `role="status"`/`role="alert"` results (no modal), and a chord-only shortcut layer (`F2` scan, `Ctrl+Enter` finalize, `Alt+Shift+…` for the rest) with a visible help dialog where every chord can be changed (conflicts and browser-reserved keys are refused). A tenant default map is the `commerce` module setting `posShortcuts`; a personal override stays in the browser.
- Two new resource-split permissions: `commerce.barcodes.read` (lookup, catalogue, labels) and `commerce.barcodes.update` (assign) — not implied by `commerce.pos.create` or `commerce.products.update`. Existing tenants do not gain them retroactively.
- **Backward compatible, opt-in.** The whole surface is behind the new `barcode` feature flag (commerce settings → Features), which defaults OFF: with it off every barcode route answers `409 FEATURE_DISABLED`, the scan field, shortcuts and sidebar entry are absent, and the existing mouse/touch POS flow is unchanged. No new table; the new columns are nullable.
- Not here yet (ADR-0032 Deferred): several barcodes per item, bundle barcodes (blocked on the inventory epic), embedded price/weight barcodes, PDF label export and further symbologies, a tenant-level shortcut editor screen, a server-side per-user shortcut store, and a real-browser E2E of the scan/keyboard flow.

### POS operational reports: tenders, cash-up variance, expenses, loyalty and stored value (issue #296, ADR-0035)

The commerce reports screen could show sales by day, product and category, plus a live tender mix. A shop running a till also needs to know, per register and per day, what came in by which tender, who was short at close, what was spent, and how many loyalty points and how much gift-card money it still owes — and to trust those figures. Five new `reporting` projections (migrations `998`–`999` under `apps/cms/sql/`, starting at `apps/cms/sql/998_awcms_commerce_operational_reports_schema.sql`) answer that on the reporting engine that already exists: no second analytics engine. Decision: `docs/adr/0035-pos-operational-reports-are-commerce-projections-over-the-existing-ledgers-on-the-reporting-engine.md`.

- New: `commerce.pos_tender_daily` (payments and reversals per day, register and tender, by the day a leg settled), `commerce.pos_cash_up_variance` (expected, counted, corrections and variance per closed shift and tender), `commerce.pos_expense_daily` (posted and reversed per business day, category and tender; a reversal subtracts from the day it was posted on), `commerce.pos_loyalty_daily` (points earned, redeemed, expired, adjusted and reversed per day, with the outstanding points) and `commerce.pos_stored_value_daily` (gift-card and store-credit movement per day, with the outstanding liability per kind). Each is rebuildable from its ledger and a rebuild reproduces the live rows byte for byte; each reconciles by control totals recomputed through the same code; days are bucketed in `Asia/Jakarta`.
- New endpoints, `GET /api/v1/reports/commerce/operational-{tenders,cash-ups,expenses,loyalty,stored-value}` (`?from&to`, at most 366 days) and a `.csv` sibling each. CSVs are formula-neutralised, `no-store`, and audited as `operational_report.export` (family, range, row count — never a cell). `/admin/commerce-reports` gains five panels, each shown only to a holder of that report's permission.
- Ten new permissions, one `read` and one high-risk `export` per family: `commerce.report_tenders.*`, `commerce.report_cash_ups.*`, `commerce.report_expenses.*`, `commerce.report_loyalty.*`, `commerce.report_stored_value.*`. None is implied by `reporting.dashboard.read` or by a source-domain permission, and none opens a source row. Existing tenants do not gain them retroactively — grant them to the roles that should see each report.
- **Backward compatible, opt-in by feature.** A family whose source feature (`register`, `expenses`, `loyalty`, `storedValue`; all default OFF) is off answers `200` with `enabled: false` and no rows, and its CSV is a header row. The projections fill on the next `reporting:projections:refresh` (or an on-demand rebuild) — nothing is backfilled by the migration.
- Hardening: five new tables with FORCE RLS and `WITH CHECK`; four `security_invoker` source views and four partial cursor indexes; `awcms_worker` grants asserted in `security-readiness.ts`; retention (3650-day ceiling) and subject-data descriptors.
- Not here yet (ADR-0035 Deferred): stock balance / movement / low-stock, receiving, tax, margin, discount and bundle reports (their source capabilities are not built), and the returns slice (#287) — the ADR records the contract it follows.

### Returns & refunds operational report (issue #316, ADR-0035 addendum)

The POS operational reports shipped without returns because returns did not exist yet. They do now (issue #287), and the same screen should answer the questions a shop asks about them: how many returns this week, how much stock went back on the shelf versus was written off, and how much money went back, by which payment method — and how much of it was kept as store credit instead. One new `reporting` projection on the existing engine (migrations `945`–`946` under `apps/cms/sql/`, starting at `apps/cms/sql/945_awcms_commerce_returns_report_schema.sql`). Decision and numbering rationale: the addendum to `docs/adr/0035-pos-operational-reports-are-commerce-projections-over-the-existing-ledgers-on-the-reporting-engine.md`.

- New: `commerce.pos_returns_daily` — returns and exchanges recorded (count and refund total), returned lines by stock disposition (restocked, written off, quarantined: lines, units, value) and settled refund legs by tender and destination (original tender or store credit), per day and register, in exact cents, days bucketed in `Asia/Jakarta`. A return lands on the day it was recorded and the register of the original sale; a refund on the day it settled. Rebuildable (a rebuild reproduces the live rows byte for byte) and reconcilable like the other six.
- New endpoints, `GET /api/v1/reports/commerce/operational-returns` and `.csv` (`?from&to`, at most 366 days). The CSV is one long file with a `section` column, formula-neutralised, `no-store`, audited as `operational_report.export`. `/admin/commerce-reports` gains a Returns and refunds panel for holders of the new permission.
- Two new permissions, `commerce.report_returns.read` and the high-risk `commerce.report_returns.export`, not implied by `reporting.dashboard.read`, `commerce.returns.read` or `commerce.refunds.read`. Existing tenants do not gain them retroactively — grant them to the roles that should see the report.
- **Backward compatible, opt-in by feature.** While the `returns` feature (default OFF) is off the report answers `200` with `enabled: false` and no rows, and its CSV is a header row. The projection fills on the next `reporting:projections:refresh` (or an on-demand rebuild) — nothing is backfilled by the migration.
- Hardening: one new table with FORCE RLS and `WITH CHECK` and CHECKs pinning its section, bucket and detail; `awcms_worker` grant asserted in `security-readiness.ts`; retention (3650-day ceiling) and subject-data descriptors (no person column).

## [0.14.2] — 2026-09-29

### `release:images` runs cosign as root so it can read registry credentials (#263)

`tools/release/lib/cosign.mjs`'s `cosignSignArgs`/`cosignVerifyArgs` now run the pinned cosign container with `--user 0 -e HOME=/root`, right after `docker run --rm --network host`.

- The pinned cosign image's own `Config.User` is `65532` with no `HOME` set, so it never looked in `/root` — where `~/.docker/config.json` is mounted — for registry credentials. Even when it did look, the mounted file is normally `0600` on the host, unreadable by that uid anyway.
- `cosign sign`/`cosign verify` against an authenticated registry (GHCR included) therefore failed with `accessing image ... UNAUTHORIZED`, for `sign` **after the image had already been pushed unsigned**.
- Proven 29 Sep 2026 against a local authenticated `registry:2`: the old argv fails, `--user 0 -e HOME=/root` (config and key both `0600`) succeeds. Trivy and syft already run as root and needed no change.
- `docs/rilis.md`'s "Rehearsing without touching GHCR" now uses an authenticated throwaway registry (htpasswd via `httpd:2`), so this path stays exercised by anyone following the recipe; the earlier unauthenticated version is exactly what missed this bug.
- `v0.14.1`'s already-built images could not be signed/published with the old tooling (`release:images` requires `HEAD == tag`); this fix ships as `v0.14.2`, released against the same tag once cut.

## [0.14.1] — 2026-09-29

### Sync `apps/cms` with upstream awcms `8e9bce0c` (CMS image Debian CVE fix)

`apps/cms` is synced from upstream `2d29a446` to `8e9bce0c` (28 commits, issue #260), merged with a merge commit.

- **Security:** `apps/cms/Dockerfile.production`'s `base` stage now applies Debian security upgrades (awcms#840). This closes three CRITICAL, fixed-upstream `perl-base` CVEs in `oven/bun:1.4.2`: CVE-2026-13221, CVE-2026-42496 and CVE-2026-8376 (awcms#833). Without it, `release:images --publish` failed closed on trivy.
- **Security:** `ssrfSafeFetch` now passes a 304 Not Modified through instead of rejecting it as a broken redirect (awcms#857).
- **New upstream admin screens:** the OMES Control Center, with migrations `sql/159`–`sql/167`. Run `bun run db:migrate` on deploy. Commerce migrations stay at `901`–`934`.
- **Fixes:** admin topbar, legal-hold form, and long unbreakable text no longer overflow at 1024px and 360px.
- **Dependencies:** astro 7.3.5, @astrojs/node 11.1.6, prettier 3.9.9, prettier-plugin-astro 1.1.0, yaml 2.9.1. This repo's 21 commerce admin screens were reformatted for the new plugin, with no behaviour change.
- **Asset budget:** the admin client asset budget rises to 288,500 B, measured on the merged build.

## [0.14.0] — 2026-09-29

### Shared translated label maps for commerce admin enums/statuses (issue #243)

A full sweep of every `apps/cms/src/pages/admin/commerce*.astro` screen plus
`commerce-orders/[id].astro` — every `<option>` text, table cell, status/tone
badge, detail field, and filter-tab label that shows an enum value — found
the same defect repeated across sixteen screens: a raw English/snake_case
value (`order.status`, `session.provider`, `run.status`, …) rendered straight
from the database instead of a translated label, each screen that needed one
either redefining its own ad hoc map or skipping it entirely, so the same
field (order status, e.g.) could read differently depending which of up to
four screens showed it. This change adds the one shared module the follow-up
screen changes adopt, so a status has exactly one Indonesian label everywhere
it appears.

- New `apps/cms/src/lib/ui/commerce-admin-labels.ts`: `createCommerceLabels(t)`
  returns one object of 23 label maps — order status, payment status, order
  channel, product status, product type, voucher type and status, campaign
  status and channel, review status, affiliate status, commission status,
  conversation status, customer status, WhatsApp message status, flash-sale
  status, popup frequency, webhook-endpoint provider, payment-gateway session
  status/provider, payment-event outcome, and the shared `reporting` module's
  projection run/freshness status — each `satisfies Record<TheEnumType,
  string>` against the domain layer's own exported union, so a future new
  enum value is a compile error here until labelled. `commerceLabel(map,
  raw)` is the per-row lookup a screen calls; it never throws and falls back
  to the raw value. Six tone maps (`orderStatusTone`, `affiliateStatusTone`,
  `commissionStatusTone`, `reviewStatusTone`, `reportFreshnessTone`,
  `reportRunStatusTone`) are extracted from the `STATUS_TONE`/
  `FRESHNESS_VARIANT` maps that already exist, redundantly, on
  `commerce-dashboard.astro`, `commerce-orders/[id].astro`,
  `commerce-affiliates.astro` and `commerce-reports.astro` — no tone map for
  an enum no screen already colour-codes.
- Nine of the 23 unions had no exported TS type anywhere: `OrderChannel`,
  `PaymentGatewaySessionProvider` and `PaymentEventOutcome` are derived from
  the owning column's own database `CHECK` constraint (`sql/931`, `sql/926`
  twice); `ConversationStatus`/`AffiliateStatus`/`CommissionStatus`/
  `CustomerStatus` are derived via indexed access into an already-exported
  record type (`AdminConversationRecord["status"]`, etc.) rather than
  redeclared by hand.
- `locales/en.po`/`locales/id.po` gain 26 new msgids under a
  `# commerce admin labels (#243)` comment. The 23 label maps use 54
  distinct msgids in total; the other 28 already existed — reused verbatim
  where an existing screen or `apps/storefront`'s own
  order/affiliate/review/conversation labels already established the exact
  wording (e.g. `commerce-affiliates.astro`'s own commission-status filter
  already spells "Pending"/"Approved"/"Paid"/"Void"; `commerce-vouchers.astro`,
  `commerce-customers.astro` and `commerce-popup.astro`'s own `<select>`
  options already spell out every value their respective enum needs).
- This issue ships **no screen change** — the sixteen screens the sweep
  found still render their own raw values today. Issues #245/#246/#247 adopt
  this module screen by screen; the adopting issues' own PR descriptions are
  the place to enumerate exactly which `labels.<map>` key replaces which
  file:line.

### An accessible, fully-translated confirm dialog replaces `window.confirm()` on ten commerce admin screens

Part of the commerce admin v2 epic (LK admin v2 parity, issue #242). Eleven
`window.confirm()` calls across ten `apps/cms` commerce admin screens —
categories, campaigns (send + cancel), affiliates (approve/pay/void
commission), popup, products, reviews, sliders, testimonials, vouchers,
flash sales — are replaced by one shared, commerce-owned accessible dialog,
with every string an operator reads translated through `t()`.

- New `apps/cms/src/components/CommerceConfirmDialog.astro`: a native
  `<dialog role="alertdialog">`, rendered once per page, with
  `aria-labelledby`/`aria-describedby` wired to its own title/message
  regions, an optional (hidden-by-default) note `<textarea>` region for a
  future note-taking confirm, and Cancel/Confirm buttons reusing the
  existing `.btn-secondary`/`.btn-primary`/`.btn-danger`/`.btn-danger--solid`
  classes — no new button chrome invented.
- New `apps/cms/src/lib/ui/commerce-confirm-dialog-client.ts`:
  `confirmCommerceAction`/`confirmCommerceActionWithNote` drive the dialog
  via `showModal()` (focus trap, Escape-to-cancel, backdrop, focus
  restoration to the opener all free), explicitly focusing the safe Cancel
  button first for a `danger` action. Falls back to `window.confirm` only
  when `HTMLDialogElement`/`showModal()` is unsupported or the dialog is
  missing from the page — the one remaining reference, documented as such.
  Pure option-normalization/note-trimming helpers are exported separately
  and unit-tested without a DOM.
- **No English literal ever reaches a screen's `<script>`.** Every trigger
  button (delete/send/cancel/approve/pay/void) carries its own
  `t()`-translated `data-confirm-title`/`-message`/`-label`/`-danger`
  attributes, rendered server-side with any per-row value (a SKU, a name, a
  code) already interpolated via the catalogue's `{placeholder}` syntax. The
  new `confirmFromTrigger(el)` reads them back — the ONLY thing a screen's
  `<script>` calls; the pure `readConfirmOptions(dataset)` half is
  unit-tested without a DOM. Natural, professional Indonesian copy for all
  thirteen trigger actions is in `id.po` (e.g. "Hapus produk?" / "Produk
  {sku} akan dipindahkan ke sampah dan dapat dipulihkan nanti." / "Hapus
  produk"; "Kirim kampanye" is not danger, "Batalkan kampanye" is).
- Affiliate commission approve/pay gained a confirmation they never had
  before ("Setujui komisi"/"Tandai dibayar", both non-`danger`) alongside
  void ("Batalkan komisi", `danger`) — a small UX addition, not a backend
  change, made possible by the same trigger now existing on all three
  buttons.
- A campaign send stays non-`danger` (styled as the ordinary primary
  action); a campaign cancel, every affiliate void, and every delete action
  are `danger` (styled destructive, Cancel focused first).
- No backend change: none of the endpoints these ten screens call accept or
  record a reason, so the note variant ships unused here — issue #246
  (order-status change) is the first real consumer.
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised
  259,000 B → 265,000 B for the new component/client module. Moving the
  confirm copy server-side ultimately measured LIGHTER than the first,
  literal-based pass (262,861 B vs. an interim 264,289 B), since every
  screen's own script shrank to a one-line `confirmFromTrigger(button)`
  call.
- New test: `apps/cms/tests/commerce-confirm-dialog.test.ts` — pure helper
  coverage (including `readConfirmOptions`) plus a static contract over all
  ten screens: no `window.confirm(` or hand-built
  `confirmCommerceAction({ title, message })` literal left, the component
  imported and rendered exactly once each, every trigger's `data-confirm-*`
  attributes present (checked per occurrence, since `commission-void-btn`
  renders twice), no inline `style=` in the component.

### Commerce admin: translate stacked-table column labels

Issue #253. `apps/cms/src/styles/admin.css` renders each cell's column name
on stacked tables at 767px and below through `content: attr(data-label)`.
Every commerce admin table but `commerce-pos.astro` (Issue #171's own screen)
set `data-label="Status"`/`"Customer"`/`"Created"`/etc. as bare English
literals, so a phone-width operator on an Indonesian admin saw untranslated
column names even though the table's own `<th>` header was correctly
translated with `t()`.

- 18 commerce admin screens (`commerce.astro`, `commerce-affiliates.astro`,
  `commerce-campaigns.astro`, `commerce-categories.astro`,
  `commerce-customers.astro`, `commerce-dashboard.astro`,
  `commerce-flash-sales.astro`, `commerce-inbox.astro`,
  `commerce-orders.astro`, `commerce-orders/[id].astro`,
  `commerce-popup.astro`, `commerce-reports.astro`,
  `commerce-reviews.astro`, `commerce-settings.astro`,
  `commerce-sliders.astro`, `commerce-testimonials.astro`,
  `commerce-vouchers.astro`, `commerce-whatsapp.astro`) now write
  `data-label={t("…")}` on every table cell, reusing the exact msgid the
  matching `<th>` in the same table already calls `t()` with — the stacked
  label always equals the column header now. `commerce-pos.astro` needed no
  change.
- Two cells had no header text to copy directly:
  `commerce.astro`'s row-checkbox column (header has no visible text) now
  reuses the existing `"Select"` msgid; `commerce-affiliates.astro`'s
  commission table's first data column (header is a status-filter
  `<select>`, not a plain label) gets a new `"Affiliate"` msgid.
  `commerce-affiliates.astro`'s affiliate-rate cell was also corrected from
  `"Rate"` to the header's own `"Rate (%)"` msgid, which it had silently
  drifted from.
- New msgid: `"Affiliate"` (English + Indonesian `"Afiliasi"`).
- `apps/cms/scripts/client-asset-budget.ts`: no change to
  `APP_BUDGET_BYTES` — every cell already renders a translated string via
  the existing `t()` catalogue, so this adds no new script weight. The
  constant's docblock does record that this issue was checked against it.
- Tests: new `apps/cms/tests/commerce-data-label-i18n-253.test.ts` — a
  repo-wide regression guard forbidding a literal `data-label="…"` on any
  commerce admin screen (present or future), plus targeted assertions for
  the `"Select"`/`"Affiliate"`/`"Rate (%)"` cases above.
  `apps/cms/tests/commerce-settings-save-bar.test.ts` (Issue #244) updated
  to expect the now-translated `data-label` on its own webhook-endpoints
  table.

Out of scope: every non-commerce admin screen under `apps/cms/src/pages/
admin/` — that tree is upstream `ahliweb/awcms`'s own subtree, and this
issue only touches this platform's `commerce` module files.

### Thirteen commerce admin screens now render translated labels, not raw enum values (issue #245)

Issue #243 built one shared label-map module
(`apps/cms/src/lib/ui/commerce-admin-labels.ts`) but changed no screen. This
issue adopts it on the nine screens the issue named plus the three its own
comment widened the scope to — inbox, dashboard, affiliates, reports,
WhatsApp, POS, reviews, campaigns, vouchers, flash sales, customers, popup —
so a merchant reading `/admin/commerce-*` sees "Pending payment"/"Menunggu
pembayaran" instead of `pending_payment`, and so on for every status,
channel, type, and frequency those twelve screens show. `commerce-orders*`
(#246) and `commerce.astro` (#247) are out of scope here. The manager added
`commerce-settings.astro`'s one webhook-provider cell (`labels.webhookEndpointProvider`)
after #244's rewrite of that table reached main, making thirteen screens.

- Every render site now calls `commerceLabel(labels.<map>, <raw value>)` and
  keeps the raw value machine-readable in a `data-*` attribute on the same
  element (the LK PR #263 pattern) — never lost, just no longer what a
  reader sees.
- `commerce-dashboard.astro`'s and `commerce-affiliates.astro`'s own
  `STATUS_TONE` maps and `commerce-reports.astro`'s `FRESHNESS_VARIANT` map —
  each a duplicate of a tone map the shared module now exports — are gone;
  the screens import `orderStatusTone`/`affiliateStatusTone`/
  `commissionStatusTone`/`reportFreshnessTone` instead. `commerce-
  reports.astro`'s export-run status badge additionally replaces its old
  binary `completed ? success : danger` ternary with the module's
  `reportRunStatusTone`/`reportRunStatus` — a deliberate reuse across the
  narrower two-value `ExportRunStatus` the export-runs table actually reads,
  which produces the identical two tones the ternary did.
- A handful of already-`t()`-wrapped `<select>`s now iterate the shared map
  instead of repeating its options by hand, for one source of truth:
  `commerce-vouchers.astro`'s create-form type options, `commerce-
  affiliates.astro`'s commission-status filter, and `commerce-popup.astro`'s
  create-form frequency options. Two screens whose `<select>` only ever
  offers a NARROWER subset of the full enum (`commerce-flash-sales.astro`'s
  create/edit status, draft/scheduled of four) reuse the map's own label
  text directly rather than iterating it, so the tick-job-only
  `active`/`ended` values are never wrongly offered to a human editor.
- `commerce-whatsapp.astro`'s message table gets the empty state it was
  missing — a `<td class="data-table-empty">` row inside the (now
  always-rendered) table, matching every other commerce table's pattern,
  instead of a bare `<div>` that skipped the table headers entirely.
- No screen's `<script>` confirm-dialog code, or the markup just above
  `</AdminLayout>`, was touched on affiliates/campaigns/reviews/vouchers/
  flash-sales/popup — reserved for the concurrently-landing issue #242.
- Two new msgids (`apps/cms/locales/en.po`/`id.po`): the WhatsApp table's new
  empty-state body text. No other new catalog entries were needed — the
  shared module already declared every label this issue's screens use.
- New test: `apps/cms/tests/commerce-enum-labels-245.test.ts` pins, per
  screen, that `createCommerceLabels` is imported and called, that every
  listed field renders through `commerceLabel` with its `data-*` raw
  attribute, and that no superseded per-screen tone map remains.

### Commerce orders: confirm status changes with an optional note, translated labels

Issue #246, part of the commerce admin v2 epic. `commerce-orders.astro`
changed an order's status with no confirmation at all, even though
`PATCH /api/v1/commerce/orders/{id}/status` already accepted and recorded
an optional `note` (up to 500 characters) on the order timeline — the UI
never collected it.

- The status-save flow now opens Issue #242's `CommerceConfirmDialog` with
  its optional note field before PATCHing, naming the order code and the
  from → to status (`"{orderCode} will move from {from} to {to}."`). The
  TO status is only known once the operator changes the `<select>`, so the
  message is composed server-side with a literal `{to}` placeholder left
  unsubstituted on purpose (`apps/cms/src/lib/i18n/catalog.ts`'s own `interpolate()`
  leaves an unmatched placeholder verbatim) and finished client-side from
  a server-rendered, translated label map carried as JSON in
  `data-order-status-meta` — never translated in the browser. A target
  status with no outgoing edge in the domain's own transition graph
  (`completed`, `cancelled`, `expired` — derived at render time from
  `LEGAL_ORDER_STATUS_TRANSITIONS`, never a second hardcoded list) styles
  the confirm as `danger`. The note is sent in the existing `note` field,
  trimmed, only when non-empty; its 500-character ceiling matches the
  endpoint's own `.slice(0, 500)`. Cancelling the dialog leaves the
  `<select>` at whatever the operator had chosen and sends nothing — the
  least surprising outcome, since forcing it back to the order's current
  status would erase a choice the operator might still want to re-confirm.
- Adds `readConfirmOptionsWithNote`/`confirmFromTriggerWithNote` to
  `apps/cms/src/lib/ui/commerce-confirm-dialog-client.ts`, additively —
  the note variant of the existing `readConfirmOptions`/`confirmFromTrigger`
  pair, reading the same `data-confirm-note-label`/`-note-max-length`/
  `-note-placeholder` attributes `CommerceConfirmDialog`'s note field
  already accepts. No existing caller's behaviour changes.
- Every raw enum render on the orders list and the order detail page
  (status filter tabs, badge, `<option>` text, payment status, channel,
  timeline entry status, and the client-rendered payment-gateway
  panel's session provider/status and payment-event provider/outcome)
  now goes through Issue #243's `commerce-admin-labels.ts` instead of a
  raw database value or each screen's own local `STATUS_TONE` map (now
  identical to the shared `orderStatusTone`, so it is removed rather than
  kept alongside it). Every translated render keeps the underlying raw
  value in a `data-*` attribute (`data-status`, `data-channel`,
  `data-payment-status`, or `setAttribute("data-raw-*", ...)` for the
  JS-rendered gateway fields) rather than discarding it. The gateway
  panel's translated maps travel to the browser as JSON in
  `data-gateway-labels` — the same shape on both screens.
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised
  265,000 -> 266,500 B (measured 266,095 B) for the two screens' larger
  client scripts (label-lookup/JSON-dataset plumbing) and a handful of new
  i18n catalogue entries; docblock entry added in the same style as every
  prior commerce raise. No new component, no new stylesheet.
- New msgids: `"Change order status?"`, `"{orderCode} will move from
  {from} to {to}."`, `"Note (optional)"` — English + natural Indonesian
  (`"Ubah status pesanan?"` / `"{orderCode} akan berpindah dari {from} ke
  {to}."` / `"Catatan (opsional)"`).
- Tests: `apps/cms/tests/commerce-orders-confirm-note-246.test.ts` — pure
  helper tests for `readConfirmOptionsWithNote` plus the static contract of
  both screens (status-save goes through the note dialog and never a
  hand-built options literal, the note's max length matches the endpoint,
  cancelling sends nothing, every listed render site is translated with
  its raw value kept in `data-*`, no English confirm literal, no
  `window.confirm`). `commerce-confirm-dialog.test.ts`'s own
  `UNTOUCHED_SCREENS` list is updated: `commerce-orders.astro` was the one
  screen it deliberately left for a later issue, and this is that issue.

No other commerce admin screen is touched by this change.

### Commerce products: translated labels, status-tab counts, bulk publish/draft/delete

Issue #247, part of the commerce admin v2 epic. Depends on #242 (the
accessible confirm dialog) and #243 (`commerce-admin-labels.ts`).

- `commerce.astro` renders product type/status through
  `commerce-admin-labels.ts`'s shared maps everywhere the raw column value
  used to appear: the table cell, the status badge, the filter `<select>`,
  the create-form type `<select>`, and both inline-edit `<select>`s. The
  raw value survives in a `data-product-type`/`data-product-status`
  attribute on the cell/badge it replaced, so it is still readable by
  anything that needs the untranslated value.
- The All/Published/Draft quick-filter tabs now show a per-status count,
  as `commerce-orders.astro`'s own status tabs already do. A new
  `countProductsByStatus(tx, tenantId)` in `product-directory.ts` runs one
  grouped `count(*)` query, zero-filling a status with no rows — the SAME
  choice `order-directory.ts`'s `countOrdersByStatus` made, generalised:
  it deliberately ignores this screen's `categoryId`/`q`/`featured`/
  `recommended` filters, matching the tabs' own `href`s (which already
  drop those filters when a tab is clicked). Covered by two new
  integration tests in `commerce-catalog.integration.test.ts` (grouping +
  soft-delete exclusion, and cross-tenant isolation).
- The product list gets a real checkbox column (header select-all with
  indeterminate state, each row checkbox labelled with the product's
  name) and a working `.admin-bulk-bar` with Publish/Move to draft/Delete
  — gated on the same `canUpdate`/`canDelete` permissions the row Actions
  column already uses. Per the reference repo `media-lenterakalteng`'s
  ADR-0123 §5 pattern (no bulk API): every action loops over the EXISTING
  per-item `PATCH`/`DELETE
  /api/v1/commerce/products/{id}` endpoints, one request per selected
  product, each carrying its own `Idempotency-Key` (neither route reads
  one today, but sending it costs nothing and matches the convention
  every other high-risk mutation in this module follows). Requests run
  SEQUENTIALLY with a "Processing N of M…" progress label; a run that
  does not fully succeed reports which SKUs failed and why in the
  existing `role="alert"` error box, then leaves the page as-is (matching
  `mutateAndReload`'s own "reload only on success" convention); a fully
  successful run reloads. Bulk delete confirms through
  `CommerceConfirmDialog`, with a count-aware message ("N selected
  product(s) will be moved to trash…") filled client-side from two
  server-rendered plural forms.
- New `apps/cms/src/lib/ui/commerce-products-bulk-client.ts`: the pure
  selection-state/plural-template/idempotency-key/result-aggregation
  helpers, plus the DOM wiring `commerce.astro`'s `<script>` calls
  (`initCommerceProductsBulk()`). Its own header explains the `{n}`
  placeholder (never `{count}`) the live selection count and the delete
  confirmation both rely on to stay correctly translated without a
  client-side i18n runtime. The checkbox column and the bar are
  CSS-hidden (`commerce.astro`'s own scoped `<style>`) until this module
  actually runs, so a no-JS visitor keeps the per-row-only UI the screen
  always had.
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised
  265,000 -> 269,000 B (measured 268,549 B) for the new client module and
  a dozen new i18n catalogue entries; docblock entry added in the same
  style as every prior commerce raise.
- New msgids for the bar's copy, the delete confirmation, and per-action
  failure headers — English + natural Indonesian (the plural pair's
  Indonesian form is a single string, since `id.po`'s `Plural-Forms` is
  `nplurals=1`).
- Tests: `apps/cms/tests/commerce-products-bulk-247.test.ts` — pure
  helper coverage (placeholder filling, plural-form selection, select-all
  tri-state, the per-item idempotency key, error-message extraction, the
  sequential runner and its progress/failure aggregation, failure-summary
  formatting) plus the static contract (label call sites, tab counts, the
  bar/column hidden-until-JS contract, the confirm button's
  `data-confirm-*` attributes, no `window.confirm`, and a directory
  listing proving no new route was added under
  `src/pages/api/v1/commerce/products/`).

Bulk actions for orders remain deliberately out of scope, per the issue:
status transitions there have side effects (stock, notifications,
payment) a bulk mistake would make costly.

### Commerce settings: sticky save bar, webhook table stacks on mobile

Issue #244, part of the commerce admin v2 epic. `commerce-settings.astro`
had three forms, each with its own inline submit button and no persistent
save control once a form scrolled out of view. Ported from
`media-lenterakalteng`'s `SettingsSaveBar` (that fork's ADR-0124) into
this module's own `src/components/`, since `apps/cms/src/lib/ui/admin-
form-client.ts` and `admin-screens.css` are upstream `ahliweb/awcms` files
this repo does not edit locally.

- New `apps/cms/src/components/CommerceSettingsSaveBar.astro` +
  `apps/cms/src/lib/ui/commerce-settings-save-bar-client.ts`: `formId`
  (required) and `saveLabel` (required) props, optional `resetLabel`/
  `ariaLabel`/`class`, a named `status` slot. Always rendered — `<button
  type="submit" form={formId}>`/`<button type="reset" form={formId}>` work
  with JavaScript disabled, exactly like a submit button written inside
  the form. The optional client module adds only a dirty/clean visual
  distinction (an `is-dirty` class, a `data-dirty-label`/`data-clean-label`
  status-text swap on `input`/`change`/`reset`) — it never hides or
  disables the buttons, and deliberately adds no `beforeunload` guard (see
  the client module's own docblock for why: the dirty flag has no signal
  for "the page's own async save actually succeeded", so a leave-guard
  keyed off it would still warn right after a successful save). Buttons
  reuse the shared `.btn`/`.btn-primary` classes rather than a bespoke
  button, and the bar's own surface is a plain `--color-surface` card, so
  the existing global `:focus-visible` ring needs no override.
- `commerce-settings.astro` adopts the bar for its two SETTINGS forms
  (`#store-settings-form`, `#commerce-features-form`), removing each
  form's own inline submit button so the bar's button is the one primary
  submit control — the same "one submit control per form" resolution
  `media-lenterakalteng`'s adopting screens used for the same
  `admin-form-client.ts` submit-lock interaction, reached here by looking
  the bar's button up through the new client module's own
  `commerceSaveBarButton(formId)` (this module's own file, so the upstream
  `admin-form-client.ts` never needed a matching export). Each form is
  wrapped, together with its own bar, in a shared block ancestor
  (`#store-settings-section` new; `#commerce-features-section` already
  existed) — `position: sticky; bottom: 0` is scoped by that containing
  block, so each bar sticks only while ITS OWN section is in view and the
  two bars never overlap. `#webhook-endpoint-create-form` is a CRUD create
  form, not a settings form, and keeps its own inline button unchanged.
- The webhook endpoints table joins the shared `data-table`/
  `data-table--stack` convention every other commerce table already uses:
  a `data-table-scroll` wrapper, a `<caption>` reporting a real count via
  the plural translator, `data-label` on every cell, the action cell
  wrapped in `.row-actions` and marked `stacked-block`, and an
  `.empty-state` block when a tenant has minted no webhook endpoint yet
  (there was previously no empty state at all).
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised
  259,000 -> 261,000 B (measured 260,541 B) for the new component's scoped
  stylesheet and the page's larger client script; docblock entry added in
  the same style as every prior commerce raise.
- New msgids: `"Saved"`, `"Unsaved changes"`, the `"{count} webhook
  endpoint"`/`"{count} webhook endpoints"` plural pair, `"No webhook
  endpoints yet"`, and `"Webhook endpoints created for this tenant will
  appear here."` — English + natural Indonesian. Both settings forms'
  save/reset labels reuse the screen's EXISTING `"Save store settings"`/
  `"Save features"`/`"Reset"` catalogue entries rather than a new generic
  `"Save changes"` string, since a page with two bars benefits more from
  each one naming what it saves.
- Tests: `apps/cms/tests/commerce-settings-save-bar.test.ts` — pure client
  helper tests (`resolveStatusText`, no `.disabled =`/`.hidden =`
  assignment, no `beforeunload` listener) plus the static contract of
  both the component (no-JS-safe buttons, no inline style/script, shared
  button classes) and the page (bar adoption, one submit control per
  form, each bar's section wrapping, the webhook table's stacking
  convention and empty state).

No other commerce admin screen is touched by this change.

## [0.13.1] — 2026-09-27

### Apply Debian security updates in the storefront runtime image

`apps/storefront/Dockerfile`'s `runtime` stage is `FROM oven/bun:${BUN_VERSION}-slim`, a
Debian base that only carries the package versions current the day that tag
was cut. A trivy scan of `oven/bun:1.4.2-slim` (27 Sep 2026, `--severity
CRITICAL`) found three CRITICAL CVEs — CVE-2026-13221, CVE-2026-42496,
CVE-2026-8376 — all in `perl-base` 5.40.1-6, all fixed by Debian security in
5.40.1-6+deb13u1.

- The `runtime` stage now runs `apt-get update && apt-get upgrade -y
  --no-install-recommends && rm -rf /var/lib/apt/lists/*` before `USER bun`,
  closing these (and future Debian-security fixes) on every rebuild rather
  than waiting on `oven/bun` to re-cut the base tag.
- Only the `runtime` stage changes; `deps` and `build` are untouched.
- `docs/deployment.md`/`.id.md` describe the updated runtime stage.
- New test: `tests/storefront-dockerfile-security-updates.test.mjs` asserts
  the upgrade-and-cleanup RUN precedes `USER bun`.

## [0.13.0] — 2026-09-27

### The primary nav is now actually visible above 720px

`Header.astro` (and `NavBerita.astro` on a `berita`-profile page) put the
primary navigation inside a `<details>`/`<summary>` disclosure and relied on
author CSS to show it as a plain horizontal nav above the mobile breakpoint.
That never worked: a *closed* `<details>` hides everything but its
`<summary>` through the UA stylesheet's own `::details-content` rule, which
no CSS on the hidden content's children can override — so the primary nav
was invisible above 720px, in every browser, in all three `SITE_PROFILE`s
(issue #230).

The fix renders the same nav array twice — an always-open desktop
`.primary-nav` and the pre-existing mobile `<details>` copy — and lets
`global.css` show exactly one of the two by viewport width, `display:
none`-ing the other out of the accessibility tree so a screen reader still
meets exactly one "Navigasi utama" landmark. No JavaScript is involved,
keeping issue #24's no-JS mobile-nav design intact.

- A reader on any deployment of this template can now reach every primary
  nav link at desktop width — previously, only the mobile disclosure ever
  worked.
- `apps/storefront/tests/e2e/navigasi-utama.e2e.ts` is new regression
  coverage: at 1440px it asserts the desktop nav is visible and
  keyboard-focusable, and that exactly one "Navigasi utama" landmark is
  accessible at a time; at 360px it asserts the desktop copy is hidden and
  the disclosure toggle still opens the mobile nav. Run for all three
  build profiles.

### Local/server CI runner with exact-SHA commit statuses (#225 part 1)

The owner decided to move this workspace's CI off GitHub Actions entirely. This is part 1: `tools/ci/` reproduces every leg `.github/workflows/{ci,template-init-smoke,e2e,codeql}.yml` runs today, one-to-one, as twelve `local-ci/*` commit-status contexts reported against the exact SHA each leg ran at — see [ADR-0021](docs/adr/0021-zero-github-actions-local-ci-with-exact-sha-statuses.md).

- `bun run ci` runs all twelve legs against HEAD inside a disposable `git worktree`, never mutating the developer's own checkout; `bun run ci:pr -- <n>` does the same for a pull request, refusing fork PRs unless `--allow-fork` is given explicitly.
- `bun run ci:watch` polls open PRs and skips any (repo, PR, head SHA, CI-definition version) already recorded; `tools/ci/systemd/` documents the systemd user timer that runs it every 10 minutes (not installed by this change).
- Every leg fails closed if the running Bun does not match the root `package.json`'s pin; every log/evidence file is redacted for tokens and DSN passwords before it touches disk.
- The `local-ci/security` leg runs the CodeQL CLI, gitleaks (pinned by digest), and `bun audit`, checked against a committed `tools/ci/security-baseline.json` seeded with this repository's nine already-dismissed GitHub code-scanning alerts (quoting each one's own dismissal reason) plus one further entry for a genuine new-code finding this leg's own first run surfaced in `tools/ci/lib/lock.ts`.
- `.github/workflows/*.yml` are **not removed** by this change — see the ADR's "Migration sequence" for why branch protection moves to `local-ci/*` first, in a follow-up PR.

### Local CI runs every leg with `CI=true`, as GitHub Actions did

GitHub Actions set `CI=true` for every step, and both Playwright configs key
their CI behaviour off it. Without it, the local e2e legs silently ran
without `forbidOnly` (a stray `test.only` would have skipped the rest of the
suite and still passed), without the one retry for a flaky
`Page.captureScreenshot` protocol error, and without the HTML report the leg
keeps as evidence. `tools/ci/lib/orchestrate.ts` now sets it once, after the
Bun pin check, for every leg.

### Build, sign, and publish release images and GitHub Releases from a trusted release host

Issue #225 part 2 (zero-GitHub-Actions policy). `tools/release/images.ts` and `tools/release/publish.ts` (`bun run release:images`, `bun run release:publish`) replace what `.github/workflows/images.yml` and `.github/workflows/release.yml` do — building and pushing `apps/cms`'s `runtime`/`jobs` images to GHCR, signing each pushed digest with cosign, scanning with trivy (fail-closed on `CRITICAL`), exporting SBOMs, and publishing the matching GitHub Release — from a release host `awcms-one` itself controls, rather than a GitHub-hosted runner.

Neither workflow file is removed by this change; both keep running until a later change disables GitHub Actions at the repository level and migrates the required-status-check contexts (issue #225's own remaining steps).

- [ADR-0023](docs/adr/0023-release-images-are-built-signed-and-published-from-a-trusted-release-host.md) documents the new cosign-key trust root, why it supersedes ADR-0020's GitHub-native attestation for images published from here on, and the honest assurance-level trade-off.
- [`docs/rilis.md`](docs/rilis.md) is the full release runbook, including how to rehearse the whole publish path against a throwaway local registry without touching GHCR or a production key.
- New root env vars: `GHCR_USER`, `GHCR_TOKEN`, `COSIGN_KEY`, `COSIGN_PASSWORD`, `COSIGN_PUBLIC_KEY`, `RELEASE_EVIDENCE_DIR`, `RELEASE_DANGEROUSLY_SKIP_ANCESTOR_CHECK`, `RELEASE_GITHUB_TOKEN` — all documented in root `.env.example`.
- An owner running the first real `--publish` needs a `COSIGN_KEY`/`COSIGN_PUBLIC_KEY` pair provisioned on the release host and a `GHCR_TOKEN` scoped to `write:packages` only — neither exists yet as a repository secret, by design (this tool never generates a signing key on the fly).

### Remove GitHub Actions; required contexts are now `local-ci/*` (#225 part 3, closes #225)

The owner's zero-GitHub-Actions decision (ADR-0021), started in part 1 (`tools/ci/`) and part 2 (`tools/release/`, ADR-0023), is now complete: every root workflow is deleted and GitHub Actions no longer executes anything in this repository.

- Removed `.github/workflows/{ci,codeql,e2e,images,release,template-init-smoke}.yml` and `.github/dependabot.yml` (its only ecosystem, `github-actions`, is now meaningless).
- Added `tests/tanpa-github-actions.test.mjs` — a root gate test that fails if a workflow file ever exists again under root `.github/workflows/`, and explicitly excludes `apps/cms/.github/**` (upstream's own subtree files, inert here since GitHub only reads a repository's own root `.github/workflows/`). Subsumes issue #224's workflow-guardrail requirement.
- Fixed every test/tool that read a now-deleted workflow file: `tests/versi-toolchain.test.mjs` now checks `tools/ci/lib/orchestrate.ts`'s Bun-pin enforcement instead of a `bun-version:` line; the test that guarded `.github/dependabot.yml`'s own shape is removed with the config file it guarded; several tools/tests updated their comments to point at the `tools/ci/`/`tools/release/` successors instead of claiming current GitHub Actions behaviour (artifact uploads, automatic tag-push publication).
- `docs/template.md` confirms and documents that `tools/template-init/**` never generates or references workflows — a derived repository starts with zero root GitHub Actions workflows too, and runs `bun run ci`/`ci:watch` locally or attaches its own approved CI by its own governance decision.
- Full documentation sweep (EN + ID mirrors): `AGENTS.md` (new explicit rule that GitHub Actions is not an accepted implementation path; the gates table now lists the twelve `local-ci/*` legs; the Bun-pin/Dependabot paragraphs rewritten; Definition of Done requires `bun run ci:pr -- <n>`), `README.md`, `SECURITY.md`, `docs/alur-kerja-pengembangan.md` (five old per-workflow CI sections folded into one "Local CI: the twelve legs" section, keeping each leg's promotion history for the record), `docs/pengujian.md`, `docs/deployment.md`, `docs/status.md`, `docs/template.md`, `docs/aksesibilitas.md`, `docs/responsif.md`, `docs/routing.md`. ADR-0018 and ADR-0020 keep their original decisions; each gets a short "Superseded in part by ADR-0021/0023" note (their own CI/publish *mechanism* moved, not the decision itself), and the ADR index status column reflects it.
- The twelve required status checks on `main` are now `local-ci/*` (posted by `bun run ci:pr`/`ci:watch`) instead of the old GitHub Actions contexts — branch protection was switched over in a companion change before this PR merged, so no Actions checks ever needed to run on it.

### Server-side, explicit production deployment (`tools/deploy/*.sh`, ADR-0022)

GitHub Actions could, until now, plausibly grow into the production control
plane by accident — nothing in this repository forbade a future workflow
from SSHing into production or calling a Coolify deploy API with
production credentials in its secrets, and a validated derived repository
already has exactly that shape today. This closes that gap: the ONE
canonical way to mutate production is now `tools/deploy/deploy-production.sh`
(plus its thin `deploy-remote.sh` SSH wrapper, `healthcheck-production.sh`,
and `rollback-production.sh`), invoked explicitly by an operator or agent,
never by CI.

- New root scripts: `bun run deploy:production|remote|health|rollback`.
  Fail-closed transaction (lock, exact-release resolution, clean-checkout
  check, preflight, pre-migration backup, build-or-pull, migrate, runtime
  least-privilege verification, activate, health, smoke, append-only audit
  record); a migration having run in the failed attempt blocks any automatic
  code rollback and points at the documented DB recovery runbook instead.
- New `packages/gerbang/lib/redact.mjs` + `tools/deploy/redact-log.mjs`:
  every line these scripts print, and the audit JSONL itself, is redacted
  before it reaches a terminal or disk.
- `tests/deploy-production.test.mjs` — a hermetic scenario suite; no real
  docker/git/curl/ssh/cosign is ever invoked.
- `docs/adr/0022-production-deployment-is-server-side-and-explicit.md` +
  `.id.md`; `docs/deployment.md`/`.id.md` rewritten to separate CI checks,
  artifact publication, and production deployment, with a first-time
  host-setup runbook.
- New root env vars documented in `.env.example` under "Server-side
  production deployment".

### `template:init` no longer leaks BjekMart's own phone number and address

Omitting `--kontak-telepon`/`--alamat` from `template:init` left
`DEFAULT_IDENTITY.contactPhone`/`.address`
(`apps/storefront/src/config/site.ts`) as BjekMart's own real phone number
("0851-…") and street address — `mergeSiteIdentity()`'s fallback then
published them, live, on every derived deployment's footer, its landing
contact section, and `/kontak`, whenever the CMS itself had nothing
configured for those fields (issue #233, found in production pre-cutover
checks for `ahliweb/omes-web`, fixed there in `ahliweb/omes-web#8`).

- `DEFAULT_IDENTITY` is now typed `{ contactPhone: string | null; address:
  string | null; ... }`, and `tools/template-init/rewriters.mjs`'s
  `rewriteSiteTs()` writes the bare `null` literal for whichever of the two
  fields its matching flag omits — never leaving BjekMart's own value in
  place. When a flag IS given, behaviour is unchanged: the value is written
  verbatim.
- `apps/storefront/src/pages/kontak.astro`'s "Alamat" contact card, the one unconditional
  consumer found by grepping every reader of `identity.address`/
  `.contactPhone`, now renders only `{identity.address && (...)}` — the
  same guard `Footer.astro`, `FooterBerita.astro`, and `profil/landing/
  Beranda.astro` already had. No other BjekMart-specific contact surface
  (WhatsApp number, maps embed, social links, e-mail) was found to leak the
  same way: `whatsappNumber`/`mapsEmbedUrl`/`socialLinks` have no
  `DEFAULT_IDENTITY` fallback at all (CMS-only, `null`/empty otherwise), and
  `contactEmail` is always rewritten because `--kontak-email` is a required
  flag.
- `tests/template-init.test.mjs` asserts the null-write directly (both via
  a full `template:init` run without these flags, across all three
  profiles, and via a focused unit test of `rewriteSiteTs`), and that
  giving the flags still writes them verbatim.
  `apps/storefront/tests/kontak-fallback-null.test.ts` is a new real
  `astro build` smoke test proving `/kontak` and the footer render with no
  address/phone block — and no literal `"null"` — when both the CMS and
  `DEFAULT_IDENTITY` have nothing for either field.

### `template:init` now rewrites `bun.lock`'s root workspace name too

`template:init` rewrote root `package.json`'s `name` to a derived
deployment's own slug, but left `bun.lock`'s `workspaces[""].name` as
`"awcms-one"` — `bun install` does not touch an existing root workspace
entry to match a renamed manifest, it just reports "no changes". `bun run
check:lockfile` (`tools/cek-lockfile.mjs`) then failed in every derived
repository with "lockfile entry name = \"awcms-one\", package.json name =
\"<slug>\"" (issue #227, first hit in `ahliweb/omes-web`).

`tools/template-init/rewriters.mjs`'s new `rewriteBunLock()` targets ONLY
that one field, anchored on the fixed JSON shape of the root workspace
entry (never on the literal value currently there, so the rewrite stays
idempotent across repeated runs with different `--slug` values, and never
on any other workspace's own `name`). This is a single-field string
replacement, never a lockfile regeneration — `rm -rf node_modules bun.lock
&& bun install` would re-resolve every dependency and could drift resolved
versions in a derived repo's very first commit.

- A repository derived from this template now passes `bun run
  check:lockfile` right after `template:init` runs, with no manual `sed`
  workaround.
- `tests/template-init.test.mjs` asserts the rewrite happened, that every
  other workspace's own name survives untouched, that `bun run
  tools/cek-lockfile.mjs` actually passes against the rewritten pair, and
  that a second run with identical flags (and a third run with an
  unrelated flag change) leaves it correctly idempotent.

## [0.12.0] — 2026-09-24

### Align the root-owned Bun pin to 1.4.2

The #210 subtree sync left a root-owned toolchain drift: root `package.json`
still pinned `packageManager: "bun@1.4.0"`/`engines.bun: ">=1.3.0"` while the
embedded `apps/cms/package.json` (a leftover from before the subtree embed,
not part of this pin) already read `bun@1.4.2`, and every root workflow that
installs Bun (`ci.yml`, `template-init-smoke.yml`, `e2e.yml`, `images.yml`,
`release.yml`) still requested `1.4.0`. Two Bun patch versions coexisting in
one monorepo makes local/CI reproduction less deterministic.

- Raised the authoritative root pin to `bun@1.4.2`: `package.json`'s
  `packageManager`, and `bun-version: "1.4.2"` in every job of every root
  workflow above.
- `engines.bun` moved from `>=1.3.0` to `>=1.4.2` — its meaning stays a floor,
  not an exact pin (it also gates `apps/storefront`'s own `bun install` and
  any contributor's local Bun, where "at least this new enough" is the
  actual requirement), only its value moved up alongside the rest.
- Corrected AGENTS.md's (and its Indonesian mirror's) "Configuration and
  toolchain" bullet, which had stated the pin as living in "three places"
  naming only `ci.yml` — already an undercount before this change, since
  `release.yml`'s own `bun-version` job existed and was not named. The rule
  now names the actual, current set of root workflows that install Bun
  instead of a fixed count, and a workflow that starts installing Bun in the
  future is expected to join that list in the same change that adds its
  `bun-version` line.
- No lockfile content changed: this repository's local Bun runtime is
  already 1.4.2, so `bun install` and `bun run check:lockfile` were exercised
  under that same version and `bun.lock` came back byte-identical.

Astro/Playwright/Changesets updates that arrived through #210 remain that
subtree sync's own scope and are untouched here; this change is root-owned
toolchain alignment only (issue #211).

### Encrypted backup assurance and restore drills, integrated into the production topology

`compose.production.yaml` gains three profile-gated services — `backup`, `restore-drill`, `offsite-copy` — that reuse upstream `apps/cms/deploy/backup/*.sh` (issue #210, ADR-0123) through this repository's own distinct `awcms_setup`/`awcms_app`/`awcms_worker` identities, rather than forking or reimplementing that tooling. `docker/backup/Dockerfile` supplies only the binaries (`age`, `rsync`, `openssh-client`) those scripts' own README already says a runner image needs, on top of the same `postgres:18.4` the `postgres` service runs. `ops/run-backup-compose.sh` and `ops/awcms-one-backup.crontab` give the host-cron scheduling path.

- Backups are `age`-encrypted with an HMAC-SHA256-authenticated manifest; a local-only backup is never reported as a successful off-site copy.
- `restore-drill` has a hard-coded command with no `--target` code path anywhere in it — structurally incapable of targeting a production database, not merely documented as a drill. A real disaster-recovery restore stays a manual, confirmed runbook step, never a compose service.
- Validated end to end against a disposable PostgreSQL with synthetic data: create → backup → encrypt → manifest → off-site copy (a disposable SSH test target) → restore-drill into an isolated scratch database → schema/RLS integrity verification → measured RTO/RPO, plus five fail-closed paths (wrong/missing key material, tampered manifest, corrupted backup, unavailable off-site destination, unsafe restore target).
- `docs/deployment.md`'s new "Backup assurance" section (and its Indonesian mirror) is the operator runbook; `docs/status.md` removes its "at-rest backup encryption" gap now that the capability is documented and validated.

### Test awcms-one's deployment/migration boundary around the synchronized `omes_control` module

Issue #210 pulled upstream's `omes_control` domain module into `apps/cms`
(`sql/154`-`sql/158`, `awcms`'s own ADR-0122). Upstream already tests that module's own unit
and application semantics; issue #212 adds the AWCMS-One-specific integration
boundary around it — deployment/migration shape this repo owns, not a re-test
of upstream's own coverage, and no OMES/Hermes runtime-execution behaviour
(issue #146 moved that ownership to `ahliweb/omes` on purpose).

- `apps/cms/tests/integration/omes-control-deployment-boundary.integration.test.ts`
  (12 tests, real PostgreSQL): `154`-`158` and the full commerce `901`-`934`
  range apply to one clean database with no numeric-prefix collision and a
  migration ledger that matches the files on disk (ADR-0015's reserved-range
  rule); `awcms_setup`/`awcms_app`/`awcms_worker` are three distinct roles on
  a migrated cluster, matching `compose.production.yaml`'s three DSNs; all
  eight `omes_control` tables carry RLS both `ENABLE`d and `FORCE`d;
  cross-tenant reads/writes on `omes_control` data fail closed; a freshly
  migrated tenant holds zero `omes_control` role-permission grants
  (default-deny survives deployment); existing commerce RLS/tenant isolation
  stays green alongside the new module; and, as the required **negative
  test**, deliberately re-granting `awcms_worker` the exact `INSERT`/`UPDATE`
  privileges `sql/156` revoked is caught by the least-privilege assertion
  (with an over-grant message naming the table and both verbs), then reverted
  and re-verified passing.
- `apps/cms/tests/omes-control-execution-boundary.test.ts` (DB-free, 2 tests):
  no source file under `src/modules/omes-control/` or
  `src/pages/api/v1/omes/` imports `child_process`/`ssh2`, calls
  `Bun.spawn`, or calls a raw `exec`/`execSync` — the module stays a
  tenant-scoped control-plane record store, never a shell/SSH executor.
- Both suites run in the existing DB-backed `check-cms` CI leg (`apps/cms`'s
  own `bun test tests/integration/` step and its plain `bun test`
  respectively) — no second migration/test pipeline was added, and root
  `bun test` remains PostgreSQL-free.
- `docs/pengujian.md`/`.id.md` document the new coverage under `check-cms`'s
  section.

### Promote CodeQL to a required pull-request status check

CodeQL (issue #184) ran on every push and PR for a full triage cycle
(issue #206) with a green track record and no un-triaged findings — the
probation condition set when it was introduced by PR #194. That
prerequisite is now satisfied, so it is promoted from advisory to a
required merge gate on `main` (issue #214).

- `main`'s branch protection now requires `Analyze (javascript-typescript)`
  — the CodeQL workflow's own job-status check (app: GitHub Actions) —
  additively, alongside the eleven contexts issue #215 had already
  established. All eleven survive unchanged; `enforce_admins` and `strict`
  are untouched.
- **Not** the sibling `CodeQL` check (app: GitHub Advanced Security, the
  code-scanning-results check posted only once a SARIF upload succeeds):
  verified from a real PR's check-runs that the job-status check is the
  one that fails closed on a workflow/analyzer failure, which is what a
  required security gate needs — the results check cannot represent an
  analyzer crash that never got far enough to upload a SARIF at all.
- `security-extended`, `apps/cms/**` in scope, the weekly schedule,
  SHA-pinned actions, and least-privilege workflow permissions are all
  unchanged. `security-and-quality` is deliberately not made
  merge-blocking — a separate signal/risk decision, out of scope here.
- Documentation and workflow comments that described CodeQL as "not
  required" are updated: `AGENTS.md`/`AGENTS.id.md`, `SECURITY.md`/
  `SECURITY.id.md`, `README.md`/`README.id.md`, `docs/status.md`/
  `docs/status.id.md`, `docs/alur-kerja-pengembangan.md`/`.id.md`, and
  `.github/workflows/codeql.yml`'s own comments.

### Promote the Playwright e2e matrix to required status checks

`.github/workflows/e2e.yml` (issue #183) was introduced on a deliberate
probation period: a real-browser suite carries a different flake risk than
a type-check or unit test, so it started as advisory only, pending a
proven, deterministic run history.

That bar is now met. Issue #215 reviewed the post-introduction run history
(`gh run list --workflow e2e.yml`) and found at least seven consecutive
green runs across #197/#202/#203/#204/#207/#208/#209, with no observed e2e
failure in any run since the workflow was introduced. The exact
`e2e (toko)`/`e2e (berita)`/`e2e (landing)` contexts were verified against
a real PR's checks (`gh pr checks`, `gh api .../check-runs`) rather than
inferred from the workflow file, and all three are now added to `main`'s
branch protection **additively** — every previously required check
(`check-cms`, the three `Check (*)` legs, and the four
`template-init-smoke` legs) is preserved, and `enforce_admins` stays on.

- `main`'s required status checks go from eight contexts to eleven.
- A pending or failing `e2e (toko)`/`e2e (berita)`/`e2e (landing)` leg now
  blocks a PR merge, the same as any other required check.
- No test scope, assertion, or screenshot behaviour changed — this is a
  branch-protection and documentation change only.
- `.github/workflows/e2e.yml`'s own comment, `AGENTS.md`, `README.md`,
  `docs/status.md`, and `docs/alur-kerja-pengembangan.md`/`docs/pengujian.md`
  (plus their Indonesian mirrors) no longer describe this workflow as
  optional.

### Sync the `apps/cms` subtree from upstream `8c64528d` to `2d29a446`

`apps/cms` is `ahliweb/awcms` embedded via `git subtree` (see `AGENTS.md`'s "The
subtree embed"). This pulls the 14 upstream commits that landed since the last
sync (issue #170), full-history, with a merge commit (issue #210).

- The `omes_control` domain module (26th registered module) — host fleet
  lifecycle, worker enrollments, desired-vs-observed deployments, an
  allowlisted safe-operation surface, a worker job dispatch queue, health/
  backup/audit projections — arrives in the embedded tree via migrations
  `sql/154`-`sql/158`. Its worker grant was narrowed in the same range
  (`sql/156`) to `SELECT`+`DELETE` on all eight of its tables.
- `commerce`'s own reserved migrations remain `sql/901`-`sql/934`, unaffected
  and unrenumbered by the sync (ADR-0015).
- The `identity-access` `AccessAction`/high-risk-action unions, the module
  registry (`apps/cms/src/modules/index.ts`), and the two worker/subject-data
  grant matrices in `apps/cms/scripts/security-readiness.ts`/`apps/cms/
  scripts/subject-data-coverage-check.ts` overlapped this delta and were
  resolved by keeping BOTH lineages (this platform's `commerce` additions and
  upstream's `omes_control` additions), not by choosing one side.
- Generated artifacts (`apps/cms/docs/awcms/api-reference.md`, `apps/cms/
  docs/awcms/repo-inventory.md`, `apps/cms/docs/awcms/module-composition-
  inventory.json`, `apps/cms/scripts/README(.id).md`, `apps/cms/docs/
  PROJECT_STATE(.id).md`'s inventory table) were regenerated from the merged
  registry rather than hand-merged, and the Indonesian mirrors touched by the
  merge were re-translated and re-stamped.
- Upstream also bumped Astro to 7.3.2, `@types/bun` to 1.4.2, `@changesets/
  cli` to 3.0.3, and `@playwright/test` to 1.63.0 (all `apps/cms`-scoped
  devDependencies/dependencies) and hardened PostgreSQL backup encryption/
  manifests/restore drills and the Graphify/Obsidian knowledge workflow
  inside the embedded tree — see `apps/cms/docs/adr/` for upstream's own ADRs
  once read there; this repository does not yet claim any of that as part of
  its own deployment contract (backup integration into this repo's
  production topology is issue #213's separate scope).

No OMES route or UI was added to `apps/storefront`, in any profile — OMES
execution/runtime ownership stays in `ahliweb/omes`.

Running the DB-gated integration suite as part of this sync's own validation
(not something a subtree pull by itself would touch) surfaced one pre-existing
defect, already present on the sync's own merge base and unrelated to the
upstream delta: `commerce.pos.create`'s module descriptor and its `sql/932`
seed disagreed on the permission's description text. Fixed in the same PR by
moving the descriptor to match the applied, checksum-pinned migration.

- Verified on a real PostgreSQL 18.4: migrations `sql/001`-`158` plus
  `commerce`'s `901`-`934` apply forward-only from a clean database (192
  applied), re-running `db:migrate` is a no-op (192 skipped, no checksum
  drift), `FORCE RLS` holds on all 8 `omes_control` and all 38 `commerce`
  tables, and `apps/cms/tests/integration/` passes against it (774 tests).
- Verified `toko`/`berita`/`landing` all still pass `bun run check` under
  their own `SITE_PROFILE`.

## [0.11.1] — 2026-09-24

### First CodeQL triage: dismiss the false positives, record the standing rules

Thirteen of the fifteen CodeQL alerts open on `main` after issue #184 were false
positives, won't-fix, or test-only findings, each verified against the actual
flagged line before being dismissed via the code-scanning API with a reason —
not accepted or rejected on the tool's word alone.

- Dismissed: `js/insufficient-password-hash` ×3 (a SHA-256 hash over a
  `randomBytes(32)` token is not a password hash; `computePkceChallengeS256` is
  RFC 7636 §4.2, which mandates SHA-256), `js/file-access-to-http` ×4 and one
  `js/clear-text-logging` (`tools/seed-cms.ts`'s own purpose — reading local
  seed data and printing a one-time generated password for its operator),
  `js/file-system-race` ×3 (single-user local tooling, or test-only), and one
  each of `js/reflected-xss` and `js/incomplete-url-substring-sanitization`
  (both test-only, not production code paths).
- Left open, on purpose: two `js/clear-text-logging` alerts on
  `apps/cms/scripts/commerce-deploy-preflight.ts` — real findings, fixed as
  code by a sibling change rather than dismissed here.
- `SECURITY.md` gains a "CodeQL triage" section naming where alerts appear, why
  `security-extended` stays the query suite, how an `apps/cms/**` alert is
  triaged (upstream's tree vs. this repo's own `commerce` module), the
  dismissed rule IDs, and the two standing rules above so a future reader does
  not re-litigate them. `docs/alur-kerja-pengembangan.md`'s `codeql` workflow
  section now cross-links it instead of stating a since-outdated "no triage
  playbook yet".

Both changed governance documents ship their Indonesian mirror in this same
change (`bun run docs:i18n:stamp`).

### `commerce:deploy:preflight` redacts credential-shaped values before printing

CodeQL's first triage after the production-preflight work (#184) flagged two
`js/clear-text-logging` alerts on `apps/cms/scripts/commerce-deploy-preflight.ts`:
the two paths that echo a delegated script's captured child-process stderr
print a value CodeQL taints back to `process.env`. Neither path was actually
printing a credential today, but the property was only true by hand-checked
convention in a script whose output runs through deploy pipelines with
retained logs.

- A single exported `redact()` helper now masks a `postgres://user:pass@host`
  DSN's password, a bearer/API-token-shaped value, and the whole value of any
  env variable whose NAME matches `/(PASSWORD|SECRET|TOKEN|KEY|DSN|DATABASE_URL)/i`.
- Applied to every string the script actually prints — `printResult`, the
  `main()` startup banner, and both captured child-process stderr/stdout
  tails — so nothing bypasses it. A benign value (a provider name, a role
  name, a plain URL) passes through unchanged, unit-tested alongside the
  three masked shapes in `apps/cms/tests/commerce-deploy-preflight.test.ts`.
- `docs/deployment.md` (+ its Indonesian mirror) now says what the preflight
  prints and what it redacts.

## [0.11.0] — 2026-09-23

### CODEOWNERS, a PR template, and issue forms

Contribution routing had no structure: no `CODEOWNERS` to route review requests, no PR template to put `AGENTS.md`'s Definition of Done in front of a contributor (human or agent) at the exact moment they open a PR, and no issue forms to separate the three shapes this repo's own history actually produces — a bug report, a feature request, and a `git subtree pull` of `apps/cms` from `ahliweb/awcms`, which carries its own checklist nothing else was reminding anyone of.

- `.github/CODEOWNERS`: `@ahliweb` (the repo's single user-account owner — not an org, no team syntax) as the default, plus explicit routing lines for `apps/cms/`, `.github/`, `packages/gerbang/`, `tools/`, and `docs/adr/`. Advisory only — branch protection does not require a code-owner review, so this drives GitHub's own routing UI, not a merge gate.
- `.github/pull_request_template.md`: Summary, linked issue, how it was verified, and a checklist mirroring `AGENTS.md`'s Definition of Done in substance — short enough to actually fill in.
- `.github/ISSUE_TEMPLATE/`: `bug_report.yml` and `feature_request.yml` (both with an area dropdown covering storefront/cms-commerce/cms-upstream/tooling-gates/docs/deployment), `upstream_sync.yml` (upstream commit/PR, reason, and a checklist naming the documented local divergences by path), and `config.yml` (blank issues off in the web chooser only — `gh issue create` and the API, which is how this repo's own epics get opened, are unaffected; a contact link routes vulnerability reports to a private GitHub Security Advisory, per `SECURITY.md`).
- `CONTRIBUTING.md` (+ `.id.md`): the contribution flow now points at the issue forms and the PR template, and a new "Code ownership" section explains what `CODEOWNERS` does and does not gate.

No code, gate, or runtime behaviour changes — this is contribution-process scaffolding.

### GitHub Releases are published from CHANGELOG.md on tag push

Ten release tags (`v0.1.0`–`v0.10.0`) existed with zero GitHub Release
objects behind them — a template user landing on this repo's own GitHub page
saw no release notes at all, even though every one of those tags already has
a perfectly good entry sitting in `CHANGELOG.md`. Writing the Release by hand
is exactly the kind of mechanical, easily-postponed step `tools/rilis.mjs`
already exists to take off a maintainer's plate for the rest of a release —
this closes the one part it did not yet cover.

- **`packages/gerbang/lib/changelog.mjs`** (new, pure, unit-tested): reads one
  version's section out of a `CHANGELOG.md`-shaped document, refusing —
  rather than silently mis-splitting — when a `##` heading has drifted from
  the one shape (`## [X.Y.Z] — <date>`) every version heading relies on.
- **`tools/rilis-catatan.mjs`** (new): the CLI shell around it — prints one
  version's section to stdout, accepting `v0.10.0` or `0.10.0`, exiting
  non-zero with a clear stderr message when the version is missing or the
  file is malformed. `tests/rilis-catatan.test.mjs` covers the parser
  directly (middle/first/last section, missing version, optional `v`
  prefix, CRLF, heading-format drift) and the CLI's own exit-code contract.
- **`.github/workflows/release.yml`** (new): `push: tags: ['v*']` plus a
  `workflow_dispatch` `tag` input, `permissions: contents: write` only.
  Extracts the pushed version's notes with the tool above and runs
  `gh release create --verify-tag`, marking `--latest` only when that tag is
  the highest `v*` semver (`git tag --sort=-v:refname`, the same comparison
  `tools/rilis.mjs` itself already relies on) — or `gh release edit` when a
  Release already exists, so a `workflow_dispatch` backfill or a re-publish
  is idempotent rather than failing. The tag is validated against
  `^v[0-9]+\.[0-9]+\.[0-9]+$` and only ever reaches a shell script through
  `env:`, never spliced into `run:` as a `${{ }}` expression, to close off
  script injection through a hostile tag name or dispatch input.
- **`tools/rilis.mjs`**: its printed next steps after `--apply` now say that
  pushing the tag publishes the GitHub Release automatically, and how to
  back-fill or re-publish one via `workflow_dispatch`.
- Docs: `docs/alur-kerja-pengembangan.md`'s "The release cut" section and
  `AGENTS.md`'s "Changesets and releases" section now describe the publish
  step, both with their Indonesian mirrors re-stamped.

After this merges, the manager backfills Releases for `v0.1.0`–`v0.10.0` by
dispatching this workflow once per tag.

### Publish `apps/cms`'s runtime/jobs images to GHCR, with SBOM and provenance

Every production deploy re-ran `bun install --frozen-lockfile` and a full `apps/cms`
build on the machine serving traffic, with nothing attestable behind the tag a
rollback would name. `apps/cms/Dockerfile.production`'s `runtime` and `jobs`
targets are content-independent — a pure function of a commit, unlike the
storefront's own image, which bakes a tenant's live catalog/news content at
build time using the CMS owner token as a BuildKit secret. That asymmetry is
why only the CMS images are published here (see [ADR-0020](docs/adr/0020-publish-only-the-cms-images-to-ghcr-with-sbom-and-provenance.md)
for the full reasoning and the rejected alternatives — publishing the
storefront too, a runtime-building storefront container, a third-party
registry).

- `.github/workflows/images.yml` (new, not a required check) builds both
  targets and, on a `v*` tag push or an explicit `workflow_dispatch` with its
  `push` input checked, publishes `ghcr.io/<owner>/<repo>-cms` and
  `-cms-jobs` — semver + sha tags, an SBOM, and a provenance attestation
  verifiable with `gh attestation verify`. It builds (never pushes) on a
  `pull_request` touching `apps/cms/**`/`apps/storefront/**`/
  `compose.production.yaml`, and separately proves `apps/storefront/Dockerfile`
  still builds, per `SITE_PROFILE`, against this repo's own stub CMS.
- `compose.production.yaml`'s `cms`/`jobs`/`migrate` services read their
  image name from `AWCMS_ONE_CMS_IMAGE`/`AWCMS_ONE_CMS_JOBS_IMAGE`, defaulting
  to today's local-build names — an operator can now point a deployment at a
  published tag instead of building on the deploy host, or change nothing.
- `docs/deployment.md` gains a "Published images" section (pulling via the
  new env vars, verifying the attestation/SBOM, GHCR package visibility) and
  corrects a stale "not built" note that pre-dated this pipeline; `AGENTS.md`'s
  "Not here yet" list is updated the same way. ADR-0019 itself is left
  untouched — it is cited from ADR-0020, not amended.

### Repository settings hardening: admin enforcement, conversation resolution, template-init-smoke required

Issue #182 closed a gap between what `main`'s branch protection actually enforced and what a maintainer merging solo could still get away with: until now, an administrator (the only role that ever merges here) could push past a red or pending required check, and a review thread could be left unresolved at merge time. Neither is a defect a reviewer would catch, because both only matter on the one PR where someone is in a hurry — exactly when a mechanical gate is worth more than a habit.

- `enforce_admins` is now on: an administrator merging `main` is held to the same required-status-check bar as anyone else.
- `required_conversation_resolution` is now on: every review conversation on a PR must be marked resolved before it can merge.
- All four `template-init-smoke` legs (`toko`, `berita`, `landing`, `root-suite`) are now required status checks, alongside the existing `check-cms`/`Check (toko)`/`Check (berita)`/`Check (landing)` four — the workflow has run green on `main` with no path filter since issue #147's job split, so the promotion this document always described as pending has now happened.
- Secret scanning and push protection were confirmed on; two additional toggles (`secret_scanning_non_provider_patterns`, `secret_scanning_validity_checks`) were attempted but remain `disabled` — they appear to require a GitHub Secret Protection licence this user-owned public repository cannot enable. Documented as unavailable rather than claimed as enabled.
- The repository wiki was disabled after confirming it held nothing (`ahliweb/awcms-one.wiki.git` did not exist) — this repository's documentation already lives under `docs/**`.
- `.gitignore` now ignores `/redesign/`, so a local design-source drop (e.g. an unpacked redesign zip used as reference input) is never accidentally staged.

No code, schema, or runtime behaviour changes. `docs/alur-kerja-pengembangan.md`, `AGENTS.md`, `README.md`, and `docs/template.md` (each with its Indonesian mirror) are updated to match the settings as verified, with the `gh api` commands to re-verify them.

### `audit:graf` fails once the root knowledge graph drifts too far from the tree

`graphify-out/` was last regenerated 2026-09-20, before v0.10.0's storefront
redesign — `audit:graf` verified the corpus was self-consistent but never
that it still described the current code, and CI has no `graphify` on `PATH`
to regenerate it itself.

- `audit:graf` now diffs `graphify-out/manifest.json`'s recorded per-file MD5
  (`graphify`'s own `ast_hash` — verified reproducible with plain
  `node:crypto`, no `graphify` install needed) against the current working
  tree, and fails once more than `MAX_STALE_FILES` (40) files show up
  changed/added/removed since the graph was last built — content-based, not
  git history, so it works under CI's possibly-shallow checkouts.
- `packages/gerbang/lib/graf-checks.mjs` gains the pure counting logic
  (`diffManifestStaleness`, `checkStaleness`, `md5Hex`,
  `manifestExtensions`, `inScopeCandidates`), unit-tested directly in
  `tests/graf-checks-staleness.test.mjs` (under/at/over the bound,
  added/removed in isolation) with the runner's wiring proven end-to-end in
  `tests/audit-graf.test.mjs`.
- The root graph is regenerated (`bun run knowledge:graph:update`,
  `--code-only`, `apps/cms/` still excluded) and every one of its 94
  communities carries a human-chosen name — the graph is at parity with the
  tree as of this change.

### CodeQL code scanning for JavaScript/TypeScript

Issue #184 (part of epic #179) adds GitHub CodeQL code scanning alongside the secret scanning + push protection and Dependabot security updates already enabled on this repository (issue #182).

- `.github/workflows/codeql.yml` — a new, separate workflow (`javascript-typescript`, `build-mode: none`) on push to `main`, every pull request, a weekly schedule, and manual dispatch. `github/codeql-action/{init,analyze}` are pinned to a commit SHA (`1c5b675653bb5c22dbe9b12b556ec555138e09fd`, `# v4.38.1`, verified against `github/codeql-action`'s own tag), the job's own permissions are the least required (`security-events: write`, `actions: read`, on top of the workflow-level `contents: read`), and the query suite is `security-extended` — not upstream `ahliweb/awcms`'s own `security-extended,security-and-quality`, since this repository has no CodeQL triage playbook of its own yet.
- `.github/codeql/codeql-config.yml` excludes only generated/build/vendored output (`node_modules`, `dist`, `.astro`, `graphify-out`, generated i18n catalogs, lockfiles, vendored datasets, Playwright run artefacts) at any depth in the workspace. **`apps/cms/**` SOURCE stays in scope** — it is the code that actually runs in this deployment, even though that tree is upstream `ahliweb/awcms` embedded via `git subtree`; a resulting finding there is triaged per `SECURITY.md` (fixed here only if it is one of `AGENTS.md`'s documented local divergences or this repository's own `commerce` module, otherwise reported/fixed upstream and pulled in via the normal subtree sync).
- Not a required status check yet — promoted, if ever, only after it has run green on `main` for a while, the same bar `check-cms` and `template-init-smoke` were held to before their own promotion.
- Docs: `SECURITY.md` (+ `.id.md`) now names all three forms of automated scanning in force and how a CodeQL alert on `apps/cms/**` is triaged; `docs/alur-kerja-pengembangan.md` (+ `.id.md`) gets a new "CI: a fifth workflow, not required — `codeql`" section describing the workflow's shape and scope decision.

### Dependabot version updates for GitHub Actions and this repo's own workspaces

`AGENTS.md`'s "Configuration and toolchain" already claimed GitHub Actions are pinned to a SHA "with a `# vX.Y.Z` comment Dependabot reads to keep both in step" — but no `.github/dependabot.yml` existed, so only Dependabot *security* updates ever ran and pinned actions/dependencies never received a routine version bump.

- Adds `.github/dependabot.yml`: `github-actions` (root workflows) and `bun` (this repo's own workspaces), both monthly and grouped (minor/patch together, majors separate).
- `bun` update excludes `apps/cms/**` (`exclude-paths`) — that tree is `ahliweb/awcms` embedded via `git subtree`, and upstream owns its own dependency set and its own (inert-here) `apps/cms/.github/dependabot.yml`.
- `bun` update ignores the `bun` dependency itself — its version is pinned in three places that must move together (`packageManager`/`engines.bun`, `bun-version` in every CI job), a deliberate hand-made change, not something a single-dependency PR should touch.
- `AGENTS.md` and `docs/alur-kerja-pengembangan.md` (plus their `.id.md` mirrors) now name the real config and describe what to check on a Dependabot PR against the lockfile gate.

### A newcomer-first README, with real per-profile screenshots

`README.md` (+ `.id.md`) had grown into the same increment-by-increment chronicle `docs/status.md` (issue #188) already moved out of `AGENTS.md` — a first-time visitor to a public template had to read five increments' worth of history before reaching "how do I run this". This restructures it around what a newcomer actually needs, in order: what the platform is (one paragraph) → screenshots of the redesigned storefront per build profile → "Use this as a template" + quick start → the documentation index → running locally → architecture at a glance → gates. The chronicle itself was never deleted — it lives in [`CHANGELOG.md`](CHANGELOG.md), and [`docs/status.md`](docs/status.md) is the current-state reference both documents now point to.

- Three new images, `docs/assets/readme-{toko,berita,landing}.webp` — an above-the-fold, 1280×800 crop of each build profile's home page, generated with `apps/storefront`'s own Playwright e2e harness (issue #183) and converted to WebP at quality 80. Combined weight: ~72 KB, well inside a 600 KB budget for this change. `apps/storefront/scripts/screenshots-readme.mjs` and `apps/storefront/tests/e2e/screenshots.e2e.ts` gained three new flags/env vars (`--pages`/`E2E_SCREENSHOT_PAGES`, `--viewport`/`E2E_SCREENSHOT_VIEWPORTS`, `--above-fold`/`E2E_SCREENSHOT_FULLPAGE`) so this exact shot is reproducible with one command per profile — documented in `docs/pengujian.md`. `.github/workflows/e2e.yml`'s own full-page, every-page, every-viewport CI capture is unchanged, since it sets none of the new env vars.
- A CI status badge for `.github/workflows/ci.yml`.
- The "Gates" section now names `MAX_STALE_FILES` (40, issue #186's bounded knowledge-graph staleness check) and briefly lists the four workflows that run on every push but are not yet required status checks (CodeQL, the Playwright e2e suite, the GHCR image publish, the release publish).
- `tools/template-init/rewriters.mjs`'s `rewriteReadme` structural markers (the H1 hero span, the "Use this as a template" span) are unchanged in shape, so `bun run template:init` still rewrites this README correctly for a derived repository — verified with `bun test ./tests/template-init.test.mjs` and the `template-init-smoke` workflow.

### Remove the Dependabot `bun` ecosystem block

Dependabot's `bun` updater cannot parse this repo's `bun.lock`
(`lockfileVersion` 2 — Bun 1.4's own format): its first scheduled run
failed outright (issue #199, run 35858077848), and a monthly job that
always fails is noise that hides a real failure. `.github/dependabot.yml`
now carries only the working `github-actions` block; this repo's own
workspace dependencies (root `package.json`, `apps/storefront`,
`packages/*`) are bumped by hand until Dependabot supports lockfile v2:
`bun update`, then `bun run check:lockfile`.

- `tests/dependabot-config.test.mjs` now asserts the block is absent
  while `bun.lock`'s `lockfileVersion` is greater than 1, and reads that
  number from the lockfile itself rather than hard-coding the invariant —
  so the test flips back to requiring the block the day it would pass.
- `AGENTS.md`'s "Configuration and toolchain" and
  `docs/alur-kerja-pengembangan.md`'s "Dependency updates" (plus both
  `.id.md` mirrors) describe the manual bump workflow and how to
  re-enable the block later.

### A single current-state status page; AGENTS.md becomes working rules only

`AGENTS.md`'s "What this repo is"/"What is here today" sections had grown into an increment-by-increment chronicle that went stale the moment the next increment landed — "Increment 1 — this epic — is foundation... with no live database" was still there after five increments. History belongs in `CHANGELOG.md` and the ADR index, not in the working contract a reader consults on every task.

- New `docs/status.md` (+ `.id.md`): the single, concise, current-state reference — what exists by surface (storefront per build profile, the `commerce` module, customer accounts, external integrations, ops/deploy, the template mechanism) and the short "not here yet" list, each item linking to its own document or ADR.
- `AGENTS.md` (+ `.id.md`): the two chronicle sections are replaced with a short summary pointing at `docs/status.md`; every working rule (the subtree embed, migration ranges, build profiles, the gates, the knowledge graph, toolchain, changesets, DoD, language, the bearer-session and `ROUTE_PARITY_EXEMPTIONS` rules) is kept in substance.
- `docs/README.md` (+ `.id.md`): added a `status.md` row, fixed the ADR count (eighteen → twenty), and made the `ui-ux.md`/`aksesibilitas.md`/`responsif.md` rows describe the documents as they are now (a design system with real product imagery; automated axe-core/browser-overflow verification, not only a manual read).
- Fixed a handful of present-tense claims elsewhere that contradicted the current tree: `docs/skema-basis-data.md` citing ADR-0016 as "not yet written" (it has been since increment 4), and `docs/arsitektur.md`'s epic-chronicle opening paragraph (now points at `docs/status.md` instead).
- `AGENTS.md`'s Dependabot bullet also updated to match reality: no `bun` ecosystem block (Dependabot's updater cannot parse this repo's `bun.lock` `lockfileVersion` 2 — issue #199), workspace dependencies bumped by hand instead.

### Storefront Playwright e2e now runs in CI: axe accessibility, no-overflow checks, per-profile screenshots

`apps/storefront/tests/e2e/` (Playwright: checkout, the ad popup) never ran in CI, and `docs/aksesibilitas.md`/`docs/responsif.md` both stated their claims were verified by reading code by hand, not by a tool or a browser — stale since the 2026-09 redesign rewrote every public page's visuals (issue #183, part of #179).

- Two new spec files, deterministic only: `aksesibilitas.e2e.ts` (`@axe-core/playwright`, `wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa` tags, failing on `serious`/`critical`) and `responsif.e2e.ts` (`document.documentElement.scrollWidth` vs. `window.innerWidth` at 360px/1280px) — both walk every key page of the active build profile via the new shared `profil-halaman.ts`.
- `screenshots.e2e.ts` captures a full-page PNG per key page per viewport, uploaded as a CI artifact and never diffed against a committed baseline (cross-OS font rendering, no paid visual-diff service).
- `.github/workflows/e2e.yml`: a new workflow, a 3-leg matrix over `SITE_PROFILE` (`toko`/`berita`/`landing`), Chromium cached, actions pinned to SHA — deliberately **not** a required status check yet, matching `template-init-smoke.yml`'s own promotion path.
- `bun run screenshots:readme` (`apps/storefront/scripts/screenshots-readme.mjs`) regenerates the same screenshots deterministically from the identical harness, for a future README-images change to consume.
- `apps/storefront/tests/e2e/build-and-serve.ts` factors the build+serve harness out of `global-setup.ts` so both the Playwright run and the new script share one implementation.
- The first real run found four real `serious` axe colour-contrast violations, a genuine flex-direction bug overflowing `/produk`'s filter sidebar at 360px, and a pre-existing `<dialog>` centering bug the global margin reset had silently broken — all fixed in `apps/storefront` tokens/components, documented in `docs/aksesibilitas.md`/`docs/responsif.md`.
- `docs/pengujian.md`, `docs/aksesibilitas.md`, `docs/responsif.md` (+ `.id.md` mirrors) restate every claim as tool-verified, with each tool's own stated limits.

`bun.lock` gained `@axe-core/playwright` as an `apps/storefront` devDependency, regenerated by `bun install`.

### Fix the storefront Dockerfile smoke job's unreachable stub CMS

`.github/workflows/images.yml`'s `storefront-smoke` job has never passed:
`astro build` inside `apps/storefront/Dockerfile` failed prerendering with
`awcms could not be reached at http://localhost:4310`. The job's
`docker/setup-buildx-action` step defaulted to the `docker-container`
driver, which runs BuildKit inside its own container with its own network
namespace — so `--network host` in the build step meant that container's
host namespace, not the runner's, and the stub CMS started on the runner
(`apps/storefront/scripts/stub-awcms.mjs`) was unreachable from inside the
build.

- `storefront-smoke` now passes `driver: docker` to `setup-buildx-action`,
  so the build runs in the runner's own dockerd, where `--network host` is
  the runner's real network namespace.
- `cms-images` is deliberately left on the default `docker-container`
  driver — it pushes to a registry and uses `cache-to: type=gha`, both of
  which need BuildKit features the classic `docker` driver does not
  support.

## [0.10.0] — 2026-09-22

### Storefront redesign — account and affiliate pages

Wave 2 of the 2026-09 redesign (issue #168), built on issue #166's foundation (`.btn`, `.pill`, `.field-label`/`.is-mono`, the 42px form controls) — markup/CSS only across `apps/storefront/src/profil/toko/pages/akun/**`, `masuk.astro`, `daftar.astro`, `apps/storefront/src/styles/akun.css`, and the account scripts' own DOM-building code. The bearer-session client (`akun-sesi.ts`/`akun-klien.ts`) and every data-fetching contract are unchanged; every pre-existing `data-*` hook a test asserts on is unchanged.

- **Account shell**: an avatar tile (initials on `--bg-inverse`), the account's name/e-mail, and a "Keluar" button, plus a persistent side navigation (Ringkasan/Pesanan/Alamat/Pesan/Ulasan/Afiliasi) with `aria-current="page"` on the six account pages.
- **Ringkasan**: three stat tiles (pesanan / sedang berjalan / wishlist), computed from `akun-klien.ts` functions the client already exposes — no new endpoint. The promo-preference checkbox (issue #115) is unchanged behaviour, restyled.
- **A shared status-pill tone map** across orders/reviews/affiliate/commissions: pending → warning, paid/published/approved/completed/active → success, cancelled/expired/rejected/void/suspended → danger, processing/shipped → info.
- **Pesanan/Alamat/Pesan/Ulasan**: order rows, address cards ("Utama" pill, dashed "+ Tambah alamat"), message threads (unread pill, arrow), and review cards (mono star rating on a new `--text-rating` token scoped to `akun.css`).
- **Afiliasi**: a status pill, the referral link in a dashed mono box (a real focusable `<input readonly>`), a "Salin"/"Tersalin!" copy button (behaviour unchanged), four stat tiles, and a commission table.
- **Masuk/Daftar**: the same 42px form controls, `.field-label`, `.is-mono` phone/OTP inputs, and `.btn` submit/resend controls.

Documented in `docs/ui-ux.md`'s "Design system (2026-09 redesign)" section under a new "Account & affiliate pages, redesigned (issue #168)" heading (+ Indonesian mirror).

### Storefront redesign — commerce pages (home, catalog, product, cart, checkout, tracking, wishlist)

Wave 2 of the 2026-09 redesign (issue #167), built on the foundation issue #166 landed (`.btn`, `.pill`, `.band-inverse`, `.stepper`, `.radio-card`, `.segmented`, `.field-label`/`.is-mono`, the token scales). Markup/CSS only — every client contract (`toko-klien`, `keranjang-kontrak`, `wishlist-kontrak`, the checkout quote/order flow) is unchanged.

- **Home**: the CMS slider now renders on the inverse band as a hero card (badge, heading, copy, primary + secondary CTAs); the flash-sale strip is an amber soft band; product cards carry a price/was/discount row and a "Grosir mulai …" tier line when the product actually has a level-2 price.
- **Product card** (`ProductCard.astro`, used by home/catalog/category/related-products): a grouped badges row, price/was/discount, tier line, and a 44px wishlist heart hit area.
- **Catalog** (`/produk`, `/kategori/[slug]`): the sidebar filter card and category-tree rows are restyled (a decorative marker box beside each — still real `<a>` navigation, the documented fallback for "no multi-select client contract to add"), sort/price/stock controls use the new form primitives.
- **Product detail**: badges, price-tier table in an info-toned `.tier-box`, a `[data-wishlist]` button beside "Tambah ke Keranjang" (wired for free by the site-wide `wishlist-tombol.ts`), a notes list, description before the restyled size-chart table, and `.btn`-toned share actions. No fabricated reviews list is rendered — awcms's contract has no `GET …/storefront/reviews` (only anonymous `POST` submission), so the existing rating-average + sold-count line is the only real review data available.
- **Cart**: line cards are restyled with a `.stepper` −/n/+ control (still calling the same `updateCartLineQuantity`) and a real line-total column (`quoteLine.lineTotal`, never computed client-side), a two-column layout with the summary sticky on desktop, and a proper `.empty-state`.
- **Checkout**: a decorative (non-interactive) step-pill row kept in sync by the existing `showStep()`, `.is-mono` phone/postcode fields, and shipping/payment options restyled as `.radio-card`-style rows — all over the unchanged quote/step logic.
- **Tracking**: mono inputs, a status pill toned by the real order status, and a "Bayar sekarang" band shown exactly when the existing gateway-pending condition is true.
- **Wishlist**: an info band, and a "Ke keranjang" link beside remove — a real navigation to the product page (a `WishlistItem` snapshot carries no `minPurchase`/`maxQuantity`/`sku`, so there is no honest quantity to add directly).

Documented in `docs/ui-ux.md`'s "Design system (2026-09 redesign)" section (+ Indonesian mirror).

### Storefront redesign foundation — self-hosted type system, tokens, primitives, site chrome

Wave 1 of the 2026-09 redesign (issue #166): everything issues #167/#168/#169 (product, cart/checkout, and account/news-chrome screens) build on, landed on its own so those issues never touch `apps/storefront/src/styles/global.css`'s top-of-file structure or the font vendoring again.

- **Self-hosted type system.** `apps/storefront/public/fonts/` vendors latin-subset `woff2` builds (SIL OFL) of Plus Jakarta Sans (400/500/600/700/800), Lora (400/500/600 + 400 italic), and IBM Plex Mono (400/500) — `@font-face` with `font-display: swap`, `--font-sans`/`--font-serif`/`--font-mono` tokens, and `BaseLayout.astro` preload hints for the three faces above the fold. No Google Fonts, no new CSP origin — every font stays same-origin (`font-src 'self'` unchanged).
- **New design tokens** in `global.css`: an inverse-band surface, soft status colour pairs, a named link colour, a radius scale, and a type scale — each with a `prefers-color-scheme: dark` counterpart. Brand colour is still read from `/theme-tokens.css`, never hard-coded.
- **New, additive CSS primitives**: `.btn`, `.pill`, `.band-inverse`, `.field-label`/`.is-mono`, token-driven 42px form controls, `.stepper`, `.radio-card`, `.segmented`, `.section-title` — every pre-existing class (`.card`, `.cart-count`, `.stock-badge`, …) is unchanged.
- **Site chrome**: a dark utility bar (Lacak pesanan / Berita / Akun saya), a brand-tile wordmark, and a footer "Kanal" column, all profile-gated through `apps/storefront/src/config/profil.ts` exactly like every existing chrome link.

Documented in `docs/ui-ux.md`'s new "Design system (2026-09 redesign)" section (+ Indonesian mirror), with matching updates to `docs/aksesibilitas.md`/`docs/responsif.md` and `apps/storefront/README.md`.

### Storefront redesign — news chrome, news home and article

Wave 2 of the 2026-09 redesign (issue #169), building on issue #166's foundation (`docs/ui-ux.md`'s "Design system (2026-09 redesign)" section) — markup/CSS restyling only, no data or behaviour change beyond what is called out below.

- **News chrome**: the date bar (`BilahUtilitas.astro`) is now `--news-bar-bg` (a new, news-only dark token) with a mono date, a static "· WIB" suffix, and — only when the `toko` group is also active — "Ke toko" and "Akun" (reusing `Header.astro`'s own `[data-akun-tautan]` account-link contract). The masthead (`NavBerita.astro`) is set in `--font-serif` with a mono kicker from `identity.description` when the CMS has one. The primary nav's active item gets a 2px `--news-accent` underline (a new, news-only red token — never the CMS-driven brand colour). The "Terkini" ticker (`Ticker.astro`) is now a light band with the label as a red pill carrying a reduced-motion-safe pulsing dot, and each headline truncates to one line.
- **News home** (`HalamanDepanBerita.astro`): a "Headline" tag and Lora typography on the hero block; Lora titles and a sky rubric eyebrow on the 6-card grid (`berita.css`, safe because that file loads only on the news layout). The sidebar's tested Terbaru/Mitra Borneo tabs are kept as-is (see `Sidebar.astro`'s own docblock for why); the always-visible "Terpopuler" section gets a mono, zero-padded 2-digit index. The newsletter card moves onto `.band-inverse`, wrapping the same double opt-in form.
- **Article** (`ArtikelView.astro`): Lora 32px title, a new lede paragraph from `post.excerpt` (no new fetch — the field already existed), decorative byline avatar initials, mono byline dates, `--font-serif` 16px/1.85 body, and a restyled pull-quote (3px `--color-primary` rule, italic, on a subtle background). The "Dengarkan berita ini" player gets a real 4px visual progress bar, wired from the same unit-index numbers `dengar.ts` already tracked. The share row keeps its 44px touch target (this repo's own accessibility floor) and only changes shape from a circle to a rounded square.
- **Deliberately not done**: the mockup's "Produk terkait dari toko" sidebar box — nothing in this app today correlates an article with a set of products, and this issue's own rules forbid adding a new build-time fetch to invent one.

Documented in `docs/ui-ux.md`'s "News chrome, news home and article (issue #169)" subsection (+ Indonesian mirror).

### apps/cms synced to ahliweb/awcms 8c64528d — the admin chrome restyle

Issue #170's upstream half landed as awcms PR #813 and is pulled in here with a
`git subtree pull` merged by merge commit (AGENTS.md, "The subtree embed"). The
admin gains the 2026-09-21 redesign's chrome without any local patch to
upstream files: a dark sidebar rail on a new `--color-sidebar-*` token family
(the mockup's faint text corrected to clear WCAG AA), a brand tile + tenant line,
count-badge and status-card slots, and shared primitives every screen can use —
`.admin-stat-card`, `.admin-status-pill[data-tone]`, `.admin-segmented`,
`.admin-bulk-bar`, `.admin-two-pane`, `.admin-toggle`, `.admin-timeline`,
`.admin-media-grid`. Issue #171 re-composes this repo's own commerce screens on
them.

- Conflicts resolved by keeping both sides: `requiredFeature` (#118) and
  upstream's new `badgeCount` on sidebar entries; `client-asset-budget.ts`'s
  app budget is this repo's 246,500 plus upstream's +8,000 chrome delta.
- AGENTS.md's "Known local divergences" list now records the three
  divergences this sync surfaced (AdminLayout/sidebar model, admin-screens.css,
  the asset budget) beside the original version-check patch.

### Commerce admin screens re-composed on the new admin primitives (issue #171)

Every `apps/cms` commerce admin screen is now built on the shared primitives issue #170's admin-chrome subtree sync (upstream awcms#813) added to `admin.css` — `.admin-stat-card`, `.admin-status-pill`, `.admin-segmented`, `.admin-bulk-bar`, `.admin-two-pane`, `.admin-toggle`, `.admin-timeline` — rather than page-specific markup, so the twelve commerce screens read as one coherent surface with the rest of the redesigned admin chrome. Real data only throughout: a screen omits a stat it cannot honestly compute (the dashboard's missing conversion-rate stat, for lack of a funnel/visit projection) rather than inventing one.

- **New `/admin/commerce-dashboard`**: stat cards (orders/revenue today, low-stock count), a 14-day revenue trend from the existing sales-report projections, a "needs attention" list (orders awaiting confirmation, reviews awaiting moderation, unread inbox threads, pending affiliate commissions — each permission-gated), and a recent-orders table. All figures come from the new `fetchDashboardSummary` (`apps/cms/src/modules/commerce/application/admin-dashboard.ts`).
- **New order detail page** (`/admin/commerce-orders/{id}.astro`): lines, totals, an `.admin-timeline` built from `order_events`, and the existing gateway-session/payment-events panel.
- **New shared `CommerceMarketingTabs.astro`** (`apps/cms/src/components/`): one `.admin-segmented` tab strip across flash sales/vouchers/sliders/popup/testimonials, replacing five near-duplicate hand-rolled headers.
- Products, orders list, POS, reports, inbox, affiliates, and settings restyled on the primitives above; POS deliberately keeps its own `.pos-layout` two-pane grid rather than the generic `.admin-two-pane`, since its cart side needs POS-specific controls the generic primitive does not model.
- A new sidebar entry, `admin.layout.nav_commerce_dashboard`, gets its label/icon in `sidebar-menu.ts`'s `SIDEBAR_LABELS`/`DEFAULT_SIDEBAR_ICONS`, plus catalog entries in `locales/en.po`/`locales/id.po` ("Commerce overview" / "Ringkasan komersial").
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised 254,500 → 259,000 B (measured 258,829 B) — markup/CSS reuse of existing primitives, not a new client script.

Documented in `docs/cms.md` (+ Indonesian mirror, the admin-screens table and a new re-composition section) and `docs/ui-ux.md` (+ mirror, a new "Admin (2026-09 redesign, issue #171)" section); `.claude/skills/awcms-one-commerce/SKILL.md` (+ mirror) gets an "Admin screen composition" note naming the primitives.

## [0.9.0] — 2026-09-21

### Merge commit is now the only merge method — subtree-sync protection is mechanical, not procedural

Issue #149 closed the gap this repo's own governance had named since ADR-0001: nothing in
GitHub's settings stopped a `git subtree pull` PR from being squashed or rebased, which would
destroy the merge base the next upstream sync needs — invisibly, until that next sync fails far
from the commit that broke it. The fix is a repository setting, not code: `allow_merge_commit=true`,
`allow_squash_merge=false`, `allow_rebase_merge=false` (applied separately, verified via
`gh api repos/ahliweb/awcms-one`). Required linear history stays disabled, deliberately — it would
conflict with the full-history subtree model this repo depends on.

This change updates every place that documented the old gap as procedural-only ("a rule to
remember, not one CI enforces") so it instead states the current, mechanically-enforced reality,
and records the operational consequence for ordinary PRs: a merge commit is now the only method
GitHub's merge button offers, repository-wide, not only for subtree syncs.

- `AGENTS.md`/`AGENTS.id.md` — "The one rule that protects every future sync" now describes the
  enforced state instead of "nothing mechanically stops this today".
- `GOVERNANCE.md`/`GOVERNANCE.id.md` — the decision-flow diagram and "Changes that may not be made
  alone" no longer describe a merge-strategy fork that no longer exists.
- `CONTRIBUTING.md`/`CONTRIBUTING.id.md`, `SECURITY.md`/`SECURITY.id.md` — the subtree merge-commit
  rule now notes it is mechanically enforced.
- `docs/alur-kerja-pengembangan.md`/`.id.md` — "Branch protection on `main`" and "Not enforced
  today" updated; the merge-strategy item is removed from what is not enforced.
- `docs/adr/0001-git-subtree-with-full-history-for-apps-cms.md`/`.id.md` — a dated status-update
  note is appended after the original decision text, which is left untouched as history.
- `knowledge/curated/ownership-boundaries.md` — notes the rule is now also a mechanical property
  of the repository, not only a documented one.

No `apps/cms/**` files were changed. This is a docs/governance-only change; the repository
settings themselves were applied out of band by a maintainer.

### A real production deployment path, and a fail-closed preflight

Issue #150 closed the gap between "a broad, tested feature set" and "a
reproducible way to run it in production": `docs/deployment.md` used to state
plainly that no production PostgreSQL deployment exists and that
`compose.yaml` is a local/CI convenience only. That is no longer the whole
story.

- **`compose.production.yaml`** — `postgres` (no host port published by
  default), a one-shot `migrate` service (the only one using the privileged
  owner/setup DSN), `cms` (the `awcms_app` runtime role), `jobs` (the
  `awcms_worker` role, gated behind a profile, invoked on a schedule rather
  than left running), and `storefront` (built with a BuildKit secret — see
  below). `tests/compose-produksi.test.mjs` mechanically checks the file for
  a hardcoded-looking secret, the role split, and the absent host ports.
- **`apps/storefront/Dockerfile`** — a new multi-stage build. `AWCMS_API_TOKEN`
  reaches the build ONLY through a BuildKit `--mount=type=secret`, never an
  ARG/ENV, so it can never enter an image layer.
- **`apps/cms/scripts/commerce-deploy-preflight.ts`** (`bun run
  commerce:deploy:preflight`, additive commerce-module tooling) and
  **`tools/deploy-preflight.mjs`** (`bun run deploy:preflight`, root) —
  fail-closed checks: the runtime DB role is never the owner/superuser
  (`--live` verifies this for real against a database), customer OTP
  delivery is production-capable, payment/shipping/WhatsApp adapters cannot
  silently stay on `log` in production, canonical URLs are valid https, the
  storefront build's `AWCMS_API_TOKEN` is never `PUBLIC_`-prefixed and no
  `PUBLIC_*` variable looks like a credential.
- **`ops/run-job-compose.sh`** — a drop-in replacement for
  `apps/cms/ops/run-job.sh` that runs a scheduled job through
  `compose.production.yaml` instead of a bare `docker run`, reusing the SAME
  crontab `bun run jobs:crontab:generate` already generates from the module
  registry — no hand-copied cron list.
- **[ADR-0019](docs/adr/0019-production-topology-two-images-a-jobs-sidecar-and-a-fail-closed-preflight.md)**
  records the topology decisions; `docs/deployment.md`'s "Production
  topology" section is the operator-facing runbook.

Not built by this change: a CI pipeline that publishes `apps/storefront`'s
per-profile images to a registry, a reverse-proxy/TLS config beyond an
example, backup encryption (tracked upstream), and a Xendit/courier-tracking
adapter (both already-named ADR-0017 follow-ups).

### Security policy reconciled with the implemented customer and provider surfaces

`SECURITY.md`/`SECURITY.id.md` still said, under "What is NOT yet true," that
customer accounts do not exist and that there is no session/login attack
surface — stale since increment 4 (epic #32, ADR-0016) shipped OTP-verified
customer accounts and bearer sessions, and increment 5 (epic #33, ADR-0017)
added the Midtrans/WhatsApp/RajaOngkir provider ports. A stale security
policy is worse than a missing one: it tells a reviewer a surface does not
exist when it does.

- `SECURITY.md`/`SECURITY.id.md` now describe five surfaces, not three: the
  authenticated customer bearer-session surface (`Authorization: Bearer`,
  `awcms_commerce_customer_sessions`, `localStorage`-only, the XSS-not-CSRF
  residual risk, OTP rate limits and attempt caps) and the provider/webhook
  surfaces (Midtrans Snap's token-addressed webhook intake, the amount
  guard, the reconcile job, the WhatsApp OTP outbox, RajaOngkir rate
  caching, consent-gated campaigns) join the existing `apps/cms` and
  anonymous-commerce surfaces. "What is NOT yet true" now states plainly
  that customer accounts/sessions exist, and only what ADR-0016 D6 actually
  deferred (identifier change, phone verification) and the ADR-0017
  follow-ups (Xendit, courier tracking) remain undone.
- `CONTRIBUTING.md`/`CONTRIBUTING.id.md` no longer claim `apps/storefront`
  does not exist, and the changeset-backlog bound they quoted is corrected
  from 10 to the current 20 (`packages/gerbang/audit-rilis.mjs`).
- `SUPPORT.md`/`SUPPORT.id.md`'s "no live deployment" note now points at
  `docs/deployment.md` instead of a stale "increment 1" parenthetical.
- `apps/storefront/README.md` no longer claims the affiliate dashboard card
  still 404s — it has linked to a real page since issue #93 (S3).
- Added `tests/status-prosa.test.mjs`, a regression guard asserting the
  retired "customer accounts do not exist" phrasing never returns to either
  language of `SECURITY.md`, and that the bearer-session table/scheme and
  the webhook route family stay named concretely.

### `template-init-smoke` no longer runs the full root suite three times at once

Issue #147: two consecutive `main` runs each failed a *different* matrix
leg's final `Root bun test` step on a *different* storefront build-smoke
test's stub-start deadline — three copies of the full suite (each of which
starts its own stub CMS and runs its own `astro build`) competing for the
same two-core runner's CPU/IO, not a real profile-specific defect.

- The `toko`/`berita`/`landing` matrix legs still run the real
  `template:init` for their profile, start the stub CMS with an explicit
  PID and a deterministic `if: always()` teardown that surfaces
  `/tmp/stub-awcms.log` on failure, and build under `SITE_PROFILE`. They
  now assert the build's output with `apps/storefront/scripts/
  assert-profil-dist.ts` — a deterministic, non-rebuilding check derived
  from `apps/storefront/src/config/profil.ts` — instead of re-running a full `bun test`.
- A new `root-suite` job, with no matrix, runs `template:init --profil
  toko` and the full `bun test` exactly once, on its own runner.
- `apps/storefront/tests/profil-uji-bersama.ts` now exports `GROUP_FILES`/
  `GROUP_SITEMAP_PATHS` so `apps/storefront/tests/profil-build-smoke.test.ts` and the new
  assertion script share one definition of "this group's files" rather
  than two that could drift apart.
- No timeout was raised to mask the contention; the workflow is still not
  a required status check — promotion still waits for a run of consecutive
  green `main` runs (docs/alur-kerja-pengembangan.md).

#### A second, independent contention source, found while validating this fix

After the job-split above landed, the REQUIRED `Check (toko)` job (a
different workflow, `ci.yml`) still hit the same failure *shape* on two
more PRs (runs `35594952727`/`35595042601`): `"stub-awcms did not answer
http://localhost:<port>/... in time"` inside `build-smoke.test.ts` and the
institution-emblem test, on two more random ports. Diagnosis: every
`*-build-smoke.test.ts` picked `stubPort = <base> + Math.random() * 4000`
— landing inside Linux's own ephemeral range (32768–60999) that a
*concurrent* `astro build`'s own outbound client sockets already use, so a
"free" port could already be bound by a different test's build a moment
earlier. The stub was spawned with `stdout: "pipe", stderr: "pipe"` that
nobody ever read, so a resulting `EADDRINUSE` bind failure (and the
process exiting immediately) was silently buffered — the calling test's
own polling `waitForStub` helper then read identically whether the stub
was slow or already dead, failing only after its own deadline elapsed.

Fixed with a new shared helper, `apps/storefront/tests/stub-lifecycle.ts`'s
`startStub()`: it starts the stub with `STUB_PORT=0` (a real, OS-assigned
free port — no collision possible), resolves readiness from the stub's own
`"serving fixtures on ..."` stdout line (an event, not a poll), and races
that against the process's own exit so a stub that fails to start rejects
immediately with its captured output. Every build-smoke test (and
`apps/storefront/tests/profil-uji-bersama.ts`'s `buildProfile()`) now uses
this one helper instead of its own copy of the random-port-plus-poll
pattern; `apps/storefront/tests/stub-lifecycle.ts`'s own docblock has the
full account. No test's assertions changed. `docs/pengujian.md`/`.id.md`
now describe this lifecycle in place of the old shared-deadline-only
description.

#### A third, root-cause finding: `TEMPLATE_INIT_TEST_SCOPE=root` never scoped anything

`main` itself went red after PR #160 merged (run `35594610231`,
`template:init`'s own full-run-in-a-temp-copy test): "killed 1 dangling
process / bun test tests (root gate tests only) failed (exit signal
SIGTERM)", right after the nested run started
`apps/storefront/tests/profil-build-smoke.test.ts`. Reproduced directly: a
bare positional argument to `bun test` is a path **filter** (a substring
match against every test file's path), not a directory restriction —
`bun test tests` matches `apps/storefront/tests/*.test.ts` too, because
that path also contains the substring `tests`. `TEMPLATE_INIT_TEST_SCOPE=
root`'s `bun test tests` therefore silently re-ran the WHOLE workspace
suite (every storefront build-smoke test and its own stub-CMS
`astro build`) inside whatever budget the outer caller sized for "root
gate tests only" — exactly the double-build contention this option exists
to remove, decided by a race rather than prevented by the scope.

`tools/template-init/gates.mjs` now invokes `bun test ./tests/` (a leading
`./` is resolved as a real directory, never as a filter) via a new,
separately-exported `testScopeArgs(scope)`, so the exact argv can be
asserted directly rather than trusted from a docblock —
`tests/gerbang-test-scope.test.mjs` is the permanent regression test: a
temp directory with a root `tests/` file and a nested `apps/x/tests/`
file, proving `testScopeArgs("root")` runs exactly the root one (and, for
contrast, that the OLD `["test", "tests"]` argv runs both). `docs/
template.md`/`.id.md` now explain the filter-vs-directory distinction
where `TEMPLATE_INIT_TEST_SCOPE` is documented.

## [0.8.0] — 2026-09-20

### ADR-0018 + profile matrix + template contract (wave 0 of epic #135)

Increment 6 turns awcms-one into a **template** other applications can start from, while it
keeps running as the BjekMart reference deployment. Wave 0 (issue #136) settles the eight
architectural decisions (D1–D8) the whole increment codes against, before any code changes,
exactly as ADR-0016 and ADR-0017 did for their own increments.

- [ADR-0018](docs/adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)
  records the template shape (this repository stays the template, no fork, no second repo),
  build profiles (`SITE_PROFILE ∈ {toko, berita, landing}`), the page-group mechanism
  (`src/profil/<group>/pages/**` injected by an Astro integration — runtime 404 guards and
  one-app-per-profile are both rejected), the brand surface `template:init` rewrites, the
  `template:init` CLI's own idempotency/dry-run/exit-code contract, neutral per-profile sample
  seeds (with BjekMart's own content kept as the labelled reference example), a 3-leg CI
  matrix, and this increment's own v0.8.0 release / derived-repo-starts-at-0.1.0 versioning
  rule.
- The **profile matrix** assigns every one of the 52 files under `apps/storefront/src/pages/**`
  to `shared`/`toko`/`berita`, including three edge cases decided from reading the code rather
  than the issue text: `mitra/[slug].astro` is a news-institution directory (`berita`, not
  `toko` — it uses `BeritaLayout` and is registered as a `berita-mitra` sitemap source), the
  root `feed.xml.ts` is the PRODUCT feed (`toko`, not the news feed — `berita/feed.xml.ts` is
  that), and `index/wilayah-*.json` is the checkout address cascade (`toko`, despite the
  "wilayah" name overlapping with `berita`'s own regional sections).
- [`docs/template.md`](docs/template.md) walks through starting from the template
  ("Use this template" → `template:init` → `.env` → `db:up`/`db:migrate:cms`/`db:seed:cms
  --profil` → `bun run dev` → deploy), the `template:init` CLI flag table, the same profile
  matrix, the seeds section, and BjekMart as the reference example. Linked from
  [`docs/README.md`](docs/README.md) and root `README.md`, with a new "Use this as
  template" section pointing at both documents.
- `packages/gerbang/audit-dokumen.mjs`'s `EXCLUDED_PATHS` gains entries for the not-yet-built
  paths this wave-0 contract names ahead of #137/#138/#139 (`apps/storefront/src/config/profil.ts`,
  `apps/storefront/integrations/profil.mjs`, `tests/template-init.test.mjs`,
  `tools/seed-cms.ts`), plus ADR-0018's own two rejected-alternative paths under a hypothetical
  examples workspace (a shape this ADR turned down, never built), each citing the issue or ADR
  section that names it.

No code changes — this is the contract #137 (storefront profiles + CI matrix), #138
(`template:init`), and #139 (profile seeds) build against in parallel next.

### Neutral sample seeds per profile; BjekMart's seed becomes the labelled reference example

ADR-0018 D6, issue #139. `tools/seed-cms.ts` replaces `tools/seed-borneojek-mart.ts` as the
seeder every profile shares — `--profil toko|berita|landing|contoh:borneojek-mart`, `--dry-run`,
idempotent upsert-by-slug, a printed inventory summary — so a repository derived from this
template (`template:init`, #138) has real, honest, fast-to-seed sample content the moment it
first runs `bun run dev`, without inheriting BjekMart's own five-increment-deep production
content as its default.

- `tools/seed-data/*.json` moved, unchanged in shape, to
  `tools/seed-data/contoh/borneojek-mart/**` — the reference example. `bun run db:seed:cms`
  with no flag still targets it by default, so the live reference deployment's own workflow is
  unchanged; `tools/seed-borneojek-mart.ts` is now a one-release deprecation shim that prints a
  notice and delegates to `tools/seed-cms.ts --profil contoh:borneojek-mart`.
- Three new neutral, fictional seed sets under `tools/seed-data/profil/{toko,berita,landing}/*`
  — invented names ("Toko Nusantara", "Kabar Kita", "PT Contoh Karya"), placeholder contacts on
  `example.com`/`example.id` and `+62 800 0000 0000`-style numbers, no real people, brands, or
  places tied to BjekMart/seputarborneo. `toko` ships 6 categories/12 products/marketing/4
  pages/terms; `berita` ships 5 rubrics/10 news posts/3 informational author bylines/4 pages,
  plus the region/institution rows a `/daerah/{slug}` archive needs (resolved generically from
  the seed data itself, not a hardcoded region list); `landing` ships a site profile, 4 pages,
  and contact details. Placeholder images are simple, self-generated SVGs under
  `tools/seed-assets/profil/**`.
- Root `package.json`: `db:seed:cms` now points at `tools/seed-cms.ts` directly (same default
  behaviour); a new `db:seed:cms:profil` script is the ergonomic entry point for a chosen
  profile (`bun run db:seed:cms:profil toko`).
- `tests/seed-profil.test.mjs` (`tools/lib/seed-profil.mjs`'s shared, side-effect-free
  validators): every profile's JSON validates against the shapes `tools/seed-cms.ts`'s own
  `ensure*` functions expect, a no-PII regex sweep over each file's raw text, every asset
  reference resolves, and `--dry-run` exits 0 for all four profiles with no network call at
  all — `--dry-run` is deliberately network-free by design, a stronger guarantee than seeding
  against a fake server would give, and safe to run against a database that already holds real
  content.
- `docs/template.md`'s "Sample seeds" section now describes real, landed mechanism instead of a
  wave-0 target; a new "Seeding a profile locally" section in
  `docs/alur-kerja-pengembangan.md` warns against ever seeding a neutral profile into this
  repository's own shared local dev database (it already holds BjekMart's own tenant, and
  tenant setup is a once-per-database lock).
- `packages/gerbang/audit-dokumen.mjs`'s `EXCLUDED_PATHS` drops its `tools/seed-cms.ts` entry —
  the path this wave-0 contract named ahead of this issue now genuinely exists.

`#137` (storefront profiles + CI matrix) and `#138` (`template:init`) remain outstanding; this
issue's own scope is the seeder and its seed data only.

### Storefront build profiles: `SITE_PROFILE` = `toko` | `berita` | `landing` (issue #137)

`apps/storefront` now builds one of three sites from the same tree, decided at build time by
`SITE_PROFILE` ([ADR-0018](docs/adr/0018-awcms-one-is-a-template-with-build-profiles-and-an-idempotent-init.md)
D2/D3/D7) — the mechanism that lets this repository be a template a derived deployment can
start from without a second codebase. `toko` (the default when unset) is BjekMart's own
commerce + news site, byte-for-byte what the app built before; `berita` is a news portal only;
`landing` is a company-profile site (home, static pages, contact). An unknown value fails the
build naming the variable.

- **Page groups.** `apps/storefront/src/pages/**` now holds only the `shared` group (ten files
  every profile serves). The other 42 page files moved (`git mv`, history kept) to
  `apps/storefront/src/profil/<group>/pages/**` — 23 under `toko`, 19 under `berita` — with the
  same relative paths, per the profile matrix in `docs/template.md` (including its three
  code-decided edge cases: `mitra/[slug]` is `berita`, the root `feed.xml` is `toko`'s product
  feed, `index/wilayah-*` is `toko`'s checkout address cascade). A new Astro integration,
  `apps/storefront/integrations/profil.mjs`, `injectRoute`s every file of every ACTIVE group in
  `astro:config:setup` with project-root-relative entrypoints; an inactive group is never walked,
  so its pages, data fetches and artifacts never reach `dist/`. `apps/storefront/src/pages/index.astro` stays the
  one `/` route and imports `@profil/beranda`, an alias the integration points at the profile's
  own `src/profil/<profile>/Beranda.astro`.
- **One source of truth.** `apps/storefront/src/config/profil.ts` reads `SITE_PROFILE` and
  derives, from `routes.ts`'s new `ROUTE_GROUPS` annotation (every `ROUTES` key carries its
  group), the nav set, search surface, footer links, sitemap sources, feeds, `robots.txt` rules and
  CSP needs per profile. `Header`/`Footer`/`BaseLayout`, `robots.txt.ts`,
  `sitemap-sources.ts`/`sitemap-katalog.ts`, `csp.json.ts` and the server's rule-based legacy
  news redirects (now applied only when the build has a `berita.html`) all read it; nothing
  hardcodes a group twice. `PRIMARY_NAV`/`FOOTER_PAGE_LINKS` moved from `routes.ts` to
  `profil.ts`; `ROUTES` gains `newsletter`, `newsletterConfirm`, `newsletterUnsubscribe`,
  `orderTracking`.
- **CSP correction to the ADR matrix.** `connect-src` carries `PUBLIC_AWCMS_ORIGIN` on every
  profile (the visitor beacon posts there from every page), not only `toko`; what varies is which
  content the `img-src`/`frame-src` derivation reads.
- **Tests.** `profil-konfig` (pure config), `profil-integrasi` (the integration's pure half; the
  tree must match `docs/template.md`'s matrix row for row), `profil-routes` (no built page links
  outside the active profile, every internal link resolves), `profil-build-smoke` (every profile
  built against the stub CMS: excluded routes absent from `dist/` and `sitemap-*.xml`, robots/
  feeds/CSP per profile). Existing build-smoke tests pin `SITE_PROFILE: "toko"`; the
  no-`prerender = false` and no-`/news/**` guards now walk `src/profil/**` too.
- **CI.** The storefront `Check` job is a 3-leg matrix over `profile: [toko, berita, landing]`
  (`fail-fast: false`, shared install cache): each leg type-checks and builds/smoke-tests its
  profile; the root `bun test` and audits run once on the `toko` leg. `STUB_START_DEADLINE_MS`
  unchanged.
- **Docs.** `docs/routing.md`, `docs/seo.md`, `docs/pengujian.md`, `docs/arsitektur.md` (+ `.id.md`
  mirrors), `apps/storefront/README.md` and `.env.example` describe the profile mechanism, the
  `injectRoute` wiring and the CI matrix; page paths named in docs follow the moved files.

Operators of the BjekMart deployment need to do nothing: with `SITE_PROFILE` unset the build is
unchanged.

### `bun run template:init` — idempotent brand/profile initialisation for derived repos

Issue #138 (ADR-0018 D4/D5): a new root-level script that rewrites this
repository's brand surface (name, domain, colours, contact, `SITE_PROFILE`)
for a repository created from GitHub's own "Use this template" button, so a
derived repo's first commit is already green.

- `tools/template-init.ts` (entry) + `tools/template-init/**` (CLI parsing
  and prompting, targeted text-surgery rewriters, a `plan`/`apply` split so
  `--dry-run` and a real run share one code path, and the trailing gate
  chain: `docs:i18n:stamp`, `bun install`, `audit:dokumen`,
  `audit:translation`, `audit:rilis`, `bun test`).
- Idempotent by construction: every rewrite is diffed against the file's
  current content, so a second run with identical flags touches nothing
  (exit `0`, "nothing to do"); a run with different flags rewrites only what
  changed. `CHANGELOG.md`/`.changesets/*.md`/`package.json`'s version reset
  happen exactly once, gated on the new `package.json#awcmsOne.templateVersion`
  field. Refuses a dirty working tree, and refuses to run against the
  template itself (`package.json.name === "awcms-one"`), without `--yes`.
- Removes BjekMart-only artefacts — `tools/seed-borneojek-mart.ts` (issue
  #139's own deprecation shim) and `tools/seed-data/contoh/borneojek-mart/**`
  (its reference-example layout, checking the pre-#139 flat layout too,
  defensively), `tools/import-seputarborneo.ts` and its test — and resets
  `graphify-out/`/`knowledge/generated/` to absent, which
  `packages/gerbang/audit-graf.mjs` already treats as a valid, gate-passing
  state. Rewrites `tools/seed-cms.ts`'s `--profil` default and
  `package.json`'s `db:seed:cms` script from BjekMart's reference example
  to the deployment's own chosen profile. `tests/seed-profil.test.mjs`
  (#139) is kept, not removed — it validates the neutral profile seeds a
  derived repo keeps; its own `contoh:borneojek-mart`/deprecation-shim
  coverage now guards itself with an existence check and skips once
  `template:init` has removed what it describes.
- New CI workflow `.github/workflows/template-init-smoke.yml`, matrixed over
  `toko`/`berita`/`landing`, not yet a required status check.
- Two corrections to `docs/template.md`'s wave-0 draft, made in this same
  change: `SECURITY.md` carries no rewritable contact line as the tree
  actually stands, and `SITE_NAME`/`SITE_URL`/`SITE_DESCRIPTION`/
  `SITE_PROFILE` live in `apps/storefront/.env.example`, not the root one.

## [0.7.0] — 2026-09-20

### ADR-0017 + OpenAPI contract for external providers — payment gateway, courier rates, WhatsApp, POS, reports, inbox, campaigns

Epic #33 (external providers) needed its ten architectural decisions settled and its
API contract argued through review **before** any handler exists, so C1–C9 (issues
#107–#118) code against a contract already reviewed and settled instead of
re-deciding it issue by issue.

- [ADR-0017](docs/adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md)
  records the integration pattern (a port + adapters inside `commerce`, modelled on
  `email`, env-per-deployment credentials), inbound webhooks (token-addressed,
  `SECURITY DEFINER`-resolved, replay-protected), the payment gateway (a
  `PaymentGatewayProvider` port, Midtrans Snap first, redirect-based storefront
  flow), courier rates (a `ShippingRateProvider` port, RajaOngkir, a 6-hour cached
  rate), WhatsApp (an outbox, Fonnte + Meta Cloud API adapters, a third
  `CustomerOtpChannel` adapter), POS, reports, an inbox, campaigns, and the
  module-settings feature flags plus tiered pricing at quote.
- `apps/cms/openapi/modules/commerce.openapi.yaml` gains the payment-gateway
  session endpoint and public webhook intake, courier/gateway fields on the
  existing cart-quote/order/store-settings paths, a WhatsApp `via` option on OTP
  request, POS order creation, three `reporting`-hosted sales projections, a
  customer inbox (bearer + owner sides), and campaign CRUD/preview/send/cancel.
  Every new path is listed by name in `ROUTE_PARITY_EXEMPTIONS`
  (`apps/cms/scripts/api-spec-check.ts`), each entry citing the child issue that
  removes it, and exactly two new operations (the webhook intake and the
  payment-gateway session endpoint) join `ALLOWED_PUBLIC_OPERATIONS`.
- `docs/api.md` documents the new "External providers — planned — #107–#118"
  table and updates the "Not built" line to say the contract now exists
  (ADR-0017, issue #106) even though no handler does yet; the commerce module's
  README gains a matching "contract only" section.

### Commerce inbox — customer/store conversations, bearer + owner endpoints, admin screen

`commerce` gains a support inbox (Issue #111, contract #106 D8): `awcms_commerce_conversations`/`awcms_commerce_messages` (`sql/927`, FORCE RLS, one thread per verified customer account), and a `commerce.conversations.read|update` permission pair (`sql/928`).

Storefront (bearer, `Authorization: Bearer <customer session>`): `GET/POST /api/v1/commerce/storefront/account/conversations` (list, newest-activity-first, keyset-paginated; open a thread with its first message — subject 1-150 chars, body 1-4000 chars), `GET .../conversations/{id}` (thread + messages, marks it read for the customer), `POST .../conversations/{id}/messages` (post a reply; `409 CONVERSATION_CLOSED` once the thread is closed — a customer never reopens their own thread). Customer posts are rate-limited 10/hour per ACCOUNT (`COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX`), on top of the existing per-IP limiter every storefront route already applies.

Owner API: `GET /api/v1/commerce/conversations` (staff list, filterable by `status`/`unread`), `GET .../conversations/{id}` (marks it read for the store), `PATCH .../conversations/{id}` (explicit close/reopen), `POST .../conversations/{id}/messages` (staff reply — implicitly reopens a closed thread; requires `Idempotency-Key`). A store reply enqueues one `derived.commerce_conversation_reply` e-mail through the existing `email` module outbox in the SAME transaction as the reply insert, auto-seeding its default template on first miss (the same pattern `customer-otp-channel-adapters.ts` already established for OTP e-mail).

`unread_for_store`/`unread_for_customer` are independent flags on the conversation row, kept in step with every message insert; the storefront's own `Percakapan.unreadForCustomer` contract field travels as `0|1`.

New admin screen `/admin/commerce-inbox`: conversation list with status/unread filters and an unread badge, a thread view, a reply form (`Idempotency-Key` header), and close/reopen actions.

- Both new tables are `unreachableBySubject: true` in `subjectData` — the owning customer account carries no tenant_user/identity/profile/principal id (ADR-0016 D1), the same shape `commerce.customer_addresses`/`commerce.wishlists` already document; an account holder reaches their own threads through the bearer routes above, outside this automated engine's scope.
- New env var: `COMMERCE_CONVERSATION_POST_RATE_LIMIT_MAX` (default 10).
- `APP_BUDGET_BYTES` (`apps/cms/scripts/client-asset-budget.ts`) raised 231,000 -> 231,500 for this screen's own measured cost (624 B client script, built on the shared `onSubmit`/`onAction`/`mutateAndReload` helpers — no per-screen duplication).

### Payment gateway — schema, Midtrans Snap adapter, session endpoint, webhook endpoint tokens (C3)

Issue #110 (part of epic #33, C3; contract #106's D2/D3, ADR-0017). The second
external-provider integration under `commerce`, following the same
`rajaongkir-provider.ts` shape #107 established: a port + adapters, credentials
env-only per deployment, `withTimeout` + `getProviderCircuitBreaker`, provider calls
never inside a DB transaction (ADR-0006/0010).

**Schema** (`apps/cms/sql/926_awcms_commerce_payment_gateway_schema.sql`):
`awcms_commerce_payment_gateway_sessions` (one row per hosted-checkout attempt,
`UNIQUE (provider, provider_ref)`), `awcms_commerce_payment_events` (the D2
replay-protection ledger, `UNIQUE (tenant_id, provider, event_key)` — no writer yet,
the webhook INTAKE route is #113's own scope), `awcms_commerce_webhook_endpoints`
(a hashed opaque token per (tenant, provider)); `orders` gains `gateway_provider`/
`gateway_ref`. All three new tables `FORCE RLS`, indexed for the generic
purge/batching path, `awcms_worker`-granted. A `SECURITY DEFINER`
`awcms_resolve_commerce_webhook_endpoint(token_hash)` mirrors
`awcms_resolve_tenant_domain_lookup`'s bootstrap pattern exactly (dedicated NOLOGIN
owner role, a scoped read policy, EXECUTE restricted to `awcms_app`) — the bootstrap
lookup the webhook INTAKE route will use, before any tenant context exists.

**Domain**: `payment-gateway-provider.ts` (the `PaymentGatewayProvider` port —
`createSession`/`fetchStatus`/`verifyWebhook`), `midtrans-signature.ts`
(`sha512(order_id + status_code + gross_amount + ServerKey)`, timing-safe compare),
`gateway-status-mapping.ts` (Midtrans `transaction_status`/`fraud_status` →
`paid|pending|expired|failed|refunded`), `payment.gateway = {enabled}` added to
`store-settings-validation.ts`.

**Application** (`payment-gateway-directory.ts`): `createGatewaySession(sql,
tenantId, orderCode, auth, provider, providerKey)` — validate the order (gateway
method, `pending_payment`) and check for a still-live session in one short
transaction, call the provider with NONE open, persist in a second short
transaction; a genuinely concurrent double-create is caught by the `(provider,
provider_ref)` UNIQUE constraint and re-fetches the winner rather than 500ing.
Auth is `{phone}` or a customer bearer, matching `POST .../orders`'s own optional-
bearer pattern; a wrong phone, unknown order, or a live bearer for a different
order's owner all answer the SAME neutral 404 the order-tracking route uses.
Adapters `infrastructure/midtrans-provider.ts` (Snap `POST /snap/v1/transactions`,
`GET /v2/{orderId}/status`, sandbox/production base URLs by
`COMMERCE_MIDTRANS_IS_PRODUCTION`, both env-overridable) and
`log-payment-gateway-provider.ts` (no network call; `redirectUrl` is
`${COMMERCE_STOREFRONT_PUBLIC_URL}/pesanan?kode=...&gateway=log`; `fetchStatus`
answers `paid` once 60 real seconds have elapsed since creation, via an injectable
clock and a timestamp folded into `providerRef` — deterministic, no sleeping in
tests), resolved by `COMMERCE_PAYMENT_GATEWAY=midtrans|log` (`log` refused outside
non-production).

**Quote/order**: `POST .../cart/quote`'s `paymentMethods[]` gains `{method:
"gateway", available}` — `true` only when `payment.gateway.enabled` AND a
`PaymentGatewayProvider` is configured; `POST .../orders`'s `payment.method:
"gateway"` was already accepted by the orders schema and validator (additive,
already-shipped columns/checks), unchanged here.

**Routes**: `POST .../storefront/orders/{orderCode}/payment-gateway/sessions`
(anonymous, rate-limited, `409 PAYMENT_NOT_APPLICABLE` for a non-gateway/non-payable
order, `503 GATEWAY_UNAVAILABLE` when no provider is configured); owner
`GET|POST /api/v1/commerce/webhook-endpoints` (masked list; the raw token is
returned exactly once at creation, hashed at rest — deliberately NOT
idempotency-keyed, the same reasoning `machine-credential-directory.ts`'s issuance
route already gives) and `DELETE .../webhook-endpoints/{id}` (revoke, idempotent);
both gated on the new `commerce.webhook_endpoints.update` permission.

**Store settings / admin**: owner `PUT /store-settings` gains `payment.gateway`;
the public `payment.gatewayEnabled` is derived the same way `shipping.courierEnabled`
already is. `/admin/commerce-settings` gains a gateway-enable toggle and a
webhook-endpoints panel (list/create/revoke, built entirely from the shared
`onSubmit`/`onAction`/`mutateAndReload` admin-form-client helpers
`machine-credentials.astro` already established — no new lifecycle code).
`APP_BUDGET_BYTES` raised from 231,500 to 232,000 B for this genuinely new control
— reasoning recorded in that file's own docblock.

**Tests**: unit (Midtrans signature, status mapping, both adapters against a local
fake HTTP server / an injected clock, a static-text contract test on the migration's
SQL for the SECURITY DEFINER function) and integration against a real migrated
database (session creation idempotent with the `log` provider, phone- and
bearer-based auth, the neutral-404 mismatch cases, the 409 non-applicable case, the
webhook-endpoint token round-trip through the SECURITY DEFINER lookup with a revoked
token no longer resolving, RLS isolation for both new resource kinds) —
`apps/cms/tests/integration/commerce-payment-gateway.integration.test.ts`.

OpenAPI: the three DRAFT paths from #106 (`.../payment-gateway/sessions`,
`.../webhook-endpoints`, `.../webhook-endpoints/{id}`) are now backed by real
handlers and removed from `ROUTE_PARITY_EXEMPTIONS`; `CommerceWebhookEndpoint`
gains `label`/`revokedAt`; the revoke response is `200 {endpoint}` (not `204`) to
match this module's own DELETE convention; bundled.

Out of scope, explicitly: the webhook INTAKE route itself
(`POST /api/v1/commerce/webhooks/midtrans/{token}`), `markOrderPaidBySystem`, and
the `commerce:payments:reconcile` job — all #113.

### POS — cash counter sales, `orders.channel`, `commerce.pos.create`, POS screen + history

Issue #116 (epic #33 C7, contract #106 D6, ADR-0017). BjekMart's kasir as
one more order-creation path over the SAME order tables, quote engine and
status graph — never a second sales ledger. With it the last path #106
merged ahead of its handler has one, and `ROUTE_PARITY_EXEMPTIONS` is
empty again as `AGENTS.md` requires before the epic closes.

- `apps/cms/sql/931_awcms_commerce_pos_schema.sql`: `awcms_commerce_orders`
  gains `channel text NOT NULL DEFAULT 'storefront' CHECK IN
  ('storefront','pos')` (every pre-existing order is `storefront` by the
  default) and `pos_cashier_tenant_user_id uuid` (a plain stamp, not a
  foreign key — a fiscal record outlives a staff account); the
  `payment_method` CHECK is dropped and re-created with `cash`; indexes
  `(tenant_id, channel, created_at DESC)` and a partial cashier index.
  `sql/932` seeds the one new permission, `commerce.pos.create`.
- `PaymentMethod` gains `"cash"` — re-exported unchanged by
  `packages/kontrak`'s `pesanan.ts`, so `apps/storefront` sees the widened
  union at compile time (additive; the storefront's own checkout validator
  still refuses `cash`, and even a body that reached the application layer
  finds no available `cash` method). New `domain/pos-order-validation.ts`:
  lines/customer/payment shape, `amountTendered` REQUIRED for cash as a
  `numeric(14,2)` STRING, `computeChange` in `bigint` cents (ADR-0003).
- `application/pos-directory.ts`: `createPosOrder` — customer first (no
  phone → the tenant's single walk-in row under the documented sentinel
  `+620000000000`; a phone → find-or-create by normalised number, and that
  customer's `level` prices the sale), then the SAME `buildCartQuote` the
  storefront uses, insert `channel='pos'` + cashier stamp, decrement stock,
  audit `commerce.pos.sale`, and `pending_payment → paid` in the same
  transaction (actor `admin`) through the shared status transition, so
  #117's sales projections pick the sale up like any paid order.
  `Idempotency-Key` header required; the hash binds the acting cashier.
  `listPosOrders`: keyset history, `channel='pos'`, date/cashier filters.
- Owner routes `GET|POST /api/v1/commerce/pos/orders` (`commerce.orders.read`
  / `commerce.pos.create`), both `409 FEATURE_DISABLED` when the tenant's
  `pos` feature (#118) is off; `409 CART_CHANGED` / `INSUFFICIENT_TENDER` /
  `IDEMPOTENCY_CONFLICT` on the write.
- The storefront never serves a POS order: the anonymous tracking lookup and
  the bearer account history filter `channel = 'storefront'` (the sentinel
  phone is documented, so honouring it on tracking would expose every
  walk-in receipt by order code), and the storefront checkout refuses the
  sentinel phone as a customer identity.
- Admin screen `/admin/commerce-pos` (entry any-of `commerce.pos.create` /
  `commerce.orders.read`, nav entry `requiredFeature: pos`): product search
  + cart island, optional customer quick-fields, cash (tendered + live
  change) / QRIS, submit with `Idempotency-Key`, printable receipt
  (`@media print`), history tab with filters and keyset paging. Every
  client string is `t()`-rendered into `data-*` attributes; catalog data
  reaches the DOM through `textContent` only. English + Indonesian
  catalogue entries added.
- `apps/cms/scripts/client-asset-budget.ts` `APP_BUDGET_BYTES` 237,800 → 246,500:
  measured 246,276 B, +8,718 B = exactly this screen's own script (5,854 B)
  and scoped stylesheet (2,864 B) — the one admin screen that IS a client
  island by design.
- `commerce.orders`'s `subjectData` descriptor gains the cashier stamp as a
  `tenant_user` subject column; erasure stays `retain_under_obligation`.
- Tests: `apps/cms/tests/commerce-pos-domain.test.ts` (validation, string change
  arithmetic incl. the IEEE-754 failure cases, storefront refuses cash),
  `apps/cms/tests/integration/commerce-pos.integration.test.ts` (real Postgres: paid
  immediately + stock decremented + events/audit, history vs. storefront
  exclusion, walk-in reuse + level pricing, idempotent replay/conflict,
  short tender writes nothing, `409 FEATURE_DISABLED`), and the POS block
  of `apps/cms/tests/admin-commerce-page-contract.test.ts`.
- Docs: `docs/cms.md` (POS workflow + receipt), `docs/skema-basis-data.md`,
  `docs/kamus-data.md` (`channel`, `cash`, the walk-in sentinel),
  `docs/api.md`, the commerce module README, and their Indonesian mirrors.

### RajaOngkir courier rates — provider port, cached rates, destination in quote, courier settings (C1)

Issue #107 (part of epic #33, C1; contract #106's D4). The first external-provider
integration under `commerce` (ADR-0006/0010's "external providers are commerce-owned
ports with env credentials, never called from inside a DB transaction").

**Schema** (`apps/cms/sql/924_awcms_commerce_shipping_rates_schema.sql`):
`awcms_commerce_courier_destinations` (a tenant's `idn_admin_regions` district code
resolved once to a provider's own destination id, no TTL) and
`awcms_commerce_shipping_rates` (a rate cache keyed by `(tenant, provider, origin,
destination, weight bucket, courier, service)`, TTL 6 hours). Both `FORCE RLS`,
indexed for the generic purge/batching path, `awcms_worker`-granted.

**Domain**: `shipping-rate-provider.ts` (the `ShippingRateProvider` port + `Rate`
type), `courier-service-id.ts` (`"jne:REG"` parse/format), `weight-bucket.ts`
(rounds up to the next 100 g, floored at 1000 g — RajaOngkir's own minimum billable
weight), `shipping.courier = {enabled, originDestinationId, couriers[]}` added to
`store-settings-validation.ts`.

**Application** (`shipping-rate-directory.ts`): `resolveDestination` (cache → name
search against `idn_admin_regions` → provider search → store) and `getCourierRates`
(cache read in a short transaction, provider call with NONE open, write-back in a
second short transaction — a concurrent miss just means the last writer wins under
the cache's own `UNIQUE` key). Adapters `infrastructure/rajaongkir-provider.ts`
(Komerce API v2: `GET /destination/domestic-destination`, `POST
/calculate/domestic-cost`, `withTimeout` + `getProviderCircuitBreaker
("commerce-rajaongkir")`) and `log-shipping-rate-provider.ts` (deterministic
fixtures), resolved by `COMMERCE_SHIPPING_RATE_PROVIDER=rajaongkir|log` (+
`COMMERCE_RAJAONGKIR_API_KEY`, `_BASE_URL`, `_TIMEOUT_MS`).

**Quote/order**: `POST .../cart/quote` accepts an optional `destination:
{districtCode}`; when `shipping.courier.enabled` AND a provider is configured AND a
destination is present, `shippingOptions[]`'s courier entries are live per-service
rates (`{method:"courier", serviceId:"jne:REG", name, cost, etd, available:true}`);
otherwise a single `available:false` placeholder with a `note`. `POST
.../orders`'s `shipping: {method:"courier", serviceId}` is validated against a
non-expired cached rate keyed off the delivery address's own `districtCode` — never
a second live provider call inside `createOrderFromCart`'s write transaction; a
stale/unknown selection answers the same `409 CART_CHANGED` (with a fresh quote)
every other price/stock/shipping mismatch does.

**Job**: `commerce:shipping-rates:purge` (hourly) deletes every expired
`awcms_commerce_shipping_rates` row, across tenants, bounded per tick.

**Store settings / admin**: owner `PUT /store-settings` gains `shipping.courier`;
`GET /api/v1/commerce/shipping/destinations?search=` (owner-only,
`settings.update`) backs the origin-destination picker; the public
`shipping.courierEnabled` is now derived — `true` only when `courier.enabled` AND a
provider is configured, never a raw copy of the stored flag.

**Tests**: unit (weight bucket, service-id parse/format, `buildShippingOptions`'s
courier branch, both adapters against a mocked `fetch`/fixtures) and integration
against a real migrated database (destination cache miss/hit, rate cache
hit/miss with the `log` provider, a quote with a destination, order-creation
validation against the cache) — `tests/integration/commerce-shipping-rates.
integration.test.ts`.

OpenAPI: `destination`/`shippingOptions` added to the quote request/result schemas,
new `GET /api/v1/commerce/shipping/destinations` path, bundled.

**Admin screen**: `/admin/commerce-settings` gains a courier section — an enabled
toggle, a debounced origin-destination search (against the new endpoint above,
rendered through a native `<datalist>` rather than custom list markup/JS) that
doubles as the id field, and a couriers multi-select (`jne`/`jnt`/`sicepat`/`pos`/
`tiki`/`anteraja`); it writes through the existing `PUT /store-settings`, i18n
`en`+`id`. `APP_BUDGET_BYTES` (`apps/cms/scripts/client-asset-budget.ts`) raised
from 231,000 to 231,500 B to fit the new (non-duplicative) control — reasoning
recorded in that file's own docblock.

### Sales reports — three commerce reporting projections over order events + reports screen (C8)

Issue #117 (part of epic #33, C8; contract #106's D7, ADR-0017). `commerce`
contributes three `cursor_table` projections to the `reporting` module's generic
projection engine (Issue #753) from its own `module.ts` (`reportingProjections`):
`commerce.sales_daily`, `commerce.sales_by_product`, `commerce.sales_by_category`,
all over the append-only `awcms_commerce_order_events` log. The engine keeps its
cursor, freshness, rebuild, reconciliation and export machinery; `commerce`
supplies the descriptor, the pure delta rules and the sinks.

**Why a projection and not a live `GROUP BY`.** A sales report that re-aggregates
every order on each page view costs what the order table costs; a projection costs
one bounded pass per worker tick and answers from a table the size of the calendar.
The event log is the right source because it is the ONE append-only record of
"this order became paid / stopped being paid", which is exactly the property the
`cursor_table` strategy needs to be correct.

**Delta rules** (`domain/sales-report-deltas.ts`, pure): `-> paid` from a
not-yet-paid state adds the order's totals (gross = subtotal, discount = order +
voucher discount, shipping, net = total) and its lines per product and per
category; `-> cancelled|refunded` from a paid state subtracts them; every other
transition is a no-op — including a cancellation of a never-paid order and a refund
after a cancellation, so an order is never subtracted twice. Everything is
attributed to the day of the order's `paid_at` in `Asia/Jakarta`, so a reversal
lands on the same day row as its payment and `net` is a true per-day net.

**Schema** (`apps/cms/sql/933_awcms_commerce_reporting_projections_schema.sql`):
`awcms_commerce_sales_daily` (day, orders_paid, gross, discount, shipping, net),
`awcms_commerce_sales_by_product` (day, product_id, name snapshot, qty, gross),
`awcms_commerce_sales_by_category` (day, category_id, name, qty, gross) — all
`FORCE RLS`, upserted with additive deltas by primary key; `awcms_worker` gets
`SELECT, INSERT, UPDATE, DELETE` (mirrored in `WORKER_ROLE_GRANTS`); retention
answered by three `dataLifecycle` descriptors (cursor `day`, the same 3650-day
ceiling as `commerce.order_events`), subject data by `NO_SUBJECT_DATA` (derived,
rebuildable aggregates about nobody).

**One additive engine extension** — `MODULE_CONTRACT_VERSION` 4.1.0 → 4.2.0:
`ProjectionCursorStream.dimensional` (`selectColumns` + `applyBatch`, called by the
incremental worker AND the rebuild pass on every fetched batch, inside the same
bounded transaction, before the cursor advance) and
`ProjectionDescriptor.dimensional` (`resetForTenant` in the rebuild reset's own
transaction; `readProjectionTotals`/`computeSourceTotals` merged into
reconciliation; `exportRows` so exports carry the rows, not a metric snapshot).
`reporting:projections:registry:check` refuses a sink without the contract and vice
versa. No existing descriptor changes.

**Read routes** (`reporting.dashboard.read`, `defineTenantRoute`, `reporting` work
class): `GET /api/v1/reports/commerce/sales-daily?from&to`,
`sales-by-product?from&to&limit`, `sales-by-category?from&to` — owned by `commerce`
via `api.routes: ["/api/v1/reports/commerce"]`, documented in
`openapi/modules/commerce.openapi.yaml`, and their three `ROUTE_PARITY_EXEMPTIONS`
entries from the #106 contract-only PR are removed.

**Admin screen** `/admin/commerce-reports`: a GET date-range form, the three tables,
projection freshness (`reporting.projections.read`), an **Export CSV** button per
projection that POSTs to the real `/api/v1/reports/exports/trigger`
(`reporting.exports.export`), and the recent export runs with checksum-verified
download links (`reporting.exports.read`). English + Indonesian strings; nav entry
under Commerce.

**Tests**: pure delta rules + registry pairing (`apps/cms/tests/commerce-sales-report-domain.test.ts`);
against a real Postgres under the unprivileged role
(`apps/cms/tests/integration/commerce-sales-reports.integration.test.ts`): paid → rows,
cancel-after-paid → subtracted on the same day, rebuild byte-equal to live,
reconcile with no mismatch (a tampered table IS flagged), tabular export, RLS.

**Known limitation, stated**: order items snapshot the product name but not its
category, so by-category attribution reads the product's category at processing
time; a rebuild after a recategorisation re-attributes past sales. The control
totals are category-agnostic, so this never reads as a reconcile mismatch.

Docs: `docs/cms.md` "Sales reports", `docs/skema-basis-data.md` "Sales-report
projections", the commerce and reporting module READMEs, plus Indonesian mirrors.

### WhatsApp outbox, Fonnte/Meta adapters, OTP via WhatsApp, login by phone

`commerce` gains a second provider outbox modelled on `email` (ADR-0017 D1): `awcms_commerce_whatsapp_messages`/`awcms_commerce_whatsapp_delivery_attempts` (`sql/925`), a claim/send/finalize dispatcher (`bun run commerce:whatsapp:dispatch`) with the same lease/retry/circuit-breaker shape as `email-dispatch.ts`, and a retention purge (`bun run commerce:whatsapp:purge`). Two real adapters — Fonnte (`COMMERCE_WHATSAPP_PROVIDER=fonnte`) and the Meta WhatsApp Cloud API (`meta`) — plus a `log` adapter for dev/CI, resolved by `COMMERCE_WHATSAPP_PROVIDER`/gated by `COMMERCE_WHATSAPP_ENABLED`.

`CustomerOtpChannel` gains a third adapter, `whatsapp`: `POST .../account/otp/request` accepts `via?: "email"|"whatsapp"` (default `email`); `via: "whatsapp"` requires `phone`, only ever supports `purpose: "login"` (registration stays e-mail OTP only), and answers `409 CHANNEL_UNAVAILABLE` — before an OTP is ever issued — when the tenant has no WhatsApp channel configured (configuration, not enumeration). `POST .../account/otp/verify` accepts `phone` as an alternative to `email`; a phone-keyed OTP resolves the account via `findAccountByPhone`. `awcms_commerce_customer_otps` gains a nullable `phone_normalized` column (`email_normalized`'s own `NOT NULL` relaxed to a CHECK that at least one identifier is present).

New owner diagnostics: `GET /api/v1/commerce/whatsapp/messages` (`commerce.whatsapp.read`) plus a minimal `/admin/commerce-whatsapp` screen — masked phone only, never the raw number/rendered body/OTP code.

- `to_phone` is kept in the clear in the outbox (same reasoning `customers.phone` already documents — a provider adapter cannot deliver a message knowing only a hash), alongside `to_phone_hash`/`to_phone_masked`.
- Module-local WhatsApp template registry (`commerce.customer_otp`/`commerce.order_paid`/`commerce.campaign`) — `{{var}}` rendering with a per-template variable allowlist; only `commerce.customer_otp` is wired to a caller in this issue.
- New env vars: `COMMERCE_WHATSAPP_ENABLED`, `COMMERCE_WHATSAPP_PROVIDER`, `COMMERCE_WHATSAPP_SEND_TIMEOUT_MS`, `COMMERCE_WHATSAPP_SEND_MAX_RETRIES`, `COMMERCE_FONNTE_TOKEN`, `COMMERCE_FONNTE_API_BASE_URL`, `COMMERCE_META_WA_TOKEN`, `COMMERCE_META_WA_PHONE_NUMBER_ID`, `COMMERCE_META_WA_OTP_TEMPLATE`, `COMMERCE_META_WA_API_BASE_URL`.

### Customer campaigns: consent, mass e-mail/WhatsApp, dispatcher, admin screen (issue #114, C6 of #33)

`apps/cms` gains a consent-gated mass e-mail/WhatsApp send to a filtered
slice of a tenant's customer accounts, coded against
[issue #106](https://github.com/ahliweb/awcms-one/issues/106)'s
ADR-0017 D9 — reusing the SAME e-mail/WhatsApp outboxes D5/D8 already
dispatch from, no third delivery mechanism.

- `awcms_commerce_customer_accounts.marketing_consent_at` (nullable
  timestamp) — toggled only by the account itself, via `PATCH
  .../account/me {marketingConsent}` (matching the storefront shape
  `apps/storefront` already shipped against this contract). Both a grant
  and a revoke are audited.
- `awcms_commerce_campaigns`/`awcms_commerce_campaign_recipients`
  (`sql/929`, permission seed `sql/930` —
  `commerce.campaigns.{read,update,send}`): CRUD on a `draft`, an
  audience-count-only preview (never a resolved list), `send`/`cancel`
  (`Idempotency-Key` required, gated on the separate `.send` permission).
- `commerce:campaigns:dispatch` (script, `awcms_worker`, every 1-2
  minutes): claims due/resumed campaigns (`FOR UPDATE SKIP LOCKED`) and
  fans each one out in pages of 200 consented, addressable customers,
  inserting one recipient row per customer (resumable — a crash mid-send
  is picked back up from wherever the recipient ledger left off) and
  enqueuing into the e-mail outbox (a pass-through `derived.commerce_campaign`
  template) or the WhatsApp outbox (`commerce.campaign` template). A
  `cancel` between pages stops further dispatch immediately.
- A campaign's own `subject`/`body` may interpolate `{{name}}`/
  `{{storeName}}` only — an unknown placeholder is left as a literal.
- Admin screen `/admin/commerce-campaigns`: list, create-draft form,
  detail/editor panel with an audience-preview button and send/cancel
  actions.
- `ROUTE_PARITY_EXEMPTIONS` (`apps/cms/scripts/api-spec-check.ts`) loses
  its five `commerce/campaigns*` entries; the OpenAPI draft's
  `marketingConsent`/campaign paths are flipped from "not yet
  implemented" to real.

Docs updated: `docs/cms.md`, `docs/api.md`, `docs/skema-basis-data.md`,
`apps/cms/src/modules/commerce/README.md`, all with their Indonesian
mirrors.

### Commerce feature toggles per tenant + tiered pricing at quote for logged-in customers

Issue #118 (epic #33 C9, contract #106 D10, closing ADR-0016 D6's tiered-pricing
follow-up).

- `apps/cms/src/modules/commerce/module.ts` gains `settings: {schemaVersion: 1,
  defaults: {features: {pos, inbox, campaigns, gateway, courier}}}` (every flag
  `true` by default — no behaviour change for a tenant that never opens the new
  "Fitur" section) — `commerce`'s first use of `module_management`'s generic
  tenant-settings service.
- `apps/cms/src/modules/commerce/domain/commerce-features.ts` (new): pure
  `resolveCommerceFeatures`/`assertFeatureEnabled`/`FeatureDisabledError`.
  `apps/cms/src/modules/commerce/application/commerce-feature-gate.ts` (new):
  `fetchCommerceFeatures` + owner (`409 FEATURE_DISABLED`) and public (neutral
  `404`) route-guard helpers. Applied to every owner + storefront route of the
  inbox (conversations), campaigns, gateway (webhook-endpoints; the storefront
  payment-gateway-session route folds a disabled gateway into its existing `503
  GATEWAY_UNAVAILABLE`; the public webhook intake route answers the same neutral
  `404` an unknown token does), and courier (`GET /shipping/destinations`) —
  documented 409-vs-404 rule: `409` on an authenticated owner route, `404`/`503`
  on an anonymous one, never the reverse.
- `ModuleNavigationEntry` gains an optional `requiredFeature`, applied to the
  Inbox/Campaigns admin nav entries; `AdminLayout.astro` hides them per-tenant.
- `GET /api/v1/commerce/store-settings/public` gains `inboxEnabled`,
  `campaignsEnabled`, and `whatsappOtpEnabled` (matching `apps/storefront`'s
  already-expected field names); `gatewayEnabled`/`courierEnabled` now also
  require `features.gateway`/`features.courier`.
- `/admin/commerce-settings` gains a "Fitur" section writing through the generic
  `PATCH /api/v1/tenant/modules/commerce/settings` (`updateModuleSettings`,
  audited), gated on `module_management.settings.update`.
- `domain/cart-quote.ts`'s `quoteCart` accepts an optional `customerLevel`
  (1–4) and prices a line at `price_level_{n}` (falling back to `price`);
  `POST .../storefront/cart/quote` resolves it from an optional Bearer;
  `createOrderFromCart` resolves the same account's level before its own
  re-quote so quote and order always agree. No new column: the level is
  snapshotted only implicitly, via `order_items.unit_price`.
- Docs: `docs/cms.md`/`.id.md`, `docs/api.md`/`.id.md`, ADR-0016 status note,
  `apps/cms/src/modules/commerce/README.md`/`.id.md`.

### Payment gateway webhook intake, system-actor `paid`, and reconcile job (issue #113, C5 of #33)

Closes the payment-gateway loop issue #110 opened: `apps/cms` can now
actually learn that a hosted-checkout order was paid, from either an
inbound Midtrans callback or a scheduled poll, and applies it the same
way regardless of source.

- `POST /api/v1/commerce/webhooks/{provider}/{endpointToken}` — public,
  `POST`-only, tenant resolved from an opaque per-tenant token via the
  `SECURITY DEFINER` `awcms_resolve_commerce_webhook_endpoint` (`sql/926`).
  Unknown/revoked token, a provider mismatch, or no provider configured
  all answer the same padded-latency neutral `404`; a bad signature
  (`provider.verifyWebhook`) is `401`; a replayed event (`INSERT …
  ON CONFLICT DO NOTHING` on `awcms_commerce_payment_events` hitting zero
  rows) is a `200` no-op. The route never calls the provider's own
  `fetchStatus` — it only ever acts on what `verifyWebhook` already
  produced.
- `markOrderPaidBySystem` (`order-directory.ts`) — the new `system` actor
  edge `pending_payment -> paid`, alongside the existing `-> expired`.
  Idempotent (already-`paid`, or any status other than `pending_payment`,
  is a no-op). `paid -> refunded` is **deliberately never auto-applied** —
  there is no `refunded` order status at all; a gateway-reported refund is
  recorded as a payment event only, and an owner refunds manually via the
  existing admin `-> cancelled` action (see `order-status.ts`'s header and
  `docs/cms.md`'s payment-gateway runbook for the full reasoning).
- Amount guard (defense in depth): a verified event whose `gross_amount`
  differs from the order total is recorded as `outcome = 'amount_mismatch'`
  (`sql/934` widens the CHECK) with an audit entry, never marks the order
  paid, and still answers `200`; the reconcile job applies the same guard.
- `commerce:payments:reconcile` job (every 1-2 minutes) — polls every
  gateway session still `pending` more than 2 minutes old via
  `provider.fetchStatus`, called with no database transaction open
  (timeout + circuit breaker live inside the adapter itself), and applies
  the same transition path the webhook uses; expires any session past its
  own `expires_at` regardless of what `fetchStatus` answers.
- Admin: the order list screen (`/admin/commerce-orders`) gains a
  per-row, read-only gateway session/payment-events panel and a "Cek
  status" button (`commerce.orders.update`, `Idempotency-Key` required)
  that triggers a scoped single-order reconcile
  (`POST /api/v1/commerce/orders/{id}/payment-gateway/reconcile`) rather
  than the full batch job.
- `ROUTE_PARITY_EXEMPTIONS` (`apps/cms/scripts/api-spec-check.ts`) drops
  the webhook path now that it has a handler; the OpenAPI doc gains the
  request body schema and the new reconcile-one-order path.

Documented in `docs/cms.md` (operator runbook: minting an endpoint,
pointing Midtrans's dashboard at it, the `COMMERCE_MIDTRANS_*`/
`COMMERCE_WEBHOOK_RATE_LIMIT_*` env vars, how the reconcile job works),
`docs/deployment.md`, `docs/api.md`, and the commerce module README (all
with their Indonesian mirrors).

### Build-smoke tests wait 20 s, not 5 s, for the stub CMS to boot

Sixteen storefront build-smoke tests each spawn `apps/storefront/scripts/stub-awcms.mjs` and waited a hard-coded five seconds for its first answer. The stub now loads a dozen fixtures and state machines and the root `bun test` runs those builds concurrently, so a cold start on a two-core CI runner regularly crossed the line and a green change failed CI on a timing accident — four reruns in two days.

- One shared constant, `apps/storefront/tests/stub-deadline.ts` (`STUB_START_DEADLINE_MS = 20_000`), replaces every literal; a stub that truly cannot start still fails inside the test's own budget.

### Payment gateway checkout — "Bayar sekarang" + polling (issue #112, S2 of #33)

Checkout gains a fourth, redirect-based payment method — "Bayar online
(kartu, VA, e-wallet)" — and `/pesanan`/`/akun/pesanan` gain a live-polled
"Bayar sekarang" retry path. Coded against the contract
[issue #106](https://github.com/ahliweb/awcms-one/issues/106) (D3) names, so
wiring `apps/cms`'s own Midtrans Snap adapter in later needs no storefront
change.

- Checkout lists `Bayar online (kartu, VA, e-wallet)` whenever the quote's
  `paymentMethods[]` includes `gateway`. Placing the order is unchanged; a
  separate `createGatewaySession` call then sends the whole tab to the
  session's `redirectUrl` (`window.location.assign`, never an embed) —
  validated as `https:` (or `http:` only when this build's own
  `PUBLIC_AWCMS_ORIGIN` is itself `http:`, i.e. the local/CI stub). Any
  failure falls through to `/pesanan?kode=` instead, never a checkout error.
- `/pesanan` and `/akun/pesanan`'s detail view render a "Bayar sekarang"
  button in place of manual-transfer instructions for a `gateway` order
  still `pending_payment`, with an `aria-live="polite"` status line
  ("Menunggu konfirmasi pembayaran…" → "Pembayaran diterima.") and a 5-second
  poller (`apps/storefront/src/lib/pesanan-poll.ts`) that stops once the
  order leaves `pending_payment`, once its `expiresAt` passes, after 15
  minutes, or pauses (never stops) while the tab is hidden.
- `toko-klien.ts` gains `createGatewaySession`, `PaymentMethodAvailability`/
  `OrderPaymentInput` gain `"gateway"`, and `Order` gains an optional
  `gateway?: {provider, status}`.
- `apps/storefront/scripts/stub-awcms.mjs` lists `gateway` when
  `payment.gatewayEnabled` is on, mints an idempotent-per-order session
  pointing at its own hosted `GET /stub/gateway/{id}` page ("Bayar
  (simulasi)"/"Batal"), and redirects back to `/pesanan?kode=…` either way.

A pure `nextPollDecision` scheduler (`apps/storefront/src/lib/pesanan-poll.ts`)
and `isValidGatewayRedirectUrl` (`apps/storefront/src/lib/gateway-redirect.ts`)
are both unit-tested with no DOM/timer at all;
`apps/storefront/tests/e2e/checkout.e2e.ts` gains a full gateway scenario
against the stub's own hosted page.

### Checkout prices real courier rates per destination (issue #109, S1 of #33)

The checkout shipping step's courier row stops being a permanent "segera"
placeholder. Coded against the contract [issue #106](https://github.com/ahliweb/awcms-one/issues/106)
(D4) names, so wiring `apps/cms`'s own RajaOngkir adapter in later needs no
storefront change.

- `cart/quote` sends `destination: {districtCode}` as soon as the address
  step's kecamatan `<select>` has a value, and re-quotes on every district
  change (including a saved-address autofill). Courier options render one
  radio per real, priced service (name, ETD, price) — or the same single
  disabled placeholder as before, now carrying a visible `note` explaining
  which of three reasons applies (courier off, no destination yet, the
  provider could not price this destination).
- An `aria-live="polite"` status line announces "Menghitung ongkir…" while a
  quote is in flight and a short failure message otherwise; every disabled
  row keeps a real `<label>` and its note as visible help text
  (`aria-describedby`), not a tooltip.
- `apps/storefront/scripts/stub-awcms.mjs` prices real JNE/J&T/SiCepat
  services from a new fixture (`shipping-rates.json`, three district codes ×
  three couriers × two services, per-kilogram pricing) and re-validates the
  chosen courier service against a fresh quote at order time, answering
  `409 CART_CHANGED` on any mismatch — the same treatment a stock/price
  change already gets.
- A pure `describeShippingOption`/`isShippingOptionSelected` module
  (`apps/storefront/src/lib/kurir-opsi.ts`) now owns the option → label
  decision, unit-tested with no DOM.

- No client-side arithmetic was added — every price shown still comes from
  the quote, formatted only through the existing `formatPrice`.

### WhatsApp OTP, marketing consent, and `/akun/pesan` (issue #115, S3 of #33)

Sign-in gains a second OTP channel, `/akun` gains a promo-consent toggle,
and signed-in shoppers gain a message inbox with the store. Coded against
the contract [issue #106](https://github.com/ahliweb/awcms-one/issues/106)
(D5/D8/D9) names, so wiring `apps/cms`'s own WhatsApp adapter and inbox
storage in later needs no storefront change.

- `/masuk` renders a "Kirim kode lewat: E-mail | WhatsApp" channel choice
  only when the public store settings' new `whatsappOtpEnabled` is `true`
  at build time; choosing WhatsApp swaps the identifier field to a phone
  input (`type="tel"`, `autocomplete="tel"`, an Indonesian-format hint) and
  both request/verify send `phone`. `409 CHANNEL_UNAVAILABLE` is a plain
  message, not a dead end. `/daftar` stays e-mail-only, with a one-line note
  saying so — registration is never offered a channel choice.
- `/akun` gains a "Preferensi Promo" card: a real `<input type="checkbox">`
  in its own `<label>`, saving on `change` (`PATCH …/account/me
  {marketingConsent}`), confirmed through an `aria-live="polite"` region,
  reverting its own checked state on failure with no reload.
- `/akun/pesan` (new page + script) mirrors `/akun/pesanan`'s own
  list/`?id=`-detail split: a keyset-paginated conversation list with an
  `aria-label`'d unread badge, a "Pesan baru" form, a thread view with a
  reply form shown only while the thread is open (a closed thread shows a
  note instead). `ROUTES.accountMessages`/`accountMessage(id)` and a new
  dashboard nav card round this out.
- `akun-klien.ts` gains `via`/`phone` on the OTP request/verify functions,
  a `{name?, marketingConsent?}` `ubahProfil` input, and
  `ambilPercakapan`/`buatPercakapan`/`ambilPercakapanById`/
  `kirimPesanPercakapan` — every one bearer-only through the same
  `denganPembersihanSesi` wrapper every other account call already uses.
  `akun-kontrak.ts`'s `Akun` gains `marketingConsent: boolean` (defaults to
  `false` for a session stored before this field existed).
- `apps/storefront/scripts/stub-awcms.mjs` implements the whole surface:
  WhatsApp OTP for the fixture phone `+6281234567890` (code `123456`,
  `409 CHANNEL_UNAVAILABLE` when `whatsappOtpEnabled` is off),
  `marketingConsent` on every account, and a conversations state machine
  seeded with one open thread (an unread store reply already on it) and one
  closed thread — every new customer message schedules a simulated store
  auto-reply 2 seconds later, so unread flags are exercised without a
  manual second message.

`apps/storefront/tests/pesan-build-smoke.test.ts` (new file) proves the
real build; `akun-klien.test.ts`/`akun-kontrak.test.ts` gain unit coverage
for every new request shape and the `marketingConsent` default.

## [0.6.0] — 2026-09-19

### ADR-0016 + OpenAPI contract for customer accounts, OTP, bearer sessions, affiliates

Epic #32 (customer accounts) needed its four architectural decisions settled and its
API contract argued through review **before** any handler exists, so C2–C4 (issues
#87–#93) code against a contract already reviewed and settled instead of re-deciding
it wave by wave.

- [ADR-0016](docs/adr/0016-customer-accounts-are-otp-verified-commerce-accounts-with-bearer-sessions.md)
  records identity (a `commerce` row, never `awcms_principals`), the OTP channel
  (e-mail now, WhatsApp deferred to #33), the bearer session transport (opaque
  token, `localStorage`, 30-day sliding TTL), the guest-row registration binding
  rule, the affiliate program's fresh design, and what stays explicitly out of scope.
- `apps/cms/openapi/modules/commerce.openapi.yaml` gains the full
  `/api/v1/commerce/storefront/account/*` surface plus the staff-side
  `/api/v1/commerce/affiliates*` routes, a new `customerBearer` security scheme kept
  deliberately separate from the staff `bearerAuth`/session schemes, and an optional
  bearer + `affiliateCode` on the existing anonymous order/review endpoints.
  Every new path is listed by name in `ROUTE_PARITY_EXEMPTIONS`
  (`apps/cms/scripts/api-spec-check.ts`) because no route file exists yet — each
  entry is removed the moment its own handler lands.
- `docs/api.md` documents the new "Customer accounts — planned — #87–#93" table and
  updates the "Not built" line to say the contract now exists (ADR-0016, issue #86)
  even though no handler does yet.

### Customer account auth endpoints — OTP request/verify, me, logout (C2)

Issue #89 (part of #32; contract #86/ADR-0016): the storefront's first four
`/api/v1/commerce/storefront/account/*` routes actually run. Built on #87's
schema/domain/store.

- `POST otp/request` — validates `{email, purpose, name?, phone?}` (register
  runs the full registration validator before an e-mail ever goes out), then
  always issues a code and always asks a new `CustomerOtpChannel` port to
  deliver it, answering `202 {sent:true, expiresInSeconds}` for every outcome
  (ADR-0016 D2's anti-enumeration rule); rate-limited 10/IP/h + 5/e-mail/h,
  env-tunable (`COMMERCE_ACCOUNT_OTP_RATE_LIMIT_*`).
- `POST otp/verify` — collapses every OTP failure reason into one
  `401 OTP_INVALID`; `purpose: "login"` with no account answers
  `404 ACCOUNT_NOT_FOUND`; `purpose: "register"` checks the phone against
  every existing account before binding (D4), answering
  `409 PHONE_ALREADY_REGISTERED` on conflict; a blocked account cannot
  verify into a session (`403 ACCOUNT_BLOCKED`). Success mints an opaque
  `cs_…` bearer session (D3) and answers `200 {token, expiresAt, account}`.
  Rate-limited 20/IP/h.
- `GET`/`PATCH me`, `POST logout` — bearer-secured via a new
  `application/customer-session-auth.ts` guard; a blocked account can still
  log out.
- `CustomerOtpChannel` (`domain/customer-otp-channel.ts`): an `email`
  adapter enqueues into `email`'s outbox, inside the same transaction as the
  OTP row, under a new derived category `derived.commerce_customer_otp`
  (`sql/919` seeds an EN+ID template per existing tenant); a `log` adapter
  (selected when `EMAIL_PROVIDER=log`/`EMAIL_ENABLED` isn't `"true"`) keeps
  dev/CI working without mail credentials. `commerce` gains a dependency on
  `email` for this.
- Commerce CORS preflight (`domain/commerce-cors.ts`) now accepts an
  `allowedHeaders` list, so the bearer routes' `OPTIONS` grants
  `authorization` alongside `content-type` — still no
  `Access-Control-Allow-Credentials` anywhere in the family.
- Audit events (masked e-mail/phone, never a code/token):
  `commerce.customer.otp_requested`, `otp_verified`, `login_failed`,
  `account_registered`, `logout`.
- The four implemented paths are removed from `ROUTE_PARITY_EXEMPTIONS`
  (`apps/cms/scripts/api-spec-check.ts`); OpenAPI/docs regenerated.
- Fixes a latent bug in #87's `consumeOtp`: the `registration` jsonb column
  round-tripped through `Bun.SQL`'s `UPDATE … RETURNING` as a raw JSON
  string rather than a parsed object, which #87's own tests never exercised
  far enough to notice — caught by this issue's integration suite.

### Customer account resource endpoints — addresses, wishlist, orders, reviews (C3)

Issue #91 (part of epic #32, C3; contract #86/ADR-0016). Built on #87's schema and
#89's bearer sessions, the storefront's account holders can now manage their own
data through eight `/api/v1/commerce/storefront/account/*` routes, all
`requireCustomerSession`-secured:

- `addresses` (`GET`/`POST`), `addresses/{id}` (`PATCH`/`DELETE`),
  `addresses/{id}/default` (`POST`) — max 10 live addresses, the first ever saved
  becomes the default automatically, and exactly one default per customer is now a
  DATABASE invariant (`apps/cms/sql/920_awcms_commerce_customer_addresses_default_index.sql`'s
  partial unique index), not merely an application one.
- `wishlist` (`GET`/`PUT`), `wishlist/{productId}` (`DELETE`) — `PUT` union-merges
  up to 200 product ids and returns the merged list; an id that is not a live
  product in the caller's own tenant is silently skipped, never a 400.
- `orders` (`GET`, keyset) and `orders/{orderCode}` (`GET`) — bounded to
  `created_at >= account.historyFrom` (ADR-0016 D4) and, for the detail route,
  ownership, both enforced INSIDE the query.
- `reviews` (`GET`) — the account's own submitted reviews.

The two existing anonymous routes, `POST .../storefront/orders` and
`POST .../storefront/reviews`, now accept an OPTIONAL bearer: present and valid,
the order/review is attributed to that account's own customer row instead of the
guest phone lookup; present but invalid/expired, `401 UNAUTHENTICATED` explicitly;
absent, unchanged. `POST .../orders` also accepts `affiliateCode` in the body —
shape-validated only in this issue, ignored until #92 wires attribution.

Removed from `ROUTE_PARITY_EXEMPTIONS` (`apps/cms/scripts/api-spec-check.ts`)
accordingly; only the C4 affiliate paths remain contract-only.

### Affiliate program — schema, commissions on completed orders, storefront + owner API, admin screen (C4)

Issue #92 (part of epic #32, C4; contract #86's D5). Built on #87–#91's customer
accounts, a customer can now enrol as an affiliate, refer other shoppers with an
`?ref=` code, and earn a commission staff can approve/pay/void.

**Schema** (`apps/cms/sql/921_awcms_commerce_affiliates_schema.sql`,
`922_awcms_commerce_affiliates_permissions.sql`,
`923_awcms_commerce_affiliates_worker_lifecycle_purge_grants.sql`):
`awcms_commerce_affiliates` (one row per
enrolled customer — an 8-char unambiguous-alphabet `code` unique per tenant, a
`commission_rate` snapshot copied from the store's own rate at enrolment time,
`status` `active`/`suspended`) and `awcms_commerce_affiliate_commissions` (one row
per order that ever earned a commission — `order_id` unique per tenant forever,
`base_amount`/`rate`/`amount` snapshots, `status` `pending → approved/void →
paid`). Plus `awcms_commerce_orders.affiliate_id` and
`awcms_commerce_store_settings.affiliate_commission_rate` (a real column, `null` =
program off). Permissions `commerce.affiliates.{read,update}`,
`commerce.affiliate_commissions.{read,update}` (`sql/922`); worker purge grants
(`sql/923`).

**Storefront** (bearer-secured, `requireCustomerSession`): `GET`/`POST
account/affiliate` (`POST` is idempotent — a second call returns the same row;
`409 AFFILIATE_PROGRAM_DISABLED` when the tenant's rate is unset) and `GET
account/affiliate/commissions` (keyset). `POST .../storefront/orders`'s
`affiliateCode` (shape-validated since #91) is now resolved against
`awcms_commerce_affiliates.code` — an unknown or suspended code links nothing and
never fails the checkout; a valid, active code sets `orders.affiliate_id`.

**Commission lifecycle**: the ONE place a commission is created is
`order-directory.ts`'s status-transition function, on the transition to
`completed` — `base = subtotal − discount − voucher_discount` (floored at zero),
`amount = round(base × rate / 100, 2)`, both via the module's existing
integer-cent string-decimal arithmetic (ADR-0003). No commission on self-referral,
and none if the affiliate has been suspended since the order was placed
(`shouldEarnCommission` re-checks both at completion time, independently of the
order-creation-time check).

**Owner API**, gated on the new permissions: `GET`/`PATCH
commerce/affiliates(/{id})` (list, edit status/rate), `GET
commerce/affiliate-commissions?status=` (list), `POST
commerce/affiliate-commissions/{id}/{approve,pay,void}` (state machine
`pending → approved → paid`, `pending|approved → void`, each transition requiring
an `Idempotency-Key`). `GET /commerce/store-settings/public` now exposes
`affiliateProgramEnabled: boolean` only — never the rate; the owner
`GET`/`PUT /commerce/store-settings` carry `affiliateCommissionRate` (0–100, two
decimals, nullable).

**Admin screen**: `/admin/commerce-affiliates.astro` — affiliates table
(code/customer/rate/status, suspend/activate/edit-rate) and a commissions table
(filterable by status, approve/pay/void), i18n `en`+`id`;
`/admin/commerce-settings.astro` gains the commission-rate field.

Removed from `ROUTE_PARITY_EXEMPTIONS` (`apps/cms/scripts/api-spec-check.ts`),
which is now empty — every path #86 documented ahead of its handler has one.

### Customer account, OTP and session schema (C1)

Issue #87 (part of #32; contract #86/ADR-0016 — this awcms repo's own ADR,
not yet written): the first slice of storefront customer accounts — schema,
domain and application layer only, no HTTP routes yet (those are Issue
#89's).

- `apps/cms/sql/917_awcms_commerce_customer_accounts_schema.sql` and
  `apps/cms/sql/918_awcms_commerce_customer_auth_worker_lifecycle_purge_grants.sql`:
  three new tenant-scoped, FORCE-RLS tables —
  `awcms_commerce_customer_accounts` (1:1 with an existing guest
  `awcms_commerce_customers` row, no password, ever), `awcms_commerce_customer_otps`
  (6-digit e-mail OTP, hashed, 10-minute TTL, 5 attempts) and
  `awcms_commerce_customer_sessions` (opaque `cs_` bearer token, only its
  hash stored, 30-day sliding TTL).
- New pure domain functions (`customer-otp.ts`, `customer-session-token.ts`,
  `customer-account-validation.ts`) and an application store
  (`customer-account-store.ts`) implementing ADR-0016 D4's `history_from`
  rule and a race-free, single-`UPDATE` OTP attempt counter.
- A new scheduled job, `commerce:customer-auth:purge`, deleting expired
  OTPs and expired/long-revoked sessions.
- Why now, separately from the HTTP layer: the schema/domain/store are the
  part every later slice (login, registration, session guard) depends on,
  and landing them first keeps each later PR small and independently
  reviewable.

### `db:commerce:renumber` could not run: the name list was bound as a malformed array

The one-off script from #72 passed a plain JavaScript array into `= ANY(${…})`, which Bun.SQL serialises as a comma-joined string rather than a PostgreSQL array, so the very first query failed with `malformed array literal` on every database. It now binds through `sql.array(names, "text")`, the way `data-lifecycle`'s executor already does.

- Verified against the local development database: `--dry-run` lists sixteen renames, the real run renames them, a second run reports nothing to do, and `db:migrate` then skips all 169 migrations instead of re-applying `901`.

### Affiliate program, from the shopper's side: `?ref=` capture, checkout attribution, `/akun/afiliasi` (issue #93, S3 of #32)

`apps/storefront` gains the shopper-facing half of #86's freshly designed affiliate program (D5) — the CMS/staff side is issue #92, tracked separately.

- `apps/storefront/src/lib/afiliasi-kontrak.ts` is a new pure-plus-storage contract: `validasiKodeAfiliasi` accepts exactly the contract's 8-character unambiguous-base32 code shape (`A`–`Z` without `I`/`O`, digits `2`–`9`), lenient on case; `bacaKodeAfiliasi`/`simpanKodeAfiliasi` read/write `localStorage` key `awcms-one:afiliasi:v1` (`{code, capturedAt}`), with a 30-day TTL an expired read drops and cleans up. Every storage access is guarded — a private window or blocked storage reads as "no referral captured", never throws.
- `apps/storefront/src/scripts/afiliasi-tangkap.ts`, mounted once from `BaseLayout.astro`'s existing script block (every page, not just the home page — a `?ref=` link can land a shopper anywhere), captures a valid `?ref=` on load and removes ONLY that parameter with `history.replaceState`, so canonical URLs stay clean without touching any other query string.
- `checkout.ts` sends `affiliateCode: bacaKodeAfiliasi()?.code ?? null` with every order — `toko-klien.ts`'s `CreateOrderRequest` gains the field additively. The CMS ignores an unknown/suspended code entirely (#86's D5): a bad or expired capture never blocks checkout.
- `apps/storefront/src/lib/awcms/pemasaran.ts`'s `StoreSettings` gains an optional `affiliateProgramEnabled` boolean, read from the public store-settings fetch at build time and defaulting to `false` when an older awcms does not send it — the same additive pattern `payment.proofUpload` already established.
- `/akun/afiliasi` (`afiliasi.astro` + `akun-afiliasi.ts`): when the program is disabled at build time, a short explanation and no controls at all; otherwise guest → link to `/masuk`; signed in with no affiliate row → "Gabung program afiliasi" (handles `409 AFFILIATE_PROGRAM_DISABLED`); enrolled → the referral link in a read-only input with a copy button (the same clipboard-API-plus-silent-fallback shape as `voucher-copy.ts`), commission rate, an Indonesian status label (Aktif/Ditangguhkan), stats formatted with `harga.ts`'s `formatPrice` (never computed client-side), and a keyset-paginated commissions list ("Muat lebih banyak") with per-row status labels (Menunggu/Disetujui/Dibayar/Dibatalkan). `aria-live`, `<noscript>`, a WhatsApp fallback, 44px controls, one `<h1>`, `noindex, follow` (the `/akun` `Disallow` prefix already covers the fetch).
- `apps/storefront/src/lib/akun-klien.ts` gains `ambilAfiliasi`, `gabungAfiliasi`, `ambilKomisiAfiliasi(cursor)` — bearer-only, wrapped in the same session-clearing behaviour every other function in that file already uses.
- `/akun`'s dashboard already links its "Afiliasi" card at `ROUTES.accountAffiliate` (declared since issue #88) — this issue is what makes that link resolve to a real page instead of a 404.
- `apps/storefront/scripts/stub-awcms.mjs` grows per-account `affiliate`/`commissions` state and `GET/POST /account/affiliate` + `GET /account/affiliate/commissions`; the fixture account (`budi@example.test`) is seeded already enrolled with a deterministic code and three commissions, one per status; a freshly registered account starts unenrolled. `POST /orders` records `affiliateCode` on the created order when present. `apps/storefront/tests/fixtures/awcms/store-settings-public.json` sets `affiliateProgramEnabled: true`.

### Customer accounts: addresses, order history, synced wishlist, reviews (issue #90, S2 of #32)

`apps/storefront` gains the rest of the customer-account surface #86 contracted: `/akun/alamat` (addresses), `/akun/pesanan` (order history and an owned-order detail view), `/akun/ulasan` (reviews), and an account-synced wishlist — all static (`output: "static"`, no `prerender = false`), calling `apps/cms`'s bearer-authenticated `/api/v1/commerce/storefront/account/*` routes directly from the browser, continuing S1's pattern (issue #88).

- `apps/storefront/src/lib/akun-klien.ts` gains one function per remaining #86 endpoint: addresses (list/create/update/delete/set-default), the account wishlist (get/union-merge `PUT`/remove), orders (keyset list/detail-by-code), and reviews (list) — every one bearer-only, clearing the local session on `401 UNAUTHENTICATED` like every existing function in that file.
- `apps/storefront/src/lib/wilayah-region-select.ts` is the province/city/district cascading-select wiring extracted out of `checkout.ts`'s original inline code, so `/akun/alamat`'s own form and `checkout.astro`'s new "Pilih alamat tersimpan" saved-address autofill share one region-selection module instead of two drifting copies.
- `apps/storefront/src/lib/pesanan-render.ts` extracts `/pesanan`'s (issue #30) own order-detail rendering out of `pesanan.ts` so `/akun/pesanan?kode=` renders an `Order` identically — `/pesanan`'s own behaviour and tests are unchanged.
- `apps/storefront/src/lib/wishlist-sinkron.ts` is a PURE wishlist-merge function (union by `productId`, earliest `addedAt` wins, capped at 200 items), wired in by `wishlist-akun-sync.ts`: on login the local wishlist is pushed to the account and replaced by the merge of local and server state; while signed in, every heart-button toggle and the `/wishlist` page's own remove action write through to the account; logging out leaves the local copy untouched; a network failure degrades to local-only operation with a shared `aria-live` status region.
- `toko-klien.ts`'s `createOrder` and `submitReview` each gain an OPTIONAL second `bearerToken` argument — every existing anonymous caller is unaffected; `checkout.ts` passes the signed-in shopper's session token so a placed order is bound to their account.
- `apps/storefront/scripts/stub-awcms.mjs` grows per-account addresses/wishlist/orders/reviews storage, seeding the fixture account with two addresses (one default) and two orders — one dated before `historyFrom` to prove the server, not the client, enforces #86's D4 history-window rule.

### Customer accounts: `/masuk`, `/daftar`, `/akun`, and a bearer client (issue #88, S1 of #32)

`apps/storefront` gains its first customer-facing authentication surface — an e-mail OTP sign-in (`/masuk`), registration (`/daftar`), and a signed-in account shell (`/akun`) — all static (`output: "static"`, no `prerender = false`), calling `apps/cms`'s `/api/v1/commerce/storefront/account/*` routes directly from the browser, per issue #86's contract. No password is ever collected, sent, or stored — matching ADR-0007's "the storefront holds no runtime credential" posture and #86's own D1/D2/D3 decisions (bearer session, no link to the staff `awcms_principals` table).

- A new customer-session store (`apps/storefront/src/lib/akun-sesi.ts`, pure logic in `apps/storefront/src/lib/akun-kontrak.ts`) keeps `{token, expiresAt, account}` in `localStorage` (`awcms-one:akun:v1`), expiring itself on read and dispatching `akun:berubah` on every write.
- A new bearer-aware client (`apps/storefront/src/lib/akun-klien.ts`) reuses the request/envelope plumbing extracted from `toko-klien.ts` into `apps/storefront/src/lib/toko-permintaan.ts` — `toko-klien.ts`'s own public API and behaviour are unchanged.
- `Header.astro` gained a `[data-akun-tautan]` link that swaps to the signed-in shopper's name once a session exists (`apps/storefront/src/scripts/akun-header.ts`).
- `apps/storefront/src/config/routes.ts` gained `login`, `register`, `account`, and four more constants (`accountOrders`, `accountOrder`, `accountAddresses`, `accountReviews`, `accountAffiliate`) for pages S2/S3 build later — their links resolve to a 404 until then, by design.
- `robots.txt.ts` disallows `/masuk`, `/daftar`, `/akun` (the bare `/akun` prefix also covers its future children); all three pages carry `<meta name="robots" content="noindex, follow">`.
- `apps/storefront/scripts/stub-awcms.mjs` implements the `/account/*` OTP/session state machine (fixed code `123456`, a seeded `budi@example.test` account) so this app's own build-smoke and future e2e tests exercise the real request/response shapes rather than a hand-rolled fixture.

## [0.5.0] — 2026-09-18

### Commerce migrations renumbered into a reserved `9xx` range

`apps/cms/sql/*.sql` is one flat, lexically-ordered migration sequence owned by upstream `ahliweb/awcms`'s own `db-migrate.ts`. This repo's own `commerce` module originally numbered its sixteen migrations `153`–`168`, inside upstream's own `001`–`899` range — the only range that existed at the time. Upstream has since started adding its own migrations from `153` onward (`sql/153_awcms_blog_institution_logo.sql`, issue #59), and every future upstream `git subtree pull` will keep colliding with this repo's own commerce numbers.

The sixteen commerce migrations are renumbered to `901`–`916` (offset +748: `153`→`901`, … `168`→`916`), a range upstream cannot reach. Future commerce migrations continue at `917`. See [ADR-0015](docs/adr/0015-commerce-migrations-live-in-the-reserved-9xx-range.md) for the options considered and rejected (widening the runner's pattern to four digits, keeping the numbers and documenting the tie-break, a separate `sql/commerce/` directory — all three would have required editing the upstream `db-migrate.ts` file this repo never patches locally).

- Every reference to the old `sql/153`–`sql/168` numbers across source, tests, OpenAPI, and documentation was updated to the new `sql/901`–`sql/916` numbers — except upstream's own `sql/153_awcms_blog_institution_logo.sql` and its references, which are untouched, and historical prose describing a specific past commit's diff, which stays historically accurate.
- A new `apps/cms/tests/commerce-migrations-range.test.ts` enforces the split (`9xx` for commerce, below `900` for everything else) so it stays true after every future `git subtree pull`.
- **Operator step:** a database that already ran `db:migrate` against the old file names must run `bun run db:commerce:renumber` once, from `apps/cms`, before its next `db:migrate` — a new, transactional, idempotent compatibility script (`apps/cms/scripts/commerce-migrations-renumber.ts`) that updates the sixteen already-applied rows' recorded names and checksums. No production PostgreSQL exists yet for this repo, so no database needs this today; a fresh database needs nothing at all, since it applies the new file names directly.

## [0.4.0] — 2026-09-18

### Reconcile apps READMEs found broken by #43's review

Two defects in `apps/**` READMEs, both found while reviewing PR #43 and out
of scope for it since it only touches root-level docs.

- `apps/storefront/README.md`'s stub-workflow paragraph: PR #41 (issue #30)
  inserted the new state-machine clause mid-sentence, between "straight from
  the committed fixtures" and "under `apps/storefront/tests/fixtures/
  awcms/`", orphaning the second half as its own fragment line. Restored the
  original sentence and made the issue #30 addition its own well-formed
  sentence, keeping the file's hard-wrap style.
- `apps/cms/src/modules/commerce/README.id.md` had fallen behind Issue #29:
  the whole "Customers, orders and reviews" section was missing from the
  mirror, the admin-screens heading and body still described the
  pre-#29 eight-screen/32-permission state, and the frontmatter table
  (tables, permissions, API, events, dependencies, jobs) plus several
  prose paragraphs (the `manualRating`/`manualSoldCount` note, the voucher
  redemption paragraph, the `downloadLink` DTO note, and "Dengan sengaja
  tidak ada di sini") still described the pre-#29 shape — one of them
  (the `downloadLink` note) had drifted into stating the opposite of what
  the corrected English source now says. Translated the missing section
  and brought every drifted paragraph back in line with `README.md`,
  paragraph by paragraph. Verified the module has nineteen
  `awcms_commerce_*` tables and 39 permissions against `module.ts`, both of
  which now match `README.md`; no factual error was found in the English
  source itself.

### `audit:rilis` count bound raised from 10 to 20 waiting changesets

The gate's own docblock called 10 files a "starting assumption pending real
release history". There is history now: v0.3.0 folded ten changesets from
one increment, and increment 3 (epic #46) produces one changeset per atomic
PR — fourteen children plus follow-ups — before its own release, so the
bound of 10 turned `check` red on every PR in the second half of the
increment while asking the contributor for nothing. Twenty is the measured
size of one increment's release plus headroom; the 14-day age bound, which
is the one that actually catches an unwatched backlog, is unchanged.

- Only felt while developing: `bun run audit:rilis` no longer reddens a
  branch merely because an increment is more than half merged.

### Rule-based legacy redirects for seputarborneo's rubrik/daerah/mitra/video/static/search URLs

Issue #28's redirect map only ever knows a URL an operator/import explicitly
recorded as a `awcms_seo_redirects` row — right for a single article, but
seeding one row per rubrik/daerah/mitra/video/static/search URL would mean
hundreds of rows for a handful of fixed, deterministic shapes that
seputarborneo's own `include/nav_menu.php`
(`seputarborneo_rubrik_resolve()`/`_kanonik()`) already encodes as a lookup
table, not a database query.

`apps/storefront/server/pengalihan-aturan.mjs` is a new, pure, table-driven
module for exactly those shapes, wired into `legacyRedirectLocation()`
**after** the row-based map — an operator-authored row always wins on
overlap. It covers `/rubrik/{slug}.html` (including `VIDEO`/`video` → the
`/video` list, not a rubrik archive), `/daerah/{kategori}.html` (plus 14 old
city names), `/mitra-borneo/{slug}.html` (24 channels, matching issue #57's
own institution seed list), `/umum/{slug}.html` (UMUM's children are
ordinary rubriks here), `/rubriks/?news=&kt=&lanjut=` (the SAME dispatch as
`/{A}/{B}.html`, not a re-derived one), `/video/?video={id}-{slug}.html`/
`{id}_{slug}.html`/the bare `?video={id}` shape (resolved only against a
known `/video/?video={id}-…` row — a DIFFERENT id space from `/news/…`,
never a guessed slug), the three static pages, the search box (302, not
301 — a search result is not permanently moved), and
`/img/?news={id}`/`/index.php`/`/?subscribed=1`.

- `apps/storefront/server/penyaji.mjs`'s `legacyRedirectLocation()` now
  falls through to the new module on a row-map miss; its return shape grew
  to allow `{ location, status }` for the one 302 case, while every
  existing caller (including
  `apps/storefront/tests/berita-penyaji-legacy.test.ts`, unedited) keeps
  working against the plain-string 301 shape it already returned.
- `apps/storefront/tests/pengalihan-aturan.test.ts` covers every rule
  (encoded/decoded input, trailing slash or not), the documented
  `WISATA`/`Wisata` collision (both intentionally land on
  `/rubrik/wisata`), and a loop guard proving no rule's destination matches
  any rule's own source shape.
- `docs/routing.md`/`.id.md`'s "Legacy redirects" section documents the full
  table.

#### Post-review corrections (PR #61)

Six defects found reviewing the first version of this change, all fixed on
the same branch:

1. The video rule (`?video={id}-…`) was matching the id against `/news/…`
   rows — `berita_red` (`/news/…`) and `berita_vid` (`/video/?video=…`) are
   two INDEPENDENT MariaDB id spaces (issue #58/B2), so this could redirect
   a reader to a numerically-coincidental, unrelated article. It now looks
   up a `/video/?video={id}-…`/`{id}_…` row exclusively, and also resolves
   the bare `?video={id}` shape the old homepage hard-coded.
2. The `/news/{id}…` id lookup only matched a hyphen separator; issue #58's
   importer documents an underscore template
   (`/news/{legacyId}_{slug}.html`), so a real row could silently miss. Now
   matches `-`, `_`, or `.` (a bare id with no slug).
3. `/rubriks/?news={A}&kt={B}` is exactly `/{A}/{B}.html` per `.htaccess`
   — it now reuses the same rubrik/daerah/mitra/umum dispatch instead of
   always answering `/rubrik/…`, so e.g. `news=daerah&kt=Sampit` correctly
   lands on `/daerah/kotawaringin-timur`, not `/rubrik/kotawaringin-timur`.
4. A `/rubriks/?news=` value that normalizes to empty (e.g. `%21%21%21`)
   no longer produces `Location: /rubrik/`.
5. `/rubrik/VIDEO.html`/`/rubrik/video.html` now redirect to `/video` (its
   own list page) instead of a `/rubrik/video` page this app does not have.
6. The `/news/…`/`/video/?video=…` id lookups now read from an
   `id -> target` index built once per row-based map object and cached
   (`WeakMap`), instead of an `Object.keys` scan repeated on every request
   — load-bearing once issue #58 (B2) imports seputarborneo's ~25k rows.

#### One more correction: the row-based (issue #28) map itself

`apps/storefront/src/profil/berita/pages/index/pengalihan-legacy.json.ts`'s row-based map — the one
`pengalihan-aturan.mjs` only ever falls through to on a miss — had two
related bugs of its own, found while wiring the above:

- It rebuilt every `legacy_blog` row's destination as `/berita/{slug}`
  unconditionally, but `apps/storefront/src/lib/berita.ts`'s `getPosts()` never publishes a
  video post there (only `/video/{slug}`) — every imported video's redirect
  would land on a page this app never builds. `buildLegacyRedirectMap()`
  now takes an optional `videoSlugs` set (default empty — every existing
  call/test keeps its prior behavior) and the page supplies it from one
  `getVideo()` call at build time.
- `normalizeLegacyPath` stripped the query string unconditionally, which
  collapsed every `/video/?video={id}-…` row (issue #58/B2's own template
  for a video redirect) onto the identical bare `/video` key — losing the
  id the video fix above needs, and setting up a build-time throw the
  moment a second, differently-targeted video row existed. It now preserves
  the query for that one shape only.

### Seed seputarborneo reference taxonomy, institutions, sample posts, legal pages, ad placements, social links, and legacy redirects

`tools/seed-borneojek-mart.ts` previously seeded 3 store-flavoured blog terms, 3 posts, 2 legal pages, 0 institutions, 0 ad placements, and 0 redirects — against a real database every news page the storefront's `/berita`, `/rubrik/*`, `/daerah/*`, and `/mitra/*` routes render was empty. This gives every developer, reviewer, and CI job something real to look at instead of an empty news IA, modelled on seputarborneo's own reference structure (`include/nav_menu.php`, verified 2026-09-18) so it matches the shape `apps/storefront`'s news pages were actually built against.

- An 8-rubrik `category` taxonomy tree (politik/hukum/nasional/olahraga/wisata/daerah/mitra-borneo/umum) with umum's topical children — including a `wisata-travel` child, a deliberate slug choice recorded in `tools/seed-borneojek-mart.ts`'s own docblock: `awcms_blog_terms_slug_dedup` (`apps/cms/sql/035_awcms_blog_content_schema.sql`) is unique on `(tenant_id, taxonomy_type, slug)` with no `parent_id` component, so this one tree cannot hold seputarborneo's own two `wisata` slugs (a top-level rubrik and a UMUM child) the way its legacy two-column MySQL schema could.
- The 27-institution legislative/executive directory — seputarborneo's own 24-channel Mitra Borneo list plus a bare `Pemkab` for the 3 regencies that list leaves out (Kotawaringin Barat, Sukamara, Barito Selatan), added so all 14 Kalteng regencies/cities have at least one institution to carry their `regionCode` (region membership is institution-only) — each `regionCode` resolved by NAME against `GET /api/v1/idn-regions/regions` at seed time rather than a hard-coded Kepmendagri code.
- 44 sample news posts — at least two per rubrik (all 14, including umum's children) and at least one filed to every one of the 27 institutions through `institutionIds`, so every `/rubrik/*`, all 14 `/daerah/*`, and all 27 `/mitra/*` archives render with content rather than an empty state; generic, clearly-marked placeholders with no real people or events, three carrying a Portable Text `videoNews` node with a clearly-marked placeholder YouTube id.
- Three additional legal pages: `redaksi` (generic placeholders, deliberately not seputarborneo's own company/personnel data), `pedoman-media-siber` (Dewan Pers's public text, ported), and `disclaimer` (genericized to this tenant).
- Six social links and a WhatsApp number on the site profile.
- 5 sample `legacy_blog`-origin redirects exercising `docs/routing.md`'s row-based legacy-redirect path.
- Ad placements are attempted for real (upload-session → PUT → finalize) and gracefully skipped with one explanatory line — counting only the placements actually left unapplied — when, and only when, the create-session route answers its `502 PROVIDER_ERROR` "R2 not configured" refusal (verified against `apps/cms/src/pages/api/v1/media/news-images/upload-sessions/index.ts`); this repo's local/CI compose stack is exactly such a deployment, so no ad placement is actually created here today, and the moment R2 is configured this step creates all 12 unattended (`sidebar_middle` with the 300x600 creative, matching seputarborneo's half-page `kiri-tengah` slot). Every other media failure — a 400 mime/size refusal, a 403 on the presigned PUT, a 422 or transient 502 from finalize, a network error, a rejected placement POST — is reported per placement and fails the seed, so a real breakage can never hide behind the "no R2 here" message.
- `MACHINE_CREDENTIAL_PERMISSION_KEYS` (the read-only token `apps/storefront`'s build uses) gains the 8 `blog_content`/`seo_distribution`/`site_profile`/`idn_admin_regions` read keys the news surface actually calls — each copied verbatim from its route file's own `authorize` guard, never guessed. Because the machine-credential surface has no "widen scope" verb (only create and `{id}/revoke`), a tenant seeded before this scope grew would otherwise have kept its narrower credential forever and the 403 this issue closes would have stayed open everywhere except a fresh database: the seed now compares the live credential's `allowedPermissionKeys` with its own list and, on a mismatch, revokes and reissues, printing the new token once with an `ACTION REQUIRED` line — the old token fails on its next request, so `AWCMS_API_TOKEN` must be updated wherever the build reads it.
- `resolveKaltengRegions` lists Kalimantan Tengah's regencies/cities with ONE `GET /api/v1/idn-regions/regions?level=2&parentCode=…` request and matches the 14 names in memory, instead of the 14 identical requests it used to issue.
- Found and fixed, for every page/post this script has ever seeded (not narrowly this issue's own): `createBlogPage`/`createBlogPost` always write `status: 'draft'`, and nothing published either past it, so `kebijakan-privasi`/`tos` and BjekMart's own 3 posts were, and would have stayed, invisible to `apps/storefront`'s build. Found and fixed while verifying this issue's own rendering acceptance criteria against a real seeded local CMS.
- Every step is additive to the existing seed and follows the same idempotent `ensure*` posture already established — verified locally with two consecutive `bun run db:seed:cms` runs against a freshly reset/migrated database: the second run reports 0 created for everything this issue adds. `apps/storefront`'s build against this real seeded CMS now renders `/berita` (19 article pages), all 14 Kalteng `/daerah/*` (19 total with the neighbouring Lintas Kalimantan provinces), all 27 `/mitra/*`, `/rubrik/politik`, `/halaman/redaksi`, and 3 `/video/*` pages.

### Exporter from the seputarborneo MariaDB dump to `blog_content`'s legacy-import pipeline

`tools/import-seputarborneo.ts` (`bun run import:seputarborneo`) reads seputarborneo.com's legacy MariaDB archive and writes the input files `apps/cms`'s own operator pipeline for exactly this job expects — `bun run blog:legacy:import` (Issue #599/ADR-0114 in upstream awcms). It makes no network call itself; the actual import runs from inside `apps/cms`, against the same `borneojek-mart` tenant `tools/seed-borneojek-mart.ts` bootstraps.

The **why** is mostly about what an earlier design got wrong: a first pass of this tool called the public HTTP API directly, but no public route can backdate `published_at` for an already-past article or write `legacy_source_id` — `apps/cms`'s own `blog:legacy:import` does both, and was built (per its own docblock) using this exact archive as its reference case. Routing through it also means this exporter does not need its own HTML→Portable Text converter — a second one would diverge from the converter whose refusals the pipeline actually reports and acts on.

- A streaming MariaDB dump reader (`tools/lib/mysql-dump-reader.ts`, unchanged from this issue's first pass) that learns each table's column order from its own `CREATE TABLE` statement — verified necessary against the real dump, whose `berita_vid` schema differs from the reference repo's own migrated fixture.
- The exporter writes `posts.ndjson`/`videos.ndjson` (`legacy-import-record.ts`'s exact field shape), `redirects.json` (built directly from the raw legacy title, correct even for the ~171 rows a naive `{slug}`-templated redirect would get wrong), `term-map-hints.json` (this exporter's own taxonomy classification, as a work aid), and `site-profile.json`.
- One small, deliberate exception to "no HTTP client": `--assign-institutions`, a follow-up pass run after `blog:legacy:import --commit`. That pipeline calls `syncPostTermAssignments` but never `syncPostInstitutionAssignments` (verified directly), so a `DAERAH`/`MITRA BORNEO` article would otherwise import with no institution at all and never reach `/daerah/{slug}`/`/mitra/{slug}` — both this issue's own acceptance criterion.
- Verified end to end against the real 228 MB dump: 25,490 `berita_red` rows read, 25,489 exported, 0 unmapped taxonomy values, 35 `berita_vid` rows exported. The full `blog:legacy:import --commit` run against a live, seeded tenant is deliberately deferred to after issue #57 merges.
- `redirects.json` is shaped by how it is consumed, not by the legacy URLs alone (review round 2 of PR #67): every row carries `origin: "legacy_blog"`, because the storefront's `getLegacyRedirectRows()` serves only that origin and would have silently ignored an `import`-origin row; and a video post's source is a synthetic, query-free `/video/{id}-{slug}.html` rather than the real `/video/?video={id}-{slug}.html`, because the CMS strips a redirect source's query string at write time and every video row would otherwise have collapsed onto one bare `/video` — breaking the import chunk, or redirecting the `/video` list page itself. `apps/storefront/server/pengalihan-aturan.mjs` now indexes that key by id and still answers the real inbound `?video={id}` URL from it.
- `--push-redirects [--commit]` (`tools/lib/redirect-push.ts`): ~51,000 redirect entries against a route capped at 200 per all-or-nothing call is a ~256-call loop, which the first runbook left to `curl` by hand. The exporter now runs it — a whole-file dry run by default, then real chunks each under an `Idempotency-Key` derived from the chunk's content, so a crash mid-run is safe to rerun (committed chunks replay from the CMS's idempotency record). A file-wide duplicate check runs before any call, because the route only detects duplicates within one chunk.

### Storefront ad popup: a native `<dialog>` on creative click

Since issue #47 an ad slot on the news surface renders its creative as a
real `<img>` — 300×250, the slot's own size — inside an anchor straight to
the advertiser. seputarborneo (the site this news surface mirrors) does
something more useful with that click: `js/main.js`'s `initAdPopup()`
opens the creative at full size in a modal, with a clear disclosure and a
deliberate "open the ad" step, so a reader can look at an ad without being
sent off-site by a mis-tap on a small image. Issue #53 ports that
behaviour, dropping the jQuery and the hand-rolled modal the original
needed: the native `<dialog>` already gives focus trapping, `Escape`, an
inert page behind it, and the backdrop.

`apps/storefront/src/scripts/iklan-popup.ts` is mounted once from
`apps/storefront/src/layouts/BeritaLayout.astro` (an external module —
this app's `script-src 'self'` allows nothing inline) and listens for one
delegated click on `.ad-slot [data-iklan-popup]`, so every slot on every
news page — including the sidebar slots issue #49 adds in parallel — is
covered without any page knowing the module exists. The dialog is built on
the first click and reused. `IklanSlot.astro` marks a linked creative's
anchor with `data-iklan-popup`/`data-iklan-nama`/`data-iklan-label` and
nothing else changes there; an UNLINKED creative, which had no anchor to
decorate, now wraps its image in a real `<button type="button">` so the
"no destination" state is reachable by keyboard too.

- A reader who clicks an ad creative sees it at natural size (capped at
  90vw/90vh), the advertiser's name, the disclosure label, and a "Buka
  iklan" CTA to the real destination (`rel="sponsored noopener"`); a
  creative with no destination shows "Iklan ini belum memiliki tautan
  tujuan" and no CTA. ✕, backdrop, and `Escape` close it; focus returns to
  the creative; the page does not scroll underneath.
- No JavaScript, or no `<dialog>` support: the anchor navigates as before.
  A Ctrl/Cmd/Shift/Alt or middle click is left to the browser.
- The CTA never trusts the CMS's `linkUrl` into a new `href` unchecked —
  anything that is not an absolute `http(s)` URL is treated as no
  destination.
- Tests: a Playwright spec through the existing `bun run test:e2e` harness
  (`apps/storefront/tests/e2e/iklan-popup.e2e.ts`) plus DOM-free unit and
  wiring guards (`apps/storefront/tests/iklan-popup.test.ts`). The ad
  fixture gains one unlinked `article_bottom` creative so an article page
  carries both trigger shapes.
- Found, not fixed (outside this issue's files): the preview server
  answers `/berita` and `/video` with the 404 page — `build.format:
  "file"` emits `berita.html` beside the `berita/` directory, and
  `@astrojs/node`'s static handler rewrites a directory-shaped URL to
  `berita/index.html` before `send`'s `.html` fallback runs. Recorded in
  `apps/storefront/README.md`'s "Ad popup" section for follow-up.

### Storefront build no longer floods the CMS with 56 concurrent region requests

`apps/storefront`'s `/index/wilayah-kecamatan-{code}.json` route fetched the
districts of every regency under every configured province in one
`Promise.all` — 56 concurrent `GET /api/v1/idn-regions/regions?level=3` calls
with the default `PUBLIC_WILAYAH_PROVINSI`. `apps/cms` admits at most 40
`interactive` requests at once (8 running + a bounded queue of 32,
`apps/cms/src/lib/database/work-class.ts`) and rejects the rest with a 503, so a
build against a real, seeded CMS failed deterministically with 16
`database.pool.rejected` — while every stub-backed gate stayed green, because
the stub never refuses anything. Found while verifying issue #57 against the
local database (issue #71).

- Every region request in `apps/storefront/src/lib/awcms/wilayah-checkout.ts`
  now passes through one module-level, dependency-free concurrency limiter
  (`MAX_IN_FLIGHT_REGION_REQUESTS` = 6). The bound lives inside the one function
  every request goes through, not in the routes, so no present or future caller
  can fan out past it by forgetting a helper; the routes' `Promise.all` stays,
  fanning out promises rather than requests.
- Why 6: under the CMS's 8 *running* `interactive` slots, not merely under the
  40 it admits — the region walk never queues on an idle CMS and leaves room
  for the rest of the same `astro build` and the CMS's own admin users.
- Fewer, bigger calls were considered and rejected: the route filters
  `parentCode` as an exact match on the direct parent and documents `after`
  only as "the last code of the previous page", so a province-wide level-3
  walk would mean either walking the whole country or inventing cursor
  semantics the API does not promise.
- `apps/storefront/tests/wilayah-checkout.test.ts` asserts the ceiling over the
  real 56-regency fan-out with a mocked client; `apps/storefront/README.md`
  documents the ceiling and the CMS limit it stays under.

### Logo Instansi — an institution's emblem beside the article it filed

Issue #59 (C1), the last of its three steps. seputarborneo.com v2.3.0 lets
an editor attach a regency's emblem to an ARTICLE; here every such article
is already filed under that regency's institution, so the emblem hangs off
the institution instead — upstream awcms#806's `logo_media_id`/`logo_alt`,
carried in by the `apps/cms` subtree pull (step 2, PR #68), resolved
through issue #47's media client.

- `/berita/{slug}` renders the emblem as a float beside the opening
  paragraph, linked to that institution's own page, with no background or
  border (an emblem is nearly always a transparent PNG/SVG — upstream's
  2.3.2 release removed those decorations for the same reason).
- `/mitra/{slug}` shows the same emblem on the institution's landing page,
  which until now rendered only a name, a description and a post list.
- One upload serves every article of that institution and changing it
  updates them all — the property seputarborneo's own "satu logo dipakai
  berulang" rule was after, with one source of truth instead of a per-post
  picker that can disagree with the channel the article is filed under.
- An article with no institution, an institution with no emblem, or a
  stale media id renders nothing at all: no empty frame, no broken image.

Only felt while developing: `RawInstitution.logoMediaId`/`logoAlt` are
OPTIONAL, so a build pointed at an `apps/cms` older than the subtree pull
renders no emblem rather than crashing on a missing property; every
emblem in the list resolves in the same batched `resolveMedia` call the
post images already use.

### Storefront media client: article images, ad creatives, YouTube facade

`apps/storefront` could see that a post, a gallery item, or an ad
placement HAD a photo or a video, but had no way to turn that into a URL —
`apps/storefront/src/lib/awcms/media.ts` had no `media_library` read client
at all, so every image-bearing block degraded to a stated placeholder
(issue #28's own recorded deviation). A reader of the news surface saw
text, never a photo; a video post linked out to YouTube instead of playing
inline; an ad slot showed its name, never its creative.

`apps/storefront/src/lib/awcms/media.ts` batch-resolves a media object id
to its public reference via `GET /api/v1/media/objects` (chunked at 100 ids
per call, memoized per build) and reads the deployment's media origin via
`GET /api/v1/media/public-origin` for the CSP artifact — both newly
verified against `apps/cms`'s own route files rather than guessed from the
issue text. `apps/storefront/src/lib/berita.ts` collects every visible
post's `featuredMediaId` and every gallery item's `mediaObjectId` up front
and resolves them in one batched call; an id that does not resolve
(unverified, deleted, or never uploaded) is logged once and renders as no
image, never a broken `<img>`.

- A news card and an article's hero figure now render a real, sized `<img>`
  (no CLS) with a credit line when the CMS has verified the media's rights.
- A gallery image and an ad creative render as real `<img>`s.
- A `videoNews` block renders a click-to-load facade — a poster image from
  YouTube's own fixed CDN convention, swapped for a real
  `youtube-nocookie.com` `<iframe>` only after a genuine click
  (`apps/storefront/src/scripts/video-facade.ts`) — never a third-party
  frame/script before that.
- `apps/storefront/src/pages/csp.json.ts` widens `img-src` with the
  resolved media origin and, only when this build has a video post,
  `img-src`/`frame-src` with the two YouTube origins the facade needs.
- The storefront build credential's permission set
  (`tools/seed-borneojek-mart.ts`) gains `media_library.media.read`.

**Known cross-PR dependency:** `apps/storefront/server/penyaji.mjs`'s
`buildCsp` (a sibling issue this wave, not this change) does not yet read
the CSP artifact's new `frameSrc` field — until it does, a real deployment
still serves `frame-src 'none'` and the facade's `<iframe>` will not load,
even though every other piece (the resolved images, the artifact itself)
already works. The artifact change is additive and does not regress an
older reader.

### `apps/storefront`: news chrome — primary nav, Daerah panel, ticker, utility bar, footer directory, footer leaderboard slot, back-to-top

Every news-surface page (`/berita`, `/rubrik/*`, `/daerah/*`, `/mitra/*`,
`/video`, `/tag/*`, `/penulis/*`, `/arsip/*`, `/cari-berita`) rendered the
STORE's commerce header/footer — product nav, a cart badge, a wishlist link —
because `BeritaLayout.astro` only ever wrapped `BaseLayout.astro` and added a
stylesheet. A reader landing on a news article saw "Keranjang"/"Wishlist" in
the header and a commerce footer with no way back into the news section's own
taxonomy. This closes issue #48 (increment 3, epic #46), porting
seputarborneo.com v2.4.0's own header/nav/footer patterns — not its PHP —
onto this app's real, live CMS data.

- `BaseLayout.astro` gained two named slots (`header`/`footer`, defaulting to
  the store's `Header`/`Footer` — every non-news page's rendered HTML is
  unaffected) so `BeritaLayout.astro` can keep wrapping it and fill those
  slots with the news chrome instead, while `<head>` and `<main id="konten">`
  stay the ONE shared implementation every page gets — no duplicated
  `<head>`, so issue #54's OG/Twitter meta and issue #56's analytics beacon
  (both landing in `BaseLayout.astro`) reach news pages automatically.
- The utility bar (`BilahUtilitas.astro`): today's WIB date, the editorial
  e-mail, the Redaksi/Pedoman Media Siber/Disclaimer links (rendered only
  when actually published), and official-account social icons — Facebook, X,
  Instagram, TikTok, YouTube, Threads — detected by URL host
  (`apps/storefront/src/lib/ikon-sosial.ts`), with an independent `http(s)`-only guard even
  though the CMS already filters at the source.
- The primary nav (`NavBerita.astro`, data from `apps/storefront/src/lib/navigasi-berita.ts`):
  Beranda · Politik · Hukum · Nasional · Olah Raga · Wisata · Daerah · Video —
  a rubrik missing from this build's taxonomy is omitted, never a dead link.
  The Daerah panel (14 Kalteng regencies/cities with an institution) is
  always fully server-rendered, with no `hidden` attribute in the initial
  HTML — a `<script>` only ever ADDS `hidden` at runtime, and only when the
  reader is not already on a `/daerah/*` page; `Escape` closes it and returns
  focus to the toggle.
- The "Terkini" ticker (`Ticker.astro`): the 3 latest post titles, as a plain
  static list — no auto-scrolling marquee, so there is no motion for
  `prefers-reduced-motion` to need to disable in the first place.
- The footer (`FooterBerita.astro`): brand/contact, Rubrik, Umum, and Daerah
  columns, the full Mitra Borneo institution directory ordered
  Pemprov/DPRD Kalteng first then per regency, a `<slot name="buletin" />`
  for issue #50's newsletter form, the legal bar, and a leaderboard
  (`<IklanSlot placement="homepage_bottom">`, decision 4 of epic #46 — reuses
  the existing placement key rather than inventing one) rendered above the
  footer. Back-to-top is a real, always-present `<a href="#atas">` — CSS
  hides it until scrolled, but `:focus-visible` reveals it for keyboard users
  regardless of scroll position.
- The masthead logo stays a text wordmark this wave — this app has no
  media-object client yet (issue #47 adds one for article images only); a
  `TODO` in `NavBerita.astro` marks where a future issue resolves
  `identity.logoMediaId` to an `<img>`.
- Today's date in the utility bar is rendered CLIENT-SIDE (a `<script>` fills
  `#bilah-tanggal` on load), never at build time — `apps/storefront` is a
  static build, so a value read from `new Date()` in frontmatter would freeze
  at whatever moment `astro build` ran and mislabel every later day as
  "today" until the next deploy.
- `daerahOrderIndex` (`apps/storefront/src/lib/navigasi-berita.ts`) strips a
  leading "Kota "/"Kabupaten " before comparing a region's name against the
  canonical order — the live `idn_admin_regions` dataset's own `name` column
  carries that term ("KOTA PALANGKA RAYA"), which a bare match against
  `DAERAH_URUTAN`'s un-prefixed names would never match, sorting Palangka
  Raya (and its institutions) last instead of first.

No page outside `apps/storefront` changed except `BaseLayout.astro`'s
two-line slot addition above, and no `apps/cms` endpoint shape is new —
every field this issue reads was already verified against a route file by
earlier issues (`src/lib/awcms/{blog,wilayah,pages,profil}.ts`).

### Shared news sidebar, homepage ad slots in seputarborneo's order, a real "Terpopuler" (issue #49)

Until now only `/berita` had a sidebar — an inline `<aside>` from issue #28
with a "Terpopuler" that was really "latest", one of the CMS's three sidebar
ad slots, and a tag cloud — and every other news page (article, video,
rubrik, tag, author, archive, search) had no side column at all. The site
this platform replaces (seputarborneo.com) renders one shared sidebar on
every one of those pages, and its own `include/sidebar.php` exists precisely
because the copy-pasted per-page versions before it had drifted. Two of the
three sidebar ad positions the CMS already models (`sidebar_middle`,
`sidebar_bottom`) and two of the three homepage positions (`homepage_middle`,
and `homepage_bottom` in its in-page position) had no surface to render on,
and issue #50's newsletter form existed but was mounted nowhere a reader
would find it.

- `Sidebar.astro` — one component, rendered by `/berita`, `/berita/{slug}`,
  `/video`, `/video/{slug}`, `/rubrik/**`, `/tag/{slug}`, `/penulis/{slug}`,
  `/arsip/{yyyy}/{mm}` and `/cari-berita`, in seputarborneo's order: the
  tabbed **Terbaru / Mitra Borneo** list (the real WAI-ARIA tabs pattern,
  BOTH panels in the HTML, the first shown with no JavaScript), `sidebar_top`,
  **Terpopuler**, the 24-institution Mitra Borneo directory, `sidebar_middle`,
  the newsletter box (`FormBuletin variant="sidebar"`), `sidebar_bottom`, the
  tag cloud. Every slot renders nothing when nothing is booked.
- `/berita`'s homepage slots now follow seputarborneo `index.php`'s order:
  `below_headline` after the headline, `homepage_middle` after the first
  three rubrik sections, `homepage_bottom` after the rest and before the
  video strip. `homepage_bottom` is also the key the footer leaderboard
  (issue #48) reuses — so on `/berita` that creative renders twice, a
  deliberate consequence of the issue's mapping, recorded rather than hidden,
  because a dedicated footer key is an upstream `blog_content` change.
- A top-level rubrik's front-page section now includes posts filed under
  any of its DESCENDANT rubrik — the same walk `/rubrik/{slug}` has always
  done. Surfaced by this change: a post filed straight into a grandchild
  rubrik (Hukum > Pidana) used to reach the front page only through the old
  aside's "Terpopuler" cards, so replacing that aside would otherwise have
  dropped it from `/berita` entirely.
- **"Terpopuler" is ranked from real readership.** A new
  `apps/storefront/src/lib/awcms/analitik.ts` reads `GET /api/v1/analytics/pages?range=7d`
  (route, query, `visitor_analytics.dashboard.read` permission and
  `{ range, pages: [{ name, count }] }` envelope all verified against the
  route file, not the issue text), folds every query-string variant of one
  post's `path_sanitized` into one count — that column keeps every
  non-sensitive parameter, so `/berita/x` and `/berita/x?utm_source=…` are
  separate rows the naive reading would split a post's readership across —
  ranks every post by it, and tops up with the newest posts. A 403/404
  (module off — it is off by default — permission missing, older CMS) or an
  empty answer degrades silently to exactly the pre-#49 "latest" list; the
  fallback is stated in code, never as a caveat in the UI, because a caveat
  there describes the deployment's configuration, not the news. The route
  returns the tenant-wide top 50 paths with no limit parameter, so a post
  ranked 51st or lower overall is invisible to the ranking and loses to a
  zero-view top-up post — documented, not worked around. The permission is
  added by name to the seed's storefront token set — **which changes the
  credential's scope: the seed's scope-reconcile (issue #57) revokes and
  reissues the live storefront credential on its next run against an
  already-seeded tenant, and a build still holding the previous
  `AWCMS_API_TOKEN` gets `401` until it is given the newly printed one.**
- **The newsletter form is mounted in the footer of every news page AND in
  the sidebar's box** — two forms on most news pages, as seputarborneo has.
  That exposed a defect in issue #50's `apps/storefront/src/scripts/buletin.ts`:
  it wired the FIRST `[data-buletin-form]` only, so the footer form (second
  in DOM order) would have submitted nowhere — a bare `<form>` GETs the
  reader's e-mail into the page's own URL. `wireBuletinForms(root)` now
  wires every form with its own closure (no shared mutable state), takes
  its root as a parameter, and is covered by a two-forms-on-one-document
  unit test with a hand-rolled fake DOM (`apps/storefront/tests/buletin-forms.test.ts`).
  The footer's own form CSS (`berita-chrome.css`, written before the form
  existed) is stacked instead of a single flex row, so the consent sentence
  no longer sits beside the input.
- Stub + fixture for the analytics endpoint (with the real route's `range`
  validation in front of it); `ad-placements-active.json` now books every
  sidebar and homepage slot, and leaves `article_top`/`article_bottom` empty
  so the build proves "no empty box" too. `apps/storefront/tests/analitik-terpopuler.test.ts`
  covers the mapping, ranking, fallback and the fetch's degrade rules;
  `apps/storefront/tests/sidebar-build-smoke.test.ts` asserts on the built HTML that the
  sidebar is byte-identical across page families, both tab panels ship, all
  six slots render in order, Terpopuler is ranked by the fixture, and a
  sidebar page carries both newsletter forms with distinct ids. The
  now-unused `getTerpopuler()` in `apps/storefront/src/lib/berita.ts` is removed.

### Storefront newsletter subscribe form and double opt-in pages (issue #50)

`apps/cms`'s `newsletter` module — an `awcms` module, ADR-0103 in
`ahliweb/awcms`'s own decision log — has shipped anonymous double opt-in
endpoints (`/api/v1/newsletter/{subscribe,confirm,unsubscribe}`) since
increment 2, and the legacy seputarborneo site this platform replaces
had a live subscribe form and admin screen — but this storefront had zero
way for a reader to actually join a list. Migrating without this would be a
functional regression against the site being replaced, not just a missing
nice-to-have.

- `FormBuletin.astro` (`variant: "footer" | "sidebar"`) — an accessible
  subscribe form: labelled e-mail field, a sentence naming double opt-in
  explicitly (PRD §30 forbids a pre-ticked/implied consent), a client-side-
  only honeypot, and an `aria-live="polite"` status region. Not mounted
  anywhere yet — placing it in the site chrome is a separate, parallel
  change (issue #46's A3), so the two changes never touch the same shared
  file at once.
- `apps/storefront/src/scripts/buletin.ts` — the browser-side client, calling the CMS's
  anonymous `/api/v1/newsletter/*` directly (cross-origin, credential-free,
  `PUBLIC_AWCMS_ORIGIN`, the same pattern `toko-klien.ts` established for
  cart/checkout in issue #30) and translating every documented outcome into
  Indonesian copy — the CMS's own response text is English by design (a
  neutral body shared with `awcms-astro`'s deployments) and is never shown
  to a reader verbatim.
- Three pages: `/buletin` (a standalone page for links from an e-mail/social
  post), `/newsletter/confirm`, `/newsletter/unsubscribe` (read `?token=`,
  call confirm/unsubscribe, `noindex, follow`). The two token pages sit at a
  CMS-imposed path, not this app's own naming: `apps/cms/src/modules/
  newsletter/domain/newsletter-mail.ts` bakes every confirmation/unsubscribe
  e-mail from the fixed, non-configurable constants
  `NEWSLETTER_CONFIRM_PATH`/`NEWSLETTER_UNSUBSCRIBE_PATH`, and its own
  `subscribe.ts` docblock says the public site in front of the CMS (this
  storefront) is expected to serve exactly those paths — so this app honours
  that contract directly rather than adding a redirect layer in front of a
  storefront-chosen URL. `apps/storefront/tests/newsletter-path-contract.test.ts`
  guards the two path strings, by file existence and without importing anything from
  `apps/cms`, against a future upstream rename. `robots.txt` disallows the
  two token pages, matching `/pesanan`'s existing precedent for a URL that
  carries a one-time, reader-specific credential.
- No CSP change: the newsletter endpoints live on the same CMS origin
  cart/checkout already call, and `connect-src` is already keyed by that
  whole origin, not by path.
- Documented, not shipped here (an operator action, not code): the CMS only
  composes a confirmation/unsubscribe link pointing at THIS storefront's
  origin — and only grants the CORS access the subscribe form needs at all —
  once that origin is registered and verified in `awcms_tenant_domains`
  (`POST /api/v1/tenant/domains` + `POST .../{id}/verify`). See
  `apps/storefront/README.md`'s "Newsletter" section.

Four fixes from review, all in `apps/storefront/src/scripts/buletin.ts`:

- The subscribe form now runs `checkValidity()`/`reportValidity()` before
  ever calling `fetch()` (the same pattern `checkout.ts` already uses) — a
  malformed address used to reach the network and come back as a CORS-
  opaque failure the reader saw as "could not reach the server".
- `VALIDATION_ERROR`/`RATE_LIMITED` are real route behaviour but effectively
  unreachable from this app's actual, cross-origin deployment (the CMS
  answers both BEFORE classifying `Origin`, with no CORS grant on either —
  the browser's `fetch()` rejects before the body is ever read, landing in
  `NETWORK_ERROR` instead). `NETWORK_ERROR`'s copy no longer asserts a
  connectivity cause, is worded differently for the subscribe form (an
  e-mail address to check) vs. the two token pages (a link to check, no
  address field to point at), and the two now-corrected docblocks say
  plainly that a reader on this app's real deployment will see
  `NETWORK_ERROR`'s message for what is very often really a bad address, not
  a dropped connection.
- `/newsletter/confirm` and `/newsletter/unsubscribe` no longer fire their
  state-changing `POST` on page load. A mail gateway's inbound link-scanner
  routinely fetches and fully renders — executes JS on — every link in an
  incoming e-mail before the reader sees it; an eager POST let the SCANNER
  confirm the subscription or unsubscribe the reader, not a choice the
  reader made. Both pages now ship an inert, `hidden` button in their static
  HTML that `buletin.ts` unhides and wires to a `click` handler only once a
  well-formed token is confirmed present.
- `RATE_LIMITED`'s wait is now read from the response's `Retry-After`
  HEADER. The CMS's own `fail(429, ...)` call never populates
  `error.details` — the wait travels as a header — so the previous
  `details.retryAfter` read always evaluated to `null` in production.

### Storefront link previews: `og:image`, `article:*`, `video.other`, Twitter cards, `rel=prev/next`

A news article or video shared from `apps/storefront` previewed as a bare
title-and-description card on WhatsApp, Facebook, X and Telegram — no
picture, no date — because `BaseLayout.astro` rendered one fixed
six-tag Open Graph block for every page and had no way for a page to add
a `<meta>` of its own. Issue #28 recorded the gap twice (the article
docblock, `docs/seo.md`'s "Not built"); issue #47 then made the picture
AVAILABLE (`PostDetail.image`, `post.video`) without a tag to put it in.
For a news site, the share card IS the front page most readers see first,
so this is a reach problem, not a polish one.

`BaseLayout.astro` now takes two optional props — `ogType` (`website`
default, `article`, `video.other`) and `meta` (a typed list of
`property=`/`name=` + `content=` pairs, rendered one `<meta>` each after
the fixed block). Both default to "render exactly what rendered before",
so no store page's `<head>` changed — a build-smoke test holds
`/`, `/produk`, `/kategori/{slug}`, `/product/{slug}` and `/halaman/{slug}`
to a frozen snapshot of the pre-change block. `apps/storefront/src/lib/meta-sosial.ts`
builds the tags as plain data, one builder per `og:type`, so a page cannot
pair one type's `og:type` with another type's namespace (Open Graph
silently drops `article:*` under `video.other` — a mistake that would
never fail a build).

- `/berita/{slug}`: `og:type=article`, `og:image` + width/height/alt when
  the featured image resolved, `article:published_time`/`modified_time`
  (the same ISO timestamps the `NewsArticle` JSON-LD already carries),
  `article:section`, one `article:tag` per tag, and a Twitter card
  (`summary_large_image` with an image, `summary` without).
- `/video/{slug}`: `og:type=video.other`, `og:image` = the post's own
  featured image or else the same `hqdefault.jpg` YouTube poster the card
  and the facade already load (featured-first, like the card thumbnail;
  never `maxresdefault`, which YouTube 404s for SD-only uploads and would
  leave a `summary_large_image` card empty), `og:video:url` = the
  identical `youtube-nocookie.com/embed/{id}` the click-to-load facade
  loads, `video:release_date`/`video:tag`.
- News listing pages (`/berita`, rubrik/daerah/mitra/tag/penulis/arsip,
  `/video`): the site logo as `og:image` when `identity.logoMediaId`
  resolves through the issue-#47 media client — applied once in
  `BeritaLayout.astro`, deliberately not in `BaseLayout.astro`, which is
  what keeps the store pages provably unchanged. An unresolved logo emits
  nothing.
- `/rubrik/{slug}` and `/rubrik/{slug}/halaman/{n}`: `<link rel="prev">`/
  `<link rel="next">` through the layout's `head` slot; page 2's `prev` is
  the bare rubrik URL, never `/halaman/1`.
- Every `content` value reaches the page only through Astro's attribute
  escaping at the one render boundary — `jsonForScript()` stays reserved
  for the JSON-LD script block, where its JSON escapes are the right ones.
- `docs/seo.md` (and its mirror) gains an "Open Graph and Twitter Card by
  page type" section and a truthful "Not built"; the article page's
  docblock no longer claims either gap.

### "Dengarkan berita ini" — the article read-aloud player

Issue #52. Every article page (never a video post — there is nothing to
read aloud beside a video the reader is already watching) now offers a
player that reads the headline and the body with the READER'S OWN device
voice: `window.speechSynthesis`, `lang = "id-ID"`. No API key, no audio
file built or stored, no request leaving the page — the article text never
travels anywhere except into the browser's own speech engine. Ported from
seputarborneo.com v2.4.0's own player and the contract its `AGENTS.md`
records.

- A reader can play/pause, skip to the previous or next section, stop,
  choose a speaking rate (0.75×–1.5×) and, on a device with more than one
  Indonesian voice, pick the voice. Rate and voice are remembered for the
  next visit.
- The section being read is outlined in the article as it is spoken. The
  highlight is an `outline`/`box-shadow`, never a background or border, so
  the article does not shift under the reader mid-sentence.
- The card is ALWAYS rendered with `hidden`; the script reveals it only
  when the browser really has `speechSynthesis` AND the device has a voice.
  A browser without the API, or a reader with JavaScript off, sees nothing
  at all rather than a dead control.
- Photo captions, credits, embeds and ad slots inside the article body are
  skipped — an advertiser's name read out mid-sentence is worse than
  silence.

Only felt while developing: speech is split per sentence (Chrome cuts an
utterance off after ~15 seconds) while the highlight stays per block; the
`data-dengar-*` attribute names are a three-sided contract between
`apps/storefront/src/components/berita/PemutarDengar.astro`, `apps/storefront/src/styles/dengar.css` and `apps/storefront/src/scripts/dengar.ts`,
listed in the component's own docblock.

### `/berita`, `/video` and every `/rubrik/{slug}` answered 404 on the served site

Issue #75. `apps/storefront` builds with `build.format: "file"` and
`trailingSlash: "never"`, so a landing page that also has children is
emitted as both a file and a directory — `dist/client/berita.html` beside
`dist/client/berita/`. `@astrojs/node`'s static handler (v11.1.5,
`serve-static.js`) checks for a directory before it asks `send` for a
file: a directory-shaped request with no trailing slash is rewritten to
`{path}/index.html`, which this build never writes, so `send`'s `.html`
fallback never runs and the request falls through to SSR — a 404 for a
page whose file exists, with every build gate green. The three news
landing surfaces (`/berita`, `/video`, and — one level down, not named in
the issue but found the same way — every `/rubrik/{slug}`) were the
affected pages; their children were never broken.

- `apps/storefront/server/penyaji.mjs` now walks `dist/client/` once at
  startup for every page shadowed by a same-named directory
  (`discoverShadowedHtmlPaths`) and, as the last step before the adapter —
  `/healthz`, `/products`, and both legacy-redirect layers keep precedence
  — rewrites `req.url` for exactly those paths to `{path}.html`
  (`shadowedHtmlUrl`). An internal rewrite, not a redirect: the reader's
  URL is unchanged, `/berita/` still 301s to `/berita` exactly as before,
  and the adapter's own `send` still serves the file (traversal,
  conditional GET, content type) — nothing new reads or streams a page.
- Why not `build.format: "directory"`: it would cure the shadow but move
  every page to `{slug}/index.html` and hand `trailingSlash: "never"` a
  directory-index rewrite on every request — the pairing
  `astro.config.mjs`'s `format` comment exists to avoid. Why not a
  per-request `stat`: which pages are shadowed is a fact about the build,
  fixed for the life of the process, and this file's rule is "no I/O at
  request time" for such facts.

Only felt while developing:

- `apps/storefront/tests/penyaji-bayangan-html.test.ts` covers the walk
  against a synthetic `dist/` tree (nested shadow included) and the
  `createServer` hook; `penyaji-bayangan-build-smoke.test.ts` builds
  against the stub and serves it through the real bundled
  `dist/server/penyaji.mjs` — the first test in the suite to do so — and
  fails with the fix removed.
- `docs/routing.md` (+ `.id.md`) gains a section on the rule.

### Storefront article share row — FB/X/WhatsApp/Threads, Instagram via Web Share, TikTok/YouTube follow (issue #51)

Every article and video page (`/berita/{slug}`, `/video/{slug}`) used to end
with two text links — "Bagikan ke WhatsApp" and "Bagikan ke Facebook". The
legacy seputarborneo site this news surface replaces ships a seven-control
row (its `sb_bagikan()`, issues #61/#67 there), and its own working
contract insists the row is THREE kinds of control that must not be
conflated: platforms with a real web share URL, one platform (Instagram)
with none at all that is still a share action, and two (TikTok, YouTube)
with none that are FOLLOW links to the site's own accounts. Inventing a
share URL for the last three — the obvious shortcut — is exactly what that
contract forbids, because there is no such URL to invent. This change ports
the row with that distinction intact.

- `apps/storefront/src/components/berita/BarisBagikan.astro` replaces the
  old block in `ArtikelView.astro` (the only edit to that file — an import,
  the component, and the now-dead `encodedTitle` constant removed).
  Facebook, X, WhatsApp and Threads are plain `<a rel="noopener nofollow">`
  intent links that need no JavaScript; TikTok/YouTube are
  `<a rel="noopener me">` follow links rendered only when
  `identity.socialLinks` actually carries one; Instagram is a real
  `<button>`. Every control has a full accessible name that names the verb
  ("Bagikan ke Facebook" vs "Ikuti kami di TikTok") and a 44×44 target.
- `apps/storefront/src/lib/bagikan.ts` (build-time, pure) — the four URL
  builders (title and URL each `encodeURIComponent`-ed; Facebook's sharer
  takes only `u=` and reads the title from the page's own OG tags) and the
  follow-link resolver, which goes through issue #48's
  `apps/storefront/src/lib/ikon-sosial.ts` rather than a second filter: the same
  `http(s)`-only scheme check that closes the stored-XSS hole an
  admin-typed `javascript:` URL would open, and the same hostname-based
  platform detection, so an editor's "TikTok" label on a non-TikTok URL is
  not believed. WhatsApp's SVG path is the one glyph this row adds; every
  other icon is `ikon-sosial.ts`'s.
- `apps/storefront/src/scripts/bagikan.ts` (browser, an external module —
  the CSP's `script-src 'self'` has no `'unsafe-inline'`) — the Instagram
  flow: `navigator.share({ title, url })` first, a dismissed share sheet
  stays silent, any other failure or no Web Share API falls through to
  `navigator.clipboard.writeText(url)` with a visible "Tautan disalin…"
  status in a `role="status"`/`aria-live="polite"` region. That region
  ships EMPTY in the static HTML rather than being created on first click
  as upstream does — a live region that is created and filled in the same
  tick is announced by some screen readers and skipped by others. A denied
  or unavailable clipboard ends in a visible failure message; upstream's
  `execCommand("copy")`/`window.prompt()` last resorts were deliberately
  not ported (deprecated, and a blocking prompt is the interruption an
  `aria-live` status exists to avoid).
- The Instagram button ships `hidden` and the script reveals it once its
  handler is attached: it has nothing to do without JavaScript (no share
  URL exists to fall back to), and a control that does nothing must not be
  offered. It never reads `identity.socialLinks` — the reader shares to
  THEIR Instagram; that needs no account of ours.
- No third-party script (no Facebook SDK, no Twitter widgets, no embed.js)
  — `apps/storefront/tests/bagikan.test.ts` greps every file under `src/` for their hosts,
  and `apps/storefront/tests/bagikan-build-smoke.test.ts` builds against the stub and
  asserts the rendered row (and the follow links' correct ABSENCE, given
  the fixture profile has no TikTok/YouTube) on a real article page and the
  video page.
- `apps/storefront/src/styles/bagikan.css` is a new, component-imported
  stylesheet; `apps/storefront/src/styles/berita.css` is untouched (its `.article-share`
  rules are now unused — a follow-up cleanup once this wave's concurrent
  edits to the article templates have landed).

### Storefront visitor beacon + optional GA4 (issue #56, A10)

`apps/storefront` sent no telemetry of any kind — the seputarborneo
reference this epic re-platforms from loads GA4 on every page and runs its
own per-IP-per-day counter; this repository's `apps/cms` already carries a
privacy-first, off-by-default `visitor_analytics` module with a public
ingest endpoint (`POST /api/v1/analytics/collect`) that nothing called it.
Without this change, A3's "Terpopuler" section (the module's rollups) would
have nothing real to read once it lands, and there was no way to add GA4
for an operator who wants it alongside.

- `apps/storefront/src/scripts/analitik.ts` — a first-party, privacy-
  respecting page-view beacon mounted on every page. It sends exactly
  `{ tenantCode, path, referrer? }`, verified against the route and its
  module's README rather than guessed, and honours Do Not Track/Global
  Privacy Control by not sending at all.
- **Scope correction, recorded rather than silently followed:** the issue's
  own Scope bullet named `navigator.sendBeacon` (fallback `fetch keepalive`).
  That is backwards for this specific endpoint — `sendBeacon`'s payload
  cannot carry the `content-type: application/json` header the endpoint
  requires cross-origin, a fact `apps/cms`'s own
  `visitor-analytics/domain/beacon-cors.ts` docblock already tested and
  documents. `fetch` with an explicit JSON content-type, `credentials:
  "include"`, and `keepalive: true` is what is actually sent; `sendBeacon`
  is never called. There is also no "viewport class" field in the route's
  validated schema, so none is invented.
- GA4 (`PUBLIC_GA_ID`, optional, off by default) — `BaseLayout.astro` loads
  `gtag.js` only when a real GA4 Measurement ID is configured, and
  `csp.json.ts`/`apps/storefront/server/penyaji.mjs` widen the served CSP's `script-src`/
  `connect-src` for GA's own fixed origins only then. The `dataLayer`/`gtag`
  bootstrap Google's own snippet normally inlines is instead
  `apps/storefront/src/scripts/ga-init.ts`, an ordinary same-origin bundled module — an
  inline `<script>` body is blocked by this app's strict CSP regardless of
  what `script-src` allows, and this static site has no per-request value to
  mint a CSP nonce from.
- Documented: `apps/storefront/.env.example`, `apps/storefront/README.md`,
  and `docs/deployment.md` (+ `.id.md`) gain "the two switches" a deployer
  needs — `apps/cms`'s own `VISITOR_ANALYTICS_ENABLED` (whether anything is
  actually recorded) and `apps/storefront`'s `PUBLIC_GA_ID` (whether GA4 is
  additionally on) — independent of each other, both off by default.

### Sync `apps/cms` from upstream `ahliweb/awcms` — institution logo, SVG safety scan

`git subtree pull --prefix=apps/cms awcms main`, merged with a merge commit
(the one rule AGENTS.md protects every future sync with), bringing
`apps/cms` from the v10.3.0 embed point (`749404d4`) to upstream `main`
`4e049743` — awcms PR #807, opened for awcms-one issue #59 (C1, "Logo
Instansi").

- `awcms_blog_institutions` gains `logo_media_id`/`logo_alt` (`sql/153`),
  exposed as `logoMediaId`/`logoAlt` on `/api/v1/blog/institutions`; the
  storefront renders it in issue #59's step 3.
- `media_library` now recognises SVG uploads at all (its sniffer never
  matched SVG's shape before) and scans them with a denylist — script
  elements, event handlers, `javascript:`/`data:` URIs after
  character-reference decoding, any `<!ENTITY` declaration.
- Upstream's `js-yaml`/`smol-toml`/`svgo` override bumps ride along.

Only felt while developing:

- The seven generated-document conflicts (`repo-inventory.md`,
  `PROJECT_STATE.*`, `ARCHITECTURE.*`, `.claude/skills/README.*`) were
  resolved by keeping this repo's copy and re-running upstream's generators,
  exactly as AGENTS.md's divergence rule prescribes; `prettier --write` on
  the regenerated tables and on `commerce/README.id.md` was needed for
  `bun run lint`.
- `sql/153_awcms_blog_institution_logo.sql` (upstream) now sits beside this
  repo's `sql/153_awcms_commerce_schema.sql`. The migration runner keys by
  full filename and applies both in lexical order, so nothing breaks — but
  every upstream migration from here on will share a number with a commerce
  one until the commerce migrations move out of upstream's range, which is
  tracked as a follow-up issue.

## [0.3.0] — 2026-09-17

### `bun run check:cms` is green again inside the subtree embed

`apps/cms/tests/version-check.test.ts` asserted that more than 20 git tags were examined — true in a clone of `ahliweb/awcms`, false by construction here, where `git tag` answers with this repo's own `v0.x` line and upstream's tags are deliberately never fetched. The whole CMS gate chain was red on a clean `main` because of it (issue #22).

- The non-vacuity floor is skipped only when `apps/cms` is embedded inside a larger repository; the namespace-conformance and version-not-behind assertions still run.
- `AGENTS.md` now carries a "known local divergences" list under the subtree section, so the next `git subtree pull` conflict on this file is expected rather than a surprise.

### Commerce transactional surface: customers, addresses, orders, payment confirmations, reviews

The transactional half of mart.borneojek.com — customers, addresses, cart quoting, orders and their lifecycle, payment confirmations, reviews (issue #29, epic #21) — plus the **anonymous, cross-origin storefront API** a statically built site calls from the browser with no bearer token, the same pattern already hardened for newsletter/site-search/comments.

- Eight new tables `awcms_commerce_{customers,customer_addresses,orders,order_items,order_events,payment_confirmations,reviews,wishlists}` (`sql/165`–`167`), 7 new permissions (`orders`/`customers`: `read`/`update` only — no admin route creates or hard-deletes either; `reviews`: `read`/`update`/`delete`), 7 new domain events (`order.{created,paid,status_changed,cancelled,expired}`, `voucher.redeemed`, `review.published`), one new scheduled job (`commerce:orders:expire`), 3 new admin screens.
- `domain/cart-quote.ts` composes #23's price calculation and #26's voucher arithmetic in the exact order the storefront contract specifies: subtotal → voucher discount → shipping (zeroed by voucher or store threshold) → insurance (`max(minFee, subtotal × ratePercent)`) → tax (percent of subtotal − discount) → total — every figure a `numeric(14,2)` string, integer-cent arithmetic throughout.
- Anonymous routes under `/api/v1/commerce/storefront/*`: cart quote, order creation (idempotent by a client-supplied key, re-quoting the cart inside the write transaction), order tracking (`orderCode` + phone as the credential, checked inside the query — an unknown code, a wrong phone, and another tenant's order all answer the same neutral 404), payment confirmations, cancel, reviews. Tenant is resolved from the request Origin/Host through `awcms_tenant_domains`, never a caller-supplied header.
- Idempotency reuses the shared `awcms_idempotency_keys` store (it needs only a tenant id, not a principal) rather than a bespoke column. Payment-proof upload answers `503 MEDIA_UNAVAILABLE` in this increment — the existing upload-session flow requires an authenticated principal a guest checkout does not have, and building a second, unreviewed anonymous auth seam for it was judged out of scope; a payment confirmation without a proof image is still fully accepted, and the public store-settings read model now says `payment.proofUpload: false` so the storefront hides the control.
- Customers are guest-checkout rows identified by phone (E.164, kept in the clear — it is also the tracking credential) — real personal data, but not addressable by this codebase's own ADR-0094 subject vocabulary (`tenant_user`/`identity`/`profile`), since there is no account behind a phone number yet (accounts are issue #32). All eight new tables are therefore `unreachableBySubject: true`, the same shape `commerce.testimonials` already uses for free-text personal data with no subject-id column — a genuine erasure/export request is handled as an ordinary admin lookup, outside the automated engine's scope by construction.
- `tools/seed-borneojek-mart.ts` registers the tenant's storefront origins in `awcms_tenant_domains` (manually attested `active`, the one place this script reaches Postgres directly instead of through HTTP — a fresh domain otherwise starts `pending_verification` and this script has no real DNS record to prove) and seeds one customer with two orders in different states (`pending_payment`, `paid`) through the anonymous order-creation path itself.

### Commerce marketing surface: flash sales, vouchers, sliders, testimonials, promo popup, store settings

Everything mart.borneojek.com's home page and promotions run on, as tenant-scoped tables in the one `commerce` module (issue #26, epic #21) — with a public read model per family that `apps/storefront` bakes the home page from, and six admin screens.

Why one module rather than three (the decision is recorded by issue #31, https://github.com/ahliweb/awcms-one/issues/31): every admission touches the same shared registries, and an order references products, flash-sale prices and vouchers as one aggregate.

- New tables `awcms_commerce_{flash_sales,flash_sale_products,vouchers,sliders,testimonials,popups,store_settings}` (`sql/161`–`164`), 22 new permissions, two flash-sale events fired by the `commerce:flash-sales:tick` job, 20 new OpenAPI operations.
- Voucher arithmetic is exact (integer cents, `maxDiscount` cap); `POST …/vouchers/validate` is a read — redemption belongs to the order (#29). Flash-sale status is derived from the window and persisted by the tick, never trusted from the column. At most one active popup per tenant, enforced by a partial unique index.
- Store settings are one versioned `jsonb` document per tenant; the public read model never carries a bank account number, holder, or QRIS reference. `DELETE` resets to defaults by stamping `deleted_at`, which is also what lets the singleton answer the retention question with a column rather than an exemption.
- Two #23 follow-ups: `downloadLink` (a digital product's paid asset) leaves the public product DTO for the admin record; `sizeChartImageUrl` joins it.
- Two latent defects found while proving the seed end to end: batch reads of images/variants bound a JS array straight into `= ANY(…)` (fails on two or more ids — now `tx.array(…)::uuid[]`, with a regression test); and `Bun.SQL` decodes a stored `0.00` as `"0"` through a parameterised query — every money field now passes through `normalizeMoney` so the wire shape is always two decimals.
- `tools/seed-borneojek-mart.ts` applies the #23 product fields and variants, seeds one flash sale, two vouchers, three testimonials, one popup and the live store-settings block (bank account a placeholder), and issues the storefront build credential with every marketing `read`. Product images and sliders stay recorded under `future`: both need a media object, and media objects need the R2-backed upload session.

### `commerce` reaches full BjekMart product-model parity

Issue #23 (part of epic #21) brings `apps/cms`'s `commerce` module from Issue #4's
13-column catalog core to the full legacy `commerce_bj_mart.products` shape, and
gives it the two related tables a real product page cannot render without.

- `awcms_commerce_products` gains every column Issue #4 deliberately deferred:
  tiered pricing (`price_level_2/3/4`), admin-only `cost_price`, weight,
  minimum purchase, manual rating/sold-count, insurance, promo banners, a size
  chart (image or table), a service intake form, subscription period, a
  digital download link, deposit/free-shipping flags, variant attributes, and
  explicit `is_featured`/`is_recommended` merchandising flags.
- Two new tables, `awcms_commerce_product_images` and
  `awcms_commerce_product_variants`, with their own CRUD routes under
  `/api/v1/commerce/products/{id}/{images,variants}`. `commerce` now depends
  on `media_library` so a product image's public URL resolves through
  `MediaLibraryPort`, the same capability `blog_content` already consumes.
- `GET /api/v1/commerce/products` gains `?categoryId=&status=&q=&sort=&
  featured=&recommended=` filters; every product response carries a
  server-computed `finalPrice` (exact integer-cents arithmetic, never a
  float) plus resolved `images[]`/`variants[]`. A new
  `GET .../products/by-slug/{slug}` route serves the storefront's detail
  fetch. `GET /api/v1/commerce/categories` gains `?parentId=` and a computed
  `productCount` per row.
- Restore endpoints for both categories and products
  (`POST .../{id}/restore`), the shape `office-directory.ts` already
  established, with a new `restore` permission on both activity codes.
- `/admin/commerce` is now a full product CRUD screen (filters, create/edit,
  an images picker sourced from the media registry, a variants editor,
  status transition, soft delete, restore); `/admin/commerce-categories` is
  a new category CRUD screen. Both are off `NOT_YET_SCREENED`.
- `packages/kontrak` re-exports the four new unions (`SizeChartType`,
  `SubscriptionPeriod`, `ServiceFormFieldType`, `ProductSort`) from
  `apps/cms`'s `domain/*.ts`, type-only, per ADR-0004.

Deliberate scope decisions, recorded here for #31 to fold into the schema/API
docs:

- `awcms_commerce_categories` also gained a `restored_at` column (the issue's
  own column table only listed it for products) — both restore endpoints need
  the same "when" fact, and this module's README already treats
  `awcms_offices`' restore shape as the precedent for both tables alike.
- Keyset pagination (`cursor`/`nextCursor`) stays scoped to the default
  `sort=newest`; `price_asc`/`price_desc`/`name` return a single bounded page
  (`PRODUCT_LIST_LIMIT` = 100, `nextCursor: null`) rather than a keyset walk
  ordered by a second column.
- `sizeChartMediaId`/a variant's `imageMediaObjectId` are validated as
  UUID-shaped only, not checked for live/verified existence — unlike a
  product IMAGE row's `mediaObjectId`, which is the one write path this issue
  checks against `MediaLibraryPort.isMediaReferenceSafe` before insert. A
  stale/foreign id in either scalar field simply resolves to no public URL at
  render time; RLS still keeps it from crossing a tenant boundary.
- `apps/cms/scripts/client-asset-budget.ts`'s `APP_BUDGET_BYTES` raised
  218,000 -> 219,000 B for the two admin screens' client script (4,974 B,
  measured on a clean build) — no new CSS, both screens reuse the existing
  admin design-system classes.

### Local PostgreSQL via docker compose, seed the BjekMart tenant, CI job for check:cms

Increment 2 needed a real PostgreSQL somewhere before `apps/cms` could migrate, run, or be seeded at all — issue #1's epic explicitly deferred it past increment 1's no-database foundation. This closes that gap for local development and CI, without touching production provisioning (still not done — see `docs/deployment.md`).

- `compose.yaml` + `docker/postgres-init/` — a disposable `postgres:18.4`, project `awcms-one`, host port 5433. Creates ONLY the `LOGIN` half of the three roles `apps/cms`'s own migrations (`sql/019`, `sql/022`) already create `NOLOGIN` and passwordless on purpose; every `GRANT` stays the migrations' job.
- `bun run db:up` / `db:down` / `db:reset` — new root scripts.
- `tools/seed-borneojek-mart.ts` (`bun run db:seed:cms`) — an idempotent HTTP client of `apps/cms`'s own `/api/v1/*` surface (never a direct import of its internals, since that module is mid-flight on another branch). Bootstraps the `borneojek-mart` tenant + owner, the 8-category catalog, one representative product per commerce `type`, a handful of blog terms/pages/posts, the site profile, and a read-only machine credential scoped to `commerce.products.read`/`commerce.categories.read` — the same shape `apps/storefront`'s build token needs. `tools/seed-data/*.json` separates each resource's `current` (what the API accepts today) from `future` (images, variants, `service_form`, `subscription_period`, tiers — issue #23's fields), so landing those is a data change, not a script restructure. `tools/seed-assets/` carries small, self-generated SVG placeholders for the extension point — no downloads from the live site.
- `.github/workflows/ci.yml` — new `check-cms` job (`needs: check`, `timeout-minutes: 20`): `apps/cms`'s own full `bun run check` against `DATABASE_URL=""`, then migrate + `bun test tests/integration/` against a real `postgres:18.4` service, with a job-summary line recording the DB-gated skip count before and after. Not yet a required status on `main` — `docs/alur-kerja-pengembangan.md` records the exact `gh api` command and the "green twice in a row" condition for a maintainer to run it.
- `docs/deployment.md` — the full local sequence, in order, with real values; what the seed script deliberately does not seed (legacy shipping/payment/customer-level settings with no API surface today) and why.
- `docs/alur-kerja-pengembangan.md` — the CI section now describes both jobs.
- Root `.env.example` — every new variable (`POSTGRES_*`, `AWCMS_*_PASSWORD`, `AWCMS_BASE_URL`, `SEED_*`), each with the consequence of leaving it unset.

### Storefront catalog parity: home, listing, category, flash sale, product detail

The public storefront now matches mart.borneojek.com's catalog surface end
to end, still static (ADR-0002): a real home page (slider, popular
categories, a flash-sale strip with a live countdown, featured/recommended
products, a promo section, a public-voucher strip, testimonials, recent
news, a promo popup), `/produk` (grid + sidebar, client-side search/filter/
sort/paginate over a build-time JSON index), `/kategori/[slug]`,
`/flash-sale`, and a full `/product/[slug]` (image gallery, tiered pricing,
variant picker, service-form fields, "Tambah ke keranjang", share buttons,
related products, structured data).

Why this shape rather than a thinner slice: increment 1 (issue #5) proved
the stack with a bare catalog grid and a minimal detail page — this closes
the gap to what a shopper on the live site actually sees, using the full
product/category model issue #23 landed and the marketing read models issue
#26 is landing in parallel (every marketing fetch is isolated to
`apps/storefront/src/lib/awcms/pemasaran.ts` and tolerates a 404 until then).

- The `localStorage` cart contract issue #30 builds on:
  `apps/storefront/src/lib/keranjang-kontrak.ts` — key `awcms-one:keranjang:v1`, shape
  `{id, lines, updatedAt}`, event `keranjang:berubah` dispatched on every
  write. Replaces increment-1's placeholder `"cart"` array key.
- Price display moved to `apps/storefront/src/lib/harga.ts`, the only place a price string
  is ever converted to a number — grep-guarded by a unit test over `src/`
  (ADR-0003).
- **The CSP now carries one exemption, derived rather than configured.**
  Product photos live on the CMS's public media origin, which a bare
  `img-src 'self'` blocks silently — correct HTML, green build, broken
  page. `apps/storefront/src/pages/csp.json.ts` writes the origins this build actually
  references to `dist/client/csp.json`; `apps/storefront/server/penyaji.mjs` reads it once
  at startup, re-validates every origin, and widens `img-src` by exactly
  those. A missing or malformed artifact degrades to the baseline policy
  (images stop rendering) rather than to a wider one.
- `BaseLayout.astro` gained a single `head` slot, last in `<head>`, for the
  per-page tags the layout does not model; `/cari` uses it for
  `noindex, follow` alongside the existing `Disallow: /cari` (the two do
  different jobs — one stops the fetch, the other stops the indexing).

### Storefront cart, checkout, order tracking, and wishlist

The storefront can now place a real order while staying 100% static
(ADR-0002 intact): no `prerender = false`, no runtime credential. This is
the architecture revision tracked at
https://github.com/ahliweb/awcms-one/issues/31 (to be recorded there as an
ADR — draft text is in this change's own pull request description): the
browser calls the CMS's anonymous, cross-origin storefront commerce
endpoints directly (`/api/v1/commerce/storefront/*`, issue #29's own
contract — awcms ADR-0103/0107/0118's established pattern, the same one the
newsletter form, site search, and comments already use), the CMS resolves
the tenant from the request `Origin`, and answers with CORS — never a
cookie, never a bearer token.

- **`PUBLIC_AWCMS_ORIGIN`** — the one new build-time variable, deliberately
  `PUBLIC_`-prefixed (an origin is not a secret) unlike `AWCMS_API_TOKEN`.
  `apps/storefront/src/lib/awcms/toko-origin.ts` validates it and is called
  from `apps/storefront/src/pages/csp.json.ts` — a page every build
  unconditionally prerenders — so an unset or malformed value **fails the
  build**, naming the variable, rather than shipping a checkout page that
  silently posts nowhere. The CSP's `connect-src` gains exactly this one
  origin, via the SAME artifact mechanism issue #27 built for `img-src`
  (`csp-asal-media.ts`'s `connectSrc` field, unused until now) — no second
  mechanism.
- **`apps/storefront/src/lib/toko-klien.ts`** — one function per endpoint
  (quote, create order, track, confirm payment, upload-session/finalize,
  cancel, review), every request `mode: "cors"` / `credentials: "omit"` /
  only a `Content-Type` header, envelope unwrapped into a typed
  `TokoApiError` carrying `code`/`details` (field errors, a fresh quote on
  `CART_CHANGED`, `Retry-After` on `RATE_LIMITED`).
- **`/keranjang`** — renders the `localStorage` cart (issue #27's contract),
  re-quotes it live, flags stale price/stock/min-purchase inline (never
  silently corrects), voucher code, quantity/remove, "Lanjut ke checkout".
- **`/checkout`** — one page, five progressively-disclosed steps (contact →
  address → shipping → payment → review); address regions come from
  `apps/storefront/src/lib/awcms/wilayah-checkout.ts`, baked at BUILD time
  into `/index/wilayah-{provinsi,kabupaten-*,kecamatan-*}.json`
  (`PUBLIC_WILAYAH_PROVINSI`, default every Kalimantan province) rather than
  the national ~90,000-village dataset; `VALIDATION_ERROR.details[].field`
  maps to an inline error next to the field it names.
- **`/pesanan`** — order tracking by `?kode=`; the phone comes from
  `sessionStorage` or a form, **never the URL**; status timeline, payment
  instructions while `pending_payment`, a countdown to `expiresAt`, a
  payment-confirmation form, cancel while cancellable.
- **`/wishlist`** — `localStorage`-only; `ProductCard.astro` gains an
  additive `[data-wishlist]` heart button, wired site-wide by
  `apps/storefront/src/scripts/wishlist-tombol.ts` (imported once from
  `Header.astro`, the same way the cart-count script already is).
- Every script above is an external module; every page has a `<noscript>`
  fallback offering a WhatsApp order link
  (`apps/storefront/src/lib/wa-fallback.ts`), is keyboard-reachable, uses
  `aria-live="polite"` for quote/status updates, and carries
  `noindex, follow` via the `head` slot issue #27 added.
- `apps/storefront/scripts/stub-awcms.mjs` (local/CI verification only,
  never shipped) gains a small in-memory state machine for the same
  storefront endpoints, built against the identical #29⇄#30 contract
  document the CMS agent implements in parallel — plus proper
  `level`/`parentCode` filtering for `/api/v1/idn-regions/regions`, which
  the fixture's second province/district rows now need.
- Browser-level Playwright coverage (`apps/storefront/tests/e2e/`, run by
  its own `bun run test:e2e` inside `apps/storefront` — never the root
  `bun test`) exercises add-to-cart → quote → checkout → tracking, and the
  neutral not-found state for a wrong phone.

Deviation from the issue's literal file naming: the cart page's script is
`apps/storefront/src/scripts/keranjang.ts` (matching every other page-level
script's location), not the src/lib-rooted path one line of the issue body
named for it — every interactive script in this app already lives under
`apps/storefront/src/scripts/`, and the issue's own "every script is an
external module" sentence agrees with that location, not the one-off
mention.

### Storefront site chrome + foundation

`apps/storefront` gains the shared shell every future page needs before it
can be a page: header/nav/search/footer, site identity and brand colors
read from `apps/cms` at build time, static/contact pages, and the
sitemap/robots/feed/manifest surface a public site needs (issue #24).

- Header/footer/mobile-nav, a `<main id="konten">` landmark, and a skip
  link, all built from a new route-constants module — so #27/#28/#30 only
  add pages, never touch the chrome again.
- Site identity (`GET /api/v1/site-profile/composed`) and brand colors
  (`GET /theming/{tenantCode}/tokens.css` — corrected from the issue's
  originally named `GET /api/v1/theming`, which cannot answer this question;
  see `apps/storefront/README.md`) replace the old hardcoded `SITE_NAME`/
  footer, degrading to BjekMart's own public defaults when the CMS has
  nothing rather than failing the build.
- New pages: `/kontak`, `/halaman/[slug]` (CMS pages rendered from Portable
  Text), `/cari`, `/404`.
- New build-time surfaces: `robots.txt`, `sitemap-index.xml`/
  `sitemap-[n].xml` (a registry, so later issues register their own URLs
  without touching this issue's files again), `feed.xml`,
  `manifest.webmanifest`, `theme-tokens.css`.
- `apps/storefront/server/penyaji.mjs` gains `GET /healthz` (reports the
  build id written by a new build step) and a `Link: rel=preload` header
  for the build's CSS — still no `AWCMS_*` read at runtime.
- Two deliberate scope trims, recorded in `apps/storefront/README.md`: no
  CMS-uploaded logo/favicon image is resolved (this app has no
  media-object client, and product/media imagery stays out of scope for
  this re-platform slice), and `/kontak` has no maps iframe or FAQ
  accordion — neither field exists on the real `site_profile` schema.

### Storefront news surface (article/rubrik/daerah/mitra/video/tag/search)

`apps/storefront` gains the seputarborneo/beritasampit-parity news surface
over `apps/cms`'s `blog_content` module: `/berita` (front page + article
detail + RSS), a hierarchical `/rubrik/{slug}` archive (with pagination and
its own feed), `/daerah/{slug}` (region archive, reached via an
institution's region), `/mitra/{slug}` (institution landing), `/video`
(posts carrying a `videoNews` block), `/tag/{slug}`/`/penulis/{slug}`/
`/arsip/{yyyy}/{mm}`, and `/cari-berita` (client-side search over a
build-time index) — issue #28.

- `apps/storefront/src/lib/berita.ts` is the new domain layer (mirrors
  `apps/storefront/src/lib/catalog.ts`'s shape: one memoized,
  once-per-build index); `apps/storefront/src/lib/awcms/{blog,wilayah,
  lembaga,iklan}.ts` are the raw, field-verified fetchers, every shape
  checked against the actual route/application code rather than the issue
  text or the OpenAPI doc alone.
- `apps/storefront/src/lib/portable-text.ts` (issue #24) is EXTENDED, not
  replaced: a well-formed `videoNews` block now renders a real, semantic
  outbound link (never an `<iframe>` — this app's CSP has no exemption for
  one, and widening it is outside this issue's scope) and a captioned
  `gallery` item renders a real `<figure>`/`<figcaption>` (never an
  `<img>` — still no media-object client). Every one of issue #24's own
  existing assertions in `apps/storefront/tests/portable-text.test.ts`
  still passes unmodified.
- A static legacy-URL redirect map (seputarborneo's `/news/{id}-{slug}.html`,
  beritasampit's `/{yyyy}/{mm}/{dd}/{slug}/`) is baked at build time
  (`apps/storefront/src/lib/pengalihan-legacy.ts`,
  `apps/storefront/src/profil/berita/pages/index/pengalihan-legacy.json.ts`) from
  `apps/cms`'s own `awcms_seo_redirects` (`origin: "legacy_blog"`) and
  applied by a new, additive hook in `apps/storefront/server/penyaji.mjs`
  — read once at server startup, never at request time.
- A guard test (`apps/storefront/tests/berita-guard-no-news-route.test.ts`)
  asserts no `/news/**` route family is ever introduced — that vocabulary
  is reserved by awcms ADR-0071 for `ahliweb/awcms-astro`, not this
  storefront.
- Six deliberate scope trims, recorded in `apps/storefront/README.md`'s new
  "News surface" section: no hero/gallery/ad-creative `<img>` and no
  YouTube `<iframe>` embed (no media-object client, and CSP widening is
  outside this issue's file ownership); no `article:published_time`/
  `rel=prev/next`/`noindex` (`BaseLayout.astro` has no head-extension
  mechanism); "Terpopuler" is always "latest" (no `visitor_analytics`
  endpoint in this issue's verified scope); no footer ad slot (none exists
  server-side); a region's slug is derived from its name (no CMS-issued
  one); "internal tag links" needed no renderer change (awcms's own
  auto-linking is a CMS-side render-time transform, not an authored node).

### Increment-2 documentation refresh: ADR-0007..0010, mirrors, root skills, knowledge graph

Every root `docs/**` document, `README.md`/`AGENTS.md`/`SECURITY.md`, and `knowledge/curated/monorepo-map.md` described the repository as it stood after increment 1 (issue #1's slice: catalog listing + product detail, no live database). Nine implementation PRs (#34–#42, epic #21) since landed the full BjekMart/news-portal parity increment — a provisioned PostgreSQL, the complete `commerce` module (catalog depth, marketing, orders), and the complete public storefront (catalog, news, cart, checkout, order tracking, wishlist) — without a single governance document catching up. A reader following this repository's own documentation would have been told cart, checkout, and orders "do not exist yet" on a `main` where they had shipped weeks earlier.

- Rewrote every root `docs/**` document against the merged tree, verified file-by-file against the code rather than the original issue text (`arsitektur.md`, `api.md`, `cms.md`, `routing.md`, `pengujian.md`, `skema-basis-data.md`, `kamus-data.md`, `aksesibilitas.md`, `responsif.md`, `ui-ux.md`, `seo.md`); reconciled `deployment.md` and `alur-kerja-pengembangan.md` with the ops/marketing/orders PRs that postdated them.
- Added four ADRs: ADR-0007 (cart/checkout/order-tracking stay static; the browser calls `apps/cms`'s anonymous commerce endpoints directly — the revised decision from the epic's amendment), ADR-0008 (one `commerce` module, not three), ADR-0009 (guest checkout by order code + phone), ADR-0010 (manual payment and alternative courier first, gateways via outbox) — each with its Indonesian mirror, and `docs/adr/README.md`'s index updated both ways.
- Rewrote `README.md`/`AGENTS.md`'s "what is here today, and what is not" sections and gates tables for the current tree (the `check-cms` CI job, both `Check` and `check-cms` as required status checks, the local subtree divergence list); rewrote `SECURITY.md`'s attack-surface section to cover the storefront's anonymous commerce endpoints, the derived CSP, and rate limits.
- Added `.claude/skills/awcms-one-storefront` and `.claude/skills/awcms-one-commerce` (+ Indonesian mirrors, + a root skills index) — practical how-tos for adding a storefront page and a commerce table/endpoint, mirroring `apps/cms/.claude/skills/awcms-new-endpoint`'s format.
- Updated `knowledge/curated/monorepo-map.md`'s structural map for the current workspace layout.

Nothing here changes runtime behaviour; every change is documentation.

## [0.2.0] — 2026-09-15

### Architecture and reference documentation, describing the merged tree as it actually is

Adds `docs/` (issue #7): architecture, six ADRs, the database schema, a data dictionary mapping every `awcms_commerce_*` column to its legacy `commerce_bj_mart` source column, the commerce API, the CMS authoring workflow, storefront routing, SEO, accessibility, responsive design, UI/UX, testing, deployment, and the development workflow — plus `docs/README.md` as the index. Every document is mirrored to Indonesian (`docs:i18n:stamp`) and lands with `AGENTS.md`/`README.md` updated to describe the tree as it now is: every child issue of #1 (#2, #4, #5, #6, #11) has landed, so the "not here yet" framing both documents carried is retired.

- `bun run audit:dokumen`'s ADR-index and `ADR-NNNN`-citation checks run for real for the first time in this repository, now that `docs/adr/` exists — both green against the six ADRs landed here.
- Where the tree disagreed with the original issue text, the documents follow the tree: the URL shape (`/product/{slug}`, per the live-site evidence on issue #5), the real API envelope (`{ items, nextCursor }`, not the originally assumed shape), and the real, verified branch-protection settings (a required `Check` status check; no merge-strategy restriction) are what is documented, not what was planned.
- A pre-existing, unrelated defect surfaced by activating the ADR-citation check for the first time — a generated Obsidian note under `knowledge/generated/graphify/` extracts `packages/gerbang/audit-dokumen.mjs`'s own illustrative example (`` `ADR-0042` ``) as a false citation — is filed as [issue #15](https://github.com/ahliweb/awcms-one/issues/15) rather than patched here, since fixing it needs a change to `packages/gerbang/` or a knowledge-graph regeneration, both outside this change's own scope.

### audit:dokumen no longer reads knowledge/generated/

`bun run audit:dokumen` now skips `knowledge/generated/` the way it already skips `apps/cms/` (issue #15). Graphify's Obsidian export extracts notes from source code; it does not author them. The first false positive was concrete: the moment `docs/adr/` existed, the ADR-citation check fired on three generated notes quoting the gate's own illustrative example citation (a placeholder ADR number in a comment in `packages/gerbang/audit-dokumen.mjs`). Every other check in the gate would misfire on generated notes the same way — their links are wikilinks the gate does not parse, and a stale path in one is graph staleness, which `bun run audit:graf` deliberately leaves alone. `knowledge/curated/` and `knowledge/README.md` are authored and stay in scope; two fixture tests pin both sides of that line.

### apps/cms: the `commerce` module — catalog domain, persistence, migrations, API

Adds the `commerce` module to the embedded CMS (issue #4): categories (hierarchical) and products, the catalog core of the legacy `commerce_bj_mart` schema, as `awcms_commerce_categories` and `awcms_commerce_products` under PostgreSQL row-level security, with `GET`/`POST` list-and-create and `GET`/`PATCH`/`DELETE` by id at `/api/v1/commerce/{products,categories}`, an OpenAPI fragment, three domain events, and a read-only `/admin/commerce` screen.

- Every table is `ENABLE` **and** `FORCE ROW LEVEL SECURITY` with a `tenant_id = current_setting('app.current_tenant_id')` policy. Proven, not declared: as the unprivileged `awcms_app` role, a query with no tenant context fails closed and an insert whose `tenant_id` differs from the session tenant is refused by the policy.
- `price` is `numeric(14,2)` and stays a **string** through the directory, the DTO, and the API — never a JS `number`. `discount_percent` and `stock` are `integer` with `CHECK` bounds.
- `status` (`draft`→`active`→`inactive`→`archived`, with legal transitions in the domain layer) and `deleted_at` are independent axes: unavailable-for-sale and deleted-by-the-merchant are different states.
- Migrations `sql/153`–`sql/155`. The full chain `001`→`155` was applied from an **empty** database, which is what a real deployment does. `sql/155` grants the lifecycle worker the rights the generic purge engine needs; `cursorColumn: "deleted_at"` means that engine is mathematically unable to purge a live row.
- Twenty-nine upstream files in `apps/cms/` are modified — the module registry, the event-type registry, the AsyncAPI and OpenAPI catalogues, the sidebar registry, the admin-screen coverage ledger, and the generated inventories and module-count lines that awcms's own `check` chain regenerates or enforces when a module is admitted. Each one is a future `git subtree pull` conflict point; the resolution is to re-run the generators after a sync, not to hand-merge generated output.
- The list endpoints return the awcms house envelope `{items, nextCursor}`; the storefront's local assumption of `{products}` / `{categories}` is reconciled in issue #6.

### Federated knowledge-graph workflow: root Graphify graph, `audit:graf`, safe Obsidian export

Adds a monorepo-level Graphify + Obsidian workflow (issue #11) without duplicating or corrupting the Graphify state already embedded inside `apps/cms` via the `ahliweb/awcms` subtree. Two graphs, federated on demand rather than one graph built twice — the same discipline the rest of this repo already applies to `apps/cms`'s own tree.

- Root `.graphifyignore` + a real, committed root graph (`graphify-out/graph.json`, 396 nodes) built `--code-only` — structural AST extraction, no LLM, no API key, no network, ever, by default. Excludes `apps/cms/**`, which already owns its own graph and its own gate.
- `bun run audit:graf` (alias `knowledge:check`) — the fourth `audit:*` gate, modelled on `apps/cms/scripts/graph-artifacts-check.ts`: tracked-artefact hygiene, report/graph agreement, chosen community names, `.graphifyignore` still excluding `apps/cms`, no duplicate-extracted node, the federated graph never tracked, and `apps/cms/graphify-out/` untouched by this repo's own tooling. Runs in CI (`.github/workflows/ci.yml`) — it reads only committed artefacts, no `graphify` installation needed.
- `bun run knowledge:graph:combine` — merges the root graph with `apps/cms/graphify-out/graph.json` into a gitignored, on-demand `graphify-out/combined/graph.json`, failing closed on a missing, malformed, empty, or `directed`-mismatched component graph (checks `graphify merge-graphs` itself does not make).
- `bun run knowledge:obsidian:export` — stages the root graph's Obsidian export, validates every file (rejecting a symlink, an unexpected extension, path traversal, or a curated-filename collision), and syncs only the allowlisted result to `knowledge/generated/graphify/`. `knowledge/curated/` is read only for collision-checking, never written.
- `packages/gerbang/lib/subtree-guard.mjs` guards every write both new tools perform; `tests/knowledge-no-subtree-write.test.mjs` runs both tools for real against a fixture tree and proves `apps/cms/` comes out byte-for-byte unchanged.
- `knowledge/README.md` + five thin `knowledge/curated/*.md` files record what code alone cannot state: ownership boundaries, cross-repo source-of-truth rules, the tracked/untracked table, and a nine-item threat model — no ISO/IEC certification claimed.
- `README.md`/`AGENTS.md` (and their Indonesian mirrors) revisit the earlier, now-outdated statement that `audit:graf` was not ported — it is, and both documents say why and what changed.

### packages/kontrak: the type-only DTO contract, and the storefront reconciled to the real envelope

Adds the fifth workspace member, `@awcms-one/kontrak` (issue #6): `ProductType`/`ProductStatus` re-exported, `export type` only, from `apps/cms`'s commerce domain layer (`apps/cms/src/modules/commerce/domain/{product-type,product-status}.ts`) — never hand-copied again. `tests/kontrak-arah-impor.test.mjs` guards the one-way import direction (`storefront -> kontrak -> cms`) that keeps `apps/cms`'s `git subtree pull` safe: a dependency pointing back at this repo's own code would turn every future sync into a merge conflict against code upstream never wrote.

Reconciles `apps/storefront/src/lib/catalog.ts` against the real commerce API that landed with issue #4, closing four mismatches a side-by-side review of the two merged PRs surfaced:

- Both list responses are read as `{ items, nextCursor }` — the awcms house keyset-page shape — not the invented `{ products }` / `{ categories }` this app shipped with, which would have crashed the build on `undefined`.
- Categories are now keyset-paginated with the same cursor walk products already use, not fetched as a single unpaginated page.
- `status` and `limit` are no longer sent as query parameters — the CMS route accepts only `cursor` and fixes the page size server-side; sending parameters it silently ignores was a lie in the request log.
- `getProducts()` now filters with an exhaustive `switch` (`isPubliclyVisible`) instead of a bare `status === "active"` comparison, so a `ProductStatus` `apps/cms` adds later cannot silently fall through — verified by hand: widening the union in a worktree turned `bun run check` red at that exact line (the captured error is in this change's pull request description).

`CommerceProduct`/`CommerceCategory` — the row DTO shapes — stay declared locally in `catalog.ts` rather than moving into `@awcms-one/kontrak`: they live in `apps/cms/src/modules/commerce/application/{product,category}-directory.ts`, not `domain/`, so they are out of that package's scope by its own rule (`application/` may carry I/O-bearing imports on other lines of the same file).

Fixtures (`apps/storefront/tests/fixtures/awcms/*.json`) and `apps/storefront/scripts/stub-awcms.mjs` now emit the real envelope too, so the offline build proof against the stub is honest rather than agreeing with the bug it used to ship with.

### Monorepo foundation: audit gates, release tooling, governance docs, and CI

Stands up the machinery `apps/storefront` (issue #5) and `packages/kontrak` (issue #6) will land into, modelled on `ahliweb/media-lenterakalteng`: `packages/gerbang`'s three audit gates (`audit:dokumen`, `audit:rilis`, `audit:translation`), `tools/rilis.mjs` + `cek-lockfile.mjs` + `docs-i18n-stamp.mjs`, the `.changesets/` convention itself, every governance document with its Indonesian mirror, and a CI workflow that runs the check job unconditionally.

- `bun install` resolves the workspace; `bun test` from the root is green and does not execute anything under `apps/cms/` (already excluded via `bunfig.toml`, proven here rather than merely trusted).
- Content, asset, and crawl gates (`audit:konten`, `audit:aset`, `audit:graf`, `audit:serapan`) are deliberately **not** ported: this repository has no built content, asset, or crawl surface yet for them to guard. Porting them now would ship gates that always pass trivially, which is worse than not having them — a green gate that checks nothing reads exactly like one that checked something and found it clean.
- `AGENTS.md` records the `git subtree` sync discipline for `apps/cms`: a subtree-sync PR must be merged with a merge commit, never squashed or rebased, or the next `git subtree pull` loses the merge base it needs.

### apps/storefront: the public catalog and product-detail storefront

Adds the fourth workspace member, `apps/storefront` (issue #5): an Astro app with `output: "static"` that fetches the catalog from `apps/cms` at **build** time and bakes it — the running container holds no API token and never reaches the database. Catalog at `/`, product pages at `/product/{slug}` with no trailing slash, matching the live `mart.borneojek.com` URL shape so indexed URLs, bookmarks, and shared links survive the cutover unchanged; `/products` (with or without a query string) 301s to `/`.

- `price` is carried as the `numeric(14,2)` **string** PostgreSQL emits and formatted only for display with `Intl.NumberFormat`; nothing in the app parses it into money arithmetic.
- The build fails loudly on a non-2xx, a `{success:false}` envelope, a catalog where no product is `active`, or a cursor that never terminates — a storefront that silently publishes an empty catalog is worse than a red build.
- CSP-strict by construction: `inlineStylesheets: "never"` and `assetsInlineLimit: 0`, so no inline `<style>`, `<script>`, or `data:` URI is ever emitted. CMS-supplied `labelColor` badges are compiled into a generated external stylesheet (`product-labels.css`) rather than inline styles, with a WCAG-contrast-chosen foreground.
- JSON-LD is written through an escaper that turns `<`, `>`, `&` into `\uXXXX` after `JSON.stringify` — the HTML parser closes a `<script>` at the first `</script>` regardless of `type`, so a product name containing one would otherwise break out of the data block. A committed fixture (`XSS-REGRESI-01`) guards it.
- The build is reproducible offline against `apps/storefront/scripts/stub-awcms.mjs` + `apps/storefront/tests/fixtures/awcms/`.
- The DTO unions are declared locally for now; issue #6 replaces them with a re-export from `@awcms-one/kontrak`.

## [0.1.0] — 2026-09-15

Initial workspace scaffolding, landed before the `.changesets/` convention itself existed — recorded here by hand rather than folded from a changeset entry.

- Bun workspace root (`workspaces: ["apps/*", "packages/*"]`), pinned toolchain (`bun@1.4.0`), and the dotfiles that govern it (`.gitignore`, `.editorconfig`, `.dockerignore`).
- `packages/config` — the shared `tsconfig.base.json` preset.
- `apps/cms` — `ahliweb/awcms` v10.3.0, embedded whole via `git subtree` with full history (closes #2).
