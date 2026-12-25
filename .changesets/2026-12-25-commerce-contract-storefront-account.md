---
bump: patch
type: fix
impact: public
---

The contract of the shopper account, entitlement and subject request operations now says what the server does (issue #724). Asking for a sign-in code answers `200`, not `202`, and `expiresInSeconds` is less than 600 when a request repeats one inside the resend window. The affiliate operations have shapes of their own, missing `400`, `403`, `404` and `413` answers are declared, the profile change no longer requires `name`, and the staff list of entitlements no longer offers a `limit` that it never read. A saved address whose `notes` is not text, or is longer than 1,000 characters, is refused instead of saved without them or cut.
