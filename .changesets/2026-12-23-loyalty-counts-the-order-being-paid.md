---
bump: patch
type: fix
impact: public
---

# Loyalty: the order being paid counts toward its own segment

A loyalty program can be restricted to a customer segment. The rule counts the orders paid up to the moment an order is paid, but it left out that order itself, because its paid time lost the microseconds on the way ([#708](https://github.com/ahliweb/awcms-one/issues/708)).

- **"At least two paid orders" or "at least 1,000,000 spent"** is now met by the order that reaches it. Until now the next order was the first that earned.
- **A reward for the first order** needs the rule "number of paid orders equals 1". "Equals 0" matched the first order until now; it no longer matches any order that earns. If you use it, activate a new program version with the corrected rule after the update.
- **Points missed in the past are not added.** An administrator can add them with a manual adjustment.
- **Nothing changes** for a program without a segment, or while _Loyalty eligibility by segment_ is off, which is the default.
