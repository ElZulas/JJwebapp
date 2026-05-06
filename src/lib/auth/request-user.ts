import type { DecodedIdToken } from "firebase-admin/auth";

import { verifyFirebaseIdToken } from "@/lib/firebase/admin";

/** Si `true`, la tienda y APIs aceptan usuarios con correo aún no verificado (solo desarrollo / emergencia). */
export function isAllowUnverifiedShop(): boolean {
  const v = process.env.ALLOW_UNVERIFIED_SHOP?.trim();
  return v === "1" || v === "true";
}

export async function getDecodedUserFromRequest(req: Request): Promise<DecodedIdToken | null> {
  const raw = req.headers.get("authorization");
  if (!raw?.startsWith("Bearer ")) return null;
  const token = raw.slice(7).trim();
  if (!token) return null;
  return verifyFirebaseIdToken(token);
}

/** UID aunque el correo no esté verificado (evitar en rutas de tienda). */
export async function getUidFromAuthHeader(req: Request): Promise<string | null> {
  const d = await getDecodedUserFromRequest(req);
  return d?.uid ?? null;
}

/** Solo usuarios con correo verificado (reclamo `email_verified` en el ID token). */
export async function getVerifiedUidFromAuthHeader(req: Request): Promise<string | null> {
  const d = await getDecodedUserFromRequest(req);
  if (!d?.uid) return null;
  if (d.email_verified !== true) return null;
  return d.uid;
}

/**
 * UID para operaciones de tienda: exige correo verificado salvo `ALLOW_UNVERIFIED_SHOP`.
 */
export async function getShopUidFromRequest(req: Request): Promise<string | null> {
  if (isAllowUnverifiedShop()) return getUidFromAuthHeader(req);
  return getVerifiedUidFromAuthHeader(req);
}
