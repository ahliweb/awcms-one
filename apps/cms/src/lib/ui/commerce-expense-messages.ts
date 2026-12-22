/**
 * The sentence of `commerce-expenses.astro` that explains an API error code: the
 * `dataset` name of the `data-msg-*` attribute in which the page renders it.
 */
export const EXPENSE_MESSAGE_KEYS: Readonly<Record<string, string>> = {
  EXPENSE_CATEGORY_INACTIVE: "msgCategoryInactive",
  REGISTER_SESSION_NOT_OPEN: "msgSessionNotOpen",
  REGISTER_SESSION_REQUIRED: "msgSessionRequired",
  NOT_EXPENSE_OWNER: "msgNotOwner",
  SEGREGATION_OF_DUTIES: "msgSod",
  EXPENSE_NOT_DRAFT: "msgNotDraft",
  EXPENSE_RECEIPT_NOT_ELIGIBLE: "msgMediaNotEligible",
  EXPENSE_RECEIPT_ALREADY_USED: "msgMediaUsed",
  // The file is not in the private bucket, or the deployment has none.
  EXPENSE_RECEIPT_UNAVAILABLE: "msgReceiptUnavailable",
  PROVIDER_ERROR: "msgReceiptUnavailable"
};
