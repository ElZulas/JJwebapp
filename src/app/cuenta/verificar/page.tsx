import Link from "next/link";
import { Suspense } from "react";

import { VerificarCorreoClient } from "./verificar-correo-client";

export const metadata = {
  title: "Verificar correo",
};

export default function VerificarCorreoPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-center text-sm font-semibold text-brand-600 hover:underline">
        ← Volver al sitio
      </Link>
      <Suspense fallback={<p className="text-center text-neutral-600">Cargando…</p>}>
        <VerificarCorreoClient />
      </Suspense>
    </div>
  );
}
