"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function PayPalReturnContent() {
  const params = useSearchParams();
  const [state, setState] = useState<"busy" | "ok" | "err">("busy");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setState("err");
      setMessage("Falta el token de PayPal en la URL.");
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/paypal/capture-order", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ paypalOrderId: token }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          orderId?: string;
          orderIds?: string[];
          batch?: boolean;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setState("err");
          setMessage(data.error ?? "No se pudo capturar el pago.");
          return;
        }
        setState("ok");
        if (data.batch && Array.isArray(data.orderIds) && data.orderIds.length > 0) {
          setMessage(`${data.orderIds.length} pedido(s) marcados como pagados: ${data.orderIds.join(", ")}.`);
        } else if (data.orderId) {
          setMessage(`Pedido ${data.orderId} marcado como pagado.`);
        } else {
          setMessage("Pago completado.");
        }
      } catch {
        if (!cancelled) {
          setState("err");
          setMessage("Error de red al capturar.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params]);

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      {state === "busy" ? (
        <p className="text-neutral-600">Confirmando pago con PayPal…</p>
      ) : state === "ok" ? (
        <div className="space-y-4">
          <p className="text-lg font-semibold text-emerald-800">¡Listo!</p>
          <p className="text-neutral-700">{message}</p>
          <Link className="inline-block font-semibold text-brand-600 hover:underline" href="/tienda">
            Volver a la tienda
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-lg font-semibold text-red-800">No se pudo completar</p>
          <p className="text-neutral-700">{message}</p>
          <Link className="inline-block font-semibold text-brand-600 hover:underline" href="/tienda">
            Volver a la tienda
          </Link>
        </div>
      )}
    </div>
  );
}
