---
bump: patch
type: fix
impact: public
---

# Form controls on the commerce admin screens have names

48 fields on ten commerce screens had no accessible name, so a screen reader announced "edit text" or "combo box" without saying which field it was (issue #679).

- The product, image, variant and attribute forms bind each label to its field. Clicking a label now focuses the field.
- A control in a table row names its column and its row, for example "Sort order: Slider A", in the language of the screen. Four names that were English only are translated too.
