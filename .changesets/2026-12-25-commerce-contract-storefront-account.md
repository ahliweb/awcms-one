---
bump: patch
type: fix
impact: public
---

The contract of the shopper account, entitlement and subject request operations now says what the server does (issue #724). Sign-in answers 200 and its `expiresInSeconds` counts down; the affiliate operations have their own shapes; missing 400, 403, 404 and 413 answers are declared; the profile change no longer requires `name`. An address whose `notes` is not text is refused instead of saved without them.
