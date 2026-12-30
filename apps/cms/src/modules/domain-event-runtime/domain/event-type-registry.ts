/**
 * The versioned catalog of event types this runtime is aware of ("runtime
 * registry and AsyncAPI event types/versions pass bidirectional parity
 * checks"). `appendDomainEvent` (`application/append-domain-event.ts`)
 * REFUSES to persist an event whose `(eventType, eventVersion)` is not
 * listed here — this is the mechanism (not just documentation) that stops
 * "event types/versions silently drifting" from the published AsyncAPI
 * contract: a new/changed event type must be added HERE first (reviewed
 * source code), which `tests/domain-event-registry-parity.test.ts` then
 * cross-checks against `asyncapi/awcms-domain-events.asyncapi.yaml` in both
 * directions (registry entry without a channel = fail; a channel this
 * runtime's own consumer registry subscribes to without a matching entry
 * here = fail).
 *
 * Scope note: this module ships exactly one registered event type — a
 * self-contained reference/example (`sample.recorded`) used to exercise and
 * prove the outbox/dispatcher/ordering/retry/DLQ/replay mechanism
 * end-to-end. Future producer modules add their OWN entries here (and their
 * own `module.ts` `events.publishes` entries, and their own AsyncAPI
 * channels) when they start calling `appendDomainEvent`.
 */
export type RegisteredDomainEventType = {
  eventType: string;
  eventVersion: string;
  description: string;
};

export const SAMPLE_RECORDED_EVENT_TYPE =
  "awcms.domain-event-runtime.sample.recorded";
export const SAMPLE_RECORDED_EVENT_VERSION = "1.0";

/**
 * `workflow_approval`'s real producer registration (ported from
 * awcms-mini). A small, real event set (instance lifecycle + task
 * escalation + delegation lifecycle), not an exhaustive taxonomy:
 * `workflow-approval/application/workflow-instance.ts`,
 * `workflow-instance-decision.ts`, `workflow-recovery.ts`,
 * `workflow-escalation.ts`, and `workflow-delegation-directory.ts` call
 * `appendDomainEvent` with these inside the SAME transaction as the state
 * change they describe. All share one contract version string
 * (`WORKFLOW_EVENT_VERSION`) since they were introduced together; bump
 * per-event if any one payload shape changes independently later.
 */
export const WORKFLOW_EVENT_VERSION = "1.0";
export const WORKFLOW_INSTANCE_STARTED_EVENT_TYPE =
  "awcms.workflow.instance.started";
export const WORKFLOW_INSTANCE_ADVANCED_EVENT_TYPE =
  "awcms.workflow.instance.advanced";
export const WORKFLOW_INSTANCE_APPROVED_EVENT_TYPE =
  "awcms.workflow.instance.approved";
export const WORKFLOW_INSTANCE_REJECTED_EVENT_TYPE =
  "awcms.workflow.instance.rejected";
export const WORKFLOW_INSTANCE_CANCELLED_EVENT_TYPE =
  "awcms.workflow.instance.cancelled";
export const WORKFLOW_TASK_ESCALATED_EVENT_TYPE =
  "awcms.workflow.task.escalated";
export const WORKFLOW_DELEGATION_CREATED_EVENT_TYPE =
  "awcms.workflow.delegation.created";
export const WORKFLOW_DELEGATION_REVOKED_EVENT_TYPE =
  "awcms.workflow.delegation.revoked";

/**
 * `comments` (ADR-0041). Declared here — not imported from
 * `comments/domain/comment-events.ts` — deliberately: this foundation module
 * must not depend on a domain module. The literals are kept identical on both
 * sides by the AsyncAPI parity gate, which reads the registry and the spec.
 */
export const COMMENTS_EVENT_VERSION = "1.0";
export const COMMENT_SUBMITTED_EVENT_TYPE = "awcms.comments.comment.submitted";
export const COMMENT_APPROVED_EVENT_TYPE = "awcms.comments.comment.approved";
export const COMMENT_REPLY_CREATED_EVENT_TYPE = "awcms.comments.reply.created";

/**
 * `commerce` (Issue #4). Declared here — not imported from
 * `commerce/domain/commerce-events.ts` — deliberately: this foundation module
 * must not depend on a domain module. The literals are kept identical on both
 * sides by the AsyncAPI parity gate, which reads the registry and the spec.
 */
export const COMMERCE_EVENT_VERSION = "1.0";
export const COMMERCE_PRODUCT_CREATED_EVENT_TYPE =
  "awcms.commerce.product.created";
export const COMMERCE_PRODUCT_UPDATED_EVENT_TYPE =
  "awcms.commerce.product.updated";
export const COMMERCE_PRODUCT_STATUS_CHANGED_EVENT_TYPE =
  "awcms.commerce.product.status_changed";
/**
 * Marketing surface (Issue #26).
 */
export const COMMERCE_FLASH_SALE_STARTED_EVENT_TYPE =
  "awcms.commerce.flash_sale.started";
export const COMMERCE_FLASH_SALE_ENDED_EVENT_TYPE =
  "awcms.commerce.flash_sale.ended";
/**
 * Transactional surface (Issue #29) — orders, voucher redemption, review
 * publication. `voucher.redeemed` was forward-declared (but never
 * registered) by Issue #26; #29 is what actually calls `appendDomainEvent`
 * with it, registered here in the same change.
 */
export const COMMERCE_ORDER_CREATED_EVENT_TYPE = "awcms.commerce.order.created";
export const COMMERCE_ORDER_PAID_EVENT_TYPE = "awcms.commerce.order.paid";
export const COMMERCE_ORDER_STATUS_CHANGED_EVENT_TYPE =
  "awcms.commerce.order.status_changed";
export const COMMERCE_ORDER_CANCELLED_EVENT_TYPE =
  "awcms.commerce.order.cancelled";
export const COMMERCE_ORDER_EXPIRED_EVENT_TYPE = "awcms.commerce.order.expired";
export const COMMERCE_VOUCHER_REDEEMED_EVENT_TYPE =
  "awcms.commerce.voucher.redeemed";
export const COMMERCE_REVIEW_PUBLISHED_EVENT_TYPE =
  "awcms.commerce.review.published";
/** Issue #285 (ADR-0025) — payment-allocation ledger events. */
export const COMMERCE_PAYMENT_RECORDED_EVENT_TYPE =
  "awcms.commerce.payment.recorded";
