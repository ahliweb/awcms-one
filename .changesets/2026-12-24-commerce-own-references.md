---
bump: patch
type: fix
impact: public
---

# An image or a product that the store does not have is refused with a clear answer

A popup, a testimonial, a size chart, a variant and the store settings (logo, favicon, QRIS image) were saved with an image that the store could not show, for example one that was never verified. For the first four, an image number that does not exist was answered with an internal error (issue #722).

- Such an image is now refused before anything is saved. The API answers `400` and names the field, and the screens for the popup, the testimonials and the store settings say what to check. An image that is already saved is not checked again, so a text can still be edited after its image was deleted.
- Linking a protected file answers `404` when the store does not have the product, for example because it was deleted.
- A shopper's payment report that names a proof image is refused with `400`, because a proof image cannot be uploaded yet. Before, any number was stored and counted as a use of that picture, and a text that is not a number was answered with an internal error. The storefront never sends one. Numbers stored earlier stay as they are.
- The database now checks by itself that 49 references between the store's tables stay inside one tenant.
- **For an operator:** four migrations, `sql/1079` to `sql/1082`. The third one stops when an old row names another tenant's record. Look for such rows before the upgrade: [`docs/deployment.md`](../docs/deployment.md) has one query for all 49 references and says what to do with a hit.
