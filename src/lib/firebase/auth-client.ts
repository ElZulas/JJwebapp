"use client";

import { getAuth, type Auth } from "firebase/auth";

import { getFirebaseApp } from "./client";

export function getFirebaseAuthClient(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  return getAuth(app);
}
