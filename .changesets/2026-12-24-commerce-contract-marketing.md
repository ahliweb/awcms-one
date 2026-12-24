---
bump: patch
type: docs
impact: public
---

The API contract of the store's sliders, popups, testimonials, vouchers and flash sales now says what the server does (issue #724): required properties, examples and request bodies. It no longer claims that a flash sale's product list is a bare array or answers 404, or that a running sale refuses changes. It now asks for `quota` on a flash-sale product, offers `code` and `type` on a voucher change, and no longer asks for a testimonial's `rating`.
