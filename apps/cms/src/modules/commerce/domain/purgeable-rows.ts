/**
 * Which old rows of a `commerce` table the retention job may delete. The engine
 * refuses a `generic` descriptor that does not say it (upstream `awcms`
 * ADR-0037, addendum of 27 December 2026). Nearly every table here has one of
 * two shapes, so their statements are built here. Pure data.
 */
import type {
  HighVolumeTableDescriptor,
  LifecyclePurgeableRows,
  LifecycleRowCondition
} from "../../_shared/module-contract";

/** The cursor is `deleted_at`: a row that is in use has none and never matches. */
export function softDeletedRows(
  ...stateColumns: readonly string[]
): LifecyclePurgeableRows {
  return {
    rows: "all",
    stateColumns: ["deleted_at", ...stateColumns],
    reason:
      "The cursor is the soft delete. A row in use has no `deleted_at`, so it is never old."
  };
}

/** Every row records something that is over by the time it is old. */
export function pastRows(
  reason: string,
  ...stateColumns: readonly string[]
): LifecyclePurgeableRows {
  return stateColumns.length > 0
    ? { rows: "all", stateColumns, reason }
    : { rows: "all", reason };
}

/**
 * A table that points at a purged one, and the columns that do so: its column
 * first, then the column here that it names. `tenant_id` is always part of the
 * match and is not written.
 */
type Reference = readonly [string, Readonly<Record<string, string>>];

const by = (table: string, column: string, target = "id"): Reference => [
  `awcms_commerce_${table}`,
  { [column]: target }
];

/**
 * What keeps a row although it is old: a row elsewhere that still points at it.
 *
 * Every foreign key without a delete action has to be here, otherwise one such
 * row makes the DELETE of the whole batch fail, on every run (upstream `awcms`
 * Issue #2434). A cascading key is here too where the child can be younger than
 * the row it points at (a refund of an old payment or return, the compensation
 * of an old refund), so the delete of the parent never takes a financial record
 * before its own period is over. The other cascades take rows that were written
 * with their parent or mean nothing without it.
 *
 * `expenses` and `register_movements` name each other, so a drawer movement of
 * an expense stays for as long as the expense does. That follows from the keys
 * of `sql/990` and `sql/991`: neither row can be deleted on its own.
 */
