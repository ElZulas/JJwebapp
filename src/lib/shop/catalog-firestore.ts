import type { DocumentData, Firestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

import { DEMO_CATALOG } from "./demo-catalog";
import type { ShopProduct } from "./types";

export async function syncDemoProductsIfNeeded(db: Firestore): Promise<void> {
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

function docToProduct(docId: string, data: DocumentData): ShopProduct | null {
  const sku = typeof data.sku === "string" ? data.sku : docId;
  const name = typeof data.name === "string" ? data.name : null;
  const description = typeof data.description === "string" ? data.description : "";
  const priceMxn = typeof data.priceMxn === "number" ? data.priceMxn : Number.NaN;
  const imageSrc = typeof data.imageSrc === "string" ? data.imageSrc : "/assets/icon-flash.png";
  const sortOrder = typeof data.sortOrder === "number" ? data.sortOrder : 999;
  const active = data.active !== false;

  if (!name || !Number.isFinite(priceMxn)) return null;

  return {
    id: docId,
    sku,
    name,
    description,
    priceMxn,
    imageSrc,
    sortOrder,
    active,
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

export async function listActiveProducts(db: Firestore): Promise<ShopProduct[]> {
  const snap = await db.collection("products").get();
  const out: ShopProduct[] = [];
  for (const doc of snap.docs) {
    const p = docToProduct(doc.id, doc.data());
    if (p?.active) out.push(p);
  }
  out.sort((a, b) => a.sortOrder - b.sortOrder);
  return out;
}

/** Si no hay Firestore (sin credenciales), mostramos el catálogo estático. */
export function listDemoProductsLocal(): ShopProduct[] {
  return DEMO_CATALOG.map((p) => ({
    ...p,
    id: p.sku,
  })).sort((a, b) => a.sortOrder - b.sortOrder);
}
