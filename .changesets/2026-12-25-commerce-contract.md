---
bump: patch
type: fix
impact: public
---

# The store API contract says what the server does

175 operations of the store now declare which fields every answer carries, show one example answer each, and state `null` where it can occur, so generated types and mocks match the server (issue #724). They cover the catalog, marketing, loyalty, stored value, customers, the shopper account, reports and expenses.

**Two answers of the API changed:**

- A product whose `description` or `digitalNote` is neither a text nor `null` is refused with `400`. The server read such a value as "no text": a change emptied the stored one without saying so.
- A saved address whose `notes` is neither a text nor `null`, or is longer than 1,000 characters, is refused with `400`. It used to be saved without them, or cut.

**The contract changed where it said something else than the server does:**

- **Catalog.** `subscriptionPeriod` and `symbology` may be `null`, and `sizeChartDetails` may be an array of rows, in a request as well. Changing an attribute no longer asks for `key` and `valueType`, which the server refuses. Adding a variant needs `name` and `value`. `bundleDiscountPercent` and the `percent` of a deposit policy may be a JSON number as well as a text. Protected media must have the status `verified`.
- **Marketing.** The products of a flash sale come as `{ items }`, not as a bare array, and never with a `404`. A running sale does not refuse changes. A flash-sale product needs `quota`, a voucher change accepts `code` and `type`, and a testimonial needs no `rating`.
- **Loyalty and customers.** The customer list can answer `400`, the `reason` of an erasure may be `null`, the setting of a point's value offers no unknown field, and the bounds of a point change are stated.
- **Shopper account.** Asking for a sign-in code answers `200`, not `202`, and `expiresInSeconds` is less than 600 when a request repeats one inside the resend window. The affiliate operations have shapes of their own, the profile change requires no field, and the missing `400`, `403`, `404` and `413` answers are declared.
- **Reports and expenses.** The CSV files show their header line, `decision` and the `note` of a decision may be `null`, the query parameters name their defaults and bounds, and an oversized expense body is declared as `413`.
- **Everywhere here.** A change without any field is no longer offered where the server always refuses it.

**For a client that generates types:** four schemas are new, `CommerceAttributeDefinitionUpdateInput`, `CommerceProductVariantCreateInput`, `CommerceAccountAffiliate` and `CommerceAccountAffiliateCommission`.