/** Issue #379 (ADR-0041 D7) — a deposit order's settlement reached its total. */
export const COMMERCE_ORDER_SETTLED_EVENT_TYPE = "awcms.commerce.order.settled";
/** Issue #380 (ADR-0045 G7) - the booking adapter could not reconcile an order with its reservation; an operator must look. */
export const COMMERCE_BOOKING_ATTENTION_RAISED_EVENT_TYPE =
  "awcms.commerce.booking_reservation_link.attention_raised";
/** Issue #381 (ADR-0045 D8) - a booking cancellation's refund decision was recorded (amounts and the policy source; an override is flagged, never explained). */
export const COMMERCE_BOOKING_REFUND_DECIDED_EVENT_TYPE =
  "awcms.commerce.booking_refund.decided";
/** Issue #382 (ADR-0045 D7) - a staff reschedule moved the order's reservation reference and carried the price difference. */
export const COMMERCE_BOOKING_RESERVATION_RESCHEDULED_EVENT_TYPE =
  "awcms.commerce.booking_reservation.rescheduled";
export const COMMERCE_PAYMENT_REVERSED_EVENT_TYPE =
  "awcms.commerce.payment.reversed";
/** Issue #284 (ADR-0028) — POS register-session events. */
export const COMMERCE_REGISTER_SESSION_OPENED_EVENT_TYPE =
  "awcms.commerce.register_session.opened";
export const COMMERCE_REGISTER_SESSION_MOVEMENT_RECORDED_EVENT_TYPE =
  "awcms.commerce.register_session.movement_recorded";
export const COMMERCE_REGISTER_SESSION_CLOSED_EVENT_TYPE =
  "awcms.commerce.register_session.closed";
export const COMMERCE_REGISTER_SESSION_CORRECTED_EVENT_TYPE =
  "awcms.commerce.register_session.corrected";
/** Issue #294 (ADR-0031) — expense events. */
export const COMMERCE_EXPENSE_POSTED_EVENT_TYPE =
  "awcms.commerce.expense.posted";
export const COMMERCE_EXPENSE_REVERSED_EVENT_TYPE =
  "awcms.commerce.expense.reversed";
/** Issue #286 (ADR-0029) — commerce document-lifecycle events. */
export const COMMERCE_QUOTATION_ACCEPTED_EVENT_TYPE =
  "awcms.commerce.quotation.accepted";
export const COMMERCE_QUOTATION_CONVERTED_EVENT_TYPE =
  "awcms.commerce.quotation.converted";
export const COMMERCE_WORK_ORDER_STATUS_CHANGED_EVENT_TYPE =
  "awcms.commerce.work_order.status_changed";
export const COMMERCE_DOCUMENT_ISSUED_EVENT_TYPE =
  "awcms.commerce.document.issued";
/** Issue #295 (ADR-0034) — a delivery of a commercial document was requested. */
export const COMMERCE_DOCUMENT_DELIVERY_REQUESTED_EVENT_TYPE =
  "awcms.commerce.document.delivery_requested";

/**
 * Loyalty points ledger (Issue #289, ADR-0026) — ONE event type for every
 * ledger row, `kind` in the payload.
 */
export const COMMERCE_LOYALTY_ENTRY_RECORDED_EVENT_TYPE =
  "awcms.commerce.loyalty.entry_recorded";
/** Issue #287 (ADR-0033) — returns and refunds, both on the return aggregate. */
export const COMMERCE_RETURN_RECORDED_EVENT_TYPE =
  "awcms.commerce.return.recorded";
export const COMMERCE_REFUND_SETTLED_EVENT_TYPE =
  "awcms.commerce.refund.settled";
/** Issue #463 (ADR-0056 D8) - customer facts a CRM adapter and downstream views build on. */
export const COMMERCE_CUSTOMER_REGISTERED_EVENT_TYPE =
  "awcms.commerce.customer.registered";
export const COMMERCE_CUSTOMER_CONVERTED_EVENT_TYPE =
  "awcms.commerce.customer.converted";
/** Issue #432 (ADR-0048 Q4) - the store replied in a customer's inbox (conversation aggregate). */
export const COMMERCE_CONVERSATION_STORE_REPLIED_EVENT_TYPE =
  "awcms.commerce.conversation.store_replied";

/** Issue #288 (ADR-0030) — closed-loop stored-value ledger. */
export const COMMERCE_STORED_VALUE_ENTRY_RECORDED_EVENT_TYPE =
  "awcms.commerce.stored_value.entry_recorded";

/**
 * `inventory` (ADR-0126). Declared here — not imported from
 * `inventory/domain/inventory-events.ts` — for the same reason as `comments`
 * above: this foundation module must not depend on a domain module. The
 * literals are kept identical by the AsyncAPI parity gate.
 */
export const INVENTORY_EVENT_VERSION = "1.0";
export const INVENTORY_MOVEMENT_POSTED_EVENT_TYPE =
  "awcms.inventory.movement.posted";
export const INVENTORY_STOCK_LOW_EVENT_TYPE = "awcms.inventory.stock.low";

/**
 * `tax` (ADR-0127). Declared here — not imported from `tax/domain/tax-events.ts` —
 * for the same reason as `comments` above: this foundation module must not depend
 * on a domain module. The AsyncAPI parity gate keeps the literals identical.
 */
export const TAX_EVENT_VERSION = "1.0";
export const TAX_RULE_VERSION_PUBLISHED_EVENT_TYPE =
  "awcms.tax.rule_version.published";
export const TAX_SNAPSHOT_FINALISED_EVENT_TYPE = "awcms.tax.snapshot.finalised";
export const TAX_SNAPSHOT_REVERSED_EVENT_TYPE = "awcms.tax.snapshot.reversed";

/**
 * `procurement` (ADR-0128). Declared here — not imported from
 * `procurement/domain/procurement-events.ts` — for the same reason as
 * `inventory` above. The literals are kept identical by the AsyncAPI parity gate.
 */
export const PROCUREMENT_EVENT_VERSION = "1.0";
export const PROCUREMENT_DOCUMENT_FINALISED_EVENT_TYPE =
  "awcms.procurement.document.finalised";
