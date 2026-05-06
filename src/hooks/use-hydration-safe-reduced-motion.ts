"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * `useReducedMotion()` puede no coincidir entre SSR y el primer render en el cliente,
 * lo que provoca errores de hidratación en Framer Motion. Hasta completar el montaje
 * en el cliente, asumimos movimiento completo (false) para que el HTML coincida.
 */
export function useHydrationSafeReducedMotion(): boolean {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return false;
  return reduced ?? false;
}
