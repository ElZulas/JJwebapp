import { NextResponse } from "next/server";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { orderMailPayloadFromDoc, queueAdminOrderEvent } from "@/lib/mail/order-emails";
import { cancelOrRequestRefund } from "@/lib/shop/cancel-order";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ orderId: string }> };

/**
 * Sin pago: cancela el pedido al instante (`status: cancelled`).
 * Ya pagado: registra solicitud de cancelación/devolución (el taller procesa el reembolso).
 */
export async function POST(req: Request, context: RouteParams) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const status = probe?.uid && probe.email_verified !== true ? 403 : 401;
      const error = status === 403 ? "email_not_verified" : "unauthorized";
      return NextResponse.json({ ok: false, error }, { status });
    }

    const { orderId } = await context.params;
    if (!orderId?.trim()) {
      return NextResponse.json({ ok: false, error: "missing_id" }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const result = await cancelOrRequestRefund(db, orderId.trim(), uid);
    if (!result.ok) {
      const status =
        result.error === "order_not_found"
          ? 404
          : result.error === "forbidden"
            ? 403
            : result.error === "cannot_cancel_delivered"
              ? 409
              : 409;
      return NextResponse.json({ ok: false, error: result.error }, { status });
    }

    const orderSnap = await db.collection("orders").doc(orderId.trim()).get();
    if (orderSnap.exists) {
      const payload = orderMailPayloadFromDoc(orderId.trim(), orderSnap.data()!);
      queueAdminOrderEvent(result.mode === "cancelled" ? "cancelled" : "refund_requested", payload);
    }

    if (result.mode === "cancelled") {
      return NextResponse.json({
        ok: true,
        mode: "cancelled",
        message: "Pedido cancelado.",
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "refund_requested",
      alreadyRequested: result.alreadyRequested ?? false,
      message: result.alreadyRequested
        ? "Ya habías solicitado la cancelación. El taller revisará la devolución."
        : "Solicitud registrada. El taller revisará la cancelación y el reembolso; puede tardar unos días hábiles.",
    });
  } catch (e) {
    console.error("[api/shop/orders/cancel]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
