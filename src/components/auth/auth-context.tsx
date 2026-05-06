"use client";

import type { User } from "firebase/auth";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { getFirebaseAuthClient } from "@/lib/firebase/auth-client";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Refresca `emailVerified` desde Firebase (tras abrir el enlace del correo). */
  reloadProfile: () => Promise<void>;
  /** Token para llamadas API (Firestore vía servidor). */
  getIdToken: () => Promise<string | null>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  /** Solo para forzar re-render tras `reload()`: el objeto `User` suele ser la misma referencia y React no actualizaría la UI. */
  const [profileEpoch, setProfileEpoch] = useState(0);
  const forceAuthRefresh = useCallback(() => setProfileEpoch((n) => n + 1), []);

  useEffect(() => {
    const auth = getFirebaseAuthClient();
    if (!auth) {
      setUser(null);
      setLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (u) => {
      void (async () => {
        if (u) {
          try {
            await reload(u);
          } catch {
            /* offline / transitorio */
          }
        }
        setUser(auth.currentUser);
        setLoading(false);
        forceAuthRefresh();

        const cur = auth.currentUser;
        if (!cur) return;
        try {
          const token = await cur.getIdToken(true);
          await fetch("/api/cuentas/sync", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          /* no bloquear sesión */
        }
      })();
    });
  }, [forceAuthRefresh]);

  const login = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuthClient();
    if (!auth) throw new Error("Firebase Auth no configurado.");
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuthClient();
    if (!auth) throw new Error("Firebase Auth no configurado.");
    await createUserWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const logout = useCallback(async () => {
    const auth = getFirebaseAuthClient();
    if (!auth) return;
    await signOut(auth);
  }, []);

  const reloadProfile = useCallback(async () => {
    const auth = getFirebaseAuthClient();
    if (!auth?.currentUser) return;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    forceAuthRefresh();
  }, [forceAuthRefresh]);

  const getIdToken = useCallback(async () => {
    const auth = getFirebaseAuthClient();
    if (!auth?.currentUser) return null;
    return auth.currentUser.getIdToken(true);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, reloadProfile, getIdToken }),
    [user, loading, login, register, logout, reloadProfile, getIdToken, profileEpoch],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth dentro de AuthProvider");
  return v;
}
