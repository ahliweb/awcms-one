---
bump: patch
type: docs
impact: public
---

# The catalog API contract says which fields you always get

The 36 operations for categories, products, attributes and barcodes now declare which fields every answer carries, show one example answer each, and state `null` where it can occur, so generated types and mocks match the server. Three places where the contract was wrong are corrected: `subscriptionPeriod` and `symbology` may be `null`, `sizeChartDetails` may be an array of rows, and protected media must have status `verified`. The API itself did not change.
