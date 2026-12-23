---
bump: patch
type: fix
impact: public
---

# What a payment provider answered can be read field by field in the database

The store keeps each notice and each status answer of a payment provider for a person who looks into a payment. The two columns held it as one JSON string, so a query such as `payload->>'transaction_status'` found nothing (issue #721).

- `payload` of `awcms_commerce_payment_events` and `raw_status` of `awcms_commerce_payment_gateway_sessions` now hold the JSON object itself.
- A notice with a character that PostgreSQL's `jsonb` refuses is still accepted. The character is stored as U+FFFD.
- **For an operator:** no migration, and old rows stay as they are. `(payload #>> '{}')::jsonb->>'transaction_status'` reads both forms. See [`docs/skema-basis-data.md`](../docs/skema-basis-data.md).
