---
bump: patch
type: fix
impact: public
---

# The store's feature switches have names and show "on" without relying on color

The feature switches of `/admin/commerce-settings` (issue #678) were checkboxes without a name, so a screen reader could not tell them apart. The knob of an active switch did not move either, so "on" was visible by color only.

- Each switch is named by its visible text, and clicking the text toggles it.
- Three switch names that were English only are translated: courier rates, returns, and customer push notifications.
- The knob moves when a switch is on and stays visible in high-contrast modes. All switches have the same width.
- The buttons of the save bar wrap at 320 px instead of leaving the card.
- The client asset budget of `apps/cms` rises to 574,900 B (measured 574,749 B) for these style rules.
