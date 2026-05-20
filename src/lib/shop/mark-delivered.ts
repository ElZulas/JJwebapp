import type { Firestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import { queueAdminOrderEvent, queueCustomerDelivered, orderMailPayloadFromDoc } from "@/lib/mail/order-emails";

import { orderIsDelivered } from "./order-flags";

export type MarkDeliveredResult =
  | { ok: true; orderId: string; alreadyDelivered?: boolean }
  | { ok: false; error: "order_not_found" | "no_customer_email" };

export async function markOrderDelivered(db: Firestore, orderId: string): Promise<MarkDeliveredResult> {
  const ref = db.collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, error: "order_not_found" };

  const d = snap.data()!;
  if (orderIsDelivered(d)) {
    return { ok: true, orderId, alreadyDelivered: true };
  }

  const ts = admin.firestore.FieldValue.serverTimestamp();
  await ref.update({
    delivered: true,
    deliveredAt: ts,
    status: "delivered",
    updatedAt: ts,
  });

  const after = (await ref.get()).data()!;
  const payload = orderMailPayloadFromDoc(orderId, after);

  queueCustomerDelivered(payload);
  queueAdminOrderEvent("delivered", payload);

  return { ok: true, orderId };
}
