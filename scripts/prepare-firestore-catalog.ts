/**
 * Ejecutar cuando Firebase ya tenga cuota (p. ej. al día siguiente).
 *
 *   npm run shop:prepare-firestore
 *
 * Hace:
 * 1) Comprueba lectura del catálogo en Firestore
 * 2) Exporta snapshot local (fallback sin lecturas)
 * 3) Muestra checklist de .env recomendado
 */
import "dotenv/config";
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { getAdminFirestore } from "../src/lib/firebase/admin";
import { listActiveProducts } from "../src/lib/shop/catalog-firestore";
import { shopSnapshotPath } from "../src/lib/shop/catalog-snapshot";
import { isFirestoreQuotaError } from "../src/lib/shop/firestore-errors";

const ENV_CHECKLIST = `
--- Variables recomendadas en .env (mañana) ---
SHOP_CATALOG_SOURCE=auto
SHOP_CACHE_SECONDS=900
SHOP_CATALOG_MAX=300
SHOP_ORDERS_LIST_MAX=40

# Quitar o comentar (solo emergencia sin cuota):
# SHOP_CATALOG_SOURCE=syscom

# Syscom: no subas páginas sin necesidad (cada sync escribe en Firestore).
SYSCOM_SYNC_MAX_PAGES=3
`;

async function main() {
  const db = getAdminFirestore();
  if (!db) {
    console.error("Firebase Admin no configurado.");
    process.exit(1);
  }

  console.log("Leyendo catálogo desde Firestore…");
  let products;
  try {
    products = await listActiveProducts(db);
  } catch (e) {
    if (isFirestoreQuotaError(e)) {
      console.error("Cuota aún agotada. Espera el reinicio diario o usa Blaze.");
      process.exit(1);
    }
    throw e;
  }

  console.log(`OK — ${products.length} productos activos en Firestore.`);

  const outPath = shopSnapshotPath();
  await writeFile(outPath, JSON.stringify(products, null, 2), "utf8");
  console.log(`Snapshot guardado: ${path.relative(process.cwd(), outPath)}`);

  console.log(ENV_CHECKLIST);
  console.log("Opcional: npm run syscom:sync  (solo si cambió precios/stock en Syscom)");
  console.log("Luego: reinicia npm run dev y abre /tienda");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
