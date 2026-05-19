import { getAdminFirestore } from "@/lib/firebase/admin";

import { isSyscomConfigured } from "@/lib/syscom/config";

import { listActiveProducts, listDemoProductsLocal, syncDemoProductsIfNeeded } from "./catalog-firestore";
import type { ShopProduct } from "./types";

export async function loadShopProducts(): Promise<ShopProduct[]> {
  const db = getAdminFirestore();
  if (!db) {
    return isSyscomConfigured() ? [] : listDemoProductsLocal();
  }

  await syncDemoProductsIfNeeded(db);
  return listActiveProducts(db);
}
