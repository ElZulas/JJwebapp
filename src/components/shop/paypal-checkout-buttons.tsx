"use client";

import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import { useCallback } from "react";

import { isPaypalClientConfigured } from "@/lib/paypal/client-config";

type CaptureResponse = {
  ok?: boolean;
  error?: string;
  alreadyCaptured?: boolean;
  batch?: boolean;
  orderIds?: string[];
  orderId?: string;
};

export type PayPalCheckoutButtonsProps = {
  disabled?: boolean;
  className?: string;
  onBusyChange?: (busy: boolean) => void;
  onError?: (message: string) => void;
  onPaid?: (result: { orderId?: string; orderIds?: string[]; batch?: boolean }) => void;
  getIdToken: () => Promise<string | null>;
  /** Crea la orden en PayPal (REST) y devuelve su ID para el popup. */
  createPaypalOrder: (getIdToken: () => Promise<string | null>) => Promise<string>;
};

function paypalErrorMessage(data: { error?: string }, status: number): string {
  if (data.error === "paypal_not_configured") return "PayPal no está configurado en el servidor.";
  if (data.error === "email_not_verified") return "Confirma tu correo antes de pagar.";
  if (data.error === "already_paid") return "Este pedido ya está pagado.";
  if (data.error === "forbidden") return "Este pedido no pertenece a tu cuenta.";
  if (data.error === "capture_failed" || data.error === "capture_incomplete") {
    return "No se pudo confirmar el pago. Revisa Mis pedidos o contacta soporte.";
  }
  if (status === 401) return "Sesión inválida. Vuelve a entrar.";
  return data.error ?? "No se pudo completar el pago";
}

export function PayPalCheckoutButtons({
  disabled,
  className,
  onBusyChange,
  onError,
  onPaid,
  getIdToken,
  createPaypalOrder,
}: PayPalCheckoutButtonsProps) {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();

  const setBusy = useCallback(
    (busy: boolean) => {
      onBusyChange?.(busy);
    },
    [onBusyChange],
  );

  if (!isPaypalClientConfigured()) {
    return (
      <p className="text-xs text-amber-800">
        PayPal no está disponible: falta <code className="rounded bg-amber-100 px-1">PAYPAL_CLIENT_ID</code> en el
        servidor (reinicia <code className="rounded bg-amber-100 px-1">npm run dev</code> tras editar .env).
      </p>
    );
  }

  if (isRejected) {
    return <p className="text-xs text-red-600">No se pudo cargar el sistema de pago de PayPal.</p>;
  }

  return (
    <div className={className} data-paypal-pending={isPending || undefined}>
      <PayPalButtons
        disabled={disabled || isPending}
        style={{ layout: "vertical", color: "gold", shape: "rect", label: "paypal", height: 42 }}
        createOrder={async () => {
          setBusy(true);
          try {
            return await createPaypalOrder(getIdToken);
          } catch (e) {
            const msg = e instanceof Error ? e.message : "No se pudo iniciar el pago";
            onError?.(msg);
            throw e;
          } finally {
            setBusy(false);
          }
        }}
        onApprove={async (data) => {
          setBusy(true);
          try {
            const token = await getIdToken();
            const res = await fetch("/api/paypal/capture-order", {
              method: "POST",
              headers: {
                "content-type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({ paypalOrderId: data.orderID }),
            });
            const body = (await res.json()) as CaptureResponse;
            if (!res.ok || !body.ok) {
              throw new Error(paypalErrorMessage(body, res.status));
            }
            onPaid?.({
              orderId: body.orderId,
              orderIds: body.orderIds,
              batch: body.batch,
            });
          } catch (e) {
            onError?.(e instanceof Error ? e.message : "Error al confirmar el pago");
            throw e;
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => {
          onError?.("Pago cancelado. Puedes intentarlo de nuevo cuando quieras.");
        }}
        onError={() => {
          onError?.("Ocurrió un error con PayPal. Intenta de nuevo.");
        }}
      />
      {isPending ? <p className="mt-2 text-xs text-neutral-500">Cargando formulario de pago…</p> : null}
    </div>
  );
}
