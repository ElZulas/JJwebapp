import { appBaseUrl, isPaypalConfigured, paypalApiBase } from "./config";

type TokenResponse = { access_token: string; expires_in: number };

let tokenCache: { value: string; expiresAt: number } | null = null;

export async function paypalGetAccessToken(): Promise<string | null> {
  if (!isPaypalConfigured()) return null;
  const now = Date.now();
  if (tokenCache && now < tokenCache.expiresAt - 30_000) return tokenCache.value;

  const id = process.env.PAYPAL_CLIENT_ID!;
  const secret = process.env.PAYPAL_CLIENT_SECRET!;
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");

  const res = await fetch(`${paypalApiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });

  if (!res.ok) {
    const t = await res.text();
    console.error("[paypal] oauth failed", res.status, t);
    return null;
  }

  const json = (await res.json()) as TokenResponse;
  tokenCache = {
    value: json.access_token,
    expiresAt: Date.now() + Math.max(60, json.expires_in) * 1000,
  };
  return tokenCache.value;
}

type CreateOrderResponse = {
  id: string;
  status: string;
  links?: { href: string; rel: string; method?: string }[];
};

export async function paypalCreateOrder(params: {
  firestoreOrderId: string;
  amountMxn: number;
  brandName?: string;
  /** Si se envía (p. ej. `jj_batch:docId`), PayPal usará este `custom_id` para enlazar captura combinada */
  paypalCustomId?: string;
  description?: string;
  invoiceId?: string;
}): Promise<{ paypalOrderId: string; approvalUrl: string | null } | null> {
  const access = await paypalGetAccessToken();
  if (!access) return null;

  const value = params.amountMxn.toFixed(2);
  const base = appBaseUrl();

  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: params.paypalCustomId ?? params.firestoreOrderId,
        custom_id: params.paypalCustomId ?? params.firestoreOrderId,
        invoice_id: params.invoiceId ?? params.firestoreOrderId,
        amount: {
          currency_code: "MXN",
          value,
        },
        description: params.description ?? `Pedido ${params.firestoreOrderId}`,
      },
    ],
    application_context: {
      return_url: `${base}/tienda/pago/return`,
      cancel_url: `${base}/tienda`,
      user_action: "PAY_NOW",
      shipping_preference: "NO_SHIPPING",
      brand_name: params.brandName ?? "JJ Hermanos",
      locale: "es-MX",
      landing_page: "NO_PREFERENCE",
    },
  };

  const res = await fetch(`${paypalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access}`,
      "Content-Type": "application/json",
      "PayPal-Request-Id": `${params.firestoreOrderId}-${Date.now()}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const t = await res.text();
    console.error("[paypal] create order failed", res.status, t);
    return null;
  }

  const json = (await res.json()) as CreateOrderResponse;
  const approval = json.links?.find((l) => l.rel === "approve" || l.rel === "payer-action");

  if (!json.id) return null;

  return { paypalOrderId: json.id, approvalUrl: approval?.href ?? null };
}

type CaptureUnit = {
  custom_id?: string;
  payments?: { captures?: { id: string }[] };
};

type CaptureResponse = {
  id: string;
  status: string;
  purchase_units?: CaptureUnit[];
};

export async function paypalCaptureOrder(paypalOrderId: string): Promise<{
  paypalOrderId: string;
  captureId: string | null;
  status: string;
  customId: string | null;
} | null> {
  const access = await paypalGetAccessToken();
  if (!access) return null;

  const res = await fetch(`${paypalApiBase()}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access}`,
      "Content-Type": "application/json",
    },
  });

  const json = (await res.json()) as CaptureResponse & { message?: string };

  if (!res.ok) {
    console.error("[paypal] capture failed", res.status, json);
    return null;
  }

  const unit = json.purchase_units?.[0];
  const captures = unit?.payments?.captures;
  const captureId = captures?.[0]?.id ?? null;

  return {
    paypalOrderId: json.id,
    captureId,
    status: json.status,
    customId: unit?.custom_id ?? null,
  };
}
