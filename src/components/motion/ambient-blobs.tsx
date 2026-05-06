"use client";

import { motion } from "framer-motion";

export function AmbientBlobs({
  className,
  intensity = "normal",
}: {
  className?: string;
  intensity?: "soft" | "normal" | "strong";
}) {
  const op =
    intensity === "soft" ? "opacity-35" : intensity === "strong" ? "opacity-70" : "opacity-55";

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}>
      <motion.div
        aria-hidden
        className={`absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-brand-300 blur-3xl ${op}`}
        animate={{ x: [0, 42, 10, 0], y: [0, 18, -14, 0], scale: [1, 1.08, 1.02, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className={`absolute -right-28 top-10 h-[460px] w-[460px] rounded-full bg-brand-500 blur-3xl ${op}`}
        animate={{ x: [0, -38, -12, 0], y: [0, 26, -18, 0], scale: [1, 1.06, 1.03, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
      />
      <motion.div
        aria-hidden
        className={`absolute bottom-[-140px] left-[18%] h-[520px] w-[520px] rounded-full bg-neutral-950 blur-3xl opacity-35`}
        animate={{ rotate: [0, 8, -6, 0], scale: [1, 1.05, 1.02, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
      />
      <motion.div
        aria-hidden
        className={`absolute bottom-[-160px] right-[10%] h-[520px] w-[520px] rounded-full bg-white blur-3xl opacity-20`}
        animate={{ x: [0, 26, -14, 0], y: [0, -12, 18, 0], opacity: [0.15, 0.22, 0.16, 0.15] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}
