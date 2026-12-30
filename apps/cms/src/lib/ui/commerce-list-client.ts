/**
 * Says that a store list is being fetched again: from the moment a search, a
 * filter, a page or a row is opened, until the answer replaces the page. The
 * server renders the list, so without this the old rows look like the answer.
 */
export function markListLoading(regionId: string): void {
  const region = document.getElementById(regionId);
  if (!region) return;

  window.addEventListener("beforeunload", () => {
    region.setAttribute("aria-busy", "true");
  });
  // The back button can bring this very page back.
  window.addEventListener("pageshow", () => {
    region.setAttribute("aria-busy", "false");
  });
}
