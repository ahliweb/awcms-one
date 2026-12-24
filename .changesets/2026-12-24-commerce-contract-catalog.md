---
bump: patch
type: docs
impact: public
---

# The catalog API contract says which fields you always get

The 36 operations for categories, products, attributes and barcodes now declare which fields every answer carries, show one example answer each, and state `null` where it can occur, so generated types and mocks match the server (issue #724). The API itself did not change. The contract did, where it said something else than the server does:

- `subscriptionPeriod` and `symbology` may be `null`, and `sizeChartDetails` may be an array of rows, in a request as well.
- Changing an attribute no longer asks for `key` and `valueType`. The server refuses both, so a client that followed the contract always got `400`.
- Adding a variant needs `name` and `value`.
- Protected media must have the status `verified`.
