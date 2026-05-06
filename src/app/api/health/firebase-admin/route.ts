import { NextResponse } from "next/server";

import { getFirebaseAdminHealth } from "@/lib/firebase/admin";

export const runtime = "nodejs";

/** Diagnóstico sin secretos: comprueba que Admin SDK puede cargar credenciales y que coinciden con NEXT_PUBLIC. */
export async function GET() {
  const h = getFirebaseAdminHealth();
  const ok = h.adminCredentialsLoadOk && h.projectsMatch !== false;
  return NextResponse.json({ ok, ...h });
}
