import {
  isSyscomConfigured,
  syscomSyncQueryFromEnv,
  syscomSyncQueryIsValid,
} from "@/lib/syscom/config";
import {
  mapSyscomToFirestoreFields,
  syscomCollectSearchResults,
  syscomGetProduct,
  syscomProductDocId,
} from "@/lib/syscom/products";
import type { SyscomProductListItem } from "@/lib/syscom/types";

import type { ShopProduct } from "./types";

function syscomItemToShopProduct(p: SyscomProductListItem, sortOrder: number): ShopProduct | null {
  const fields = mapSyscomToFirestoreFields(p, sortOrder, null);
  if (!fields.name || !Number.isFinite(fields.priceMxn)) return null;
  return {
    id: syscomProductDocId(p.producto_id),
    sku: fields.sku,
    name: fields.name,
    description: fields.description,
    priceMxn: fields.priceMxn,
    imageSrc: fields.imageSrc,
    sortOrder: fields.sortOrder,
    active: fields.active,
    brand: fields.syscomMarca ?? undefined,
    stock: fields.stock,
    source: "syscom",
    syscomCategoryIds: fields.syscomCategoryIds,
  };
}

/** Misma búsqueda que `syscom:sync` (env SYSCOM_SYNC_*), sin escribir en Firestore. */
export async function listProductsFromSyscomLive(): Promise<ShopProduct[]> {
  if (!isSyscomConfigured()) return [];

  const query = syscomSyncQueryFromEnv();
  if (!syscomSyncQueryIsValid(query)) return [];

  let items: SyscomProductListItem[] = [];
  if (query.productIds.length > 0) {
    for (const id of query.productIds) {
      try {
        items.push(await syscomGetProduct(id));
      } catch {
        /* omitir */
      }
    }
  } else {
    items = await syscomCollectSearchResults(
      {
        categoria: query.categoria,
        marca: query.marca,
        busqueda: query.busqueda,
      },
      query.maxPages,
    );
  }

  const out: ShopProduct[] = [];
  let sortOrder = 0;
  for (const p of items) {
    sortOrder += 10;
    const row = syscomItemToShopProduct(p, sortOrder);
    if (row?.active) out.push(row);
  }
  out.sort((a, b) => a.sortOrder - b.sortOrder);
  return out;
}

/** Resuelve precio para pedidos cuando Firestore no responde (id `syscom-123`). */
export async function fetchProductFromSyscomDocId(productId: string): Promise<ShopProduct | null> {
  if (!isSyscomConfigured() || !productId.startsWith("syscom-")) return null;
  const rawId = productId.slice("syscom-".length).replace(/_/g, "");
  if (!rawId) return null;
  try {
    const p = await syscomGetProduct(rawId);
    return syscomItemToShopProduct(p, 0);
  } catch {
    return null;
  }
}
