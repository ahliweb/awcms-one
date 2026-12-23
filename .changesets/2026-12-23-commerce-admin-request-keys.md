---
bump: patch
type: fix
impact: public
---

# Pressing the button again after a lost answer no longer saves twice

The commerce admin screens drew a new `Idempotency-Key` for every click. When the server had saved the work but its answer got lost, the screen said that saving had failed, and the second press saved it again. A request keeps its key now until it has succeeded, so the second press gets the first result.

- **Saved twice before:** a counter sale, a held sale, an expense draft, a quotation, a work order, a gift card and its loads and adjustments, a loyalty adjustment, a cash movement in the drawer, a part payment on an order, a staff reply in the inbox, a receipt sent to the customer, a request to erase a shopper's data.
- **The counter** has one key per cart. After a lost answer it asks for a second press and then shows the receipt. A cart that was changed in between is refused with an explanation. A new cart is a new sale, and the message warns about that.
- **A return** was recorded again when its form was closed after a lost answer and opened once more. It no longer is. When the code of its store credit got lost with the answer, the form says so.
- **More than two minutes after a lost answer** the same words can mean a new action, such as a second cash-in of the same amount. The screen then asks before it sends anything.
- **A parked cart** was gone when the answer to "Resume held sale" got lost. The second press brings it back.
- **A gift card** whose code got lost with the answer is named on the screen. Its code cannot be shown again: disable that card and issue a new one.
- **The front desk** kept its key after a lost answer, but not when the second press was refused, for example by a busy server. A third press could record the same part payment twice.
- **On a plain-http address** (a shop's own network without a certificate) the browser offers no `crypto.randomUUID`, and these buttons did nothing. They work there now. "Settled outside" on a refund still does not: it opens a panel of the CMS core that has the same defect.
- **`POST /api/v1/commerce/customers/{id}/subject-erasure`**, repeated under the key of a refused request, answers `409 ERASURE_REFUSED` again. It answered `202`, as if the request were waiting for approval.
- The client asset budget of `apps/cms` rises to 575,400 B (measured 575,267 B).

The defects are also in v0.23.1. A reload forgets the key: look at the list before you enter the same work again.
