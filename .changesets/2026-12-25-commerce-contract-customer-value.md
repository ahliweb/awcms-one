---
bump: patch
type: docs
impact: public
---

The API contract of the store's loyalty, stored value and customer operations now says what the server does (issue #724): required properties, examples and request bodies. It now declares the 400 of the customer list, lets an erasure `reason` be null, offers no unknown field on the point value setting, and states the bounds of point changes.
