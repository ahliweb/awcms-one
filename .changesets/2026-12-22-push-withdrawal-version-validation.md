---
bump: patch
type: fix
impact: public
---

# A malformed consent version sent with a push withdrawal is refused, not a server error

`PUT /api/v1/commerce/storefront/account/push/preferences` checked the shape of `textVersion` only when a purpose was turned on. A request that only turned purposes off could carry any string: an empty one or one longer than 32 characters broke the column's CHECK when the first explicit "off" row was written, so the shopper got a server error, and any other string was stored and written to the audit event as it came.

- A version sent with a withdrawal must now be well formed (1 to 32 characters of letters, digits, `.`, `_` and `-`). A malformed one is `422 VALIDATION_ERROR` on `textVersion`, and nothing is stored.
- A stale version is still accepted with a withdrawal, and so is none at all: a page built under an older wording must always be able to turn notifications off.
- The storefront sends no version with a withdrawal, so no shipped page is affected.
