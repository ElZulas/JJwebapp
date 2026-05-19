import { unstable_cache } from "next/cache";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { isSyscomConfigured } from "@/lib/syscom/config";

import { listActiveProducts, listDemoProductsLocal, syncDemoProductsIfNeeded } from "./catalog-firestore";
import { listProductsFromSnapshotFile } from "./catalog-snapshot";
import { listProductsFromSyscomLive } from "./catalog-syscom-live";
import { isFirestoreQuotaError } from "./firestore-errors";
import type { ShopProduct } from "./types";

export type ShopCatalogSource = "firestore" | "snapshot" | "syscom" | "demo";

export type ShopCatalogLoadResult = {
  products: ShopProduct[];
  source: ShopCatalogSource;
  quotaExceeded?: boolean;
};

function shopCacheSeconds(): number {
  const n = Number.parseInt(process.env.SHOP_CACHE_SECONDS ?? "900", 10);
  return Number.isFinite(n) && n >= 0 ? n : 900;
}

function catalogSourceMode(): string {
  return (process.env.SHOP_CATALOG_SOURCE?.trim() || "auto").toLowerCase();
}

async function loadFromFirestore(db: NonNullable<ReturnType<typeof getAdminFirestore>>): Promise<ShopProduct[]> {
  if (!isSyscomConfigured()) {
    await syncDemoProductsIfNeeded(db);
  }
  return listActiveProducts(db);
}

async function loadFallbackCatalog(): Promise<{ products: ShopProduct[]; source: ShopCatalogSource }> {
  const snapshot = await listProductsFromSnapshotFile();
  if (snapshot.length > 0) {
    return { products: snapshot, source: "snapshot" };
  }

  if (isSyscomConfigured()) {
    const live = await listProductsFromSyscomLive();
    if (live.length > 0) {
      return { products: live, source: "syscom" };
    }
  }

  return { products: [], source: "syscom" };
}

async function loadShopProductsUncached(): Promise<ShopCatalogLoadResult> {
  const mode = catalogSourceMode();
  const db = getAdminFirestore();

  if (mode === "syscom") {
    const { products, source } = await loadFallbackCatalog();
    return { products, source, quotaExceeded: products.length === 0 };
  }

  if (!db) {
    if (isSyscomConfigured()) {
      const { products, source } = await loadFallbackCatalog();
      return { products, source };
    }
    return { products: listDemoProductsLocal(), source: "demo" };
  }

  if (mode === "snapshot") {
    const products = await listProductsFromSnapshotFile();
    if (products.length > 0) return { products, source: "snapshot" };
    const { products: live, source } = await loadFallbackCatalog();
    return { products: live, source };
  }

  try {
    const products = await loadFromFirestore(db);
    if (products.length > 0) {
      return { products, source: "firestore" };
    }
    if (mode === "firestore") {
      return { products: [], source: "firestore" };
    }
    const fallback = await loadFallbackCatalog();
    return { products: fallback.products, source: fallback.source };
  } catch (e) {
    if (isFirestoreQuotaError(e)) {
      const fallback = await loadFallbackCatalog();
      if (fallback.products.length > 0) {
        return {
          products: fallback.products,
          source: fallback.source,
          quotaExceeded: true,
        };
      }
      return { products: [], source: fallback.source, quotaExceeded: true };
    }
    throw e;
  }
}

export async function loadShopProducts(): Promise<ShopCatalogLoadResult> {
  const seconds = shopCacheSeconds();
  if (seconds === 0) return loadShopProductsUncached();

  return unstable_cache(loadShopProductsUncached, ["shop-products-v3"], {
    revalidate: seconds,
    tags: ["shop-products"],
  })();
}

/** Portada: solo snapshot local (0 lecturas Firestore / 0 llamadas Syscom). */
export async function loadShopTeaserProducts(): Promise<ShopProduct[]> {
  const snapshot = await listProductsFromSnapshotFile();
  if (snapshot.length > 0) return snapshot.slice(0, 3);
  return [];
}

export async function revalidateShopProductsCache(): Promise<void> {
  const { revalidatePath, revalidateTag } = await import("next/cache");
  revalidateTag("shop-products", "max");
  revalidatePath("/tienda");
  revalidatePath("/");
}
