"use client";

import { motion } from "framer-motion";

import { Container } from "@/components/container";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";

export function AboutSplit() {
  return (
    <section className="relative overflow-hidden bg-white py-16 sm:py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_circle_at_20%_0%,rgba(18,120,233,0.10),transparent_55%),radial-gradient(700px_circle_at_90%_20%,rgba(18,120,233,0.08),transparent_55%)]" />
      <AmbientBlobs className="opacity-[0.22] mix-blend-screen" intensity="soft" />

      <Container className="relative">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: false, amount: 0.3, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-center text-3xl font-semibold tracking-tight text-brand-500 sm:text-4xl lg:text-left">
              Quiénes somos
            </h2>
            <div className="mx-auto mt-6 h-px w-full max-w-md bg-neutral-200 lg:mx-0" />
            <div className="mt-8 space-y-5 text-neutral-700">
              <p className="text-pretty leading-relaxed">
                Contar oportunamente con los servicios de un técnico es algo muy importante, sin
                importar la necesidad. Estamos siempre disponibles cuando surge un problema. Nuestro
                personal especializado está capacitado para ayudarle con cualquier necesidad y puede ir
                al rescate en caso de emergencia.
              </p>
              <p className="text-pretty leading-relaxed">
                Nuestro amistoso personal cuenta con años de experiencia trabajando en la industria de
                tecnología, y esperamos sus preguntas sobre nuestros productos.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: false, amount: 0.3, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
          >
            <h2 className="text-center text-3xl font-semibold tracking-tight text-brand-500 sm:text-4xl lg:text-left">
              LO QUE HACEMOS
            </h2>
            <div className="mx-auto mt-6 h-px w-full max-w-md bg-neutral-200 lg:mx-0" />
            <div className="mt-8 space-y-5 text-neutral-700">
              <p className="text-pretty leading-relaxed">
                Desde la instalación de toda su red de computadoras e impresoras compartidas en la oficina,
                hasta el establecimiento de su portátil en casa para que acceda a Internet, le ofrecemos los
                mejores servicios tecnológicos. Siempre nos satisface ayudarle como sea posible y no nos
                iremos hasta resolver todos los problemas.
              </p>
              <p className="text-pretty leading-relaxed">
                Cuando se trata de tecnología, usted necesita poder confiar en nuestro profesionalismo para
                garantizar que se haga bien el trabajo. Llámenos hoy y platiquemos sus inquietudes o si
                quiere programar una cita.
              </p>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
