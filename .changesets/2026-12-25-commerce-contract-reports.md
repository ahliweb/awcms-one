---
bump: patch
type: docs
impact: public
---

The contract of the store's reports and expenses now says what the server does (issue #724). Answers have examples and required lists, the CSV files show their header line, an expense field that is empty is `null` (also `decision`), the decision `note` accepts `null`, an empty change and an empty code, name, description or reason are not offered, the query parameters name their defaults and bounds, and an oversized expense body is declared as `413`.
