type CreateOrderPayload = { orderId: string } | { orderIds: string[] };

type CreateOrderResponse = {
  ok?: boolean;
  paypalOrderId?: string;
  error?: string;
  hint?: string;
};

export function paypalStartError(res: Response, data: CreateOrderResponse): string {
  if (data.error === "paypal_not_configured") {
    return "PayPal no está configurado en el servidor.";
  }
  if (data.error === "already_paid") return "Este pedido ya está pagado.";
  if (data.error === "order_cancelled") return "Este pedido fue cancelado.";
  if (data.error === "email_not_verified") return "Confirma tu correo antes de pagar.";
  if (data.error === "forbidden") return "Este pedido no pertenece a tu cuenta.";
  if (res.status === 401) return "Sesión inválida. Vuelve a entrar.";
  return data.error ?? "No se pudo iniciar el pago";
}

/** Crea orden en PayPal (REST) y devuelve el ID para el SDK emergente. */
export async function requestPaypalOrderId(token: string, payload: CreateOrderPayload): Promise<string> {
  const batch = "orderIds" in payload;
  const res = await fetch(batch ? "/api/paypal/create-batch" : "/api/paypal/create-order", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as CreateOrderResponse;
  if (!res.ok || !data.ok || !data.paypalOrderId) {
    throw new Error(paypalStartError(res, data));
  }
  return data.paypalOrderId;
}
