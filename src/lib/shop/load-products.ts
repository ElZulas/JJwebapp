import { getAdminFirestore } from "@/lib/firebase/admin";

import { listActiveProducts, listDemoProductsLocal, syncDemoProductsIfNeeded } from "./catalog-firestore";
import type { ShopProduct } from "./types";

export async function loadShopProducts(): Promise<ShopProduct[]> {
  const db = getAdminFirestore();
  if (!db) return listDemoProductsLocal();

  await syncDemoProductsIfNeeded(db);
  return listActiveProducts(db);
}
