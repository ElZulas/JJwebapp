import { NextResponse } from "next/server";

import { getUidFromAuthHeader } from "@/lib/auth/request-user";
import { adminMarkEmailVerified, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const runtime = "nodejs";

/**
 * Emergencia: marca `emailVerified` en Auth para el UID del Bearer.
 * Cabecera `X-Recovery-Secret` debe coincidir con `ACCOUNT_EMAIL_RECOVERY_SECRET` en servidor.
 */
export async function POST(req: Request) {
  try {
    const expected = process.env.ACCOUNT_EMAIL_RECOVERY_SECRET?.trim();
    if (!expected || expected.length < 16) {
      return NextResponse.json(
        {
          ok: false,
          error: "recovery_not_configured",
          hint: "Define ACCOUNT_EMAIL_RECOVERY_SECRET en .env (mín. 16 caracteres).",
        },
        { status: 503 },
      );
    }

    const provided = req.headers.get("x-recovery-secret")?.trim();
    if (!provided || provided !== expected) {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }

    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        { ok: false, error: "admin_not_configured", hint: "FIREBASE_SERVICE_ACCOUNT_PATH o KEY" },
        { status: 503 },
      );
    }

    const uid = await getUidFromAuthHeader(req);
    if (!uid) {
      return NextResponse.json(
        { ok: false, error: "unauthorized", hint: "Authorization: Bearer <ID token del usuario>" },
        { status: 401 },
      );
    }

    const ok = await adminMarkEmailVerified(uid);
    if (!ok) {
      return NextResponse.json({ ok: false, error: "update_failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[api/cuentas/recovery/mark-email-verified]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
