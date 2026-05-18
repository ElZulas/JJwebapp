"use client";

import { PayPalScriptProvider } from "@paypal/react-paypal-js";

import { isPaypalClientConfigured, paypalPublicClientId, paypalSdkOptions } from "@/lib/paypal/client-config";

export function PayPalShopProvider({ children }: { children: React.ReactNode }) {
  const clientId = paypalPublicClientId();
  if (!isPaypalClientConfigured() || !clientId) {
    return <>{children}</>;
  }

  return <PayPalScriptProvider options={paypalSdkOptions(clientId)}>{children}</PayPalScriptProvider>;
}
