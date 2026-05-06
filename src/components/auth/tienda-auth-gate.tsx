"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/auth-context";

/**
 * Obliga cuenta verificada para `/tienda` salvo `/tienda/pago/*` (PayPal return).
 * Con `NEXT_PUBLIC_ALLOW_UNVERIFIED_SHOP=true` no redirige a verificación (solo emergencia/dev).
 */
function allowUnverifiedShopPublic(): boolean {
  const v = process.env.NEXT_PUBLIC_ALLOW_UNVERIFIED_SHOP?.trim();
  return v === "1" || v === "true";
}

export function TiendaAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const bypass = pathname?.startsWith("/tienda/pago") ?? false;
  const skipEmailCheck = allowUnverifiedShopPublic();

  useEffect(() => {
    if (loading || bypass) return;

    const nextDest = pathname ?? "/tienda";

    if (!user) {
      router.replace(`/cuenta/entrar?next=${encodeURIComponent(nextDest)}`);
      return;
    }

    if (!skipEmailCheck && !user.emailVerified) {
      router.replace(`/cuenta/verificar?next=${encodeURIComponent(nextDest)}`);
    }
  }, [user, loading, bypass, skipEmailCheck, router, pathname]);

  if (bypass) return <>{children}</>;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-neutral-50 px-4 text-neutral-600">
        Verificando sesión…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 bg-neutral-50 px-4 text-center">
        <p className="text-neutral-700">Redirigiendo al inicio de sesión…</p>
        <Link className="text-sm font-semibold text-brand-600 underline" href="/cuenta/entrar?next=/tienda">
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  if (!skipEmailCheck && !user.emailVerified) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 bg-neutral-50 px-4 text-center">
        <p className="text-neutral-700">Necesitamos confirmar tu correo…</p>
        <Link className="text-sm font-semibold text-brand-600 underline" href={`/cuenta/verificar?next=${encodeURIComponent(pathname ?? "/tienda")}`}>
          Ir a verificación
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
