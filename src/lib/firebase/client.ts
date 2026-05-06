"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";

import { getFirebaseWebOptions } from "./config";

let singleton: FirebaseApp | undefined;

/**
 * Singleton para el cliente. Devuelve null si faltan variables de entorno.
 */
export function getFirebaseApp(): FirebaseApp | null {
  const options = getFirebaseWebOptions();
  if (!options) return null;

  if (singleton) return singleton;
  if (getApps().length > 0) {
    singleton = getApps()[0]!;
    return singleton;
  }
  singleton = initializeApp(options);
  return singleton;
}
