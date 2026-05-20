import * as admin from "firebase-admin";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { orderMailPayloadFromDoc, queueAdminOrderEvent } from "@/lib/mail/order-emails";
import { parseBatchIdFromCustomId } from "@/lib/paypal/checkout-batch";
import { isPaypalConfigured } from "@/lib/paypal/config";
import { paypalCaptureOrder } from "@/lib/paypal/rest";

export const runtime = "nodejs";

const bodySchema = z.object({
  paypalOrderId: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    if (!isPaypalConfigured()) {
      return NextResponse.json({ ok: false, error: "paypal_not_configured" }, { status: 503 });
    }

    const raw = await req.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
    }

    const maybeDb = getAdminFirestore();
    if (!maybeDb) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }
    const db = maybeDb;

    const paypalOrderId = parsed.data.paypalOrderId;

    const batchQ = await db.collection("checkout_batches").where("paypalOrderId", "==", paypalOrderId).limit(1).get();

    /** Cobro combinado: varios `orders/{id}` bajo `checkout_batches`. */
    async function finalizeBatchCheckout(batchSnap: QueryDocumentSnapshot) {
      const batchRef = batchSnap.ref;
      const beforeBatch = batchSnap.data();
      const orderIds = Array.isArray(beforeBatch.orderIds) ? beforeBatch.orderIds.map(String) : [];
      if (beforeBatch.status === "captured" && beforeBatch.captureId) {
        return NextResponse.json({
          ok: true,
          alreadyCaptured: true,
          batch: true,
          orderIds,
          status: "paid",
        });
      }

      const cap = await paypalCaptureOrder(paypalOrderId);
      if (!cap) {
        return NextResponse.json({ ok: false, error: "capture_failed" }, { status: 502 });
      }

      if (cap.status !== "COMPLETED") {
        return NextResponse.json(
          { ok: false, error: "capture_incomplete", paypalStatus: cap.status },
          { status: 409 },
        );
      }

      const fromPaypal = parseBatchIdFromCustomId(cap.customId);
      if (!fromPaypal || fromPaypal !== batchRef.id) {
        console.warn("[paypal/capture-batch] custom_id no coincide con lote:", cap.customId, batchRef.id);
      }

      const wb = db.batch();
      const ts = admin.firestore.FieldValue.serverTimestamp();

      for (const oid of orderIds) {
        wb.update(db.collection("orders").doc(oid), {
          status: "paid",
          "paypal.orderId": cap.paypalOrderId,
          "paypal.captureId": cap.captureId ?? null,
          updatedAt: ts,
        });
      }

      wb.update(batchRef, {
        status: "captured",
        captureId: cap.captureId ?? null,
        updatedAt: ts,
      });

      await wb.commit();

      for (const oid of orderIds) {
        const snap = await db.collection("orders").doc(oid).get();
        if (snap.exists) {
          queueAdminOrderEvent("paid", orderMailPayloadFromDoc(oid, snap.data()!));
        }
      }

      return NextResponse.json({
        ok: true,
        batch: true,
        orderIds,
        status: "paid",
        paypalOrderId: cap.paypalOrderId,
        captureId: cap.captureId,
      });
    }

    if (!batchQ.empty) {
      return finalizeBatchCheckout(batchQ.docs[0]);
    }

    const q = await db.collection("orders").where("paypal.orderId", "==", paypalOrderId).limit(1).get();
    const ref = q.empty ? null : q.docs[0].ref;
    if (!ref) {
      return NextResponse.json({ ok: false, error: "order_not_linked" }, { status: 404 });
    }

    const before = (await ref.get()).data()!;
    if (before.status === "paid" && before.paypal?.captureId) {
      return NextResponse.json({
        ok: true,
        alreadyCaptured: true,
        orderId: ref.id,
        status: "paid",
      });
    }

    const cap = await paypalCaptureOrder(paypalOrderId);
    if (!cap) {
      return NextResponse.json({ ok: false, error: "capture_failed" }, { status: 502 });
    }

    if (cap.status !== "COMPLETED") {
      return NextResponse.json(
        { ok: false, error: "capture_incomplete", paypalStatus: cap.status },
        { status: 409 },
      );
    }

    await ref.update({
      status: "paid",
      "paypal.orderId": cap.paypalOrderId,
      "paypal.captureId": cap.captureId ?? null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const paidSnap = await ref.get();
    if (paidSnap.exists) {
      queueAdminOrderEvent("paid", orderMailPayloadFromDoc(ref.id, paidSnap.data()!));
    }

    return NextResponse.json({
      ok: true,
      orderId: ref.id,
      status: "paid",
      paypalOrderId: cap.paypalOrderId,
      captureId: cap.captureId,
    });
  } catch (e) {
    console.error("[api/paypal/capture-order]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
