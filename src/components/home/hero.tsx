"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

import { Button } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";
import { useHydrationSafeReducedMotion } from "@/hooks/use-hydration-safe-reduced-motion";

export function Hero() {
  const reduce = useHydrationSafeReducedMotion();
  const ref = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const yBg = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 160]);
  const scaleBg = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.06]);

  return (
    <section
      ref={ref}
      id="inicio"
      className="relative isolate min-h-[calc(100dvh-64px)] overflow-hidden lg:min-h-dvh"
    >
      <motion.div style={{ y: yBg, scale: scaleBg }} className="absolute inset-0 -z-20">
        <Image
          src="/assets/hero-bg.png"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
      </motion.div>

      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/35 to-black/70" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_25%,rgba(255,255,255,0.22),transparent_52%),radial-gradient(circle_at_70%_120%,rgba(18,120,233,0.38),transparent_52%)] opacity-70 mix-blend-screen" />
      <AmbientBlobs className="-z-10 opacity-80 mix-blend-screen" intensity="soft" />

      <div className="mx-auto flex min-h-[inherit] max-w-6xl items-center px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto w-full max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 18, filter: reduce ? "none" : "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <GlassPanel>
              <motion.h1
                className="text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl"
                animate={reduce ? undefined : { y: [0, -4, 0] }}
                transition={reduce ? undefined : { duration: 10, repeat: Infinity, ease: "easeInOut" }}
              >
                Reparación de dispositivo
              </motion.h1>
              <motion.p
                className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-white/85 sm:text-lg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.12, duration: 0.8 }}
              >
                Ofrecemos reparación y venta de muy diversos tipos de dispositivos, incluyendo computadoras,
                teléfonos inteligentes, tabletas, consolas de juego y otros más.
              </motion.p>

              <motion.div
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.75 }}
              >
                <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="inline-flex">
                  <Button href="#contacts" variant="primary">
                    Contáctenos
                  </Button>
                </motion.span>
                <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="inline-flex">
                  <Button href="#services" variant="secondary">
                    Ver servicios
                  </Button>
                </motion.span>
              </motion.div>
            </GlassPanel>
          </motion.div>

          <motion.p
            className="mt-6 text-xs text-white/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.8 }}
          >
            Base preparada para tienda y pagos (PayPal) con base de datos local vía Prisma.
          </motion.p>
        </div>
      </div>
    </section>
  );
}
