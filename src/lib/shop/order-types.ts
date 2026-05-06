/**
 * Tras PayPal el pedido queda `paid`. La entrega se indica con campo booleano `delivered` en Firestore
 * (legacy: `status === "delivered"` aún se muestra como entregado en la app).
 */
export type OrderStatus = "awaiting_payment" | "paid" | "delivered" | "cancelled" | "failed";

export type OrderLineSnapshot = {
  productId: string;
  sku: string;
  name: string;
  unitPriceMxn: number;
  qty: number;
  lineTotalMxn: number;
};
