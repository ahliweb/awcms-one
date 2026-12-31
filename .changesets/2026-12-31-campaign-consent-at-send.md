---
bump: patch
type: fix
impact: public
---

# A campaign message is not sent after consent is withdrawn

The legacy WhatsApp sender reads marketing consent again before it sends a
campaign message. A customer who withdrew consent, was blocked or was deleted
after the fan-out no longer receives it; the message ends as failed with that
reason. Upstream mode and campaign e-mail are unchanged.
