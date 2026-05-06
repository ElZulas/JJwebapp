import * as fs from "node:fs";
import * as path from "node:path";

import * as admin from "firebase-admin";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";

function getServiceAccount(): admin.ServiceAccount | null {
  const rawKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (rawKey) {
    try {
      return JSON.parse(rawKey) as admin.ServiceAccount;
    } catch (e) {
      console.error(
        "[Firebase Admin] FIREBASE_SERVICE_ACCOUNT_KEY no es JSON válido. Revisa comillas y que pegaste el objeto completo en Vercel.",
        e instanceof Error ? e.message : e,
      );
      return null;
    }
  }

  const filePath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!filePath) return null;

  const absolute = path.isAbsolute(filePath)
    ? filePath
    : path.join(/* turbopackIgnore: true */ process.cwd(), filePath);
  try {
    const json = fs.readFileSync(absolute, "utf8");
    return JSON.parse(json) as admin.ServiceAccount;
  } catch {
    return null;
  }
}

function ensureAdminApp(): admin.app.App | null {
  const sa = getServiceAccount();
  if (!sa) return null;
  if (admin.apps.length === 0) {
    try {
      admin.initializeApp({ credential: admin.credential.cert(sa) });
    } catch (e) {
      console.error("[Firebase Admin] initializeApp falló (clave o JSON inválidos):", e);
      return null;
    }
  }
  return admin.app();
}

/** Diagnóstico seguro (sin secretos) para /api/health/firebase-admin */
function serviceAccountProjectId(sa: admin.ServiceAccount | null): string | null {
  if (!sa) return null;
  const r = sa as unknown as Record<string, unknown>;
  const id = r.project_id ?? r.projectId;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export function getFirebaseAdminHealth(): {
  adminCredentialsLoadOk: boolean;
  serviceAccountProjectId: string | null;
  nextPublicFirebaseProjectId: string | null;
  projectsMatch: boolean | null;
  hint: string;
} {
  const sa = getServiceAccount();
  const saPid = serviceAccountProjectId(sa);
  const pub = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "";
  const adminOk = sa !== null;
  let projectsMatch: boolean | null = null;
  if (saPid && pub) projectsMatch = saPid === pub;

  let hint = "OK";
  if (!adminOk) {
    hint =
      "No se pudo cargar la cuenta de servicio. En Vercel usa FIREBASE_SERVICE_ACCOUNT_KEY (JSON en una línea), no solo PATH a un archivo local.";
  } else if (pub && projectsMatch === false) {
    hint = `El service account es del proyecto "${saPid}" pero NEXT_PUBLIC_FIREBASE_PROJECT_ID es "${pub}". Deben ser el mismo.`;
  }

  return {
    adminCredentialsLoadOk: adminOk,
    serviceAccountProjectId: saPid || null,
    nextPublicFirebaseProjectId: pub || null,
    projectsMatch,
    hint,
  };
}

/** Verifica JWT de Firebase Auth (reclamos completos, p. ej. `email_verified`). */
export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken | null> {
  const app = ensureAdminApp();
  if (!app) return null;
  try {
    return await getAuth(app).verifyIdToken(idToken);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[Firebase Admin] verifyIdToken falló:", msg);
    return null;
  }
}

/**
 * Firestore con privilegios de admin (ignora reglas de seguridad del cliente).
 */
export function getAdminFirestore(): admin.firestore.Firestore | null {
  const app = ensureAdminApp();
  if (!app) return null;
  return admin.firestore(app);
}

export function isFirebaseAdminConfigured(): boolean {
  return getServiceAccount() !== null;
}

/** Marca correo verificado en Firebase Auth (solo para recuperación/admin, vía API protegida). */
export async function adminMarkEmailVerified(uid: string): Promise<boolean> {
  const app = ensureAdminApp();
  if (!app) return false;
  try {
    await getAuth(app).updateUser(uid, { emailVerified: true });
    return true;
  } catch (e) {
    console.error("[adminMarkEmailVerified]", e);
    return false;
  }
}
