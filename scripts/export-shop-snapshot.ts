/**
 * Exporta productos activos de Firestore → src/data/shop-catalog.snapshot.json
 * (útil cuando recuperes cuota y quieras fallback sin lecturas).
 *
 *   npm run shop:export-snapshot
 */
import "dotenv/config";
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { getAdminFirestore } from "../src/lib/firebase/admin";
import { listActiveProducts } from "../src/lib/shop/catalog-firestore";
import { shopSnapshotPath } from "../src/lib/shop/catalog-snapshot";

async function main() {
  const db = getAdminFirestore();
  if (!db) {
    console.error("Firebase Admin no configurado.");
    process.exit(1);
  }
  const products = await listActiveProducts(db);
  const outPath = shopSnapshotPath();
  await writeFile(outPath, JSON.stringify(products, null, 2), "utf8");
  console.log(`Guardados ${products.length} productos en ${path.relative(process.cwd(), outPath)}`);
  console.log("La portada usa este archivo (0 lecturas Firestore). Commitear opcional para Vercel.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
