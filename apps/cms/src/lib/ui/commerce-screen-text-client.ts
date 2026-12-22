/**
 * Translated text for the browser script of a commerce admin screen.
 *
 * A script cannot call `t()`: the catalogue is a server module. The screen
 * renders each sentence with `t()` into a `data-msg-*` attribute of its one
 * `#commerce-screen-text` element, and the script reads it here by the dataset
 * key (`data-msg-saving` is `msgSaving`).
 * `tests/commerce-screen-text.test.ts` holds the two sides equal.
 */
export const screenText = (key: string): string =>
  document.getElementById("commerce-screen-text")?.dataset[key] ?? "";
