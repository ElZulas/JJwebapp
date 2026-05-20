import type { OrderLineSnapshot } from "@/lib/shop/order-types";

import { adminNotifyEmail, esc, sendResendEmail, wrapEmailHtml } from "./resend";

export type OrderMailPayload = {
  orderId: string;
  status: string;
  subtotalMxn: number;
  customerEmail: string | null;
  lines: OrderLineSnapshot[];
};

export function orderMailPayloadFromDoc(
  orderId: string,
  data: Record<string, unknown>,
): OrderMailPayload {
  const lines = Array.isArray(data.lines) ? (data.lines as OrderLineSnapshot[]) : [];
  return {
    orderId,
    status: typeof data.status === "string" ? data.status : "unknown",
    subtotalMxn: typeof data.subtotalMxn === "number" ? data.subtotalMxn : 0,
    customerEmail:
      typeof data.customerEmail === "string" && data.customerEmail.trim()
        ? data.customerEmail.trim()
        : null,
    lines,
  };
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    awaiting_payment: "Pendiente de pago",
    paid: "Pagado",
    cancelled: "Cancelado",
    delivered: "Entregado",
    failed: "Fallido",
  };
  return map[status] ?? status;
}

function linesTableHtml(lines: OrderLineSnapshot[]): string {
  if (!lines.length) return "";
  const rows = lines
    .map(
      (l) =>
        `<tr><td>${esc(l.name)}</td><td style="text-align:right">${l.qty}</td><td style="text-align:right">${l.lineTotalMxn.toFixed(2)} MXN</td></tr>`,
    )
    .join("");
  return `<table width="100%" cellpadding="8" style="border-collapse:collapse;font-size:14px;margin-top:16px">
<thead><tr style="background:#fafafa"><th align="left">Producto</th><th align="right">Cant.</th><th align="right">Total</th></tr></thead>
<tbody>${rows}</tbody></table>`;
}

function orderBodyHtml(payload: OrderMailPayload, eventLine: string): string {
  return `
    <p style="margin-top:0"><strong>${esc(eventLine)}</strong></p>
    <p style="margin:12px 0 4px;font-size:13px;color:#71717a">Folio</p>
    <p style="margin:0;font-size:17px;font-weight:700;font-family:monospace">${esc(payload.orderId)}</p>
    <p style="margin:12px 0 4px"><strong>Estado:</strong> ${esc(statusLabel(payload.status))}</p>
    <p style="margin:4px 0"><strong>Cliente:</strong> ${esc(payload.customerEmail ?? "—")}</p>
    <p style="margin:4px 0 12px"><strong>Total:</strong> $${esc(payload.subtotalMxn.toFixed(2))} MXN</p>
    ${linesTableHtml(payload.lines)}
  `;
}

const adminTitles: Record<string, string> = {
  created: "Nuevo pedido en la tienda",
  paid: "Pedido pagado",
  cancelled: "Pedido cancelado",
  refund_requested: "Solicitud de cancelación / devolución",
  delivered: "Pedido marcado como entregado",
};

/** No lanza: usar con void + catch en rutas API. */
export async function notifyAdminOrderEvent(
  event: keyof typeof adminTitles,
  payload: OrderMailPayload,
): Promise<void> {
  const to = adminNotifyEmail();
  if (!to) return;

  const title = adminTitles[event] ?? "Actualización de pedido";
  await sendResendEmail({
    to: [to],
    subject: `[JJ Hermanos] ${title} — ${payload.orderId}`,
    html: wrapEmailHtml(title, orderBodyHtml(payload, title)),
  });
}

export async function notifyCustomerOrderDelivered(payload: OrderMailPayload): Promise<void> {
  const email = payload.customerEmail;
  if (!email) {
    console.warn("[mail] Pedido entregado sin customerEmail:", payload.orderId);
    return;
  }

  const inner = `
    <p style="margin-top:0">Hola,</p>
    <p>Tu pedido fue marcado como <strong>entregado</strong>.</p>
    <p style="margin:12px 0 4px;font-size:13px;color:#71717a">Folio</p>
    <p style="margin:0;font-size:17px;font-weight:700;font-family:monospace">${esc(payload.orderId)}</p>
    <p style="margin:16px 0 8px"><strong>Total:</strong> $${esc(payload.subtotalMxn.toFixed(2))} MXN</p>
    ${linesTableHtml(payload.lines)}
    <p style="margin-top:20px">Gracias por confiar en JJ Hermanos.</p>
  `;

  await sendResendEmail({
    to: [email],
    subject: `JJ Hermanos — Pedido entregado (${payload.orderId})`,
    html: wrapEmailHtml("¡Pedido entregado!", inner),
  });
}

/** Correos en segundo plano; no bloquea la respuesta HTTP. */
export function queueAdminOrderEvent(event: keyof typeof adminTitles, payload: OrderMailPayload): void {
  void notifyAdminOrderEvent(event, payload).catch((e) =>
    console.error("[mail] admin notify failed", event, payload.orderId, e),
  );
}

export function queueCustomerDelivered(payload: OrderMailPayload): void {
  void notifyCustomerOrderDelivered(payload).catch((e) =>
    console.error("[mail] customer delivered failed", payload.orderId, e),
  );
}
