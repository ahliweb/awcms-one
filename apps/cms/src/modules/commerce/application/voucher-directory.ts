import { normalizeMoney } from "../domain/price-calculation";
import { recordAuditEvent } from "../../logging/application/audit-log";
import {
  keysetCursorCreatedAtSql,
  encodeKeysetCursor,
  type KeysetCursor
} from "../../_shared/keyset-pagination";
import {
  containsPattern,
  type DirectionalCursor
} from "../../_shared/keyset-search";
import { keysetPage } from "../domain/keyset-page";
import {
  evaluateVoucher,
  type VoucherEvaluationReason
} from "../domain/voucher-arithmetic";
import { assertWindowOrder, ChangeRefusedError } from "../domain/record-change";
import {
  canonicalVoucherCode,
  voucherFieldsAfterChange,
  type CreateVoucherInput,
  type UpdateVoucherInput,
  type VoucherStatus,
  type VoucherType
} from "../domain/voucher-validation";
import { lockRecordForChange } from "./record-lock";

const AUDIT_MODULE_KEY = "commerce";
const AUDIT_RESOURCE_TYPE = "voucher";
const POSTGRES_UNIQUE_VIOLATION = "23505";
const VOUCHERS_CODE_CONSTRAINT = "awcms_commerce_vouchers_tenant_code_key";

export const VOUCHER_LIST_LIMIT = 100;

export class DuplicateVoucherCodeError extends Error {
  constructor(code: string) {
    super(`A voucher with code "${code}" already exists for this tenant.`);
    this.name = "DuplicateVoucherCodeError";
  }
}

type VoucherRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: string;
  value: string;
  min_order: string;
  max_discount: string | null;
  quota: number;
  used_count: number;
  is_public: boolean;
  status: string;
  starts_at: Date;
  ends_at: Date;
};

/** The OWNER wire shape — every column, including `status` (see `voucher-validation.ts`'s header for why it is never in the PUBLIC contract's `reason` enum). */
export type VoucherRecord = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: VoucherType;
  value: string;
  minOrder: string;
  maxDiscount: string | null;
  quota: number;
  usedCount: number;
  isPublic: boolean;
  status: VoucherStatus;
  startsAt: string;
  endsAt: string;
};

function toRecord(row: VoucherRow): VoucherRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    type: row.type as VoucherType,
    value: normalizeMoney(row.value),
    minOrder: normalizeMoney(row.min_order),
    maxDiscount: normalizeMoney(row.max_discount),
    quota: row.quota,
    usedCount: row.used_count,
    isPublic: row.is_public,
    status: row.status as VoucherStatus,
    startsAt: row.starts_at.toISOString(),
    endsAt: row.ends_at.toISOString()
  };
}

const VOUCHER_COLUMNS = `
  id, code, name, description, type, value, min_order, max_discount,
  quota, used_count, is_public, status, starts_at, ends_at
`;

export type VoucherListPage = {
  items: VoucherRecord[];
  nextCursor: string | null;
};

export async function listVouchers(
  tx: Bun.SQL,
  tenantId: string,
  cursor: KeysetCursor | null = null
): Promise<VoucherListPage> {
  const cursorCreatedAt = cursor?.createdAt ?? null;
  const cursorId = cursor?.id ?? null;

  const rows = (await tx`
    SELECT ${tx.unsafe(VOUCHER_COLUMNS)},
           ${tx.unsafe(keysetCursorCreatedAtSql())} AS created_at_cursor
    FROM awcms_commerce_vouchers
    WHERE tenant_id = ${tenantId}
      AND deleted_at IS NULL
      AND (
        ${cursorCreatedAt}::timestamptz IS NULL
        OR (created_at, id) < (${cursorCreatedAt}, ${cursorId})
      )
    ORDER BY created_at DESC, id DESC
    LIMIT ${VOUCHER_LIST_LIMIT}
  `) as (VoucherRow & { created_at_cursor: string })[];

  const last = rows[rows.length - 1];
  const nextCursor =
    rows.length === VOUCHER_LIST_LIMIT && last
      ? encodeKeysetCursor(last.created_at_cursor, last.id)
      : null;

  return { items: rows.map(toRecord), nextCursor };
}

/**
 * What a voucher is worth at one moment: the switch, the window and the quota
 * together. The order is the one of the checkout (`evaluateVoucher`).
 */
export const VOUCHER_STATES = [
  "active",
  "scheduled",
  "ended",
  "used_up",
  "inactive"
] as const;
export type VoucherState = (typeof VOUCHER_STATES)[number];

export type VoucherListFilter = {
  /** Part of a code or a name. */
  q: string | null;
  type: VoucherType | null;
  state: VoucherState | null;
  limit: number;
  cursor: DirectionalCursor | null;
  /** The moment that decides the state. */
  now: Date;
};

export type VoucherListItem = VoucherRecord & { state: VoucherState };

