"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";

import { Button } from "@/components/button";
import { Container } from "@/components/container";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";

export function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");

  const canSubmit = useMemo(() => email.trim().length > 3 && message.trim().length > 3, [email, message]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setStatus("loading");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      if (!res.ok) throw new Error("bad_response");
      setStatus("ok");
      setMessage("");
      setName("");
      setEmail("");
    } catch {
      setStatus("error");
    } finally {
      window.setTimeout(() => setStatus("idle"), 2500);
    }
  }

  return (
    <section id="contacts" className="relative overflow-hidden bg-neutral-950 py-16 text-white sm:py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_circle_at_30%_0%,rgba(18,120,233,0.35),transparent_55%),radial-gradient(900px_circle_at_90%_40%,rgba(255,255,255,0.10),transparent_55%)]" />
      <AmbientBlobs className="opacity-45 mix-blend-screen" intensity="normal" />

      <Container className="relative">
        <motion.h2
          className="text-center text-4xl font-semibold tracking-tight sm:text-5xl"
          initial={{ opacity: 0, y: 12, filter: "blur(10px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: false, amount: 0.45, margin: "0px 0px -12% 0px" }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          Contáctenos
        </motion.h2>

        <div className="mx-auto mt-10 grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <motion.div
            className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.3, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4 }}
          >
            <div className="text-sm font-semibold uppercase tracking-wide text-white/60">Datos</div>
            <div className="mt-6 space-y-6 text-white/90">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-white/55">Teléfono</div>
                <a className="mt-2 block text-lg font-semibold hover:underline" href="tel:52-999-9311776">
                  52-999-9311776
                </a>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-white/55">
                  Correo electrónico
                </div>
                <a
                  className="mt-2 block text-lg font-semibold hover:underline"
                  href="mailto:postmaster@jjhermanos.com.mx"
                >
                  postmaster@jjhermanos.com.mx
                </a>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-white/55">Dirección</div>
                <div className="mt-2 text-lg font-semibold">
                  129 486 FRACC, LOS HEROES, MERIDA MERIDA, YU 97306
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/25 p-4 text-sm leading-relaxed text-white/75">
                <span className="font-semibold text-white">Roadmap:</span> aquí conectamos email/WhatsApp, CRM y/o guardado
                en BD cuando definamos el flujo de ventas/pagos.
              </div>
            </div>
          </motion.div>

          <motion.div
            className="rounded-3xl border border-white/10 bg-white p-8 text-neutral-950 shadow-xl"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.3, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
            whileHover={{ y: -4 }}
          >
            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <label className="text-sm font-semibold text-neutral-900">Nombre</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  name="name"
                  autoComplete="name"
                  className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none ring-brand-500/30 transition focus:border-brand-500 focus:ring-4"
                  placeholder="Tu nombre"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-neutral-900">Correo electrónico *</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none ring-brand-500/30 transition focus:border-brand-500 focus:ring-4"
                  placeholder="tucorreo@ejemplo.com"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-neutral-900">Mensaje *</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  name="message"
                  required
                  rows={5}
                  className="mt-2 w-full resize-y rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none ring-brand-500/30 transition focus:border-brand-500 focus:ring-4"
                  placeholder="Cuéntanos tu problema…"
                />
              </div>

              <Button
                type="submit"
                disabled={!canSubmit || status === "loading"}
                className="w-full sm:w-auto"
              >
                {status === "loading" ? "Enviando…" : "Enviar formulario"}
              </Button>

              {status === "ok" ? (
                <p className="text-sm font-semibold text-emerald-700">Listo — recibimos tu mensaje.</p>
              ) : null}
              {status === "error" ? (
                <p className="text-sm font-semibold text-red-700">No se pudo enviar. Intenta de nuevo.</p>
              ) : null}
            </form>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
