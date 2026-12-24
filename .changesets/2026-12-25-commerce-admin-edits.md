---
bump: patch
type: fix
impact: public
---

# Saving a row in the store admin changes only what was edited

Three edit forms of the store admin filled a field with something other than the stored value and sent every field back (issue #749). A change was also checked less strictly than a creation (issue #750), and a voucher worth more than the goods broke the tax of the cart (issue #751).

- **Flash sales.** The form shows the start and the end in the time zone of the browser. Until now it showed them in UTC and read them back as local time, so in Jakarta every save moved the window seven hours earlier. The form of a running or ended sale shows its real status; until now it showed "Draft" and saved that. Staff who may only read see the times in Jakarta time instead of the raw UTC text.
- **Products.** A product in a category that is not among the newest 100 shows that category and keeps it. Until now it showed "None", and saving the product took it out of its category.
- **Saving without a change** of a flash sale or a voucher sends nothing and says so. A refused value names its reason.
- **API.** A `PATCH` of a flash sale, voucher, slider or popup is checked together with the stored fields. A percentage voucher above 100 answers `400 VALIDATION_ERROR` instead of being stored, and one end of a window that would turn it around answers `400` instead of `500`. A voucher that already breaks a rule can still be switched off. An ended flash sale with a new end goes back to `scheduled`, from which the scheduled job starts it.
- **Tax.** With the flat tax, a voucher worth more than the goods leaves a tax of `0.00`. Until now the amount was not a number and the order failed.
- **After the update,** look once at the window of every scheduled or running flash sale and at products without a category: an earlier save may have changed them.