/** One page of the voucher screen, newest first. */
export async function listVouchersPage(
  tx: Bun.SQL,
  tenantId: string,
  filter: VoucherListFilter
): Promise<{
  items: VoucherListItem[];
  nextCursor: string | null;
  prevCursor: string | null;
}> {
  const { cursor, limit, now, state, type } = filter;
  const pattern = containsPattern(filter.q);
  const goingBack = cursor?.direction === "before";
  const createdAt = cursor?.cursor.createdAt ?? null;
  const id = cursor?.cursor.id ?? null;
  const order = tx.unsafe(goingBack ? "ASC" : "DESC");

  const fetched = (await tx`
    SELECT voucher.*
    FROM (
      SELECT ${tx.unsafe(VOUCHER_COLUMNS)}, created_at,
             ${tx.unsafe(keysetCursorCreatedAtSql())} AS created_at_cursor,
             CASE
               WHEN status = 'inactive' THEN 'inactive'
               WHEN ${now}::timestamptz < starts_at THEN 'scheduled'
               WHEN ${now}::timestamptz > ends_at THEN 'ended'
               WHEN quota > 0 AND used_count >= quota THEN 'used_up'
               ELSE 'active'
             END AS state
      FROM awcms_commerce_vouchers
      WHERE tenant_id = ${tenantId} AND deleted_at IS NULL
    ) AS voucher
    WHERE (${state}::text IS NULL OR voucher.state = ${state})
      AND (${type}::text IS NULL OR voucher.type = ${type})
      AND (
        ${pattern}::text IS NULL
        OR voucher.code ILIKE ${pattern} ESCAPE '\\'
        OR voucher.name ILIKE ${pattern} ESCAPE '\\'
      )
      AND (
        ${createdAt}::timestamptz IS NULL
        OR (voucher.created_at, voucher.id) ${tx.unsafe(goingBack ? ">" : "<")}
           (${createdAt}::timestamptz, ${id}::uuid)
      )
    ORDER BY voucher.created_at ${order}, voucher.id ${order}
    LIMIT ${limit + 1}
  `) as (VoucherRow & { state: VoucherState; created_at_cursor: string })[];

  const { rows, ...way } = keysetPage(fetched, limit, cursor);

  return {
    items: rows.map((row) => ({ ...toRecord(row), state: row.state })),
    ...way
  };
}

export async function fetchVoucherById(
  tx: Bun.SQL,
  tenantId: string,
  voucherId: string
): Promise<VoucherRecord | null> {
  const rows = (await tx`
    SELECT ${tx.unsafe(VOUCHER_COLUMNS)}
    FROM awcms_commerce_vouchers
    WHERE tenant_id = ${tenantId} AND id = ${voucherId} AND deleted_at IS NULL
  `) as VoucherRow[];

  return rows[0] ? toRecord(rows[0]) : null;
}

export async function createVoucher(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actorTenantUserId: string,
  input: CreateVoucherInput,
  correlationId?: string
): Promise<VoucherRecord> {
  let rows: VoucherRow[];

  try {
    rows = (await tx.savepoint(
      async (sp) =>
        await sp`
      INSERT INTO awcms_commerce_vouchers (
        tenant_id, code, name, description, type, value, min_order, max_discount,
        quota, is_public, starts_at, ends_at
      )
      VALUES (
        ${tenantId}, ${input.code}, ${input.name}, ${input.description}, ${input.type},
        ${input.value}, ${input.minOrder}, ${input.maxDiscount},
        ${input.quota}, ${input.isPublic}, ${input.startsAt}, ${input.endsAt}
      )
      RETURNING ${sp.unsafe(VOUCHER_COLUMNS)}
    `
    )) as VoucherRow[];
  } catch (error) {
    if (
      error instanceof Bun.SQL.PostgresError &&
      String(error.errno) === POSTGRES_UNIQUE_VIOLATION &&
      error.constraint === VOUCHERS_CODE_CONSTRAINT
    ) {
      throw new DuplicateVoucherCodeError(input.code);
    }
    throw error;
  }

  const record = toRecord(rows[0]!);

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "create",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: record.id,
    message: `Voucher created: ${record.code}.`,
    attributes: { code: record.code, type: record.type },
    correlationId
  });

  return record;
}

