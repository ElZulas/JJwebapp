"use client";

import { motion } from "framer-motion";
import Image from "next/image";

import { Container } from "@/components/container";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";

const cardViewport = { once: false, amount: 0.38, margin: "0px 0px -8% 0px" } as const;

const items = [
  {
    icon: "/assets/icon-desktop.png",
    title: "Reparación de computadoras de escritorio",
    body: "Ofrecemos reparaciones para su equipo de computación y software con los que esté teniendo problemas.",
  },
  {
    icon: "/assets/icon-laptop.png",
    title: "Reparación de computadoras portátiles",
    body: "Ofrecemos reparación dirigida rápida y de calidad, a precios justos. Cualquiera que sea la tarea, haremos lo mejor para regresar a la operación.",
  },
  {
    icon: "/assets/icon-tablet.png",
    title: "Reparación de tabletas",
    body: "Trabajamos en todo tipo de tabletas, y arreglamos todos los daños incluyendo problemas de software.",
  },
  {
    icon: "/assets/icon-phone.png",
    title: "Cajeros automáticos",
    body: "Reparación de equipos de autocobro de servicios, todas las marcas.",
  },
  {
    icon: "/assets/icon-flash.png",
    title: "Reparaciones de consolas de juego",
    body: "Podemos hacer que cualquier consola de juego opere otra vez como nueva. Haremos que usted vuelva a jugar sus juegos favoritos tan pronto como podamos.",
  },
  {
    icon: "/assets/icon-buildings.png",
    title: "En la casa o la oficina",
    body: "Nuestro equipo de profesionales puede visitarle en su casa u oficina para arreglar sus equipos.",
  },
] as const;

export function Services() {
  return (
    <section id="services" className="relative overflow-hidden py-16 sm:py-20">
      <div className="absolute inset-0 bg-gradient-to-br from-[#0f4ea6] via-[#1278e9] to-[#072e62]" />
      <AmbientBlobs className="opacity-45 mix-blend-screen" intensity="strong" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.22)_1px,transparent_0)] [background-size:22px_22px]" />

      <Container className="relative">
        <motion.h2
          className="text-center text-4xl font-semibold tracking-tight text-white sm:text-5xl"
          initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: false, amount: 0.35, margin: "0px 0px -12% 0px" }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          Servicios
        </motion.h2>

        <div className="mx-auto mt-10 grid max-w-6xl gap-6 sm:gap-7 lg:grid-cols-2">
          {items.map((it) => (
            <motion.div
              key={it.title}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={cardViewport}
              transition={{
                duration: 0.52,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -6 }}
              className="group rounded-3xl border border-white/15 bg-white/5 p-6 shadow-glow backdrop-blur-sm transition-colors hover:bg-white/10"
            >
              <div className="flex gap-5">
                <div className="relative h-24 w-24 shrink-0">
                  <Image
                    src={it.icon}
                    alt=""
                    fill
                    className="object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,.25)]"
                  />
                </div>

                <div className="min-w-0 space-y-2">
                  <h3 className="text-balance text-xl font-bold leading-snug text-white sm:text-2xl">{it.title}</h3>
                  <p className="text-pretty text-base leading-snug text-white/95 sm:text-lg">{it.body}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}
