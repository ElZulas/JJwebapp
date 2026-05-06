/**
 * Rellena `delivered: false` en pedidos antiguos que no tenían el campo.
 * Ejecutar desde la raíz del repo (necesitas .env con credenciales de Admin).
 *
 *   npm run shop:backfill-delivered
 *   npm run shop:backfill-delivered -- --dry-run
 */
import "dotenv/config";

import * as admin from "firebase-admin";

import { getAdminFirestore } from "../src/lib/firebase/admin";

async function main() {
  const argvDry = process.argv.includes("--dry-run");
  const envDry = ["1", "true", "yes"].includes(process.env.DRY_RUN?.trim().toLowerCase() ?? "");
  const dry = argvDry || envDry;

  const db = getAdminFirestore();
  if (!db) {
    console.error("Firestore Admin no disponible. Revisa FIREBASE_SERVICE_ACCOUNT_PATH o KEY en .env");
    process.exit(1);
  }

  const snap = await db.collection("orders").get();
  const toUpdate = snap.docs.filter((doc) => {
    const d = doc.data() as { delivered?: unknown };
    return d.delivered === undefined || d.delivered === null;
  });

  console.log(
    `Pedidos en total: ${snap.size}. Sin campo delivered (ni true/false definido): ${toUpdate.length}.` +
      (dry ? " Modo dry-run: no se escribe nada." : ""),
  );

  if (dry) {
    process.exit(0);
  }

  if (toUpdate.length === 0) {
    process.exit(0);
  }

  let batch = db.batch();
  let inBatch = 0;
  let updated = 0;
  const ts = admin.firestore.FieldValue.serverTimestamp();

  for (const doc of toUpdate) {
    batch.update(doc.ref, {
      delivered: false,
      updatedAt: ts,
    });
    inBatch++;
    updated++;
    if (inBatch >= 400) {
      await batch.commit();
      batch = db.batch();
      inBatch = 0;
      console.log(`… ${updated} documentos escritos`);
    }
  }

  if (inBatch > 0) {
    await batch.commit();
  }

  console.log(`Listo. Actualizados: ${updated} (delivered = false donde faltaba).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
