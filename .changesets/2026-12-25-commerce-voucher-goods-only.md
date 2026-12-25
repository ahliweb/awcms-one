---
bump: patch
type: fix
impact: public
---

# A voucher pays for the goods only

A voucher of a fixed amount took its whole value off the order. When it was worth more than the goods, the rest paid for the shipping and the insurance as well (issue #773). The owner decided on 25 December 2026 that a voucher pays for the goods only.

- **Example.** Goods of Rp30.000, shipping of Rp20.000 and a voucher of Rp50.000: the discount is now Rp30.000 and the shopper pays the shipping. Until now there was nothing left to pay.
- **The same rule everywhere:** in the cart, in the order and in `POST /api/v1/commerce/vouchers/validate`. A voucher for free shipping works as before.
- **Orders that exist** keep their amounts.
