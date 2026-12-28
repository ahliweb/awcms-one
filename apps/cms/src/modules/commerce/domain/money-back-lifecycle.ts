/**
 * `dataLifecycle` and `subjectData` descriptors for the money back marks (Issue
 * #712, ADR-0071), declared once here and spread into `module.ts`'s two arrays -
 * the same shape as `crm-lead-link-lifecycle.ts`. Pure data.
 *
 * The purge counts from `reviewed_at`, so a mark nobody has reviewed has no age
 * and is never deleted; the guard trigger of `sql/1078` refuses it as well.
 */
import type {
  HighVolumeTableDescriptor,
  SubjectDataDescriptor
} from "../../_shared/module-contract";
import { pastRows } from "./purgeable-rows";

export const MONEY_BACK_DATA_LIFECYCLE: HighVolumeTableDescriptor[] = [
  {
    key: "commerce.money_back_notices",
    tableName: "awcms_commerce_money_back_notices",
    ownerModuleKey: "commerce",
    scope: "tenant",
    cursorColumn: "reviewed_at",
    // The same window as commerce.payment_events, whose notices these marks
    // come from.
    retentionClass: "system_event",
    retentionMinDays: 365,
    retentionMaxDays: 3650,
    defaultRetentionDays: 3650,
    partition: {
      eligible: false,
      rationale:
        "One narrow row per refund, chargeback or canceled payment reported by the provider; bounded by the shop's own payments, a small part of them."
    },
    archive: {
      archivable: false,
      rationale:
        "The generic engine's only implemented artefact is ordinary backup/restore; no standalone archive exists for this table."
    },
    deletion: {
      mode: "hard_delete",
      rationale:
        "A closed mark is the record of who looked at a refund, when and why; it goes when the payment notice it came from goes. An open mark has no `reviewed_at` and is never deleted (Issue #712, ADR-0071)."
    },
    legalHold: { applicable: false, precedence: "not_applicable" },
    requiredIndexes: [
      {
        columns: ["tenant_id", "reviewed_at"],
        purpose:
          "awcms_commerce_money_back_notices_reviewed_idx (sql/1078) - the (tenant, cursor) composite the generic purge engine filters and orders by; it also answers how many orders wait for a review."
      }
    ],
    batchLimit: 5000,
    backupRestoreNotes:
      "Included in ordinary full-database backup/restore. Restore with awcms_commerce_orders (composite foreign key).",
    executionMode: "generic",
    purgeableRows: pastRows(
      "The cursor is the time somebody closed the mark. An open mark has none, so it is never old.",
      "reviewed_at"
    )
  }
];

export const MONEY_BACK_SUBJECT_DATA: SubjectDataDescriptor[] = [
  {
    key: "commerce.money_back_notices",
    tableName: "awcms_commerce_money_back_notices",
    ownerModuleKey: "commerce",
    subjectColumns: [
      { column: "reviewed_by_tenant_user_id", references: "tenant_user" }
    ],
    exportable: false,
    erasure: "retain_under_obligation",
    rationale:
      "Issue #712 (ADR-0071) - what a payment provider reported about returned money of an order, and who closed the mark, when and why. The staff column is a stamp that resolves to nobody once identity_access.identities anonymises. The shopper is reached through the commerce-owned subject-rights flow (ADR-0055), whose registry lists this table. The provider's own free-text reason is not stored."
  }
];
