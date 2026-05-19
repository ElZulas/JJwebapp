import type { Firestore } from "firebase-admin/firestore";

import { orderHasCancelRequest, orderIsCancelled, orderIsDelivered, orderIsPaid } from "./order-flags";

export type OrderListItem = {
  id: string;
  status: string;
  subtotalMxn: number;
  createdAtMs: number | null;
  paypalOrderId: string | null;
  customerEmail: string | null;
  paid: boolean;
  delivered: boolean;
  deliveredAtMs: number | null;
  cancelled: boolean;
  cancelRequested: boolean;
};

function ordersListLimit(): number {
  const n = Number.parseInt(process.env.SHOP_ORDERS_LIST_MAX ?? "40", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 40;
}

export async function listOrdersForUser(db: Firestore, userId: string): Promise<OrderListItem[]> {
  const snap = await db
    .collection("orders")
    .where("userId", "==", userId)
    .limit(ordersListLimit())
    .get();
  const rows: OrderListItem[] = [];

  for (const doc of snap.docs) {
    const d = doc.data();
    const created = d.createdAt;
    const paypal = d.paypal;
    const delivered = orderIsDelivered(d);
    const paid = orderIsPaid(d);

    rows.push({
      id: doc.id,
      status: typeof d.status === "string" ? d.status : "unknown",
      subtotalMxn: typeof d.subtotalMxn === "number" ? d.subtotalMxn : 0,
      createdAtMs: created?.toMillis?.() ?? null,
      paypalOrderId: typeof paypal?.orderId === "string" ? paypal.orderId : null,
      customerEmail: typeof d.customerEmail === "string" && d.customerEmail.trim() ? d.customerEmail.trim() : null,
      paid,
      delivered,
      deliveredAtMs: typeof d.deliveredAt?.toMillis === "function" ? d.deliveredAt.toMillis() : null,
      cancelled: orderIsCancelled(d),
      cancelRequested: orderHasCancelRequest(d),
    });
  }

  rows.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  return rows;
}
