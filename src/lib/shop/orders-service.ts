import type { Firestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import { isSyscomConfigured } from "@/lib/syscom/config";

import { syncDemoProductsIfNeeded } from "./catalog-firestore";
import { allocateOrderId } from "./order-id";
import { resolveProductForOrder } from "./resolve-product";
import type { CreateOrderBodyInput } from "./order-schema";
import type { OrderLineSnapshot, OrderStatus } from "./order-types";

function mergeQuantities(lines: CreateOrderBodyInput["lines"]): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of lines) {
    const q = map.get(row.productId) ?? 0;
    map.set(row.productId, q + row.qty);
  }
  return map;
}

export type CreateOrderResult =
  | { ok: true; orderId: string; subtotalMxn: number; status: OrderStatus }
  | { ok: false; error: "unknown_product" | "empty_cart"; productId?: string };

/**
 * Crea un pedido con precios tomados de Firestore (no se confía en el cliente).
 * `userId` Firebase Auth — obligatorio para asociar pedidos a la cuenta.
 */
export async function createOrderFromLines(
  db: Firestore,
  body: CreateOrderBodyInput,
  userId: string,
  options?: { buyerEmail?: string | null },
): Promise<CreateOrderResult> {
  if (!isSyscomConfigured()) {
    await syncDemoProductsIfNeeded(db);
  }

  const merged = mergeQuantities(body.lines);
  const snapshots: OrderLineSnapshot[] = [];

  for (const [productId, qty] of merged) {
    const product = await resolveProductForOrder(db, productId);
    if (!product) {
      return { ok: false, error: "unknown_product", productId };
    }
    const lineTotalMxn = product.priceMxn * qty;
    snapshots.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      unitPriceMxn: product.priceMxn,
      qty,
      lineTotalMxn,
    });
  }

  if (snapshots.length === 0) return { ok: false, error: "empty_cart" };

  const subtotalMxn = snapshots.reduce((a, l) => a + l.lineTotalMxn, 0);

  const status: OrderStatus = "awaiting_payment";

  const trimmedBuyer = typeof options?.buyerEmail === "string" ? options.buyerEmail.trim() : "";
  const trimmedBody = typeof body.customerEmail === "string" ? body.customerEmail.trim() : "";
  const customerEmail =
    trimmedBuyer.length > 0 ? trimmedBuyer : trimmedBody.length > 0 ? trimmedBody : null;

  const orderId = await allocateOrderId(db);
  const ref = db.collection("orders").doc(orderId);
  await ref.set({
    orderNumber: orderId,
    status,
    currency: "MXN",
    subtotalMxn,
    userId,
    lines: snapshots,
    /** Correo visible en tienda/Firestore: preferimos el reclamo `email` del token (Auth). */
    customerEmail,
    paypal: {
      orderId: null as string | null,
      captureId: null as string | null,
    },
    /** Marca el taller al entregar (también editable en Firebase Console). */
    delivered: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { ok: true, orderId, subtotalMxn, status };
}
