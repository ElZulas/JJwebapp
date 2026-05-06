import { NextResponse } from "next/server";

import { getDecodedUserFromRequest, getShopUidFromRequest } from "@/lib/auth/request-user";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { listOrdersForUser } from "@/lib/shop/user-orders";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const uid = await getShopUidFromRequest(req);
    if (!uid) {
      const probe = await getDecodedUserFromRequest(req);
      const status = probe?.uid && probe.email_verified !== true ? 403 : 401;
      const error = status === 403 ? "email_not_verified" : "unauthorized";
      return NextResponse.json({ ok: false, error }, { status });
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ ok: false, error: "firestore_not_configured" }, { status: 503 });
    }

    const orders = await listOrdersForUser(db, uid);
    return NextResponse.json({ ok: true, orders });
  } catch (e) {
    console.error("[api/shop/orders/mine]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
