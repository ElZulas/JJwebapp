import { unstable_cache } from "next/cache";

import { isSyscomConfigured } from "@/lib/syscom/config";
import { syscomGetCategory } from "@/lib/syscom/products";

import type { ShopSubcategory } from "./types";

async function loadShopSubcategoriesUncached(): Promise<ShopSubcategory[]> {
  const parentId = process.env.SYSCOM_SYNC_CATEGORIA?.trim() || "22";
  if (!isSyscomConfigured()) return [];

  try {
    const detail = await syscomGetCategory(parentId);
    const subs = detail.subcategorías ?? [];
    return subs.map((s) => ({
      id: String(s.id),
      name: s.nombre?.trim() || `Categoría ${s.id}`,
    }));
  } catch (e) {
    console.error("[loadShopSubcategories]", e);
    return [];
  }
}

export async function loadShopSubcategories(): Promise<ShopSubcategory[]> {
  const seconds = Number.parseInt(process.env.SHOP_CACHE_SECONDS ?? "900", 10);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return loadShopSubcategoriesUncached();
  }

  return unstable_cache(loadShopSubcategoriesUncached, ["shop-subcategories-v1"], {
    revalidate: seconds,
    tags: ["shop-subcategories"],
  })();
}
