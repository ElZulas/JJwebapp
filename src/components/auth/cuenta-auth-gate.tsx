"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/auth-context";

export function CuentaAuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/cuenta/entrar?next=/cuenta/perfil");
      return;
    }
    if (!user.emailVerified) {
      router.replace("/cuenta/verificar?next=/cuenta/perfil");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-neutral-50 text-neutral-600 dark:bg-neutral-950 dark:text-neutral-400">
        Verificando sesión…
      </div>
    );
  }

  if (!user?.emailVerified) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 bg-neutral-50 px-4 text-center dark:bg-neutral-950">
        <p className="text-neutral-700 dark:text-neutral-300">Redirigiendo…</p>
        <Link className="text-sm font-semibold text-brand-600 underline" href="/cuenta/entrar?next=/cuenta/perfil">
          Iniciar sesión
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
