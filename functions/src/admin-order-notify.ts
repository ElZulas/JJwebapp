import * as logger from "firebase-functions/logger";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { defineSecret, defineString } from "firebase-functions/params";

import { esc, orderLinesHtml, sendResendEmail, wrapEmailHtml } from "./mail";

const resendApiKey = defineSecret("RESEND_API_KEY");
const mailFrom = defineString("DELIVERY_MAIL_FROM", {
  default: "JJ Hermanos <onboarding@resend.dev>",
});
const adminNotifyEmail = defineString("ADMIN_ORDER_NOTIFY_EMAIL", {
  default: "",
});

type OrderData = Record<string, unknown>;

function statusLabel(status: unknown): string {
  if (status === "awaiting_payment") return "Pendiente de pago";
  if (status === "paid") return "Pagado";
  if (status === "cancelled") return "Cancelado";
  if (status === "delivered") return "Entregado";
  if (status === "failed") return "Fallido";
  return typeof status === "string" ? status : "—";
}

function detectAdminEvent(before: OrderData | undefined, after: OrderData): string | null {
  if (!before) return "created";

  const prevStatus = before.status;
  const nextStatus = after.status;
  if (prevStatus !== nextStatus) {
    if (nextStatus === "paid") return "paid";
    if (nextStatus === "cancelled") return "cancelled";
    return "status_changed";
  }

  if (before.delivered !== true && after.delivered === true) return "delivered";

  if (!before.cancelRequestedAt && after.cancelRequestedAt) return "cancel_requested";

  return null;
}

function eventTitle(event: string): string {
  switch (event) {
    case "created":
      return "Nuevo pedido en la tienda";
    case "paid":
      return "Pedido pagado";
    case "cancelled":
      return "Pedido cancelado";
    case "delivered":
      return "Pedido marcado como entregado";
    case "cancel_requested":
      return "Solicitud de cancelación / devolución";
    case "status_changed":
      return "Cambio de estado del pedido";
    default:
      return "Actualización de pedido";
  }
}

function buildAdminBody(orderId: string, after: OrderData, event: string): string {
  const email = typeof after.customerEmail === "string" ? after.customerEmail.trim() : "—";
  const subtotal =
    typeof after.subtotalMxn === "number" && Number.isFinite(after.subtotalMxn)
      ? after.subtotalMxn.toFixed(2)
      : "—";
  const lines = orderLinesHtml(after.lines);
  const st = statusLabel(after.status);

  return `
    <p style="margin-top:0;">Evento: <strong>${esc(eventTitle(event))}</strong></p>
    <p style="margin:16px 0 8px;font-size:13px;color:#71717a;">Folio del pedido</p>
    <code style="display:block;background:#f4f4f5;padding:12px;border-radius:8px;font-size:15px;font-weight:700;word-break:break-all;">${esc(orderId)}</code>
    <p style="margin:16px 0 4px;"><strong>Estado:</strong> ${esc(st)}</p>
    <p style="margin:4px 0;"><strong>Cliente:</strong> ${esc(email)}</p>
    <p style="margin:4px 0 16px;"><strong>Total:</strong> $${esc(subtotal)} MXN</p>
    ${
      lines
        ? `<table width="100%" cellspacing="0" cellpadding="10" style="font-size:14px;border-collapse:collapse;"><thead><tr style="background:#fafafa;"><th align="left">Producto</th><th align="right">Cant.</th><th align="right">Total</th></tr></thead><tbody>${lines}</tbody></table>`
        : ""
    }
    <p style="margin:24px 0 0;font-size:13px;color:#a1a1aa;">Revisa Firestore → colección <code>orders</code> → documento con el folio de arriba.</p>
  `;
}

export const notifyAdminOrderActivity = onDocumentWritten(
  {
    document: "orders/{orderId}",
    region: "us-central1",
    secrets: [resendApiKey],
  },
  async (event) => {
    const after = event.data?.after.data() as OrderData | undefined;
    if (!after) return;

    const to = adminNotifyEmail.value()?.trim();
    if (!to) {
      logger.debug("notifyAdminOrderActivity: ADMIN_ORDER_NOTIFY_EMAIL vacío, omitido.");
      return;
    }

    const before = event.data?.before.exists
      ? (event.data.before.data() as OrderData | undefined)
      : undefined;
    const orderId = event.params.orderId as string;
    const adminEvent = detectAdminEvent(before, after);
    if (!adminEvent) return;

    const key = resendApiKey.value();
    if (!key?.trim()) {
      logger.warn("notifyAdminOrderActivity: RESEND_API_KEY vacío.", { orderId, adminEvent });
      return;
    }

    const subject = `[JJ Hermanos] ${eventTitle(adminEvent)} — ${orderId}`;
    const html = wrapEmailHtml(eventTitle(adminEvent), buildAdminBody(orderId, after, adminEvent));

    try {
      await sendResendEmail({
        apiKey: key,
        from: mailFrom.value(),
        to: [to],
        subject,
        html,
      });
      logger.info("notifyAdminOrderActivity: correo enviado", { orderId, adminEvent, to });
    } catch (e) {
      logger.error("notifyAdminOrderActivity error", { orderId, adminEvent, e });
      throw e;
    }
  },
);
