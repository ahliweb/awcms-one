---
bump: patch
type: fix
impact: public
---

# A large catalog import stays fast in every shop

An import of products from a CSV file could take many times longer than needed, and stop at the time limit of 120 seconds without a result. It happened in a shop that was empty or small before, and with products that had just been added in bulk (issue #727).

- The import now tells the database how many products there are, once it has added the new ones. The time per row no longer depends on what was in the shop before.
- Two imports that change the same products in a different order now run one after the other. One of them could end with an internal error. An import that waits too long for a product now applies nothing and asks to try again.
- A product that is deleted while the import is running stops the import, and the message names the row. Before, its attributes were saved to the deleted product.
- A file may contain only `sku` and attribute columns, as the import screen says. Such rows were refused with "Provide at least one field to update.".
- An order for a product that the file changes still waits until the import has finished, which can be too long with a large file. The import now finishes its new products first, so that an order no longer waits for those as well.
- **For an operator:** one migration, `sql/1083`. It needs no action. If the log shows `commerce.catalog_import.statistics_not_refreshed` or `commerce.catalog_import.statistics_skipped`, the import was applied, but it may have been slow. The second one appears when two large imports run at the same moment: start them one after the other.
