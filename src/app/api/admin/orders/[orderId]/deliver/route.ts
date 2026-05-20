import { NextResponse } from "next/server";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { markOrderDelivered } from "@/lib/shop/mark-delivered";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ orderId: string }> };

function isAdminAuthorized(req: Request): boolean {
  const secret = process.env.ADMIN_SHOP_SECRET?.trim();
  if (!secret || secret.length < 16) return false;
  const header = req.headers.get("x-admin-shop-secret")?.trim();
  return Boolean(header && header === secret);
}

/**
 * Marca pedido entregado y envía correos (cliente + admin). Sin Firebase Functions / Blaze.
 * POST con cabecera X-Admin-Shop-Secret = ADMIN_SHOP_SECRET
 */
export async function POST(req: Request, context: RouteParams) {
  try {
    if (!isAdminAuthorized(req)) {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }

    const { orderId } = await context.params;
    if (!orderId?.trim()) {
      return NextResponse.json({ ok: false, error: "missing_id" }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const result = await markOrderDelivered(db, orderId.trim());
    if (!result.ok) {
      const status = result.error === "order_not_found" ? 404 : 400;
      return NextResponse.json({ ok: false, error: result.error }, { status });
    }

    return NextResponse.json({
      ok: true,
      orderId: result.orderId,
      alreadyDelivered: result.alreadyDelivered ?? false,
      message: result.alreadyDelivered
        ? "El pedido ya estaba entregado."
        : "Pedido marcado como entregado. Correos en cola.",
    });
  } catch (e) {
    console.error("[api/admin/orders/deliver]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
