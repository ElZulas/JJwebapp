"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/button";
import { Container } from "@/components/container";
import { MisPedidos } from "@/components/shop/mis-pedidos";
import { PayPalCheckoutButtons } from "@/components/shop/paypal-checkout-buttons";
import { requestPaypalOrderId } from "@/lib/paypal/create-order-client";
import { formatPriceMxn } from "@/lib/shop/format-price";
import type { ShopProduct } from "@/lib/shop/types";

const CART_KEY = "jj-shop-cart-demo-v1";

type CartLine = { productId: string; sku: string; name: string; priceMxn: number; qty: number };

function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(lines: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
}

export function TiendaView({ products }: { products: ShopProduct[] }) {
  const { user, logout, getIdToken } = useAuth();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [paypalBusy, setPaypalBusy] = useState(false);
  const [paypalSuccess, setPaypalSuccess] = useState<string | null>(null);

  useEffect(() => {
    setCart(readCart());
  }, []);

  const persist = useCallback((next: CartLine[]) => {
    setCart(next);
    writeCart(next);
  }, []);

  const addOne = useCallback(
    (p: ShopProduct) => {
      const next = [...cart];
      const i = next.findIndex((l) => l.productId === p.id);
      if (i === -1) next.push({ productId: p.id, sku: p.sku, name: p.name, priceMxn: p.priceMxn, qty: 1 });
      else next[i] = { ...next[i], qty: next[i].qty + 1 };
      persist(next);
    },
    [cart, persist],
  );

  const subtotal = useMemo(() => cart.reduce((acc, l) => acc + l.priceMxn * l.qty, 0), [cart]);
  const count = useMemo(() => cart.reduce((acc, l) => acc + l.qty, 0), [cart]);

  const createOrderOnly = useCallback(async () => {
    if (cart.length === 0) return;
    setCheckoutError(null);
    setLastOrderId(null);
    setCheckoutLoading(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Sesión expirada. Vuelve a entrar.");
      const res = await fetch("/api/shop/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lines: cart.map((l) => ({ productId: l.productId, qty: l.qty })),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; orderId?: string; error?: string; hint?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "firebase_admin_not_configured") {
          throw new Error(
            data.hint ??
              "El servidor no tiene Firebase Admin (FIREBASE_SERVICE_ACCOUNT_KEY en Vercel). Revisa variables y redeploy.",
          );
        }
        if (res.status === 401) throw new Error("Sesión inválida. Entra de nuevo.");
        if (data.error === "email_not_verified") {
          throw new Error("Verifica tu correo antes de pedir.");
        }
        if (data.error === "firestore_not_configured") {
          throw new Error("Firebase Admin no configurado en el servidor. Revisa .env.");
        }
        throw new Error(data.error ?? "No se pudo crear el pedido");
      }
      setLastOrderId(data.orderId ?? null);
      persist([]);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Error de red");
    } finally {
      setCheckoutLoading(false);
    }
  }, [cart, persist, getIdToken]);

  const createPaypalOrderFromCart = useCallback(
    async (fetchToken: () => Promise<string | null>) => {
      if (cart.length === 0) throw new Error("El carrito está vacío.");
      setCheckoutError(null);
      setPaypalSuccess(null);
      setLastOrderId(null);

      const token = await fetchToken();
      if (!token) throw new Error("Sesión expirada. Vuelve a entrar.");

      const payloadLines = cart.map((l) => ({ productId: l.productId, qty: l.qty }));
      const res = await fetch("/api/shop/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lines: payloadLines }),
      });
      const data = (await res.json()) as { ok?: boolean; orderId?: string; error?: string; hint?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "firebase_admin_not_configured") {
          throw new Error(
            data.hint ??
              "El servidor no tiene Firebase Admin (FIREBASE_SERVICE_ACCOUNT_KEY en Vercel). Revisa variables y redeploy.",
          );
        }
        if (res.status === 401) throw new Error("Sesión inválida. Entra de nuevo.");
        if (data.error === "email_not_verified") throw new Error("Verifica tu correo antes de pagar.");
        if (data.error === "firestore_not_configured") {
          throw new Error("Firebase Admin no configurado en el servidor. Revisa .env.");
        }
        throw new Error(data.error ?? "No se pudo crear el pedido");
      }
      const orderId = data.orderId;
      if (!orderId) throw new Error("No se recibió el id del pedido");

      setLastOrderId(orderId);
      persist([]);

      return requestPaypalOrderId(token, { orderId });
    },
    [cart, persist],
  );

  return (
    <div className="bg-neutral-50 pb-20 pt-10 sm:pt-14">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm shadow-sm">
          <div>
            <span className="text-neutral-500">Sesión: </span>
            <span className="font-semibold text-neutral-900">{user?.email ?? "—"}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="!text-neutral-700 ring-1 ring-neutral-200"
            onClick={() => void logout().then(() => (window.location.href = "/cuenta/entrar?next=/tienda"))}
          >
            Salir
          </Button>
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">Tienda</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
              Videovigilancia y más
            </h1>
            <p className="mt-3 max-w-2xl text-pretty text-neutral-600">
              Catálogo y pedidos en <strong className="font-semibold text-neutral-800">Firestore</strong> (
              <code className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-sm">products</code>,{" "}
              <code className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-sm">orders</code>). Los precios se validan en el servidor al
              crear el pedido desde el carrito al pagar; al confirmar en la ventana de PayPal el pedido queda{" "}
              <strong className="font-semibold text-neutral-800">pagado</strong> automáticamente (sandbox o live según{" "}
              <code className="text-xs">PAYPAL_ENV</code>).
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Carrito</div>
            <div className="mt-1 text-lg font-semibold text-neutral-950">{count} artículo(s)</div>
            <div className="text-sm text-neutral-600">Subtotal {formatPriceMxn(subtotal)}</div>
          </div>
        </div>

        <section id="mis-pedidos" className="mt-10 scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-950">Mis pedidos</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Solo se listan pedidos de tu cuenta. El estado <strong className="font-medium text-neutral-800">Entregado</strong> corresponde
            al campo <strong className="font-medium text-neutral-800">delivered</strong> en Firestore (consola Firebase), cuando el servicio ya
            salió del taller.
          </p>
          <div className="mt-4">
            <MisPedidos />
          </div>
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="grid gap-5 sm:grid-cols-2">
            {products.map((p) => (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-brand-500/10 to-neutral-100">
                  <div className="relative h-28 w-28">
                    <Image src={p.imageSrc} alt="" fill className="object-contain" sizes="112px" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold text-neutral-950">{p.name}</h2>
                  {p.brand ? (
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-neutral-500">{p.brand}</p>
                  ) : null}
                  <p className="mt-2 flex-1 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                    {p.description || "Producto del catálogo JJ Hermanos."}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-lg font-bold text-brand-600">{formatPriceMxn(p.priceMxn)}</span>
                      {typeof p.stock === "number" ? (
                        <p className="text-xs text-neutral-500">{p.stock > 0 ? `${p.stock} en existencia` : "Sin stock"}</p>
                      ) : null}
                    </div>
                    <Button type="button" variant="ghost" className="!text-brand-700 ring-1 ring-brand-500/25" onClick={() => addOne(p)}>
                      Añadir
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
            <h2 className="text-lg font-semibold text-neutral-950">Resumen</h2>
            {cart.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-600">Tu carrito está vacío. Añade un producto.</p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {cart.map((line) => (
                  <li key={line.productId} className="flex justify-between gap-3">
                    <span className="text-neutral-700">
                      {line.name} <span className="text-neutral-500">×{line.qty}</span>
                    </span>
                    <span className="shrink-0 font-medium text-neutral-900">
                      {formatPriceMxn(line.priceMxn * line.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 border-t border-neutral-200 pt-4">
              <div className="flex justify-between text-sm font-semibold text-neutral-900">
                <span>Subtotal</span>
                <span>{formatPriceMxn(subtotal)}</span>
              </div>
              {checkoutError ? (
                <p className="mt-3 text-xs font-semibold text-red-600">{checkoutError}</p>
              ) : paypalSuccess ? (
                <p className="mt-3 text-xs font-semibold text-emerald-700">{paypalSuccess}</p>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                  Elige <strong className="font-medium text-neutral-700">PayPal</strong> o{" "}
                  <strong className="font-medium text-neutral-700">tarjeta débito/crédito</strong> en la ventana emergente (en
                  español). Al terminar, el pedido queda <strong className="font-medium">Pagado</strong> en Mis pedidos. También puedes{" "}
                  <strong className="font-medium">guardar sin pagar</strong> y liquidar después.
                </p>
              )}
              {lastOrderId && !paypalBusy && !paypalSuccess ? (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950">
                  Pedido pendiente de pago: <code className="break-all">{lastOrderId}</code>.{" "}
                  <a className="font-semibold text-brand-700 underline hover:no-underline" href="#mis-pedidos">
                    Ir a Mis pedidos
                  </a>
                </p>
              ) : null}
              <div className="mt-4 min-h-[88px] w-full">
                <PayPalCheckoutButtons
                  disabled={cart.length === 0 || checkoutLoading}
                  className="w-full"
                  getIdToken={getIdToken}
                  createPaypalOrder={createPaypalOrderFromCart}
                  onBusyChange={setPaypalBusy}
                  onError={(msg) => setCheckoutError(msg)}
                  onPaid={({ orderId }) => {
                    setCheckoutError(null);
                    setPaypalSuccess(
                      orderId
                        ? `¡Pago recibido! Pedido ${orderId} marcado como pagado.`
                        : "¡Pago recibido! Revisa Mis pedidos.",
                    );
                    setLastOrderId(null);
                  }}
                />
              </div>
              <Button
                type="button"
                disabled={cart.length === 0 || checkoutLoading || paypalBusy}
                variant="ghost"
                className="mt-2 w-full !text-neutral-800 ring-1 ring-neutral-200"
                onClick={() => void createOrderOnly()}
              >
                {checkoutLoading ? "Guardando…" : "Solo guardar pedido (pagar después)"}
              </Button>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
