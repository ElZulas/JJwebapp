import { Suspense } from "react";

import { PayPalReturnContent } from "./paypal-return-client";

export const metadata = {
  title: "Pago PayPal",
};

export default function PayPalReturnPage() {
  return (
    <Suspense fallback={<PayPalFallback />}>
      <PayPalReturnContent />
    </Suspense>
  );
}

function PayPalFallback() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center text-neutral-600">
      <p>Procesando pago…</p>
    </div>
  );
}
