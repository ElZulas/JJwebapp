/**
 * Sincroniza catálogo Syscom → Firestore `products`.
 *
 * Requiere en .env:
 *   SYSCOM_CLIENT_ID, SYSCOM_CLIENT_SECRET
 *   Firebase Admin (FIREBASE_SERVICE_ACCOUNT_*)
 *   Al menos uno: SYSCOM_SYNC_CATEGORIA | SYSCOM_SYNC_MARCA | SYSCOM_SYNC_BUSQUEDA | SYSCOM_SYNC_PRODUCT_IDS
 *
 *   npm run syscom:sync
 *   npm run syscom:health
 */
import "dotenv/config";

import { getAdminFirestore } from "../src/lib/firebase/admin";
import { isSyscomConfigured } from "../src/lib/syscom/config";
import { syscomListCategories } from "../src/lib/syscom/products";
import { syncSyscomCatalogToFirestore } from "../src/lib/syscom/sync-catalog";

async function health() {
  if (!isSyscomConfigured()) {
    console.error("Falta SYSCOM_CLIENT_ID / SYSCOM_CLIENT_SECRET en .env");
    process.exit(1);
  }
  const cats = await syscomListCategories();
  console.log(`Syscom OK — ${cats.length} categorías. Ejemplos:`);
  for (const c of cats.slice(0, 8)) {
    console.log(`  ${c.id} — ${c.nombre}`);
  }
}

async function sync() {
  const db = getAdminFirestore();
  if (!db) {
    console.error("Firestore Admin no disponible. Revisa credenciales Firebase en .env");
    process.exit(1);
  }

  const result = await syncSyscomCatalogToFirestore(db);
  if (!result.ok) {
    console.error("Sync falló:", result.error, result.hint ?? "");
    process.exit(1);
  }

  console.log("Sync completado:");
  console.log(`  Guardados en Firestore: ${result.updated}`);
  console.log(`  Omitidos: ${result.skipped}`);
  console.log(`  IDs: ${result.productIds.length}`);
  console.log("Siguiente paso: npm run shop:export-snapshot  (respaldo local sin lecturas)");
}

const mode = process.argv[2] === "health" ? "health" : "sync";

void (mode === "health" ? health() : sync()).catch((e) => {
  console.error(e);
  process.exit(1);
});
