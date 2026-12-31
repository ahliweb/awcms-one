---
bump: minor
type: fix
impact: public
---

# The public store routes refuse an unknown body field (#760)

A public store route that takes a JSON body answers `400 VALIDATION_ERROR` for a
field that it does not know, and names the first one. Until now the field was
ignored, so a misspelled field looked like a success.

- The 20 operations that still ignored such a field now declare
  `additionalProperties: false`. Only top-level fields are checked.
- The two payment-proof upload routes and the order cancel declare their `400`
  answer in the contract.
- The staff booking create shares the reservation schema, so its contract says the
  same. Its code refused such a field already.
- A storefront built from v0.23.1 or later sends known fields only. A client of
  your own that sends more must stop.
