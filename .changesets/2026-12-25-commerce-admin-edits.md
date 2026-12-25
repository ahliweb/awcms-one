---
bump: patch
type: fix
impact: public
---

# Saving a row in the store admin changes only what was edited

Three edit forms of the store admin sent every field back, also the ones that nobody had touched (issue #749). A change was also checked less strictly than a creation (issue #750), and a voucher worth more than the goods broke the tax and the down payment of the cart (issue #751).

- **Flash sales.** The form shows the start and the end in the time zone of the browser. Until now it showed them in UTC and read them back as local time, so in Jakarta every save moved the window seven hours earlier. The form of a running or ended sale shows its real status; until now it showed "Draft" and saved that. Staff who may only read see the times in Jakarta time instead of the raw UTC text.
- **Products.** The form sends only what was edited. Until now a save brought back the stock, the price and every other value that had changed since the form was opened, and it replaced the contents of a bundle even when nobody had edited them. A product in a category that is not among the newest 100 shows that category and keeps it; until now it showed "None" and lost the category.
- **Two changes at the same moment** of the same record both stay. Until now the later one could bring back what the first had just replaced, for example the block of a customer. This covers products with their variants and images, categories, attributes, customers, vouchers, flash sales with their products, sliders, popups, testimonials and loyalty programs. A catalog import that sets a stock now waits for a running inventory job; until now the two could block each other, and one of them failed.
- **Saving without a change** sends nothing and says so. A refused value names its reason. A page that is opened again with the Back button shows what is stored, not what was typed there before (checked in Chromium).
- **API.** A `PATCH` of a flash sale, voucher, slider or popup is checked together with the stored fields. A percentage voucher above 100 answers `400 VALIDATION_ERROR` instead of being stored, and one end of a window that would turn it around answers `400` instead of `500`. A voucher that already breaks a rule can still be switched off. An ended flash sale with a new end goes back to `scheduled`, from which the scheduled job starts it.
- **Tax and down payment.** A voucher worth more than the goods leaves a flat tax of `0.00`, and the down payment is never less than zero. Until now both amounts could be broken text, and the order failed.
- **After the update,** look once at the window of every scheduled or running flash sale and at products without a category: an earlier save may have changed them.
