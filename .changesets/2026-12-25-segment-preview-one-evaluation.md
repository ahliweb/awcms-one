---
bump: patch
type: fix
impact: public
---

# The preview of a customer segment is up to twice as fast

The preview of a segment shows how many customers match and the first ten of them. It applied the rule to every customer twice, once for the count and once for the names (issue #608).

- It now does so once. In a shop with 100,000 customers and 90,000 bookings the heaviest rule went from 1.8 to 0.9 seconds on the same data. A rule that reads nothing but the customer record was fast before and takes a few milliseconds more. The count and the ten customers are the same as before.
- The limit of 5 seconds now holds for the count and the names together. A rule that exceeds it is still refused as too expensive.
- **For an operator:** no migration.