const WAITS_FOR: Readonly<Record<string, readonly Reference[]>> = {
  awcms_commerce_affiliates: [
    by("affiliate_commissions", "affiliate_id"),
    by("orders", "affiliate_id")
  ],
  awcms_commerce_booking_offering_links: [
    by("booking_offering_link_resources", "offering_link_id"),
    by("booking_reservation_links", "offering_link_id")
  ],
  awcms_commerce_booking_reservation_links: [
    by("booking_refund_decisions", "reservation_link_id"),
    by("booking_reschedules", "from_link_id"),
    by("booking_reschedules", "to_link_id"),
    by("booking_reservation_links", "supersedes_link_id")
  ],
  awcms_commerce_campaigns: [by("campaign_recipients", "campaign_id")],
  awcms_commerce_cancellation_policies: [
    by("booking_refund_decisions", "policy_id"),
    by("booking_reschedules", "policy_id"),
    by("cancellation_policy_windows", "policy_id")
  ],
  awcms_commerce_categories: [
    by("categories", "parent_id"),
    by("products", "category_id")
  ],
  awcms_commerce_conversations: [by("messages", "conversation_id")],
  awcms_commerce_customer_accounts: [
    by("conversations", "account_id"),
    by("customer_sessions", "account_id")
  ],
  awcms_commerce_customers: [
    by("affiliates", "customer_id"),
    by("campaign_recipients", "customer_id"),
    by("crm_lead_links", "customer_id"),
    by("customer_accounts", "customer_id"),
    by("customer_addresses", "customer_id"),
    by("customer_subject_requests", "customer_id"),
    by("entitlements", "owner_customer_id"),
    by("loyalty_accounts", "customer_id"),
    by("orders", "customer_id"),
    by("quotations", "customer_id"),
    by("reviews", "customer_id"),
    by("stored_value_accounts", "customer_id"),
    by("wishlists", "customer_id"),
    by("work_orders", "customer_id")
  ],
  awcms_commerce_document_deliveries: [
    by("document_deliveries", "resend_of_id")
  ],
  awcms_commerce_expense_categories: [by("expenses", "category_id")],
  awcms_commerce_expenses: [by("register_movements", "expense_id")],
  awcms_commerce_flash_sales: [
    by("flash_sale_products", "flash_sale_id"),
    by("order_items", "flash_sale_id")
  ],
  awcms_commerce_order_items: [
    by("booking_reservation_links", "order_item_id"),
    by("commission_submissions", "order_item_id"),
    by("return_lines", "order_item_id")
  ],
  awcms_commerce_orders: [
    by("affiliate_commissions", "order_id"),
    by("booking_refund_decisions", "order_id"),
    by("booking_reschedules", "order_id"),
    by("booking_reschedules", "supplement_order_id"),
    by("booking_reservation_links", "order_id"),
    by("commission_submissions", "order_id"),
    by("crm_lead_links", "order_id"),
    by("documents", "source_id"),
    by("entitlements", "source_order_id"),
    by("loyalty_redemptions", "order_id"),
    by("money_back_notices", "order_id"),
    by("order_events", "order_id"),
    by("order_items", "order_id"),
    by("payment_allocations", "order_id"),
    by("payment_confirmations", "order_id"),
    by("payment_events", "order_id"),
    by("payment_gateway_sessions", "order_id"),
    by("quotations", "converted_order_id"),
    by("refunds", "order_id"),
    by("returns", "exchange_order_id"),
    by("returns", "order_id"),
    by("reviews", "order_id"),
    by("work_orders", "order_id")
  ],
  awcms_commerce_payment_allocations: [
    by("payment_allocations", "reverses_allocation_id"),
    // Cascading keys; see above.
    by("refunds", "allocation_id"),
    by("refunds", "reversal_allocation_id"),
    by("stored_value_ledger", "allocation_id")
  ],
  awcms_commerce_product_variants: [
    by("bundle_components", "component_variant_id"),
    by("flash_sale_products", "variant_id"),
    by("order_item_components", "component_variant_id"),
    by("order_items", "variant_id")
  ],
  awcms_commerce_products: [
    by("booking_offering_links", "product_id"),
    by("bundle_components", "bundle_product_id"),
    by("bundle_components", "component_product_id"),
    by("cancellation_policies", "product_id"),
    by("entitlements", "product_id"),
    by("flash_sale_products", "product_id"),
    by("order_item_components", "component_product_id"),
    by("order_items", "product_id"),
    by("product_deposit_policies", "product_id"),
    by("product_images", "product_id"),
    by("product_variants", "product_id"),
    by("protected_media_links", "product_id"),
    by("reviews", "product_id"),
    by("wishlists", "product_id")
  ],
  awcms_commerce_quotation_versions: [
    [
      "awcms_commerce_work_orders",
      { quotation_id: "quotation_id", quotation_version: "version" }
    ]
  ],
  awcms_commerce_quotations: [by("quotation_versions", "quotation_id")],
  // Cascading key; see above.
  awcms_commerce_refunds: [by("refund_compensations", "refund_id")],
  awcms_commerce_register_movements: [
    by("expenses", "posted_movement_id"),
    by("expenses", "reversal_movement_id")
  ],
  awcms_commerce_register_sessions: [
    by("expenses", "register_session_id"),
    by("expenses", "reversal_session_id"),
    by("orders", "register_session_id"),
    by("payment_allocations", "register_session_id"),
    by("register_close_lines", "session_id"),
    by("register_close_requests", "session_id"),
    by("register_corrections", "session_id"),
    by("register_movements", "session_id")
  ],
  awcms_commerce_registers: [
    by("held_sales", "register_id"),
    by("register_sessions", "register_id")
  ],
  awcms_commerce_returns: [
    by("booking_refund_decisions", "return_id"),
    by("booking_reschedules", "return_id"),
    // Cascading key; see above.
    by("refunds", "return_id")
  ],
  awcms_commerce_segment_versions: [
    [
      "awcms_commerce_campaigns",
      { segment_id: "segment_id", segment_version: "version" }
    ],
    [
      "awcms_commerce_loyalty_programs",
      {
        eligibility_segment_id: "segment_id",
        eligibility_segment_version: "version"
      }
    ]
  ],
  awcms_commerce_segments: [by("segment_versions", "segment_id")],
  awcms_commerce_stored_value_accounts: [
    by("payment_allocations", "stored_value_account_id"),
    by("refunds", "store_credit_account_id"),
    by("stored_value_ledger", "account_id")
  ],
  awcms_commerce_stored_value_programs: [
    by("stored_value_accounts", "program_id")
  ],
  awcms_commerce_work_orders: [by("work_order_events", "work_order_id")]
};

