---
bump: patch
type: fix
impact: public
---

# The catalog API contract says which fields you always get

The 36 operations for categories, products, attributes and barcodes now declare which fields every answer carries, show one example answer each, and state `null` where it can occur, so generated types and mocks match the server (issue #724). The contract changed where it said something else than the server does:

- `subscriptionPeriod` and `symbology` may be `null`, and `sizeChartDetails` may be an array of rows, in a request as well.
- Changing an attribute no longer asks for `key` and `valueType`, and a body that names one of them is not valid. The server refuses both, so a client that followed the contract always got `400`.
- A change of a product, a variant, a category or a product image needs at least one field. The server always refused an empty one.
- Adding a variant needs `name` and `value`.
- `bundleDiscountPercent` and the `percent` of a deposit policy may be a JSON number as well as a text. The descriptions said so, the types did not.
- Protected media must have the status `verified`.

One answer of the API changed. A product whose `description` or `digitalNote` is neither a text nor `null` is now refused with `400`. The server read such a value as "no text": a change emptied the stored one without saying so.
