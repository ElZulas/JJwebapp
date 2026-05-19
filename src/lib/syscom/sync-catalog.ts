import type { Firestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import {
  isSyscomConfigured,
  syscomSyncQueryFromEnv,
  syscomSyncQueryIsValid,
  type SyscomSyncQuery,
} from "./config";
import { SyscomApiError } from "./http";
import {
  mapSyscomToFirestoreFields,
  syscomCollectSearchResults,
  syscomGetProduct,
  syscomProductDocId,
} from "./products";
import type { SyscomProductListItem } from "./types";

export type SyscomSyncResult = {
  ok: true;
  imported: number;
  updated: number;
  skipped: number;
  productIds: string[];
};

export type SyscomSyncFailure = {
  ok: false;
  error: string;
  hint?: string;
};

async function fetchProductsForSync(query: SyscomSyncQuery): Promise<SyscomProductListItem[]> {
  const items: SyscomProductListItem[] = [];

  if (query.productIds.length > 0) {
    for (const id of query.productIds) {
      try {
        items.push(await syscomGetProduct(id));
      } catch (e) {
        console.warn("[syscom/sync] producto omitido", id, e);
      }
    }
    return items;
  }

  const searchParams = {
    categoria: query.categoria,
    marca: query.marca,
    busqueda: query.busqueda,
    stock: true,
    orden: "relevancia",
  };

  return syscomCollectSearchResults(searchParams, query.maxPages);
}

export async function syncSyscomCatalogToFirestore(
  db: Firestore,
  queryOverride?: Partial<SyscomSyncQuery>,
): Promise<SyscomSyncResult | SyscomSyncFailure> {
  if (!isSyscomConfigured()) {
    return {
      ok: false,
      error: "syscom_not_configured",
      hint: "SYSCOM_CLIENT_ID y SYSCOM_CLIENT_SECRET en .env",
    };
  }

  const query: SyscomSyncQuery = {
    ...syscomSyncQueryFromEnv(),
    ...queryOverride,
    productIds: queryOverride?.productIds ?? syscomSyncQueryFromEnv().productIds,
  };

  if (!syscomSyncQueryIsValid(query)) {
    return {
      ok: false,
      error: "sync_query_invalid",
      hint:
        "Define SYSCOM_SYNC_CATEGORIA, SYSCOM_SYNC_MARCA, SYSCOM_SYNC_BUSQUEDA o SYSCOM_SYNC_PRODUCT_IDS (ej. categoria 22 = Videovigilancia).",
    };
  }

  let products: SyscomProductListItem[];
  try {
    products = await fetchProductsForSync(query);
  } catch (e) {
    const msg = e instanceof SyscomApiError ? `${e.message}${e.body ? `: ${e.body.slice(0, 200)}` : ""}` : String(e);
    return { ok: false, error: "syscom_fetch_failed", hint: msg };
  }

  if (products.length === 0) {
    return { ok: false, error: "no_products_found", hint: "Prueba otro filtro o IDs en SYSCOM_SYNC_PRODUCT_IDS." };
  }

  const ts = admin.firestore.FieldValue.serverTimestamp();
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  const productIds: string[] = [];

  let batch = db.batch();
  let ops = 0;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const docId = syscomProductDocId(p.producto_id);
    const ref = db.collection("products").doc(docId);
    const fields = mapSyscomToFirestoreFields(p, 100 + i, ts);

    if (!fields.priceMxn || !fields.name) {
      skipped++;
      continue;
    }

    // merge sin .get() previo: ahorra 1 lectura por producto (~180 lecturas por sync).
    batch.set(ref, { ...fields, demo: false }, { merge: true });
    productIds.push(docId);
    updated++;
    ops++;

    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }

  if (ops > 0) await batch.commit();

  return { ok: true, imported, updated, skipped, productIds };
}
