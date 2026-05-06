import { NextResponse } from "next/server";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { createOrderBodySchema } from "@/lib/shop/order-schema";
import { createOrderFromLines } from "@/lib/shop/orders-service";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const reason = probe?.uid && probe.email_verified !== true ? "email_not_verified" : "unauthorized";
      const status = reason === "email_not_verified" ? 403 : 401;
      return NextResponse.json(
        {
          ok: false,
          error: reason,
          hint:
            reason === "email_not_verified"
              ? "Confirma tu correo con el enlace que envió Firebase."
              : "Authorization: Bearer <Firebase ID token>",
        },
        { status },
      );
    }

    const raw = await req.json();
    const parsed = createOrderBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "validation_error", issues: parsed.error.flatten() }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json(
        {
          ok: false,
          error: "firestore_not_configured",
          hint: "Configura cuenta de servicio (FIREBASE_SERVICE_ACCOUNT_PATH / KEY)",
        },
        { status: 503 },
      );
    }

    const decoded = await getDecodedUserFromRequest(req);
    const buyerEmail =
      decoded?.email && typeof decoded.email === "string" && decoded.email.trim().length > 0 ? decoded.email.trim() : null;

    const result = await createOrderFromLines(db, parsed.data, uid, { buyerEmail });
    if (!result.ok) {
      if (result.error === "unknown_product") {
        return NextResponse.json(
          { ok: false, error: "unknown_product", productId: result.productId },
          { status: 400 },
        );
      }
      return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      orderId: result.orderId,
      subtotalMxn: result.subtotalMxn,
      status: result.status,
    });
  } catch (e) {
    console.error("[api/shop/orders POST]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
