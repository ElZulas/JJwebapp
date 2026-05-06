import type { FirebaseOptions } from "firebase/app";

/**
 * Configuración pública del proyecto (NEXT_PUBLIC_*).
 * Restringe dominios en Firebase Console → Project settings → Your apps.
 */
export function isFirebaseWebConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
}

export function getFirebaseWebOptions(): FirebaseOptions | null {
  if (!isFirebaseWebConfigured()) return null;

  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    ...(messagingSenderId ? { messagingSenderId } : {}),
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    ...(measurementId ? { measurementId } : {}),
  };
}