export const PROCUREMENT_DOCUMENT_REVERSED_EVENT_TYPE =
  "awcms.procurement.document.reversed";

/**
 * `whatsapp_delivery` (ADR-0133). Declared here — not imported from
 * `whatsapp-delivery/domain/whatsapp-events.ts` — for the same reason as
 * `inventory` above. The literals are kept identical by the AsyncAPI parity gate.
 */
export const WHATSAPP_EVENT_VERSION = "1.0";
export const WHATSAPP_MESSAGE_QUEUED_EVENT_TYPE =
  "awcms.whatsapp.message.queued";
export const WHATSAPP_MESSAGE_SENT_EVENT_TYPE = "awcms.whatsapp.message.sent";
export const WHATSAPP_MESSAGE_FAILED_EVENT_TYPE =
  "awcms.whatsapp.message.failed";
export const WHATSAPP_MESSAGE_EXPIRED_EVENT_TYPE =
  "awcms.whatsapp.message.expired";
export const WHATSAPP_CONSENT_GRANTED_EVENT_TYPE =
  "awcms.whatsapp.consent.granted";
export const WHATSAPP_CONSENT_WITHDRAWN_EVENT_TYPE =
  "awcms.whatsapp.consent.withdrawn";
export const WHATSAPP_DISPATCH_FAILED_EVENT_TYPE =
  "awcms.whatsapp.dispatch.failed";
export const WHATSAPP_MESSAGE_PROVIDER_STATUS_CHANGED_EVENT_TYPE =
  "awcms.whatsapp.message.provider_status_changed";

/**
 * `hr_commission` (ADR-0132, Issue #1109). Declared here -- not imported from
 * `hr-commission/domain/hr-commission-events.ts` -- for the same reason as
 * `inventory` above. The literals are kept identical by the AsyncAPI parity gate.
 */
export const HR_COMMISSION_EVENT_VERSION = "1.0";
export const HR_COMMISSION_ACCRUAL_VOIDED_EVENT_TYPE =
  "awcms.hr.commission.voided";

/**
 * `booking` (ADR-0131, Issue #941). Declared here -- not imported from
 * `booking/domain/booking-reservation-events.ts` -- for the same reason as
 * `inventory` above. The literals are kept identical by the AsyncAPI parity
 * gate. The nine reservation events share one payload shape.
 */
export const BOOKING_EVENT_VERSION = "1.0";
export const BOOKING_RESERVATION_CREATED_EVENT_TYPE =
  "awcms.booking.reservation.created";
export const BOOKING_RESERVATION_HELD_EVENT_TYPE =
  "awcms.booking.reservation.held";
export const BOOKING_RESERVATION_CONFIRMED_EVENT_TYPE =
  "awcms.booking.reservation.confirmed";
export const BOOKING_RESERVATION_RESCHEDULED_EVENT_TYPE =
  "awcms.booking.reservation.rescheduled";
export const BOOKING_RESERVATION_CANCELLED_EVENT_TYPE =
  "awcms.booking.reservation.cancelled";
export const BOOKING_RESERVATION_CHECKED_IN_EVENT_TYPE =
  "awcms.booking.reservation.checked_in";
export const BOOKING_RESERVATION_COMPLETED_EVENT_TYPE =
  "awcms.booking.reservation.completed";
export const BOOKING_RESERVATION_NO_SHOW_EVENT_TYPE =
  "awcms.booking.reservation.no_show";
export const BOOKING_RESERVATION_EXPIRED_EVENT_TYPE =
  "awcms.booking.reservation.expired";

/**
 * `website_engagement` (ADR-0155, Issue #1153). Declared here -- not imported
 * from `website-engagement/domain/website-engagement-constants.ts` -- for the
 * same reason as `inventory` above. The literals are kept identical by the
 * AsyncAPI parity gate and by `tests/website-engagement-contract.test.ts`.
 */
export const WEBSITE_ENGAGEMENT_EVENT_VERSION = "1.0";
export const WEBSITE_ENGAGEMENT_SUBMISSION_RECEIVED_EVENT_TYPE =
  "awcms.website_engagement.submission.received";
export const WEBSITE_ENGAGEMENT_SUBMISSION_WITHDRAWN_EVENT_TYPE =
  "awcms.website_engagement.submission.withdrawn";

/**
 * `social_publishing` (ADR-0157, Issue #1145). Declared here -- not imported
 * from `social-publishing/domain/social-publishing-constants.ts` -- for the same
 * reason as `website_engagement` above. The literals are kept identical by the
 * AsyncAPI parity gate and by `tests/social-publishing-contract.test.ts`.
 */
export const SOCIAL_PUBLISHING_EVENT_VERSION = "1.0";
export const SOCIAL_PUBLICATION_QUEUED_EVENT_TYPE =
  "awcms.social_publishing.publication.queued";
export const SOCIAL_PUBLICATION_CANCELLED_EVENT_TYPE =
  "awcms.social_publishing.publication.cancelled";
export const SOCIAL_JOB_PUBLISHED_EVENT_TYPE =
  "awcms.social_publishing.job.published";
export const SOCIAL_JOB_FAILED_EVENT_TYPE =
  "awcms.social_publishing.job.failed";

/**
 * `crm_leads` (ADR-0153, Issue #1166). Declared here -- not imported from
 * `crm-leads/domain/crm-leads-constants.ts` -- for the same reason as
 * `website_engagement` above. The literals are kept identical by the AsyncAPI
 * parity gate and by `tests/crm-leads-contract.test.ts`.
 */
