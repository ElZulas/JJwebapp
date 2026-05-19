"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/button";
import { Container } from "@/components/container";
import type { AccountProfile, ShippingAddress } from "@/lib/cuentas/profile-types";
import { emptyShipping } from "@/lib/cuentas/profile-types";

const inputClass =
  "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm outline-none ring-brand-500/30 focus:border-brand-500 focus:ring-2 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100";

export function PerfilForm() {
  const { user, getIdToken, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [shipping, setShipping] = useState<ShippingAddress>(emptyShipping());

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Inicia sesión para ver tu perfil.");
      const res = await fetch("/api/cuentas/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { ok?: boolean; profile?: AccountProfile; error?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "email_not_verified") throw new Error("Verifica tu correo antes de editar el perfil.");
        throw new Error(data.error ?? "No se pudo cargar el perfil");
      }
      const p = data.profile;
      if (p) {
        setDisplayName(p.displayName ?? "");
        setPhone(p.phone ?? "");
        setShipping(p.shipping ? { ...emptyShipping(), ...p.shipping } : emptyShipping());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de red");
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const onSave = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      setError(null);
      setSuccess(null);
      try {
        const token = await getIdToken();
        if (!token) throw new Error("Sesión expirada.");
        const res = await fetch("/api/cuentas/profile", {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ displayName, phone, shipping }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          throw new Error(data.error ?? "No se pudo guardar");
        }
        setSuccess("Perfil actualizado.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al guardar");
      } finally {
        setSaving(false);
      }
    },
    [displayName, phone, shipping, getIdToken],
  );

  const setShip = (key: keyof ShippingAddress, value: string) => {
    setShipping((s) => ({ ...s, [key]: value }));
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-neutral-600 dark:text-neutral-400">
        Cargando perfil…
      </div>
    );
  }

  return (
    <div className="bg-neutral-50 pb-20 pt-10 dark:bg-neutral-950 sm:pt-14">
      <Container className="max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">Cuenta</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">Mi perfil</h1>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Correo de acceso: <span className="font-medium text-neutral-800 dark:text-neutral-200">{user?.email}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href="/tienda" variant="ghost" className="!text-neutral-700 ring-1 ring-neutral-200 dark:!text-neutral-200 dark:ring-neutral-600">
              Tienda
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="!text-neutral-700 ring-1 ring-neutral-200 dark:!text-neutral-200 dark:ring-neutral-600"
              onClick={() => void logout().then(() => (window.location.href = "/cuenta/entrar"))}
            >
              Salir
            </Button>
          </div>
        </div>

        <form onSubmit={(e) => void onSave(e)} className="mt-8 space-y-8">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            <h2 className="text-lg font-semibold text-neutral-950 dark:text-white">Datos personales</h2>
            <label className="mt-4 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Nombre para mostrar
              <input className={inputClass} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ej. Juan Pérez" />
            </label>
            <label className="mt-4 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Celular / WhatsApp
              <input
                className={inputClass}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. 999 123 4567"
                inputMode="tel"
                autoComplete="tel"
              />
            </label>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            <h2 className="text-lg font-semibold text-neutral-950 dark:text-white">Dirección de envío</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">Se usará para cotizaciones y entregas de pedidos.</p>
            <label className="mt-4 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              A nombre de
              <input className={inputClass} value={shipping.attention ?? ""} onChange={(e) => setShip("attention", e.target.value)} />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 sm:col-span-2">
                Calle
                <input className={inputClass} value={shipping.street ?? ""} onChange={(e) => setShip("street", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                No. exterior
                <input className={inputClass} value={shipping.exterior ?? ""} onChange={(e) => setShip("exterior", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                No. interior
                <input className={inputClass} value={shipping.interior ?? ""} onChange={(e) => setShip("interior", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 sm:col-span-2">
                Colonia
                <input className={inputClass} value={shipping.colony ?? ""} onChange={(e) => setShip("colony", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                C.P.
                <input className={inputClass} value={shipping.postalCode ?? ""} onChange={(e) => setShip("postalCode", e.target.value)} inputMode="numeric" />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Ciudad
                <input className={inputClass} value={shipping.city ?? ""} onChange={(e) => setShip("city", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Estado
                <input className={inputClass} value={shipping.state ?? ""} onChange={(e) => setShip("state", e.target.value)} />
              </label>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                País
                <input className={inputClass} value={shipping.country ?? "México"} onChange={(e) => setShip("country", e.target.value)} />
              </label>
            </div>
          </section>

          {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
          {success ? <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{success}</p> : null}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar cambios"}
            </Button>
            <Link href="/tienda" className="inline-flex items-center text-sm font-semibold text-brand-600 hover:underline">
              Volver a la tienda
            </Link>
          </div>
        </form>
      </Container>
    </div>
  );
}
