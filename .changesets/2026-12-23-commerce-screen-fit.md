---
bump: patch
type: fix
impact: public
---

# Store admin screens show the shop's time, count the whole shop and fit a phone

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
