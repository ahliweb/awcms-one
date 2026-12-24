---
bump: patch
type: fix
impact: public
---

# Storefront: the words that staff entered, pictures in the right size, and an Enter key that follows the visible step

Staff may leave some fields of a slide, a promo popup and a picture empty. The storefront treated those fields as always filled (issue #752). The size of its pictures was wrong as soon as they loaded (issue #753), which no test showed, because the pictures of the test data cannot be loaded. And the Enter key did not follow the steps of a form (issue #754).

- A slide's button shows the text that staff entered. Until now every button said "Lihat produk ini", also when the link led to a category or to the flash sale. Without a text it says "Lihat promo", and a slide without a link shows only "Lihat katalog".
- The remark "Slider dikelola CMS", which was meant for the makers of the site, is gone from every slide.
- A picture without an alternative text no longer lets a screen reader read out its address: a flash-sale card uses the product's name, and a slide and the popup mark the picture as decoration, because their title says the same.
- A slide whose picture is no longer in the media library shows its words without a broken picture, and a popup without a text has no empty paragraph.
- Pictures from the media library have the shape that the design gives them. They used to be as tall as their file: the main picture of an article, 900 px tall, was also 900 px tall on a phone that shows it 320 px wide.
- The promo popup shows its whole picture, and its title and button are in view. The picture used to be cut off and pushed them out of the visible part.
- The QRIS code of an order is up to 320 px wide instead of 68 px, so that another phone can scan it.
- Checkout: Enter in the voucher field shows the summary with the total. It used to place the order at once. Enter in the contact step goes to the address, which it used to skip.
- Sign-in and registration: Enter in the first step asks for the code. It used to do nothing that the shopper could see.
- A form does nothing until its script has arrived and keeps what was typed. Enter used to load the page again with every field in its address, so an e-mail address or a phone number could reach the browser's history and the server's log.
- **For a derived repository:** a form of your own that a script handles needs `method="dialog"`, unless it has an `action`. A test over the built pages names the forms without it.
- **For a derived repository:** `apps/storefront/src/styles/global.css` now holds `img { max-width: 100%; height: auto; }`. A style of your own that relied on the `height` attribute of a picture has to name the height itself.
- **For a derived repository:** the types `Slider`, `FlashSaleProductEntry`, `Testimonial`, `Popup` and `StoreLogo` in `apps/storefront/src/lib/awcms/pemasaran.ts` now name `null` for these fields, as the CMS always could answer it. A page of your own that reads them has to handle it.