export const CRM_LEADS_EVENT_VERSION = "1.0";
const CRM_LEADS_EVENT_DESCRIPTIONS: readonly [string, string][] = [
  [
    "awcms.crm_leads.lead.created",
    "A lead was created through an intake path, in the transaction that stored it. Carries the opaque lead, pipeline, revision and first-touch ids, the initial stage key and category, the source kind with its opaque channel-account and campaign references (and, for a lead from a website form, the opaque submission id), the KINDS of contact point held (never their values), and the source's effective and recorded times; never a name, an address, a phone number or a note. A replayed intake publishes nothing."
  ],
  [
    "awcms.crm_leads.lead.stage_changed",
    "A lead's stage changed (a move, a stage migration on a new revision, a conversion, a conversion reversal, a merge or its rollback), in the transaction that appended the transition row. Carries the lead, pipeline, revision and transition ids, the transition kind, the from/to stage keys and closed categories and the effective and recorded times; never a reason or a note."
  ],
  [
    "awcms.crm_leads.lead.assigned",
    "A lead's owner changed. Carries the lead id and the previous and new owner tenant-user ids only."
  ],
  [
    "awcms.crm_leads.lead.merged",
    "Two leads of one pipeline were merged after human review. Carries the merge, survivor and absorbed lead ids and the undo deadline; never the reviewer's note."
  ],
  [
    "awcms.crm_leads.lead.merge_reverted",
    "A lead merge was rolled back within its undo window. Carries the merge, survivor and absorbed lead ids only."
  ],
  [
    "awcms.crm_leads.lead.converted",
    "A conversion was recorded for a lead: confirmed by the customer authority (with its opaque external customer reference) or a flagged manual conversion (authority_unconfirmed). Carries the lead and conversion ids, the mode, the opaque customer and evidence references and the converted stage key; never a note. A replayed confirmation publishes nothing."
  ],
  [
    "awcms.crm_leads.lead.conversion_reversed",
    "The customer authority reversed a conversion (a refund, a cancellation). Carries the lead and conversion ids, the opaque reversal evidence reference and the stage key the lead returned to."
  ],
  [
    "awcms.crm_leads.lead.lost",
    "A lead entered a lost or disqualified stage. Carries the lead, pipeline and transition ids, the stage key and its category; a stop signal for follow-up cadences."
  ],
  [
    "awcms.crm_leads.lead.consent_changed",
    "The consent authority changed or cleared the OPAQUE consent reference of a lead (Issue #1676, ADR-0153 N3). Carries the lead id, the reference (null when cleared), the authority's code and its change id, and the two times; never a consent status, purpose or channel, and never a name, a contact value or a note. A replay, a stale change and a re-statement of the same reference publish nothing."
  ]
];

/**
 * `telegram_engagement` (ADR-0152, Issue #1156). Declared here -- not imported
 * from `telegram-engagement/domain/telegram-engagement-constants.ts` -- for the
 * same reason as `website_engagement` above. The literals are kept identical by
 * the AsyncAPI parity gate and by `tests/telegram-engagement-contract.test.ts`.
 */
export const TELEGRAM_ENGAGEMENT_EVENT_VERSION = "1.0";
export const TELEGRAM_ENGAGEMENT_INTERACTION_RECEIVED_EVENT_TYPE =
  "awcms.telegram_engagement.interaction.received";
export const TELEGRAM_ENGAGEMENT_CONSENT_CHANGED_EVENT_TYPE =
  "awcms.telegram_engagement.consent.changed";

/**
 * `omnichannel_inbox` (ADR-0187, Issue #1485 O2). Declared here -- not imported
 * from `omnichannel-inbox/domain/inbox-constants.ts` -- for the same reason as
 * `website_engagement` above. The literals are kept identical by the AsyncAPI
 * parity gate and by `tests/crm-follow-up-contact-stop-contract.test.ts`.
 */
export const OMNICHANNEL_INBOX_EVENT_VERSION = "1.0";
export const OMNICHANNEL_INBOX_CONTACT_REPLIED_EVENT_TYPE =
  "awcms.omnichannel_inbox.conversation.contact_replied";

