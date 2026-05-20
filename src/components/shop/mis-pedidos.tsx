"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/button";
import { PayPalCheckoutButtons } from "@/components/shop/paypal-checkout-buttons";
import { requestPaypalOrderId } from "@/lib/paypal/create-order-client";
import { formatPriceMxn } from "@/lib/shop/format-price";
import { formatOrderLabel } from "@/lib/shop/order-id-format";

import { useAuth } from "@/components/auth/auth-context";

type Row = {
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

type OrderLine = {
  name: string;
  sku: string;
  qty: number;
  unitPriceMxn: number;
  lineTotalMxn: number;
};

type OrderDetail = {
  lines: OrderLine[];
  delivered: boolean;
  deliveredAt: number | null;
  customerEmail: string | null;
};

function badgeForRow(r: Row): { label: string; className: string } {
  if (r.cancelled) {
    return { label: "Cancelado", className: "bg-neutral-200 text-neutral-700" };
  }
  if (r.delivered) {
    return { label: "Entregado", className: "bg-sky-100 text-sky-950" };
  }
  if (r.cancelRequested && r.paid) {
    return { label: "Cancelación en revisión", className: "bg-orange-100 text-orange-950" };
  }
  if (r.paid) {
    return { label: "Pagado", className: "bg-emerald-100 text-emerald-900" };
  }
  if (r.status === "awaiting_payment") {
    return { label: "Pendiente de pago", className: "bg-amber-100 text-amber-900" };
  }
  return { label: r.status, className: "bg-neutral-200 text-neutral-800" };
}

function cancelErrorMessage(error: string): string {
  if (error === "cannot_cancel_delivered") return "Este pedido ya fue entregado y no se puede cancelar aquí.";
  if (error === "order_not_found") return "El pedido ya no existe.";
  if (error === "forbidden") return "Este pedido no es de tu cuenta.";
  return "No se pudo procesar la solicitud.";
}

export function MisPedidos() {
  const { user, getIdToken, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErr, setDetailErr] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [paypalBusy, setPaypalBusy] = useState(false);
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const [paySuccess, setPaySuccess] = useState<string | null>(null);
  const [cancelBusyId, setCancelBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setErr(null);
    setLoading(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Sin token de sesión");
      const res = await fetch("/api/shop/orders/mine", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { ok?: boolean; orders?: Row[]; error?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "email_not_verified") {
          throw new Error("Confirma tu correo (cuenta → verificar) para ver tus pedidos.");
        }
        throw new Error("No se pudieron cargar los pedidos");
      }
      setRows(data.orders ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [user, getIdToken]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }
    void load();
  }, [authLoading, user, load]);

  const pendingIds = useMemo(
    () =>
      (rows ?? [])
        .filter((r) => !r.paid && !r.cancelled && r.status === "awaiting_payment")
        .map((r) => r.id),
    [rows],
  );
  const pendingTotal = useMemo(
    () =>
      (rows ?? [])
        .filter((r) => !r.paid && !r.cancelled && r.status === "awaiting_payment")
        .reduce((a, r) => a + r.subtotalMxn, 0),
    [rows],
  );

  const cancelOrder = useCallback(
    async (orderId: string, paid: boolean) => {
      const label = paid ? "cancelación y reembolso" : "cancelación del pedido";
      const ok = window.confirm(
        paid
          ? "¿Solicitar cancelación y devolución? El taller revisará tu pedido pagado; el reembolso puede tardar unos días hábiles."
          : "¿Cancelar este pedido? No se ha pagado; se cancelará de inmediato.",
      );
      if (!ok) return;

      setPayMsg(null);
      setPaySuccess(null);
      setCancelBusyId(orderId);
      try {
        const token = await getIdToken();
        if (!token) throw new Error("Sesión expirada.");
        const res = await fetch(`/api/shop/orders/${encodeURIComponent(orderId)}/cancel`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { ok?: boolean; error?: string; message?: string; mode?: string };
        if (!res.ok || !data.ok) {
          throw new Error(cancelErrorMessage(data.error ?? ""));
        }
        setPaySuccess(data.message ?? (paid ? "Solicitud de cancelación registrada." : "Pedido cancelado."));
        void load();
      } catch (e) {
        setPayMsg(e instanceof Error ? e.message : `No se pudo completar la ${label}.`);
      } finally {
        setCancelBusyId(null);
      }
    },
    [getIdToken, load],
  );

  const toggleDetail = useCallback(
    async (orderId: string) => {
      setPayMsg(null);
      if (expandedId === orderId) {
        setExpandedId(null);
        setDetail(null);
        setDetailErr(null);
        return;
      }
      setExpandedId(orderId);
      setDetail(null);
      setDetailErr(null);
      setDetailLoading(true);
      try {
        const token = await getIdToken();
        if (!token) throw new Error("Sin sesión");
        const res = await fetch(`/api/shop/orders/${encodeURIComponent(orderId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          order?: {
            lines?: OrderLine[];
            delivered?: boolean;
            deliveredAt?: number | null;
            customerEmail?: string | null;
          };
          error?: string;
        };
        if (!res.ok || !data.ok) {
          if (data.error === "email_not_verified") throw new Error("Correo no verificado.");
          throw new Error("No se pudo cargar el pedido");
        }
        const o = data.order;
        const ce =
          typeof o?.customerEmail === "string" && o.customerEmail.trim() ? o.customerEmail.trim() : null;
        setDetail({
          lines: o?.lines ?? [],
          delivered: Boolean(o?.delivered),
          deliveredAt: o?.deliveredAt ?? null,
          customerEmail: ce,
        });
      } catch (e) {
        setDetailErr(e instanceof Error ? e.message : "Error");
      } finally {
        setDetailLoading(false);
      }
    },
    [expandedId, getIdToken],
  );

  const createPaypalOrderForOne = useCallback(
    async (orderId: string, fetchToken: () => Promise<string | null>) => {
      setPayMsg(null);
      setPaySuccess(null);
      const token = await fetchToken();
      if (!token) throw new Error("Sesión expirada.");
      return requestPaypalOrderId(token, { orderId });
    },
    [],
  );

  const createPaypalOrderForAll = useCallback(
    async (fetchToken: () => Promise<string | null>) => {
      if (pendingIds.length === 0) throw new Error("No hay pedidos pendientes.");
      setPayMsg(null);
      setPaySuccess(null);
      const token = await fetchToken();
      if (!token) throw new Error("Sesión expirada.");
      return requestPaypalOrderId(token, { orderIds: pendingIds });
    },
    [pendingIds],
  );

  const handlePaid = useCallback(
    (result: { orderId?: string; orderIds?: string[]; batch?: boolean }) => {
      setPayMsg(null);
      if (result.batch && result.orderIds?.length) {
        setPaySuccess(`Pago recibido: ${result.orderIds.length} pedido(s) marcados como pagados.`);
      } else if (result.orderId) {
        setPaySuccess(`Pago recibido. Pedido ${result.orderId} pagado.`);
      } else {
        setPaySuccess("Pago recibido correctamente.");
      }
      void load();
    },
    [load],
  );

  if (authLoading || loading) {
    return <p className="text-sm text-neutral-600">Cargando pedidos…</p>;
  }

  if (err) {
    return <p className="text-sm text-red-600">{err}</p>;
  }

  if (!rows?.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-5 text-sm text-neutral-600">
        <p className="font-medium text-neutral-800">Aún no tienes pedidos con esta cuenta.</p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          Los pedidos creados <strong className="text-neutral-700">antes</strong> de iniciar sesión no tienen{" "}
          <code className="rounded bg-neutral-100 px-1">userId</code> y no aparecen aquí; vuelve a armar el carrito y crea un pedido ya
          autenticado.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {payMsg ? <p className="text-sm font-medium text-red-600">{payMsg}</p> : null}
      {paySuccess ? <p className="text-sm font-medium text-emerald-700">{paySuccess}</p> : null}

      {pendingIds.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="text-sm text-amber-950">
            <p className="font-semibold">Tienes {pendingIds.length} pedido(s) sin pagar</p>
            <p className="mt-1 text-xs text-amber-900/90">
              Total combinado: {formatPriceMxn(pendingTotal)} · ventana emergente en español (PayPal o tarjeta).
            </p>
          </div>
          <div className="w-full max-w-md shrink-0 sm:w-auto">
            <PayPalCheckoutButtons
              disabled={paypalBusy}
              getIdToken={getIdToken}
              createPaypalOrder={createPaypalOrderForAll}
              onBusyChange={setPaypalBusy}
              onError={(msg) => setPayMsg(msg)}
              onPaid={handlePaid}
            />
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {rows.map((r) => {
          const canPay = !r.paid && !r.cancelled && r.status === "awaiting_payment";
          const canCancelUnpaid = canPay;
          const canRequestRefund = r.paid && !r.delivered && !r.cancelRequested;
          const showPaidCancelHint = r.paid && !r.delivered && r.cancelRequested;
          const open = expandedId === r.id;
          const badge = badgeForRow(r);
          return (
            <div key={r.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-sm font-semibold text-brand-700">{formatOrderLabel(r.id)}</div>
                  {r.customerEmail ? (
                    <div className="mt-0.5 truncate text-xs text-neutral-600" title={r.customerEmail}>
                      Correo: <span className="font-medium text-neutral-800">{r.customerEmail}</span>
                    </div>
                  ) : (
                    <div className="mt-0.5 text-xs text-neutral-400">Correo: —</div>
                  )}
                  <div className="mt-1 font-semibold text-neutral-900">{formatPriceMxn(r.subtotalMxn)}</div>
                  <div className="text-xs text-neutral-500">
                    Pedido: {r.createdAtMs ? new Date(r.createdAtMs).toLocaleString("es-MX") : "—"}
                    {r.delivered && r.deliveredAtMs ? (
                      <>
                        {" · "}
                        <span className="font-medium text-sky-800">
                          Entregado{" "}
                          {new Date(r.deliveredAtMs).toLocaleString("es-MX", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}>
                    {badge.label}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    className="!text-neutral-700 ring-1 ring-neutral-200"
                    onClick={() => void toggleDetail(r.id)}
                  >
                    {open ? "Ocultar" : "Ver detalle"}
                  </Button>
                  {canPay ? (
                    <div className="w-full min-w-[200px] max-w-[220px] sm:w-auto">
                      <PayPalCheckoutButtons
                        disabled={paypalBusy || cancelBusyId !== null}
                        getIdToken={getIdToken}
                        createPaypalOrder={(fetchToken) => createPaypalOrderForOne(r.id, fetchToken)}
                        onBusyChange={setPaypalBusy}
                        onError={(msg) => setPayMsg(msg)}
                        onPaid={handlePaid}
                      />
                    </div>
                  ) : null}
                  {canCancelUnpaid ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="!text-red-700 ring-1 ring-red-200"
                      disabled={cancelBusyId !== null || paypalBusy}
                      onClick={() => void cancelOrder(r.id, false)}
                    >
                      {cancelBusyId === r.id ? "Cancelando…" : "Cancelar pedido"}
                    </Button>
                  ) : null}
                  {canRequestRefund ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="!text-orange-800 ring-1 ring-orange-200"
                      disabled={cancelBusyId !== null}
                      onClick={() => void cancelOrder(r.id, true)}
                    >
                      {cancelBusyId === r.id ? "Enviando…" : "Solicitar cancelación"}
                    </Button>
                  ) : null}
                </div>
              </div>
              {open ? (
                <div className="border-t border-neutral-100 bg-neutral-50 px-4 py-3 text-xs">
                  {detailLoading ? (
                    <p className="text-neutral-600">Cargando líneas…</p>
                  ) : detailErr ? (
                    <p className="text-red-600">{detailErr}</p>
                  ) : detail ? (
                    <>
                      {showPaidCancelHint ? (
                        <p className="mb-3 rounded-lg bg-orange-50 px-3 py-2 text-orange-950">
                          Solicitud de cancelación en revisión. El taller gestionará la devolución; el reembolso puede
                          tardar unos días hábiles.
                        </p>
                      ) : null}
                      {detail.customerEmail ? (
                        <p className="mb-2 text-neutral-700">
                          Cliente / correo: <span className="font-semibold">{detail.customerEmail}</span>
                        </p>
                      ) : null}
                      {detail.delivered ? (
                        <p className="mb-3 font-medium text-sky-900">
                          Entrega completada
                          {detail.deliveredAt
                            ? ` · ${new Date(detail.deliveredAt).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}`
                            : ""}
                          .
                        </p>
                      ) : r.paid ? (
                        <p className="mb-3 text-neutral-700">
                          Pago confirmado. Cuando el taller marque la entrega, verás aquí el estado &quot;Entregado&quot;.
                        </p>
                      ) : null}
                      {detail.lines.length > 0 ? (
                        <ul className="space-y-2">
                          {detail.lines.map((ln, idx) => (
                            <li key={`${ln.sku}-${idx}`} className="flex justify-between gap-2">
                              <span className="text-neutral-800">
                                {ln.name} <span className="text-neutral-500">×{ln.qty}</span>
                              </span>
                              <span className="shrink-0 font-medium">{formatPriceMxn(ln.lineTotalMxn)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-neutral-600">Sin líneas en este pedido.</p>
                      )}
                    </>
                  ) : (
                    <p className="text-neutral-600">Sin datos.</p>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <Button type="button" variant="ghost" className="w-full text-sm ring-1 ring-neutral-200" onClick={() => void load()}>
        Actualizar lista
      </Button>
    </div>
  );
}
