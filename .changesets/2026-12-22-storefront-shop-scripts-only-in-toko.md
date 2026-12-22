---
bump: patch
type: fix
impact: public
---

# `berita` and `landing` builds ship no shop client script

The shared header and the news layout imported the cart count, wishlist button and account link scripts on every build profile, so a news portal or a landing site shipped shop code it never used (issue #642). The scripts now sit in components reached through the `@profil/shop-header-scripts` and `@profil/shop-account-script` aliases, which are empty without the `toko` group.

- `berita` and `landing`: none of the three scripts, and no customer push chunk they loaded, is in `dist/`.
- `toko`: same scripts on the same pages.
- Referral capture (`?ref=`) stays on every profile, as documented in `docs/routing.md`.
