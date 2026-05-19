/**
 * Elimina productos demo de Firestore (`demo: true` o SKUs del catálogo demo).
 *
 *   npm run shop:remove-demo
 *   npm run shop:remove-demo -- --dry-run
 */
import "dotenv/config";

import * as admin from "firebase-admin";

import { DEMO_CATALOG } from "../src/lib/shop/demo-catalog";
import { getAdminFirestore } from "../src/lib/firebase/admin";

const DEMO_SKUS = new Set(DEMO_CATALOG.map((p) => p.sku));

async function main() {
  const dry = process.argv.includes("--dry-run");
  const db = getAdminFirestore();
  if (!db) {
    console.error("Firestore Admin no disponible. Revisa Firebase en .env");
    process.exit(1);
  }

  const snap = await db.collection("products").get();
  const toDelete = snap.docs.filter((doc) => {
    const d = doc.data();
    if (d.demo === true) return true;
    if (d.source === "syscom") return false;
    return DEMO_SKUS.has(doc.id) || DEMO_SKUS.has(String(d.sku ?? ""));
  });

  if (toDelete.length === 0) {
    console.log("No hay productos demo que borrar.");
    return;
  }

  console.log(`${dry ? "[dry-run] " : ""}Se eliminarían ${toDelete.length} producto(s) demo:`);
  for (const doc of toDelete) {
    console.log(`  - ${doc.id}`);
  }

  if (dry) return;

  let batch = db.batch();
  let ops = 0;
  for (const doc of toDelete) {
    batch.delete(doc.ref);
    ops++;
    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }
  if (ops > 0) await batch.commit();

  console.log("Listo.");
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
