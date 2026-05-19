import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getAccountProfile, updateAccountProfile } from "@/lib/cuentas/profile-service";
import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";

export const runtime = "nodejs";

const shippingSchema = z.object({
  attention: z.string().max(120).optional(),
  street: z.string().max(200).optional(),
  exterior: z.string().max(40).optional(),
  interior: z.string().max(40).optional(),
  colony: z.string().max(120).optional(),
  postalCode: z.string().max(12).optional(),
  city: z.string().max(120).optional(),
  state: z.string().max(120).optional(),
  country: z.string().max(80).optional(),
});

const patchSchema = z.object({
  displayName: z.string().max(120).optional(),
  phone: z.string().max(20).optional(),
  shipping: shippingSchema.optional(),
});

export async function GET(req: Request) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const status = probe?.uid && probe.email_verified !== true ? 403 : 401;
      return NextResponse.json({ ok: false, error: status === 403 ? "email_not_verified" : "unauthorized" }, { status });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    let profile = await getAccountProfile(db, uid);
    if (!profile) {
      const token = await getDecodedUserFromRequest(req);
      await db.collection("cuentas").doc(uid).set(
        {
          uid,
          email: token?.email ?? null,
          emailVerified: token?.email_verified === true,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      profile = await getAccountProfile(db, uid);
    }

    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    console.error("[api/cuentas/profile GET]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const status = probe?.uid && probe.email_verified !== true ? 403 : 401;
      return NextResponse.json({ ok: false, error: status === 403 ? "email_not_verified" : "unauthorized" }, { status });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const raw = await req.json();
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "validation_error" }, { status: 400 });
    }

    const data = parsed.data;
    if (data.displayName === undefined && data.phone === undefined && data.shipping === undefined) {
      return NextResponse.json({ ok: false, error: "empty_update" }, { status: 400 });
    }

    await updateAccountProfile(db, uid, {
      displayName: data.displayName,
      phone: data.phone,
      shipping: data.shipping
        ? {
            attention: data.shipping.attention ?? "",
            street: data.shipping.street ?? "",
            exterior: data.shipping.exterior ?? "",
            interior: data.shipping.interior ?? "",
            colony: data.shipping.colony ?? "",
            postalCode: data.shipping.postalCode ?? "",
            city: data.shipping.city ?? "",
            state: data.shipping.state ?? "",
            country: data.shipping.country?.trim() || "México",
          }
        : undefined,
    });

    await db.collection("cuentas").doc(uid).update({ updatedAt: FieldValue.serverTimestamp() });

    const profile = await getAccountProfile(db, uid);
    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    console.error("[api/cuentas/profile PATCH]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
