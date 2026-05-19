import type { Firestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import { orderIsCancelled, orderIsDelivered, orderIsPaid } from "./order-flags";

export type CancelOrderResult =
  | { ok: true; mode: "cancelled" }
  | { ok: true; mode: "refund_requested"; alreadyRequested?: boolean }
  | {
      ok: false;
      error:
        | "order_not_found"
        | "forbidden"
        | "already_cancelled"
        | "cannot_cancel_delivered"
        | "invalid_status"
        | "paid_use_refund_request";
    };

export async function cancelOrRequestRefund(
  db: Firestore,
  orderId: string,
  userId: string,
): Promise<CancelOrderResult> {
  const ref = db.collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, error: "order_not_found" };

  const d = snap.data()!;
  const owner = typeof d.userId === "string" ? d.userId : null;
  if (!owner || owner !== userId) return { ok: false, error: "forbidden" };

  if (orderIsCancelled(d)) {
    return { ok: true, mode: "cancelled" };
  }

  if (orderIsDelivered(d)) {
    return { ok: false, error: "cannot_cancel_delivered" };
  }

  const ts = admin.firestore.FieldValue.serverTimestamp();

  if (orderIsPaid(d)) {
    if (d.cancelRequestedAt) {
      return { ok: true, mode: "refund_requested", alreadyRequested: true };
    }
    await ref.update({
      cancelRequestedAt: ts,
      updatedAt: ts,
    });
    return { ok: true, mode: "refund_requested" };
  }

  const status = typeof d.status === "string" ? d.status : "";
  if (status !== "awaiting_payment") {
    return { ok: false, error: "invalid_status" };
  }

  await ref.update({
    status: "cancelled",
    cancelledAt: ts,
    cancelledBy: userId,
    updatedAt: ts,
  });

  return { ok: true, mode: "cancelled" };
}
