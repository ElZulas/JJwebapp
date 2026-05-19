import type { Firestore } from "firebase-admin/firestore";

import { isSyscomConfigured } from "@/lib/syscom/config";

import { fetchActiveProductById } from "./catalog-firestore";
import { fetchProductFromSyscomDocId } from "./catalog-syscom-live";
import { isFirestoreQuotaError } from "./firestore-errors";
import type { ShopProduct } from "./types";

/** Precio para pedidos: Firestore primero; si cuota agotada, Syscom por id. */
export async function resolveProductForOrder(db: Firestore, productId: string): Promise<ShopProduct | null> {
  try {
    const fromDb = await fetchActiveProductById(db, productId);
    if (fromDb) return fromDb;
  } catch (e) {
    if (!isFirestoreQuotaError(e)) throw e;
  }

  if (isSyscomConfigured()) {
    return fetchProductFromSyscomDocId(productId);
  }
  return null;
}
