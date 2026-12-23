---
bump: patch
type: fix
impact: public
---

# A screen reader is told that a form was refused

When the shop refused a form, a red banner appeared above it. Thirteen of these banners had no `role="alert"`, so a screen reader said nothing and the shopper could not know why nothing happened.

- **Forms:** sign-in, registration, checkout, address book, reviews, messages, the affiliate program, the account page and the order page of an account.
- **Lookups:** an order that was not found, a conversation that was not found, and a cart whose prices could not be loaded.

A test reads every page now and fails on an error banner without the role. It was not tried with a real screen reader.
