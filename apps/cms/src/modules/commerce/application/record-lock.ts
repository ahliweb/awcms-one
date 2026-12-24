/**
 * Locks one row until the transaction ends. A change reads the stored record,
 * checks itself against it and writes it back; without the lock, the later of
 * two changes at the same moment brings back what the other one had replaced.
 *
 * `FOR NO KEY UPDATE` is the lock that the `UPDATE` takes anyway: what only
 * refers to the row, such as a new order to its customer, does not wait.
 */
export async function lockRecordForChange(
  tx: Bun.SQL,
  table: `awcms_commerce_${string}`,
  tenantId: string,
  id: string
): Promise<void> {
  await tx`
    SELECT 1 FROM ${tx.unsafe(table)}
    WHERE tenant_id = ${tenantId} AND id = ${id}
    FOR NO KEY UPDATE
  `;
}
