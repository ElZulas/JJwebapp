/** Datos típicos de `orders/{id}` para reglas en rutas HTTP. */

export type OrderDocPaypal = {
  captureId?: string | null;
  orderId?: string | null;
} | null;

export function orderHasPaidCapture(data: {
  paypal?: OrderDocPaypal;
}): boolean {
  const paypal = data.paypal;
  const id =
    paypal && typeof paypal === "object" && typeof paypal.captureId === "string" ? paypal.captureId.trim() : "";
  return id.length > 0;
}

/** Entregado: campo `delivered: true` (recomendado en consola) o legacy `status === "delivered"`. */
export function orderIsDelivered(data: {
  delivered?: unknown;
  status?: unknown;
}): boolean {
  if (data.delivered === true) return true;
  return data.status === "delivered";
}

/** Pedido cancelado antes de pagar (o marcado así en Firestore). */
export function orderIsCancelled(data: { status?: unknown }): boolean {
  return data.status === "cancelled";
}

/** Cobro registrado: captura PayPal y estado de pago (no “solo entregado”). */
export function orderIsPaid(data: { paypal?: OrderDocPaypal; status?: unknown }): boolean {
  if (orderIsCancelled(data)) return false;
  if (!orderHasPaidCapture(data)) return false;
  const st = data.status;
  return st === "paid" || st === "delivered";
}

export function orderHasCancelRequest(data: { cancelRequestedAt?: unknown }): boolean {
  return Boolean(data.cancelRequestedAt);
}
