---
bump: patch
type: fix
impact: public
---

# Receipts and barcode labels print complete

Some styles of the store admin never reached what they were written for, because a script adds the element, a ready-made picture brings it, or the security policy of the admin refuses a `style` attribute (issues #758 and #759).

- **Receipt.** The till printed the header, the column names and the totals, but no product and no payment. Every product and every payment is on the paper now, with the amounts on the right. The receipt starts at the top of the paper; until now about 6 cm stayed blank above it, two blank pages followed, and the text was printed at two thirds of its size. A long word in a product name breaks instead of pushing the amount past the edge of the 58 mm paper. It has been like this since v0.7.0.
- **Barcode labels.** The labels were printed without their bars and on the second page, and the label size that was filled in had no effect. They have their bars now, start at the top of the first page and have the size that was asked for. It has been like this since v0.15.0. A preview without labels prints the screen with its message, not an empty sheet.
- **Catalog import.** The report puts each problem of a row on a line of its own and tints a row that has one. Until now, several problems of a row ran together in one line. It has been like this since v0.15.0.
- **Product pictures.** The small pictures in the product form are at most 48 px high. Until now, they were as large as the form allowed. It has been like this since v0.3.0.
