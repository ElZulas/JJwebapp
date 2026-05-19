import type { Firestore } from "firebase-admin/firestore";

import type { AccountProfile, ShippingAddress } from "./profile-types";

function parseShipping(raw: unknown): ShippingAddress | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const pick = (k: string) => (typeof s[k] === "string" ? s[k].trim() : "");
  const out: ShippingAddress = {
    attention: pick("attention"),
    street: pick("street"),
    exterior: pick("exterior"),
    interior: pick("interior"),
    colony: pick("colony"),
    postalCode: pick("postalCode"),
    city: pick("city"),
    state: pick("state"),
    country: pick("country") || "México",
  };
  const hasAny = Object.values(out).some((v) => v && v !== "México");
  return hasAny ? out : null;
}

export async function getAccountProfile(db: Firestore, uid: string): Promise<AccountProfile | null> {
  const snap = await db.collection("cuentas").doc(uid).get();
  if (!snap.exists) return null;
  const d = snap.data()!;
  return {
    uid,
    email: typeof d.email === "string" ? d.email : null,
    emailVerified: d.emailVerified === true,
    displayName: typeof d.displayName === "string" ? d.displayName : null,
    phone: typeof d.phone === "string" ? d.phone : null,
    shipping: parseShipping(d.shipping),
    updatedAtMs: d.updatedAt?.toMillis?.() ?? null,
  };
}

export type ProfileUpdateInput = {
  displayName?: string;
  phone?: string;
  shipping?: ShippingAddress;
};

export async function updateAccountProfile(
  db: Firestore,
  uid: string,
  input: ProfileUpdateInput,
): Promise<void> {
  const patch: Record<string, unknown> = {};

  if (input.displayName !== undefined) {
    patch.displayName = input.displayName.trim() || null;
  }
  if (input.phone !== undefined) {
    patch.phone = input.phone.trim() || null;
  }
  if (input.shipping !== undefined) {
    patch.shipping = input.shipping;
  }

  await db.collection("cuentas").doc(uid).set(patch, { merge: true });
}
