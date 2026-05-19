import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { revalidateShopProductsCache } from "@/lib/shop/load-products";
import { syscomSyncSecret } from "@/lib/syscom/config";
import { syncSyscomCatalogToFirestore } from "@/lib/syscom/sync-catalog";

export const runtime = "nodejs";

const bodySchema = z
  .object({
    categoria: z.string().optional(),
    marca: z.string().optional(),
    busqueda: z.string().optional(),
    maxPages: z.number().int().min(1).max(20).optional(),
    productIds: z.array(z.string()).optional(),
  })
  .optional();

function unauthorized() {
  return NextResponse.json(
    {
      ok: false,
      error: "forbidden",
      hint: "Cabecera X-Syscom-Sync-Secret o define SYSCOM_SYNC_SECRET (mín. 16 caracteres).",
    },
    { status: 403 },
  );
}

/**
 * Importa/actualiza productos Syscom → Firestore `products`.
 * POST con cabecera `X-Syscom-Sync-Secret` (mismo valor que SYSCOM_SYNC_SECRET).
 */
export async function POST(req: Request) {
  const expected = syscomSyncSecret();
  if (!expected) {
    return NextResponse.json(
      {
        ok: false,
        error: "sync_secret_not_configured",
        hint: "SYSCOM_SYNC_SECRET en .env (mín. 16 caracteres).",
      },
      { status: 503 },
    );
  }

  const provided = req.headers.get("x-syscom-sync-secret")?.trim();
  if (!provided || provided !== expected) return unauthorized();

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "firestore_not_configured", hint: "Firebase Admin en servidor" },
      { status: 503 },
    );
  }

  let override: z.infer<typeof bodySchema> = undefined;
  try {
    const raw = await req.json().catch(() => null);
    if (raw && typeof raw === "object") {
      const parsed = bodySchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
      }
      override = parsed.data;
    }
  } catch {
    /* body vacío: usa variables de entorno */
  }

  const result = await syncSyscomCatalogToFirestore(db, override ?? undefined);
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  await revalidateShopProductsCache();

  return NextResponse.json(result);
}
