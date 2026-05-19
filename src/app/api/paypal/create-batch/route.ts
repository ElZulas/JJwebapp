import * as admin from "firebase-admin";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { isPaypalConfigured } from "@/lib/paypal/config";
import { paypalBatchCustomId } from "@/lib/paypal/checkout-batch";
import { paypalCreateOrder } from "@/lib/paypal/rest";

export const runtime = "nodejs";

const bodySchema = z.object({
  orderIds: z.array(z.string().min(1).max(200)).min(1).max(30),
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

    const uniqueIds = [...new Set(parsed.data.orderIds.map((id) => id.trim()).filter(Boolean))];
    if (uniqueIds.length === 0) {
      return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const snaps = await Promise.all(uniqueIds.map((id) => db.collection("orders").doc(id).get()));

    let totalMxn = 0;
    for (let i = 0; i < snaps.length; i++) {
      const snap = snaps[i];
      const id = uniqueIds[i]!;
      if (!snap.exists) {
        return NextResponse.json({ ok: false, error: "order_not_found", orderId: id }, { status: 404 });
      }
      const d = snap.data()!;
      const owner = typeof d.userId === "string" ? d.userId : null;
      if (!owner || owner !== uid) {
        return NextResponse.json({ ok: false, error: "forbidden", orderId: id }, { status: 403 });
      }
      if (d.status === "cancelled") {
        return NextResponse.json({ ok: false, error: "order_cancelled", orderId: id }, { status: 409 });
      }
      if (d.status === "paid") {
        return NextResponse.json({ ok: false, error: "already_paid", orderId: id }, { status: 409 });
      }
      if (d.status !== "awaiting_payment") {
        return NextResponse.json({ ok: false, error: "invalid_order_status", orderId: id }, { status: 409 });
      }
      const sub = typeof d.subtotalMxn === "number" ? d.subtotalMxn : Number.NaN;
      if (!Number.isFinite(sub) || sub <= 0) {
        return NextResponse.json({ ok: false, error: "invalid_amount", orderId: id }, { status: 400 });
      }
      totalMxn += sub;
    }

    if (!Number.isFinite(totalMxn) || totalMxn <= 0) {
      return NextResponse.json({ ok: false, error: "invalid_amount" }, { status: 400 });
    }

    const batchRef = db.collection("checkout_batches").doc();
    const batchId = batchRef.id;
    const customId = paypalBatchCustomId(batchId);

    const created = await paypalCreateOrder({
      firestoreOrderId: batchId,
      amountMxn: totalMxn,
      paypalCustomId: customId,
      invoiceId: batchId,
      description: `Pago de ${uniqueIds.length} pedido(s) JJ`,
    });

    if (!created) {
      return NextResponse.json({ ok: false, error: "paypal_create_failed" }, { status: 502 });
    }

    await batchRef.set({
      userId: uid,
      orderIds: uniqueIds,
      totalMxn,
      paypalOrderId: created.paypalOrderId,
      status: "pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      ok: true,
      batchId,
      paypalOrderId: created.paypalOrderId,
      approvalUrl: created.approvalUrl,
      orderIds: uniqueIds,
      totalMxn,
    });
  } catch (e) {
    console.error("[api/paypal/create-batch]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