export const DOMAIN_EVENT_TYPE_REGISTRY: readonly RegisteredDomainEventType[] =
  [
    ...CRM_LEADS_EVENT_DESCRIPTIONS.map(([eventType, description]) => ({
      eventType,
      eventVersion: CRM_LEADS_EVENT_VERSION,
      description
    })),
    {
      eventType: OMNICHANNEL_INBOX_CONTACT_REPLIED_EVENT_TYPE,
      eventVersion: OMNICHANNEL_INBOX_EVENT_VERSION,
      description:
        "A verified inbound from a contact was applied to a conversation of the omnichannel inbox projection, for the first time (never on a rebuild or a replay; never for a staff response, an outbound echo or a notice). Carries the source kind, the channel account id, the opaque contact reference, the id of the inbound envelope event it was derived from and the inbound instant; never a message body, a name, a Telegram id or a contact value. A follow-up consumer resolves the contact to its actively linked leads and stops their staff cadence."
    },
    {
      eventType: TELEGRAM_ENGAGEMENT_INTERACTION_RECEIVED_EVENT_TYPE,
      eventVersion: TELEGRAM_ENGAGEMENT_EVENT_VERSION,
      description:
        "A verified customer Telegram update was ingested (ADR-0150 envelope), in the transaction that receipted it: a message or a command from a contact who started the bot. Carries the channel account id, the opaque account-scoped contact reference as sender and conversation, the per-bot update id, a closed event kind, the content KINDS, the provenance (secret_header) and the privacy class; never a Telegram user id, chat id, username, display name, message text, token or header."
    },
    {
      eventType: TELEGRAM_ENGAGEMENT_CONSENT_CHANGED_EVENT_TYPE,
      eventVersion: TELEGRAM_ENGAGEMENT_EVENT_VERSION,
      description:
        "A customer Telegram contact's consent changed for one purpose (support from /start; marketing or transactional through the explicit button; a withdrawal through /stop, the button, a block, a provider 403 or the controller), in the transaction that recorded the evidence. Carries the channel account id, the opaque contact reference, the purpose, the action, the method and the notice version; never the evidence payload or any identity."
    },
    {
      eventType: SOCIAL_PUBLICATION_QUEUED_EVENT_TYPE,
      eventVersion: SOCIAL_PUBLISHING_EVENT_VERSION,
      description:
        "Social publish jobs were queued for a publication, in the transaction that queued them (one event per enqueue call that created at least one job, however many accounts it targets). Carries the publication id, its source kind and article id, the trigger, the approval state, the number of jobs and the target account ids; never a caption, a title, a link or a credential."
    },
    {
      eventType: SOCIAL_PUBLICATION_CANCELLED_EVENT_TYPE,
      eventVersion: SOCIAL_PUBLISHING_EVENT_VERSION,
      description:
        "A social publication was cancelled by an operator. Carries the publication id, how many unsent jobs were cancelled and how many had already been published (those are untouched); never content."
    },
    {
      eventType: SOCIAL_JOB_PUBLISHED_EVENT_TYPE,
      eventVersion: SOCIAL_PUBLISHING_EVENT_VERSION,
      description:
        "One per-account social publish job was accepted by its provider, in the transaction that finalised it. Carries the job, publication and account ids, the provider key and the attempt number; the provider's post id and URL are read through the API, not carried."
    },
    {
      eventType: SOCIAL_JOB_FAILED_EVENT_TYPE,
      eventVersion: SOCIAL_PUBLISHING_EVENT_VERSION,
      description:
        "One per-account social publish job failed terminally (retry budget spent, a rejection, a revoked or disabled account, an account that stayed unavailable). Carries the job, publication and account ids, the provider key, a fixed failure code and the attempt number; never a provider message. A failed job does not affect a published sibling."
    },
    {
      eventType: WEBSITE_ENGAGEMENT_SUBMISSION_RECEIVED_EVENT_TYPE,
      eventVersion: WEBSITE_ENGAGEMENT_EVENT_VERSION,
      description:
        "A website form or interaction was accepted by the public intake, in the transaction that stored it. Carries the opaque submission id, the source, the kind, the authenticated provenance (source authenticated, Origin host verified, which challenge protected it), the explicit consent provenance and the source attribution; never a name, address, phone number or message. A downstream CRM adapter reads the details through the audited reveal endpoint."
    },
    {
      eventType: WEBSITE_ENGAGEMENT_SUBMISSION_WITHDRAWN_EVENT_TYPE,
      eventVersion: WEBSITE_ENGAGEMENT_EVENT_VERSION,
      description:
        "A controller withdrew a website submission (data subject request, consent withdrawn or controller decision). Downstream consumers must honour it. Carries the opaque submission id, the source, a coded reason and the instant only."
    },
    {
      eventType: HR_COMMISSION_ACCRUAL_VOIDED_EVENT_TYPE,
      eventVersion: HR_COMMISSION_EVENT_VERSION,
      description:
        "A commission accrual was voided (a pending or approved accrual, by the HTTP void route or by the CommissionAccrualPort when the sale it came from was voided, refunded or cancelled), in the transaction that voided it. Carries opaque ids, the source TYPE, the rule key and version, the status it left and a coded reason only: never an amount, a source reference, a payment reference or a name."
    },
    {
      eventType: SAMPLE_RECORDED_EVENT_TYPE,
      eventVersion: SAMPLE_RECORDED_EVENT_VERSION,
      description:
        "Reference/example event type used to exercise the domain-event-runtime outbox, dispatcher, ordering, retry/backoff, dead-letter, and replay mechanism end-to-end. Real producer modules publish their OWN event types the same way, via appendDomainEvent — this one is intentionally self-contained rather than tied to another module's business logic in this foundation module."
    },
    {
      eventType: WORKFLOW_INSTANCE_STARTED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "A workflow instance was started, pinned to the currently-active workflow definition version."
    },
    {
      eventType: WORKFLOW_INSTANCE_ADVANCED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "A workflow instance's active task was decided and the instance advanced to its next node(s), without yet reaching a terminal outcome."
    },
    {
      eventType: WORKFLOW_INSTANCE_APPROVED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "A workflow instance reached an `end` node with outcome `approved`."
    },
    {
      eventType: WORKFLOW_INSTANCE_REJECTED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "A workflow instance reached an `end` node with outcome `rejected`, or was force-rejected."
    },
    {
      eventType: WORKFLOW_INSTANCE_CANCELLED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "An administrator cancelled a running workflow instance (`application/workflow-recovery.ts`)."
    },
    {
      eventType: WORKFLOW_TASK_ESCALATED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description:
        "A pending workflow task passed its due date and was escalated by the scheduled escalation/timeout job."
    },
    {
      eventType: WORKFLOW_DELEGATION_CREATED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description: "A workflow delegation/substitute assignment was created."
    },
    {
      eventType: WORKFLOW_DELEGATION_REVOKED_EVENT_TYPE,
      eventVersion: WORKFLOW_EVENT_VERSION,
      description: "A workflow delegation/substitute assignment was revoked."
    },
    {
      eventType: COMMENT_SUBMITTED_EVENT_TYPE,
      eventVersion: COMMENTS_EVENT_VERSION,
      description:
        "A comment was submitted against a published, public commentable resource. Carries opaque references only (comment/thread id, resource type + server-derived public URL, resulting status) — never an author address, body text, or any identity hash."
    },
    {
      eventType: COMMENT_APPROVED_EVENT_TYPE,
      eventVersion: COMMENTS_EVENT_VERSION,
      description:
        "A comment became publicly visible, either by auto-approval under the thread policy or by a moderator's approve action. The reply-notification consumer keys off this event, not the submitted one, so a pending comment never triggers a notification."
    },
    {
      eventType: COMMENT_REPLY_CREATED_EVENT_TYPE,
      eventVersion: COMMENTS_EVENT_VERSION,
      description:
        "A submitted comment was a reply to an existing comment. Published alongside comment.submitted so a consumer can distinguish thread replies without re-reading the row; the recipient address is resolved from encrypted storage by the dispatcher at send time, never carried here."
    },
    {
      eventType: COMMERCE_PRODUCT_CREATED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A product was created (status draft). Producer: commerce/application/product-directory.ts's createProduct, via appendDomainEvent in the same transaction as the row's creation."
    },
    {
      eventType: COMMERCE_PRODUCT_UPDATED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A product's fields other than status were changed. Producer: commerce/application/product-directory.ts's updateProduct. Published alongside product.status_changed when a single PATCH changes both."
    },
    {
      eventType: COMMERCE_PRODUCT_STATUS_CHANGED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A product's lifecycle status transitioned (commerce/domain/product-status.ts's LEGAL_TRANSITIONS). Producer: commerce/application/product-directory.ts's updateProduct. Carries previousStatus and status; a consumer that only cares whether a product is still sellable can key off this without diffing the row."
    },
    {
      eventType: COMMERCE_FLASH_SALE_STARTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A flash sale's derived status crossed into active (now() entered [starts_at, ends_at]). Producer: commerce/application/flash-sale-directory.ts's tickFlashSalesForTenant, run by the scheduled commerce:flash-sales:tick job — never a direct admin PATCH."
    },
    {
      eventType: COMMERCE_FLASH_SALE_ENDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A flash sale's derived status crossed into ended (now() passed ends_at). Producer: commerce/application/flash-sale-directory.ts's tickFlashSalesForTenant, run by the scheduled commerce:flash-sales:tick job."
    },
    {
      eventType: COMMERCE_ORDER_CREATED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An order was created via the anonymous storefront checkout path. Producer: commerce/application/order-directory.ts's createOrderFromCart, in the same transaction as the order/order-items insert, the stock/flash-sale-quota decrement, and (when a voucher was used) its redemption."
    },
    {
      eventType: COMMERCE_ORDER_PAID_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An order's status transitioned to paid — normally an admin accepting a payment confirmation. Producer: commerce/application/order-directory.ts's transitionOrderStatus, published alongside order.status_changed."
    },
    {
      eventType: COMMERCE_ORDER_STATUS_CHANGED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An order's status transitioned (commerce/domain/order-status.ts's LEGAL_ORDER_STATUS_TRANSITIONS). Producer: commerce/application/order-directory.ts's transitionOrderStatus. Carries from/to status; a consumer that only cares an order moved can key off this without diffing the row."
    },
    {
      eventType: COMMERCE_ORDER_CANCELLED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An order was cancelled, by the customer (while pending_payment) or an admin. Producer: commerce/application/order-directory.ts's transitionOrderStatus, published alongside order.status_changed; its line items are restocked and any redeemed voucher un-redeemed in the same transaction."
    },
    {
      eventType: COMMERCE_ORDER_EXPIRED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A pending_payment order's payment window elapsed. Producer: commerce/application/order-directory.ts's transitionOrderStatus, run by the scheduled commerce:orders:expire job; its line items are restocked and any redeemed voucher un-redeemed in the same transaction."
    },
    {
      eventType: COMMERCE_VOUCHER_REDEEMED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A voucher's used_count was incremented by a real order. Producer: commerce/application/order-directory.ts's createOrderFromCart, in the same transaction as the order that redeemed it."
    },
    {
      eventType: COMMERCE_REVIEW_PUBLISHED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A pending review was moderated to published by an admin. Producer: commerce/application/review-directory.ts's moderateReview — never fired on review creation, since a pending review is not yet a fact worth publishing to anyone."
    },
    {
      eventType: COMMERCE_PAYMENT_RECORDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A payment-allocation ledger leg became a succeeded payment against an order (an operator-recorded tender, a POS tender, an accepted manual-transfer confirmation, or a confirmed gateway leg). Producer: commerce/application/payment-allocation-directory.ts's recordPaymentAllocation / resolveGatewayAllocation, in the same transaction as the ledger write. Carries the order's resulting settlement (paid/outstanding/paymentStatus); a pending gateway leg and the sql/943 backfill do not fire it."
    },
    {
      eventType: COMMERCE_ORDER_SETTLED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "Settlement of a deposit order (payment_method dp, dp_amount below the total) reached the total (Issue #379, ADR-0041 D7). Producer: commerce/application/payment-allocation-directory.ts's finalizeSettlement, in the same transaction as the ledger write that made the outstanding amount zero. Fires for a deposit order only: order.paid fires for it at the deposit, so this is the fact that says it is fully paid, and the loyalty earner reacts to it. A whole-total order fires none. Carries orderId, orderCode, total, deposit and settledAt - never a customer name/phone or a payment reference."
    },
    {
      eventType: COMMERCE_BOOKING_ATTENTION_RAISED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "The booking adapter could not reconcile an order with its Booking reservation on its own (Issue #380, ADR-0045 G7, threat controls C-08/C-09): a deposit settled after the hold lapsed (deposit_after_expiry), the confirmation was refused (confirm_failed), or the reservation was cancelled or moved outside the adapter while the order holds money (cancelled_externally_paid, rescheduled_externally). Producer: commerce/application/booking-attention.ts's raiseBookingAttention, in the same transaction as the flag on the reservation link; fired once per open flag. Aggregate: the order. Carries orderId, reservationId and the closed reason code - never a customer name/phone, an amount or a payment reference."
    },
    {
      eventType: COMMERCE_BOOKING_REFUND_DECIDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A booking cancellation's or no-show's refund decision was recorded (Issue #381 and #382, ADR-0045 D8/D15, threat controls C-10/C-40/C-41): the policy source, the amount paid, the policy-computed refund, the final refund and whether a manager or finance override made them differ; for a no-show (triggerKind no_show) the refunds are zero and retainedAmount is what the policy version retained. Producers: commerce/application/booking-cancellation.ts's cancelBookingReservation and booking-no-show.ts's recordBookingNoShow, in the same transaction as the decision row, the released reservation link and - for a positive cancellation refund - the pending refund legs. Aggregate: the order. Payload: decisionId, orderId, reservationId, triggerKind, policySource, amountPaid, computedRefund, finalRefund, overridden, and retainedAmount (no-show only) - never a customer name/phone, a payment reference, the override reason or the actor."
    },
    {
      eventType: COMMERCE_BOOKING_RESERVATION_RESCHEDULED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A staff member rescheduled a booking reservation through the adapter (Issue #382, ADR-0045 D7, threat controls C-37 to C-39): the order now points at the replacement reservation and the price difference was carried as a supplementary order (more nights), a policy-limited refund return (fewer nights) or not at all. Producer: commerce/application/booking-reschedule.ts's rescheduleBookingReservation, in the same transaction as the reschedule record and the moved reservation link. Aggregate: the order. Payload: rescheduleId, orderId, fromReservationId, toReservationId, fromNights, toNights, direction, pricedAmount, refundAmount, supplementOrderId, returnId - never a customer name/phone, a payment reference or the actor."
    },
    {
      eventType: COMMERCE_PAYMENT_REVERSED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A compensating reversal was recorded against an earlier payment-allocation (a refund or a corrected entry). Producer: commerce/application/payment-allocation-directory.ts's recordPaymentReversal, in the same transaction as the ledger insert. Carries the order's resulting settlement; never moves the order lifecycle."
    },
    {
      eventType: COMMERCE_EXPENSE_POSTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An expense reached posted (within the approval threshold, or approved by someone other than its creator). Producer: commerce/application/expense-posting.ts's postExpense / decideExpense, in the same transaction as the status change and - for a drawer-paid expense - the register expense movement. Fired once; a pending submission or a rejection does not fire it. Carries ids, tender, amount and the movement id - never the free-text description or payee."
    },
    {
      eventType: COMMERCE_EXPENSE_REVERSED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A posted expense was reversed with a compensating entry. Producer: commerce/application/expense-posting.ts's reverseExpense, in the same transaction as the status change and - for a drawer-paid expense - the compensating register movement. Carries ids, tender, amount and the compensating movement id - never the free-text reason."
    },
    {
      eventType: COMMERCE_REGISTER_SESSION_OPENED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A POS register session was opened with an opening float. Producer: commerce/application/register-session-directory.ts's openRegisterSession, in the same transaction as the session row. Aggregate: the register session."
    },
    {
      eventType: COMMERCE_REGISTER_SESSION_MOVEMENT_RECORDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A cash drawer movement (cash in/out, safe drop, expense, transfer, correction) was recorded against an open register session. Producer: commerce/application/register-session-directory.ts's recordRegisterMovement. Carries type, direction and amount - never the free-text reference or note."
    },
    {
      eventType: COMMERCE_REGISTER_SESSION_CLOSED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A POS register session was closed (cash-up): counted amounts per tender, variance and who approved. Producer: commerce/application/register-cash-up.ts's closeRegisterSession / decideRegisterClose, in the same transaction as the status change. Fired once per session, only when it actually reaches closed - a close awaiting approval or a rejected one does not fire it."
    },
    {
      eventType: COMMERCE_REGISTER_SESSION_CORRECTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A compensating correction was recorded against a closed register session (the original cash-up is preserved). Producer: commerce/application/register-cash-up.ts's recordRegisterCorrection. Carries the per-tender adjustments, never the free-text reason."
    },
    {
      eventType: COMMERCE_DOCUMENT_DELIVERY_REQUESTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A delivery of a commercial document (receipt, invoice, quotation version, work-order notice) was requested: handed to the e-mail or WhatsApp outbox, or refused at the hand-off (suppressed address). Producer: commerce/application/document-delivery-directory.ts's requestDocumentDelivery, in the same transaction as the outbox row. Aggregate: the delivery request. Carries ids, the document number, the channel and the hand-off status - never a recipient or message content; the provider outcome lives in the outbox."
    },
    {
      eventType: COMMERCE_STORED_VALUE_ENTRY_RECORDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A closed-loop stored-value ledger entry (gift card / store credit: issue, load, redeem, refund, adjust, expire, disable, enable) was appended. Producer: commerce/application/stored-value-ledger.ts's appendStoredValueEntry, in the same transaction as the ledger insert (and, for redeem/refund, the payment-allocation row it mirrors). Aggregate: the stored-value account. Carries ids, kinds, the signed amount and the resulting balance - never the code, the customer or the free-text reason."
    },
    {
      eventType: COMMERCE_QUOTATION_ACCEPTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A quotation version was accepted and pinned. Producer: commerce/application/quotation-directory.ts's applyQuotationAction, in the same transaction as the status change. Aggregate: the quotation. Carries the quotation number, the accepted version and its total - never the customer."
    },
    {
      eventType: COMMERCE_QUOTATION_CONVERTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "An accepted quotation was converted into a commerce order through the ordinary POS order path. Producer: commerce/application/quotation-directory.ts's convertQuotation, same transaction as the order. Carries the quotation id/number/accepted version and the resulting order id/code/total (provenance); fired once per quotation."
    },
    {
      eventType: COMMERCE_WORK_ORDER_STATUS_CHANGED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A work order moved to a new operational status. Producer: commerce/application/work-order-directory.ts's updateWorkOrder, in the same transaction as the status change and its history row. Never carries the title, description or note."
    },
    {
      eventType: COMMERCE_DOCUMENT_ISSUED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A numbered receipt or invoice document was issued for a finalized order (an immutable snapshot). Producer: commerce/application/document-directory.ts's issueDocument, in the same transaction as the numbered row. Carries the document type/number, the source order id and the total - never the customer."
    },
    {
      eventType: COMMERCE_LOYALTY_ENTRY_RECORDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A row was appended to the append-only loyalty points ledger (Issue #289) — an earn for a paid order, a redemption, an expiry, a manual adjustment or a reversal. Producer: commerce/application/loyalty-ledger.ts's appendLedgerEntry, in the same transaction as the ledger insert and the account projection update. Aggregate is the loyalty account; the payload carries entryId, customerId, kind, signed integer points, balanceAfter and sourceType — never a name, phone or free-text reason."
    },
    {
      eventType: COMMERCE_RETURN_RECORDED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "Goods were accepted back against an order (Issue #287): a return or exchange with its lines, quantities, stock dispositions and the cents-exact value. Producer: commerce/application/return-directory.ts's createReturn, in the same transaction as the return rows, the stock effect and the order-event row the sales projections read. Aggregate is the return; the payload carries ids, kind, line counts and amounts - never a name, phone or free-text note."
    },
    {
      eventType: COMMERCE_REFUND_SETTLED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "One refund leg of a return reached succeeded (Issue #287): the payment-ledger reversal is booked and the proportional compensations (loyalty points, affiliate commission, store credit) are applied. Producer: commerce/application/refund-settlement.ts, in the same transaction. Aggregate is the return; the payload carries ids, tender, destination, amount and how it settled (ledger / provider / offline / store_credit) - never a provider reference, name or phone."
    },
    {
      eventType: COMMERCE_CUSTOMER_REGISTERED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A shopper completed the e-mail OTP registration and a commerce customer account was created (Issue #463, ADR-0056 D8). Producer: commerce/application/customer-account-store.ts's tryCreateAccountForCustomer, in the same transaction as the account row. Aggregate is the customer; the payload carries customerId and accountId only - never a name, e-mail or phone."
    },
    {
      eventType: COMMERCE_CUSTOMER_CONVERTED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A staff member confirmed a CRM lead as this commerce customer on verified commerce evidence (a confirmed registration or a paid order) and crm_leads recorded the conversion (Issue #463, ADR-0056 D8). Producer: commerce/application/crm-lead-link-directory.ts's linkLeadToCustomer, in the same transaction as the link row. Aggregate is the customer; the payload carries opaque ids, the evidence kind and the lead's first source kind and touch id - never a name, contact or note."
    },
    {
      eventType: COMMERCE_CONVERSATION_STORE_REPLIED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      description:
        "A staff reply was stored in a customer conversation (Issue #432, ADR-0048 Q4). Producer: commerce/application/conversation-directory.ts's postStoreReply, in the same transaction as the stored message. Aggregate is the conversation; the payload carries conversationId only - never the subject, the body or the customer. Consumed by the customer Web Push enqueuer (purpose support_replies)."
    },
    {
      eventType: INVENTORY_MOVEMENT_POSTED_EVENT_TYPE,
      eventVersion: INVENTORY_EVENT_VERSION,
      description:
        "A stock movement was posted to the append-only inventory ledger and its balance updated, in one transaction. Carries opaque item and source references and decimal-string quantities only — never a note or anything identifying a person. Ordered per balance (location + item)."
    },
    {
      eventType: INVENTORY_STOCK_LOW_EVENT_TYPE,
      eventVersion: INVENTORY_EVENT_VERSION,
      description:
        "A stock balance crossed to or below its low-stock threshold — by a movement or by a threshold change. Published once per downward crossing, not on every movement while the balance stays low."
    },
    {
      eventType: TAX_RULE_VERSION_PUBLISHED_EVENT_TYPE,
      eventVersion: TAX_EVENT_VERSION,
      description:
        "A tax rule version was published and became the rule in force from its effective date; carries the id of the predecessor version whose window it closed, if any. Identifiers, codes and dates only."
    },
    {
      eventType: TAX_SNAPSHOT_FINALISED_EVENT_TYPE,
      eventVersion: TAX_EVENT_VERSION,
      description:
        "A document's tax was finalised into an immutable snapshot. Carries the opaque document reference, the rule version it was computed under and decimal-string totals — no customer data."
    },
    {
      eventType: TAX_SNAPSHOT_REVERSED_EVENT_TYPE,
      eventVersion: TAX_EVENT_VERSION,
      description:
        "A finalised document's tax was reversed (refund/return) from its original snapshot. Totals are negative decimal strings; carries the original snapshot id."
    },
    {
      eventType: PROCUREMENT_DOCUMENT_FINALISED_EVENT_TYPE,
      eventVersion: PROCUREMENT_EVENT_VERSION,
      description:
        "A procurement document (receive, supplier return, requisition or transfer) was finalised and its inventory movements posted through the ledger, in one transaction. Carries opaque ids, the document number and decimal-string cost only — never a supplier name, identifier, note or reason."
    },
    {
      eventType: PROCUREMENT_DOCUMENT_REVERSED_EVENT_TYPE,
      eventVersion: PROCUREMENT_EVENT_VERSION,
      description:
        "A finalised procurement document was reversed: compensating inventory movements were posted and the document marked reversed, in one transaction. Same payload shape as document.finalised."
    },
    {
      eventType: WHATSAPP_MESSAGE_QUEUED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A message was accepted into the WhatsApp outbox, in the same transaction as the caller's fact. Carries the message id, template key, purpose and the masked recipient only — never a phone number, body or variable."
    },
    {
      eventType: WHATSAPP_MESSAGE_SENT_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "The provider accepted the WhatsApp message. Same payload shape as message.queued."
    },
    {
      eventType: WHATSAPP_MESSAGE_FAILED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A WhatsApp message reached a terminal failure; carries a coarse failureCode. Same payload shape as message.queued."
    },
    {
      eventType: WHATSAPP_MESSAGE_EXPIRED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A WhatsApp message passed its expiry before it was sent and was not retried late. Same payload shape as message.queued."
    },
    {
      eventType: WHATSAPP_CONSENT_GRANTED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A recipient's WhatsApp marketing consent was recorded. Carries the consent id, purpose and the masked recipient only."
    },
    {
      eventType: WHATSAPP_CONSENT_WITHDRAWN_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A recipient's WhatsApp marketing consent was withdrawn; their waiting marketing messages were cancelled in the same transaction. Same payload shape as consent.granted."
    },
    {
      eventType: WHATSAPP_DISPATCH_FAILED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A WhatsApp dispatcher pass failed as a whole (job level, not one message). Carries a coarse failureCode and the failure instant."
    },
    {
      eventType: WHATSAPP_MESSAGE_PROVIDER_STATUS_CHANGED_EVENT_TYPE,
      eventVersion: WHATSAPP_EVENT_VERSION,
      description:
        "A signed Meta webhook moved a sent WhatsApp message's provider-reported status forward (delivered, read or failed), reconciled only against the row's own sender and provider message id. Carries the message id, sender account id, provider status and a coarse failure code; never a number or a body."
    },
    {
      eventType: BOOKING_RESERVATION_CREATED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A reservation exists: held, or confirmed when the offering confirms immediately. Carries ids, the interval, resources, offerings, party size and the adapter's opaque external reference; never a customer reference, note, reason or amount."
    },
    {
      eventType: BOOKING_RESERVATION_HELD_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A hold was placed (not emitted when the offering confirms immediately). Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_CONFIRMED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A hold became confirmed, or a reservation was created already confirmed (an immediate offering, or the replacement of a reschedule). Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_RESCHEDULED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A confirmed reservation was superseded by a replacement in one transaction; carries supersededById. The replacement announces itself with created and confirmed, naming rescheduledFromId."
    },
    {
      eventType: BOOKING_RESERVATION_CANCELLED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A held or confirmed reservation was cancelled and its allocations released; carries lateCancellation. Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_CHECKED_IN_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A confirmed reservation was checked in. Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_COMPLETED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A checked-in reservation was completed (checked out). Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_NO_SHOW_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A confirmed reservation was marked no-show by a person after its start plus the grace. Same payload shape as reservation.created."
    },
    {
      eventType: BOOKING_RESERVATION_EXPIRED_EVENT_TYPE,
      eventVersion: BOOKING_EVENT_VERSION,
      description:
        "A hold expired, found by the sweep job or reclaimed by a claim that wanted its units, and its allocations were released. Same payload shape as reservation.created."
    }
  ];

export function isRegisteredDomainEventType(
  eventType: string,
  eventVersion: string
): boolean {
  return DOMAIN_EVENT_TYPE_REGISTRY.some(
    (entry) =>
      entry.eventType === eventType && entry.eventVersion === eventVersion
  );
}
