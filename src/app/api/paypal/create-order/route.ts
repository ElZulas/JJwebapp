import * as admin from "firebase-admin";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { orderIsDelivered } from "@/lib/shop/order-flags";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { isPaypalConfigured } from "@/lib/paypal/config";
import { paypalCreateOrder } from "@/lib/paypal/rest";

export const runtime = "nodejs";

const bodySchema = z.object({
  orderId: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const status = probe?.uid && probe.email_verified !== true ? 403 : 401;
      const error = status === 403 ? "email_not_verified" : "unauthorized";
      return NextResponse.json({ ok: false, error }, { status });
    }

    if (!isPaypalConfigured()) {
      return NextResponse.json(
        { ok: false, error: "paypal_not_configured", hint: "PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET + PAYPAL_ENV" },
        { status: 503 },
      );
    }

    const raw = await req.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const ref = db.collection("orders").doc(parsed.data.orderId);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: "order_not_found" }, { status: 404 });
    }

    const d = snap.data()!;
    const owner = typeof d.userId === "string" ? d.userId : null;
    if (!owner || owner !== uid) {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }

    if (d.status === "cancelled") {
      return NextResponse.json({ ok: false, error: "order_cancelled" }, { status: 409 });
    }
    if (d.status === "paid" || d.status === "delivered" || orderIsDelivered(d)) {
      return NextResponse.json({ ok: false, error: "already_paid" }, { status: 409 });
    }
    if (d.status !== "awaiting_payment") {
      return NextResponse.json({ ok: false, error: "invalid_order_status" }, { status: 409 });
    }

    const subtotalMxn = typeof d.subtotalMxn === "number" ? d.subtotalMxn : Number.NaN;
    if (!Number.isFinite(subtotalMxn) || subtotalMxn <= 0) {
      return NextResponse.json({ ok: false, error: "invalid_amount" }, { status: 400 });
    }

    const created = await paypalCreateOrder({
      firestoreOrderId: ref.id,
      amountMxn: subtotalMxn,
    });

    if (!created) {
      return NextResponse.json({ ok: false, error: "paypal_create_failed" }, { status: 502 });
    }

    await ref.update({
      "paypal.orderId": created.paypalOrderId,
      "paypal.captureId": null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      ok: true,
      paypalOrderId: created.paypalOrderId,
      approvalUrl: created.approvalUrl,
    });
  } catch (e) {
    console.error("[api/paypal/create-order]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
