"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { Container } from "@/components/container";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";

const quotes = [
  "“¡Vaya! ¡Esta es la forma correcta de hacer negocios! ¡Estos chicos hacen mucho más fácil la vida de la gente!”",
  "“Atención clara y solución rápida. Nos explicaron el problema y nos dieron opciones honestas.”",
  "“Muy profesionales. Coordinaron visita y dejaron todo funcionando sin complicaciones.”",
] as const;

export function Testimonials() {
  const [idx, setIdx] = useState(0);
  const total = quotes.length;

  const dots = useMemo(() => Array.from({ length: total }, (_, i) => i), [total]);

  useEffect(() => {
    const t = window.setInterval(() => setIdx((i) => (i + 1) % total), 6500);
    return () => window.clearInterval(t);
  }, [total]);

  return (
    <section className="relative overflow-hidden py-16 sm:py-20">
      <div className="absolute inset-0 bg-brand-500" />
      <AmbientBlobs className="opacity-55 mix-blend-screen" intensity="strong" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_circle_at_20%_0%,rgba(255,255,255,0.25),transparent_55%),radial-gradient(900px_circle_at_90%_30%,rgba(255,255,255,0.18),transparent_55%)]" />

      <Container className="relative">
        <motion.h2
          className="text-center text-4xl font-semibold tracking-tight text-white sm:text-5xl"
          initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: false, amount: 0.45, margin: "0px 0px -12% 0px" }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          Testimonios
        </motion.h2>

        <div className="mx-auto mt-10 max-w-3xl text-center text-white">
          <motion.div
            aria-hidden
            className="mx-auto h-14 w-14 rounded-full border border-white/40 bg-white/15 shadow-lg backdrop-blur"
            animate={{ scale: [1, 1.06, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          />

          <div className="mt-8 min-h-[7.5rem]">
            <AnimatePresence mode="wait">
              <motion.p
                key={idx}
                className="text-pretty text-lg leading-relaxed text-white/95 sm:text-xl"
                initial={{ opacity: 0, y: 14, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -14, filter: "blur(10px)" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {quotes[idx]}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="mt-8 flex items-center justify-center gap-3">
            {dots.map((i) => (
              <motion.button
                key={i}
                type="button"
                aria-label={`Testimonio ${i + 1}`}
                onClick={() => setIdx(i)}
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.92 }}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  i === idx ? "bg-white" : "bg-white/55 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
