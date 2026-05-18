import type { ReactPayPalScriptOptions } from "@paypal/react-paypal-js";

/** Client ID público para el SDK en el navegador (mismo valor que PAYPAL_CLIENT_ID). */
export function paypalPublicClientId(): string | null {
  const id = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim();
  return id || null;
}

export function isPaypalClientConfigured(): boolean {
  return Boolean(paypalPublicClientId());
}

/** Botones emergentes en español (México): PayPal y tarjeta débito/crédito. */
export function paypalSdkOptions(clientId: string): ReactPayPalScriptOptions {
  return {
    clientId,
    currency: "MXN",
    locale: "es_MX",
    intent: "capture",
    components: "buttons",
    enableFunding: ["card"],
    disableFunding: ["paylater", "venmo", "credit"],
  };
}