/**
 * A ledger entry takes the rows that name it (`ON DELETE CASCADE`, `sql/950`
 * and `sql/1010`), and they are written after it.
 *
 * Reversals: the entry waits until none is left. There is no limit to their
 * number, because `sql/995` leaves refund reversals out of the unique index, so
 * one that is past the period says nothing about the others.
 *
 * Redemption: unique per entry (`sql/1010`). So the entry goes when it has
 * none, or when the one it has is past the period too: the pair then leaves
 * together.
 *
 * Expire marker: its `source_id` names its lot, without a foreign key, and it
 * is what says that the lot is closed. So it waits until the lot is gone, or
 * the expiry job would expire that lot again (issue #787). The `source_id` of
 * any other entry names no ledger row. A lot does not wait for its marker, so
 * neither blocks the other: reversal, lot, marker, one pass each.
 */
function loyaltyLedgerGroups(): LifecycleRowCondition[][] {
  const [reversals, reversesEntry] = by("loyalty_ledger", "reverses_entry_id");
  const [redemptions, namesEntry] = by(
    "loyalty_redemptions",
    "ledger_entry_id"
  );
  const unreversed: LifecycleRowCondition = {
    noRowIn: reversals,
    match: reversesEntry
  };
  const lotGone: LifecycleRowCondition = {
    noRowIn: "awcms_commerce_loyalty_ledger",
    match: { id: "source_id" }
  };

  return [
    [unreversed, lotGone, { noRowIn: redemptions, match: namesEntry }],
    [
      unreversed,
      lotGone,
      {
        rowIn: redemptions,
        match: namesEntry,
        where: [{ column: "created_at", before: "cutoff" }]
      }
    ]
  ];
}

/** Adds what a row waits for to the statement its descriptor makes. */
function withReferences(
  descriptor: HighVolumeTableDescriptor
): HighVolumeTableDescriptor {
  const statement = descriptor.purgeableRows;
  const references = WAITS_FOR[descriptor.tableName];
  const anyOf =
    descriptor.tableName === "awcms_commerce_loyalty_ledger"
      ? loyaltyLedgerGroups()
      : references && [
          references.map(([noRowIn, match]): LifecycleRowCondition => ({
            noRowIn,
            match
          }))
        ];

  if (!anyOf || statement?.rows !== "all") return descriptor;

  return {
    ...descriptor,
    purgeableRows: {
      rows: "only",
      anyOf,
      reason: `${statement.reason} It waits while another row still points at it.`
    }
  };
}

export function keepReferencedRows(
  descriptors: readonly HighVolumeTableDescriptor[]
): HighVolumeTableDescriptor[] {
  return descriptors.map(withReferences);
}
