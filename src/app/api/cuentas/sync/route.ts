import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";

import { getDecodedUserFromRequest, getUidFromAuthHeader } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";

export const runtime = "nodejs";

/**
 * Upsert del documento `cuentas/{uid}` (no exige correo verificado para poder registrar el perfil).
 */
export async function POST(req: Request) {
  try {
    const token = await getDecodedUserFromRequest(req);
    const uid = await getUidFromAuthHeader(req);
    if (!token || !uid) {
      return NextResponse.json(
        { ok: false, error: "unauthorized", hint: "Authorization: Bearer <Firebase ID token>" },
        { status: 401 },
      );
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json(
        {
          ok: false,
          error: "firestore_not_configured",
          hint: "Configura cuenta de servicio (FIREBASE_SERVICE_ACCOUNT_PATH / KEY)",
        },
        { status: 503 },
      );
    }

    const ref = db.collection("cuentas").doc(uid);
    const snap = await ref.get();

    await ref.set(
      {
        uid,
        email: token.email ?? null,
        emailVerified: token.email_verified === true,
        updatedAt: FieldValue.serverTimestamp(),
        ...(!snap.exists ? { createdAt: FieldValue.serverTimestamp() } : {}),
      },
      { merge: true },
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/cuentas/sync]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
