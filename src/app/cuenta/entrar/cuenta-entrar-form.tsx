"use client";

import { sendEmailVerification } from "firebase/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/button";
import { getFirebaseAuthClient } from "@/lib/firebase/auth-client";

export function CuentaEntrarForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/tienda";

  const { login, register, user, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goNextVerified = useCallback(() => router.replace(next), [router, next]);
  const goVerify = useCallback(() => router.replace(`/cuenta/verificar?next=${encodeURIComponent(next)}`), [router, next]);

  useEffect(() => {
    if (loading || !user?.emailVerified) return;
    goNextVerified();
  }, [loading, user, goNextVerified]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!email.trim() || password.length < 6) {
        setError("Correo y contraseña (mín. 6 caracteres) son obligatorios.");
        return;
      }
      if (mode === "register" && password !== password2) {
        setError("Las contraseñas no coinciden.");
        return;
      }
      setBusy(true);
      try {
        if (mode === "login") {
          await login(email, password);
          const au = getFirebaseAuthClient()?.currentUser;
          if (au && !au.emailVerified) {
            goVerify();
            return;
          }
          goNextVerified();
        } else {
          await register(email, password);
          const au = getFirebaseAuthClient()?.currentUser;
          if (au && !au.emailVerified) {
            await sendEmailVerification(au);
          }
          goVerify();
        }
      } catch (err: unknown) {
        const code =
          err && typeof err === "object" && "code" in err ? String((err as { code: string }).code) : "";
        if (code === "auth/email-already-in-use") setError("Ese correo ya está registrado. Inicia sesión.");
        else if (code === "auth/invalid-credential" || code === "auth/wrong-password")
          setError("Correo o contraseña incorrectos.");
        else if (code === "auth/invalid-email") setError("Correo no válido.");
        else if (code === "auth/weak-password") setError("Contraseña muy débil.");
        else setError(err instanceof Error ? err.message : "Error");
      } finally {
        setBusy(false);
      }
    },
    [email, password, password2, mode, login, register, goNextVerified, goVerify],
  );

  if (loading) {
    return <p className="text-center text-neutral-600">Verificando sesión…</p>;
  }

  if (user) {
    if (!user.emailVerified) {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-8 text-center shadow-sm">
          <p className="font-semibold text-amber-950">Correo sin confirmar</p>
          <p className="mt-2 text-sm text-amber-900">{user.email}</p>
          <Button className="mt-6 w-full" variant="primary" href={`/cuenta/verificar?next=${encodeURIComponent(next)}`}>
            Verificar correo
          </Button>
        </div>
      );
    }
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <p className="font-semibold text-neutral-900">Ya iniciaste sesión</p>
        <p className="mt-2 text-sm text-neutral-600">{user.email}</p>
        <p className="mt-4 text-sm text-neutral-500">Redirigiendo a la tienda…</p>
        <Button className="mt-4 w-full" variant="primary" href={next}>
          Ir a la tienda ahora
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-semibold text-neutral-950">Cuenta JJ Hermanos</h1>
      <p className="mt-2 text-center text-sm text-neutral-600">
        Necesitas cuenta para ver la tienda y tus pedidos.
      </p>

      <div className="mt-6 flex rounded-xl bg-neutral-100 p-1">
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
            mode === "login" ? "bg-white shadow-sm text-neutral-900" : "text-neutral-600"
          }`}
          onClick={() => setMode("login")}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
            mode === "register" ? "bg-white shadow-sm text-neutral-900" : "text-neutral-600"
          }`}
          onClick={() => setMode("register")}
        >
          Registro
        </button>
      </div>

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="text-sm font-semibold text-neutral-800">Correo</label>
          <input
            type="email"
            autoComplete="email"
            required
            className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm outline-none ring-brand-500/20 focus:border-brand-500 focus:ring-4"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-neutral-800">Contraseña</label>
          <input
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm outline-none ring-brand-500/20 focus:border-brand-500 focus:ring-4"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {mode === "register" ? (
          <div>
            <label className="text-sm font-semibold text-neutral-800">Confirmar contraseña</label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm outline-none ring-brand-500/20 focus:border-brand-500 focus:ring-4"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
            />
          </div>
        ) : null}

        {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

        <Button type="submit" className="w-full" variant="primary" disabled={busy}>
          {busy ? "Procesando…" : mode === "login" ? "Entrar" : "Crear cuenta"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-neutral-500">
        Tras registrarte enviamos un <strong className="text-neutral-700">correo de verificación</strong>. En Firebase:{" "}
        <strong className="text-neutral-700">Authentication → Sign-in method → Email</strong> y plantillas de verificación.
      </p>

      <p className="mt-4 text-center text-sm">
        <Link className="font-semibold text-brand-600 hover:underline" href="/">
          Volver al inicio
        </Link>
      </p>
    </div>
  );
}
