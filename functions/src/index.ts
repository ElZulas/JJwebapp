import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { defineSecret, defineString } from "firebase-functions/params";

if (!admin.apps.length) {
  admin.initializeApp();
}

const resendApiKey = defineSecret("RESEND_API_KEY");
const mailFrom = defineString("DELIVERY_MAIL_FROM", {
  default: "JJ Hermanos <onboarding@resend.dev>",
});

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isDelivered(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  if (data.delivered === true) return true;
  return data.status === "delivered";
}

function hasDeliveryEmailSent(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  return data.deliveryEmailSentAt != null;
}

type LineRow = {
  name?: unknown;
  qty?: unknown;
  lineTotalMxn?: unknown;
};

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

    const rawLines = after.lines;
    const lines =
      Array.isArray(rawLines) && rawLines.length > 0
        ? (rawLines as LineRow[])
            .map((l) => {
              const n = typeof l.name === "string" ? l.name : "Artículo";
              const q = typeof l.qty === "number" ? l.qty : 0;
              const t = typeof l.lineTotalMxn === "number" ? l.lineTotalMxn.toFixed(2) : "";
              return `<tr><td>${esc(n)}</td><td style="text-align:right">${q}</td><td style="text-align:right">${esc(t)} MXN</td></tr>`;
            })
            .join("")
        : "";

    const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;background:#f4f4f5;font-family:'Segoe UI',system-ui,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
        <tr><td style="background:linear-gradient(135deg,#0d9488,#0369a1);padding:28px 24px;color:#fff;">
          <h1 style="margin:0;font-size:22px;font-weight:700;">¡Pedido entregado!</h1>
          <p style="margin:10px 0 0;font-size:14px;opacity:.95;">JJ Hermanos SA de CV</p>
        </td></tr>
        <tr><td style="padding:24px;color:#18181b;font-size:15px;line-height:1.6;">
          <p style="margin-top:0;">Hola,</p>
          <p>Nos alegra confirmarte que tu pedido fue marcado como <strong>entregado</strong>.</p>
          <p style="margin:16px 0 8px;font-size:13px;color:#71717a;">ID del pedido</p>
          <code style="display:block;background:#f4f4f5;padding:12px;border-radius:8px;font-size:13px;word-break:break-all;">${esc(orderId)}</code>
          <p style="margin:16px 0 8px;font-size:13px;color:#71717a;">Total</p>
          <p style="margin:0;font-size:18px;font-weight:700;color:#0d9488;">$${esc(subtotal)} MXN</p>
          ${
            lines
              ? `<table width="100%" cellspacing="0" cellpadding="10" style="margin-top:20px;font-size:14px;border-collapse:collapse;"><thead><tr style="background:#fafafa;"><th align="left">Producto</th><th align="right">Cant.</th><th align="right">Total línea</th></tr></thead><tbody>${lines}</tbody></table>`
              : ""
          }
          <p style="margin:24px 0 0;">Gracias por confiar en nosotros. Si tienes alguna duda, contáctanos por los canales habituales de JJ Hermanos.</p>
          <p style="margin:24px 0 0;font-size:13px;color:#a1a1aa;">Este mensaje es informativo. Si no esperabas esta notificación, ignóralo.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const key = resendApiKey.value();
    if (!key?.trim()) {
      logger.warn("notifyOrderDelivered: RESEND_API_KEY vacío, no se envía correo.", { orderId });
      return;
    }

    const from = mailFrom.value();
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `JJ Hermanos - Pedido entregado (${orderId.slice(0, 8)}...)`,
          html,
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        logger.error("Resend falló", { orderId, status: res.status, text });
        throw new Error(text || String(res.status));
      }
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
