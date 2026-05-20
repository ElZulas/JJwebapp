import type { Firestore } from "firebase-admin/firestore";

const COUNTER_DOC = "meta/orderCounter";

/** Fecha en zona México para el prefijo del folio. */
function ymdMexico(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "0000";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}${m}${d}`;
}

/** Folio legible: JJ-20260520-0001 (también es el id del documento en Firestore). */
export async function allocateOrderId(db: Firestore): Promise<string> {
  const day = ymdMexico();
  const counterRef = db.doc(COUNTER_DOC);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(counterRef);
    let seq = 1;
    if (snap.exists) {
      const data = snap.data();
      const lastDay = typeof data?.day === "string" ? data.day : "";
      const lastSeq = typeof data?.seq === "number" ? data.seq : 0;
      seq = lastDay === day ? lastSeq + 1 : 1;
    }
    const orderId = `JJ-${day}-${String(seq).padStart(4, "0")}`;
    tx.set(counterRef, { day, seq }, { merge: true });
    return orderId;
  });
}
