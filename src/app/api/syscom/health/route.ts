import { NextResponse } from "next/server";

import { isSyscomConfigured } from "@/lib/syscom/config";
import { syscomListCategories } from "@/lib/syscom/products";

export const runtime = "nodejs";

/** Comprueba credenciales Syscom (OAuth + categorías). */
export async function GET() {
  if (!isSyscomConfigured()) {
    return NextResponse.json({
      ok: false,
      configured: false,
      error: "syscom_not_configured",
      hint: "SYSCOM_CLIENT_ID y SYSCOM_CLIENT_SECRET en .env / Vercel",
    });
  }

  try {
    const categories = await syscomListCategories();
    return NextResponse.json({
      ok: true,
      configured: true,
      connected: true,
      categoriesSample: categories.slice(0, 5).map((c) => ({ id: c.id, nombre: c.nombre })),
      categoriesCount: categories.length,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        connected: false,
        error: e instanceof Error ? e.message : "syscom_error",
      },
      { status: 502 },
    );
  }
}
