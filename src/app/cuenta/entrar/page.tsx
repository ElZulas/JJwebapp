import Link from "next/link";
import { Suspense } from "react";

import { CuentaEntrarForm } from "./cuenta-entrar-form";

export const metadata = {
  title: "Entrar • Cuenta",
};

export default function CuentaEntrarPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-center text-sm font-semibold text-brand-600 hover:underline">
        ← Volver al sitio
      </Link>
      <Suspense fallback={<p className="text-center text-neutral-600">Cargando…</p>}>
        <CuentaEntrarForm />
      </Suspense>
    </div>
  );
}
