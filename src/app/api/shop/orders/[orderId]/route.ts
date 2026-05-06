import { NextResponse } from "next/server";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { orderIsDelivered } from "@/lib/shop/order-flags";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ orderId: string }> };

/** Lectura mínima; solo el dueño del pedido (`userId`). */
export async function GET(req: Request, context: RouteParams) {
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

    const snap = await db.collection("orders").doc(orderId).get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }

    const d = snap.data()!;
    const owner = typeof d.userId === "string" ? d.userId : null;
    if (!owner || owner !== uid) {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }

    const lines = Array.isArray(d.lines)
      ? d.lines.map((l: unknown) => {
          const x = l as Record<string, unknown>;
          return {
            productId: typeof x.productId === "string" ? x.productId : "",
            sku: typeof x.sku === "string" ? x.sku : "",
            name: typeof x.name === "string" ? x.name : "—",
            qty: typeof x.qty === "number" ? x.qty : 0,
            unitPriceMxn: typeof x.unitPriceMxn === "number" ? x.unitPriceMxn : 0,
            lineTotalMxn: typeof x.lineTotalMxn === "number" ? x.lineTotalMxn : 0,
          };
        })
      : [];

    const cust =
      typeof d.customerEmail === "string" && d.customerEmail.trim() ? d.customerEmail.trim() : null;

    return NextResponse.json({
      ok: true,
      order: {
        id: snap.id,
        status: d.status,
        delivered: orderIsDelivered(d),
        customerEmail: cust,
        deliveredAt:
          d.deliveredAt &&
          typeof (d.deliveredAt as { toMillis?: () => number }).toMillis === "function"
            ? (d.deliveredAt as { toMillis: () => number }).toMillis()
            : null,
        subtotalMxn: d.subtotalMxn,
        currency: d.currency,
        lines,
        createdAt: d.createdAt?.toMillis?.() ?? null,
      },
    });
  } catch (e) {
    console.error("[api/shop/orders GET]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
