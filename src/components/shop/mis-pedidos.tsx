"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/button";
import { formatPriceMxn } from "@/lib/shop/format-price";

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
  if (r.delivered) {
    return { label: "Entregado", className: "bg-sky-100 text-sky-950" };
  }
  if (r.paid) {
    return { label: "Pagado", className: "bg-emerald-100 text-emerald-900" };
  }
  if (r.status === "awaiting_payment") {
    return { label: "Pendiente de pago", className: "bg-amber-100 text-amber-900" };
  }
  return { label: r.status, className: "bg-neutral-200 text-neutral-800" };
}

function paypalErrorFromResponse(res: Response, data: { error?: string; hint?: string; orderId?: string }): string {
  if (data.error === "paypal_not_configured") return "PayPal no está configurado en el servidor.";
  if (data.error === "email_not_verified") return "Confirma tu correo antes de pagar.";
  if (data.error === "order_not_found") return "Un pedido de la lista ya no existe o fue borrado.";
  if (data.error === "already_paid") return "Este pedido ya está pagado.";
  if (data.error === "forbidden") return "Este pedido no pertenece a tu cuenta.";
  if (res.status === 401) return "Sesión inválida. Vuelve a entrar.";
  return data.error ?? "No se pudo iniciar el pago";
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
  const [payBusyId, setPayBusyId] = useState<string | null>(null);
  const [payAllBusy, setPayAllBusy] = useState(false);
  const [payMsg, setPayMsg] = useState<string | null>(null);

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
    () => (rows ?? []).filter((r) => !r.paid && r.status === "awaiting_payment").map((r) => r.id),
    [rows],
  );
  const pendingTotal = useMemo(
    () => (rows ?? []).filter((r) => !r.paid && r.status === "awaiting_payment").reduce((a, r) => a + r.subtotalMxn, 0),
    [rows],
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

  const payOne = useCallback(
    async (orderId: string) => {
      setPayMsg(null);
      setPayBusyId(orderId);
      try {
        const token = await getIdToken();
        if (!token) throw new Error("Sesión expirada.");
        const res = await fetch("/api/paypal/create-order", {
          method: "POST",
          headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ orderId }),
        });
        const data = (await res.json()) as { ok?: boolean; approvalUrl?: string; error?: string; hint?: string };
        if (!res.ok || !data.ok) {
          throw new Error(paypalErrorFromResponse(res, data));
        }
        if (data.approvalUrl) window.location.href = data.approvalUrl;
      } catch (e) {
        setPayMsg(e instanceof Error ? e.message : "Error de red");
      } finally {
        setPayBusyId(null);
      }
    },
    [getIdToken],
  );

  const payAllPending = useCallback(async () => {
    if (pendingIds.length === 0) return;
    setPayMsg(null);
    setPayAllBusy(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Sesión expirada.");
      const res = await fetch("/api/paypal/create-batch", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderIds: pendingIds }),
      });
      const data = (await res.json()) as { ok?: boolean; approvalUrl?: string; error?: string; hint?: string };
      if (!res.ok || !data.ok) {
        throw new Error(paypalErrorFromResponse(res, data));
      }
      if (data.approvalUrl) window.location.href = data.approvalUrl;
    } catch (e) {
      setPayMsg(e instanceof Error ? e.message : "Error de red");
    } finally {
      setPayAllBusy(false);
    }
  }, [getIdToken, pendingIds]);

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

      {pendingIds.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-amber-950">
            <p className="font-semibold">Tienes {pendingIds.length} pedido(s) sin pagar</p>
            <p className="mt-1 text-xs text-amber-900/90">Total combinado: {formatPriceMxn(pendingTotal)}</p>
          </div>
          <Button
            type="button"
            variant="primary"
            className="w-full shrink-0 sm:w-auto"
            disabled={payAllBusy}
            onClick={() => void payAllPending()}
          >
            {payAllBusy ? "Abriendo PayPal…" : "Pagar todos con PayPal"}
          </Button>
        </div>
      ) : null}

      <div className="space-y-3">
        {rows.map((r) => {
          const canPay = !r.paid && r.status === "awaiting_payment";
          const open = expandedId === r.id;
          const badge = badgeForRow(r);
          return (
            <div key={r.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs text-neutral-500">{r.id}</div>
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
                    <Button
                      type="button"
                      variant="primary"
                      disabled={payBusyId !== null || payAllBusy}
                      className={payBusyId === r.id ? "opacity-70" : ""}
                      onClick={() => void payOne(r.id)}
                    >
                      {payBusyId === r.id ? "PayPal…" : "Pagar"}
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
