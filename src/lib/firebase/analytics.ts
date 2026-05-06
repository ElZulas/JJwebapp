"use client";

import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";

import { getFirebaseApp } from "./client";

let cached: Analytics | null | undefined;

/**
 * Solo en el navegador. No-op si Analytics no está soportado o falta configuración.
 */
export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (cached !== undefined) return cached;
  if (typeof window === "undefined") {
    cached = null;
    return null;
  }

  const app = getFirebaseApp();
  if (!app) {
    cached = null;
    return null;
  }

  try {
    if (!(await isSupported())) {
      cached = null;
      return null;
    }
    cached = getAnalytics(app);
    return cached;
  } catch {
    cached = null;
    return null;
  }
}
