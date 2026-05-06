"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { sendEmailVerification } from "firebase/auth";

import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/button";
import { getFirebaseAuthClient } from "@/lib/firebase/auth-client";

export function VerificarCorreoClient() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/tienda";

  const { user, loading, logout, reloadProfile } = useAuth();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resend = useCallback(async () => {
    const auth = getFirebaseAuthClient();
    const u = auth?.currentUser;
    if (!u) return;
    setBusy(true);
    setMsg(null);
    try {
      await sendEmailVerification(u);
      setMsg("Te enviamos otro correo. Revisa spam si no lo ves.");
    } catch (e: unknown) {
      const code =
        e && typeof e === "object" && "code" in e ? String((e as { code: string }).code) : "";
      if (code === "auth/too-many-requests") setMsg("Demasiados intentos. Espera unos minutos.");
      else setMsg(e instanceof Error ? e.message : "No se pudo reenviar.");
    } finally {
      setBusy(false);
    }
  }, []);

  const recheck = useCallback(async () => {
    setBusy(true);
    setMsg(null);
    try {
      await reloadProfile();
      const auth = getFirebaseAuthClient();
      if (auth?.currentUser?.emailVerified) {
        router.replace(next);
        return;
      }
      setMsg("Aún no figura como verificado. Abre el enlace del último correo e intenta otra vez.");
    } finally {
      setBusy(false);
    }
  }, [reloadProfile, router, next]);

  if (loading) {
    return <p className="text-center text-neutral-600">Cargando…</p>;
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <p className="text-neutral-800">No hay sesión activa.</p>
        <Button className="mt-6 w-full" href={`/cuenta/entrar?next=${encodeURIComponent(next)}`} variant="primary">
          Iniciar sesión
        </Button>
      </div>
    );
  }

  if (user.emailVerified) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-8 text-center shadow-sm">
        <p className="font-semibold text-emerald-900">Correo verificado</p>
        <Button className="mt-6 w-full" href={next} variant="primary">
          Continuar
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
      <h1 className="text-center text-xl font-semibold text-neutral-950">Confirma tu correo</h1>
      <p className="mt-3 text-center text-sm text-neutral-600">
        Enviamos un enlace a <strong className="text-neutral-800">{user.email}</strong>. Haz clic en el enlace para activar la
        cuenta; hasta entonces no podrás usar la tienda ni crear pedidos.
      </p>

      {msg ? <p className="mt-4 text-center text-sm text-neutral-700">{msg}</p> : null}

      <div className="mt-6 flex flex-col gap-3">
        <Button type="button" className="w-full" variant="primary" disabled={busy} onClick={() => void recheck()}>
          {busy ? "Comprobando…" : "Ya verifiqué mi correo"}
        </Button>
        <Button type="button" className="w-full" variant="ghost" disabled={busy} onClick={() => void resend()}>
          Reenviar correo
        </Button>
        <button
          type="button"
          className="text-center text-sm font-semibold text-neutral-500 underline decoration-neutral-400"
          onClick={() => void logout().then(() => router.replace("/cuenta/entrar"))}
        >
          Cerrar sesión y usar otro correo
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-neutral-500">
        En Firebase puedes personalizar la plantilla en{" "}
        <strong className="text-neutral-700">Authentication → Templates → Verificación de correo</strong>. Si antes no
        llegó el correo, configura SMTP/plantillas y reenvía; como administrador del proyecto también puedes marcar el
        usuario como verificado en{" "}
        <strong className="text-neutral-700">Authentication → Users</strong>. Con la API del servidor configurada (
        <code className="text-neutral-600">ACCOUNT_EMAIL_RECOVERY_SECRET</code> + cuenta de servicio), un POST a{" "}
        <code className="text-neutral-600">/api/cuentas/recovery/mark-email-verified</code> con{" "}
        <code className="text-neutral-600">Authorization: Bearer</code> del usuario y cabecera{" "}
        <code className="text-neutral-600">X-Recovery-Secret</code> actualiza la verificación.
      </p>

      <p className="mt-4 text-center text-sm">
        <Link href="/" className="font-semibold text-brand-600 hover:underline">
          Volver al inicio
        </Link>
      </p>
    </div>
  );
}
