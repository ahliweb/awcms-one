---
bump: patch
type: fix
impact: public
---

# A store request with an id that is no UUID is refused as what it is

70 operations of the store API handed an id from the request to the database without looking at its form, and the database refused it. The API answered as for a failure on the server, and four admin screens said "could not be loaded right now" for the whole page (issue #755).

- **In the address** (66 operations). Such an id is answered with `404` and the sentence for an unknown id. The loyalty programs, the loyalty accounts and the product download keep their `400`, which names the value, and removing a wishlist entry keeps its `204`.
- **In the body** (cart quote, order, sale at the till, review). The product or the variant of a line, or the product of a review, is refused with `400 VALIDATION_ERROR` and the name of the field.
- **Admin.** The order screen says that the order was not found. The campaigns, the inbox and the product list appear with nothing opened or filtered.
- **Contract.** `DELETE /api/v1/commerce/products/{id}/protected-media` names the `404`. The ids of those four bodies are declared as `format: uuid`.
