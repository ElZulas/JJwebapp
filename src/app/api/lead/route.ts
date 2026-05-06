import * as admin from "firebase-admin";
import { NextResponse } from "next/server";

import { getAdminFirestore } from "@/lib/firebase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string; email?: string; message?: string };

    const email = (body.email ?? "").trim();
    const message = (body.message ?? "").trim();
    const name = (body.name ?? "").trim();

    if (!email || !message) {
      return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
    }

    const db = getAdminFirestore();
    if (db) {
      await db.collection("leads").add({
        name: name || null,
        email,
        message,
        source: "contact_form",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return NextResponse.json({ ok: true, saved: "firestore" });
    }

    // Sin cuenta de servicio: el formulario sigue respondiendo (desarrollo).
    return NextResponse.json({
      ok: true,
      saved: "none",
      hint: "Define FIREBASE_SERVICE_ACCOUNT_KEY en .env para guardar en Firestore.",
    });
  } catch (e) {
    console.error("[api/lead]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