export async function updateVoucher(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actorTenantUserId: string,
  voucherId: string,
  input: UpdateVoucherInput,
  correlationId?: string
): Promise<VoucherRecord | null> {
  await lockRecordForChange(tx, "awcms_commerce_vouchers", tenantId, voucherId);
  const existing = await fetchVoucherById(tx, tenantId, voucherId);
  if (!existing) return null;

  const startsAt = input.startsAt ?? new Date(existing.startsAt);
  const endsAt = input.endsAt ?? new Date(existing.endsAt);
  assertWindowOrder(startsAt, endsAt);
  const figures = voucherFieldsAfterChange(existing, input);
  if (!figures.valid) throw new ChangeRefusedError(figures.errors);
  const { type, value, maxDiscount } = figures.value;

  let rows: VoucherRow[];

  try {
    rows = (await tx.savepoint(
      async (sp) =>
        await sp`
      UPDATE awcms_commerce_vouchers
      SET
        code = ${input.code ?? existing.code},
        name = ${input.name ?? existing.name},
        description = ${input.description === undefined ? existing.description : input.description},
        type = ${type},
        value = ${value},
        min_order = ${input.minOrder ?? existing.minOrder},
        max_discount = ${maxDiscount},
        quota = ${input.quota ?? existing.quota},
        is_public = ${input.isPublic ?? existing.isPublic},
        status = ${input.status ?? existing.status},
        starts_at = ${startsAt},
        ends_at = ${endsAt},
        updated_at = now()
      WHERE tenant_id = ${tenantId} AND id = ${voucherId} AND deleted_at IS NULL
      RETURNING ${sp.unsafe(VOUCHER_COLUMNS)}
    `
    )) as VoucherRow[];
  } catch (error) {
    if (
      error instanceof Bun.SQL.PostgresError &&
      String(error.errno) === POSTGRES_UNIQUE_VIOLATION &&
      error.constraint === VOUCHERS_CODE_CONSTRAINT
    ) {
      throw new DuplicateVoucherCodeError(input.code ?? existing.code);
    }
    throw error;
  }

  if (rows.length === 0) return null;

  const record = toRecord(rows[0]!);

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "update",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: record.id,
    message: "Voucher updated.",
    attributes: { fields: Object.keys(input) },
    correlationId
  });

  return record;
}

export async function deleteVoucher(
  tx: Bun.SQL,
  tenantId: string,
  actorTenantUserId: string,
  voucherId: string,
  correlationId?: string
): Promise<boolean> {
  const rows = await tx`
    UPDATE awcms_commerce_vouchers
    SET deleted_at = now(), updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${voucherId} AND deleted_at IS NULL
    RETURNING id
  `;

  if (rows.length === 0) return false;

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "delete",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: voucherId,
    severity: "warning",
    message: "Voucher soft-deleted.",
    correlationId
  });

  return true;
}

/** `GET /api/v1/commerce/vouchers/public` — public, `is_public = true`, `status = 'active'`, live rows only. Window/quota filtering happens at `/validate` time, not here — a voucher may legitimately be listed before its window opens (issue #26's own contract: "Only vouchers with isPublic = true, active window, quota remaining"). */
export async function listPublicVouchers(
  tx: Bun.SQL,
  tenantId: string,
  now: Date
): Promise<VoucherRecord[]> {
  const rows = (await tx`
    SELECT ${tx.unsafe(VOUCHER_COLUMNS)}
    FROM awcms_commerce_vouchers
    WHERE tenant_id = ${tenantId}
      AND deleted_at IS NULL
      AND is_public = true
      AND status = 'active'
      AND starts_at <= ${now}
      AND ends_at >= ${now}
      AND (quota = 0 OR used_count < quota)
    ORDER BY created_at DESC
    LIMIT ${VOUCHER_LIST_LIMIT}
  `) as VoucherRow[];

  return rows.map(toRecord);
}

export type VoucherValidationOutcome =
  | {
      valid: true;
      voucher: VoucherRecord;
      discount: string;
      freeShipping: boolean;
    }
  | { valid: false; reason: VoucherEvaluationReason | "not_found" };

/**
 * `POST /api/v1/commerce/vouchers/validate` — pure lookup + arithmetic, never
 * a write (redemption is #29's job, once a real order exists —
 * `commerce-events.ts`'s header). A voucher that is soft-deleted, `inactive`,
 * or genuinely absent all resolve to `not_found` — see
 * `voucher-validation.ts`'s header for why `status` is deliberately excluded
 * from the caller-visible `reason` enum.
 */
export async function validateVoucherCode(
  tx: Bun.SQL,
  tenantId: string,
  code: string,
  subtotal: string,
  shippingCost: string,
  now: Date
): Promise<VoucherValidationOutcome> {
  const rows = (await tx`
    SELECT ${tx.unsafe(VOUCHER_COLUMNS)}
    FROM awcms_commerce_vouchers
    WHERE tenant_id = ${tenantId}
      AND code = ${canonicalVoucherCode(code)}
      AND deleted_at IS NULL
      AND status = 'active'
  `) as VoucherRow[];

  const row = rows[0];
  if (!row) return { valid: false, reason: "not_found" };

  const record = toRecord(row);
  const evaluation = evaluateVoucher(
    {
      type: record.type,
      value: record.value,
      minOrder: record.minOrder,
      maxDiscount: record.maxDiscount,
      quota: record.quota,
      usedCount: record.usedCount,
      startsAt: new Date(record.startsAt),
      endsAt: new Date(record.endsAt)
    },
    subtotal,
    shippingCost,
    now
  );

  if (!evaluation.valid) return { valid: false, reason: evaluation.reason };

  return {
    valid: true,
    voucher: record,
    discount: evaluation.discount,
    freeShipping: evaluation.freeShipping
  };
}
