---
bump: patch
type: fix
impact: public
---

# The shop's home page shows the words that staff entered, and copes with the ones they left empty

Staff may leave some fields of a slide, a promo popup and a picture empty. The storefront treated those fields as always filled (issue #752).

- A slide's button shows the text that staff entered. Until now every button said "Lihat produk ini", also when the link led to a category or to the flash sale. Without a text it says "Lihat promo", and a slide without a link shows only "Lihat katalog".
- The remark "Slider dikelola CMS", which was meant for the makers of the site, is gone from every slide.
- A picture without an alternative text no longer lets a screen reader read out its address: a flash-sale card uses the product's name, and a slide and the popup mark the picture as decoration, because their title says the same.
- A slide whose picture is no longer in the media library shows its words without a broken picture, and a popup without a text has no empty paragraph.
- **For a derived repository:** the types `Slider`, `FlashSaleProductEntry`, `Testimonial`, `Popup` and `StoreLogo` in `apps/storefront/src/lib/awcms/pemasaran.ts` now name `null` for these fields, as the CMS always could answer it. A page of your own that reads them has to handle it.
