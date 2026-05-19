import type { DocumentData, Firestore, QueryDocumentSnapshot } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import { DEMO_CATALOG } from "./demo-catalog";
import type { ShopProduct } from "./types";

export async function syncDemoProductsIfNeeded(db: Firestore): Promise<void> {
  if (process.env.SYSCOM_CLIENT_ID?.trim()) return;

  const snap = await db.collection("products").limit(1).get();
  if (!snap.empty) return;

  const batch = db.batch();
  for (const p of DEMO_CATALOG) {
    const ref = db.collection("products").doc(p.sku);
    batch.set(
      ref,
      {
        sku: p.sku,
        name: p.name,
        description: p.description,
        priceMxn: p.priceMxn,
        imageSrc: p.imageSrc,
        sortOrder: p.sortOrder,
        active: p.active,
        demo: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  }
  await batch.commit();
}

function isDemoProductData(data: DocumentData): boolean {
  if (data.demo === true) return true;
  if (data.source === "syscom") return false;
  const sku = typeof data.sku === "string" ? data.sku : "";
  return DEMO_CATALOG.some((p) => p.sku === sku);
}

function docToProduct(docId: string, data: DocumentData): ShopProduct | null {
  if (isDemoProductData(data)) return null;
  const sku = typeof data.sku === "string" ? data.sku : docId;
  const name = typeof data.name === "string" ? data.name : null;
  const description = typeof data.description === "string" ? data.description : "";
  const priceMxn = typeof data.priceMxn === "number" ? data.priceMxn : Number.NaN;
  const imageSrc = typeof data.imageSrc === "string" ? data.imageSrc : "/assets/icon-flash.png";
  const sortOrder = typeof data.sortOrder === "number" ? data.sortOrder : 999;
  const active = data.active !== false;

  if (!name || !Number.isFinite(priceMxn)) return null;

  const brand = typeof data.syscomMarca === "string" ? data.syscomMarca : typeof data.marca === "string" ? data.marca : undefined;
  const stock = typeof data.stock === "number" ? data.stock : undefined;
  const source = data.source === "syscom" ? "syscom" : data.demo === true ? "demo" : undefined;
  const syscomCategoryIds = Array.isArray(data.syscomCategoryIds)
    ? data.syscomCategoryIds.map(String).filter(Boolean)
    : undefined;

  return {
    id: docId,
    sku,
    name,
    description,
    priceMxn,
    imageSrc,
    sortOrder,
    active,
    brand,
    stock,
    source,
    syscomCategoryIds,
  };
}

/** Lee un documento activo de `products` por id (usualmente igual a `sku`). */
export async function fetchActiveProductById(db: Firestore, productId: string): Promise<ShopProduct | null> {
  const doc = await db.collection("products").doc(productId).get();
  if (!doc.exists) return null;
  const raw = doc.data();
  if (!raw) return null;
  const p = docToProduct(doc.id, raw);
  return p?.active ? p : null;
}

function shopCatalogMax(): number {
  const n = Number.parseInt(process.env.SHOP_CATALOG_MAX ?? "300", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1000) : 300;
}

function mapProductSnapshot(docs: QueryDocumentSnapshot<DocumentData>[]): ShopProduct[] {
  const out: ShopProduct[] = [];
  for (const doc of docs) {
    const p = docToProduct(doc.id, doc.data());
    if (p?.active) out.push(p);
  }
  out.sort((a, b) => a.sortOrder - b.sortOrder);
  return out;
}

/** Consulta acotada (no lee toda la colección). Requiere índice compuesto en Firestore. */
export async function listActiveProducts(db: Firestore): Promise<ShopProduct[]> {
  const max = shopCatalogMax();
  const col = db.collection("products");

  try {
    const snap = await col
      .where("active", "==", true)
      .where("source", "==", "syscom")
      .orderBy("sortOrder")
      .limit(max)
      .get();
    return mapProductSnapshot(snap.docs);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("index") || msg.includes("FAILED_PRECONDITION")) {
      console.warn("[listActiveProducts] índice compuesto pendiente; consulta sin orderBy");
      const snap = await col.where("active", "==", true).where("source", "==", "syscom").limit(max).get();
      return mapProductSnapshot(snap.docs);
    }
    throw e;
  }
}

/** Si no hay Firestore (sin credenciales), mostramos el catálogo estático. */
export function listDemoProductsLocal(): ShopProduct[] {
  return DEMO_CATALOG.map((p) => ({
    ...p,
    id: p.sku,
  })).sort((a, b) => a.sortOrder - b.sortOrder);
}
