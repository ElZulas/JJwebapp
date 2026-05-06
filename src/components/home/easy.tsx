"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

import { Container } from "@/components/container";
import { useHydrationSafeReducedMotion } from "@/hooks/use-hydration-safe-reduced-motion";

export function Easy() {
  const reduce = useHydrationSafeReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const lift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [14, -10]);

  return (
    <section ref={ref} className="relative bg-white py-16 sm:py-20">
      <Container>
        <motion.h2
          className="text-center text-4xl font-semibold tracking-tight text-brand-500 sm:text-5xl"
          initial={{ opacity: 0, y: 12, filter: "blur(10px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: false, amount: 0.45, margin: "0px 0px -12% 0px" }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          Lo hacemos fácil
        </motion.h2>

        <motion.div
          className="relative mx-auto mt-10 max-w-6xl overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_20px_80px_rgba(2,6,23,0.08)]"
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: false, amount: 0.22, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          whileHover={reduce ? undefined : { y: -4 }}
        >
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(115deg, rgba(18,120,233,0.00) 0%, rgba(18,120,233,0.10) 35%, rgba(18,120,233,0.00) 70%)",
            }}
            animate={reduce ? undefined : { x: ["-30%", "30%", "-30%"] }}
            transition={reduce ? undefined : { duration: 10, repeat: Infinity, ease: "linear" }}
          />

          <div className="grid gap-10 p-8 sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-14">
            <motion.div style={{ y: lift }} className="relative aspect-[4/3] w-full">
              <Image
                src="/assets/easy-laptop-v2.png"
                alt="Laptop y teléfono"
                fill
                className="object-contain"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </motion.div>

            <div className="space-y-10">
              <motion.div className="space-y-3" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.4 }} transition={{ duration: 0.6 }}>
                <h3 className="text-2xl font-bold tracking-tight text-neutral-950">Contáctenos</h3>
                <p className="text-pretty text-lg leading-relaxed text-neutral-700">
                  Contáctenos hoy mismo y cuéntenos el problema que tiene con su hardware; le haremos unas
                  preguntas para comprender lo necesario y corregir lo que esté experimentando.
                </p>
              </motion.div>

              <motion.div className="space-y-3" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.4 }} transition={{ duration: 0.6, delay: 0.06 }}>
                <h3 className="text-2xl font-bold tracking-tight text-neutral-950">
                  Vamos a su domicilio o usted viene a nosotros
                </h3>
                <p className="text-pretty text-lg leading-relaxed text-neutral-700">
                  Visitaremos su casa u oficina para un rápido diagnóstico y reparación y, si lo prefiere,
                  puede visitarnos en nuestra ubicación.
                </p>
              </motion.div>

              <motion.div className="space-y-3" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, amount: 0.4 }} transition={{ duration: 0.6, delay: 0.12 }}>
                <h3 className="text-2xl font-bold tracking-tight text-neutral-950">Arreglamos sus equipos</h3>
                <p className="text-pretty text-lg leading-relaxed text-neutral-700">
                  Arreglaremos rápidamente su dispositivo a un precio justo.
                </p>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
