"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <button
        type="button"
        className={`rounded-lg px-3 py-2 text-sm font-semibold ring-1 ring-neutral-200 dark:ring-neutral-700 ${className}`}
        aria-label="Tema"
        disabled
      >
        …
      </button>
    );
  }

  const isDark = (resolvedTheme ?? theme) === "dark";

  return (
    <button
      type="button"
      className={`rounded-lg px-3 py-2 text-sm font-semibold ring-1 ring-neutral-200 transition hover:bg-neutral-100 dark:ring-neutral-600 dark:hover:bg-neutral-800 ${className}`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {isDark ? "Modo claro" : "Modo oscuro"}
    </button>
  );
}
