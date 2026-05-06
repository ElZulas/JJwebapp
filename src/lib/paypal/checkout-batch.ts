/** Prefijo en `custom_id` de PayPal para cobros que cubren varios pedidos en Firestore. */
export const PAYPAL_BATCH_CUSTOM_PREFIX = "jj_batch:";

export function paypalBatchCustomId(batchDocId: string): string {
  return `${PAYPAL_BATCH_CUSTOM_PREFIX}${batchDocId}`;
}

export function parseBatchIdFromCustomId(customId: string | null | undefined): string | null {
  if (!customId?.startsWith(PAYPAL_BATCH_CUSTOM_PREFIX)) return null;
  const id = customId.slice(PAYPAL_BATCH_CUSTOM_PREFIX.length).trim();
  return id.length > 0 ? id : null;
}
