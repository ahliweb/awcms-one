---
bump: minor
type: structure
impact: public
---

# A WhatsApp campaign has at most 1,000 characters

The WhatsApp queue of the core refuses a longer text, so on a store that sends through it a longer campaign reached nobody and still ended as sent. The limit holds on every store now, also on one that still uses the old queue, which took up to 4,000 characters.

- Creating or editing a WhatsApp campaign with a longer text answers `400 VALIDATION_ERROR` on `body`. An e-mail campaign keeps its 4,000 characters.
- A draft that is already longer can be read and shortened. Sending it as it is answers `409 CAMPAIGN_TEXT_TOO_LONG`.
- The campaign screen names both limits, and the message box follows the chosen channel.
