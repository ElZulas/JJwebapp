import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { defineSecret, defineString } from "firebase-functions/params";

import { notifyAdminOrderActivity } from "./admin-order-notify";
import { esc, orderLinesHtml, sendResendEmail, wrapEmailHtml } from "./mail";

export { notifyAdminOrderActivity };

if (!admin.apps.length) {
  admin.initializeApp();
}

const resendApiKey = defineSecret("RESEND_API_KEY");
const mailFrom = defineString("DELIVERY_MAIL_FROM", {
  default: "JJ Hermanos <onboarding@resend.dev>",
});

function isDelivered(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  if (data.delivered === true) return true;
  return data.status === "delivered";
}

function hasDeliveryEmailSent(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  return data.deliveryEmailSentAt != null;
}

export const notifyOrderDelivered = onDocumentUpdated(
  {
    document: "orders/{orderId}",
    region: "us-central1",
    secrets: [resendApiKey],
  },
  async (event) => {
    const before = event.data?.before.data() as Record<string, unknown> | undefined;
    const after = event.data?.after.data() as Record<string, unknown> | undefined;
    const orderId = event.params.orderId as string;

    if (!after) return;

    if (isDelivered(before) || !isDelivered(after)) return;
    if (hasDeliveryEmailSent(after)) return;

    const email = typeof after.customerEmail === "string" ? after.customerEmail.trim() : "";
    if (!email) {
      logger.warn("notifyOrderDelivered: sin customerEmail", { orderId });
      return;
    }

    const subtotalRaw = after.subtotalMxn;
    const subtotal =
      typeof subtotalRaw === "number" && Number.isFinite(subtotalRaw) ? subtotalRaw.toFixed(2) : "—";

    const lines = orderLinesHtml(after.lines);

    const body = `
      <p style="margin-top:0;">Hola,</p>
      <p>Nos alegra confirmarte que tu pedido fue marcado como <strong>entregado</strong>.</p>
      <p style="margin:16px 0 8px;font-size:13px;color:#71717a;">Folio del pedido</p>
      <code style="display:block;background:#f4f4f5;padding:12px;border-radius:8px;font-size:15px;font-weight:700;word-break:break-all;">${esc(orderId)}</code>
      <p style="margin:16px 0 8px;font-size:13px;color:#71717a;">Total</p>
      <p style="margin:0;font-size:18px;font-weight:700;color:#1278e9;">$${esc(subtotal)} MXN</p>
      ${
        lines
          ? `<table width="100%" cellspacing="0" cellpadding="10" style="margin-top:20px;font-size:14px;border-collapse:collapse;"><thead><tr style="background:#fafafa;"><th align="left">Producto</th><th align="right">Cant.</th><th align="right">Total línea</th></tr></thead><tbody>${lines}</tbody></table>`
          : ""
      }
      <p style="margin:24px 0 0;">Gracias por confiar en nosotros.</p>
    `;

    const key = resendApiKey.value();
    if (!key?.trim()) {
      logger.warn("notifyOrderDelivered: RESEND_API_KEY vacío, no se envía correo.", { orderId });
      return;
    }

    try {
      await sendResendEmail({
        apiKey: key,
        from: mailFrom.value(),
        to: [email],
        subject: `JJ Hermanos - Pedido entregado (${orderId})`,
        html: wrapEmailHtml("¡Pedido entregado!", body),
      });
      await admin.firestore().collection("orders").doc(orderId).update({
        deliveryEmailSentAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logger.info("notifyOrderDelivered: correo enviado", { orderId });
    } catch (e) {
      logger.error("notifyOrderDelivered error", { orderId, e });
      throw e;
    }
  },
);
