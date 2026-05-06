import Link from "next/link";

const TEL_DISPLAY = "52-999-9311776";
const TEL_HREF = "tel:52-999-9311776";
const EMAIL = "postmaster@jjhermanos.com.mx";
const MAPS_URL =
  "https://maps.google.com/?q=129%20486%20FRACC,%20LOS%20HEROES,+MERIDA%20MERIDA,+YU+97306";
const FACEBOOK_URL = "https://www.facebook.com/forreplacement";
const LINKEDIN_URL = "https://www.linkedin.com/in/forreplacement";

function PartnerLogoPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-14 min-w-[7rem] max-w-[11rem] flex-1 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-white/45 sm:h-16 sm:text-xs">
      {label}
    </div>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-[#141414] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        {/* Aliados */}
        <p className="text-center text-sm font-medium leading-relaxed text-white/90 sm:text-base">
          Trabajamos con los productos de manufactura líderes señalados abajo:
        </p>
        <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-center gap-4 sm:gap-6">
          <PartnerLogoPlaceholder label="Manufactura aliada A" />
          <PartnerLogoPlaceholder label="Manufactura aliada B" />
          <PartnerLogoPlaceholder label="Manufactura aliada C" />
          <PartnerLogoPlaceholder label="Manufactura aliada D" />
        </div>

        {/* Divisor con rombo */}
        <div className="relative mx-auto my-14 max-w-5xl sm:my-16">
          <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/20" aria-hidden />
          <div
            className="relative mx-auto size-3 rotate-45 border border-white bg-white shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
            aria-hidden
          />
        </div>

        {/* Datos */}
        <div className="space-y-6 text-center text-sm leading-relaxed text-white/95 sm:text-base">
          <p className="font-semibold uppercase tracking-wide text-white">
            JJ HERMANOS S.A. DE C.V. | 129 486 FRACC, LOS HEROES, MERIDA MERIDA, YU 97306
          </p>
          <p className="mx-auto max-w-4xl text-white/85">
            Teléfono:{" "}
            <a className="font-semibold text-white underline-offset-4 hover:underline" href={TEL_HREF}>
              {TEL_DISPLAY}
            </a>{" "}
            | Correo electrónico:{" "}
            <a className="font-semibold text-white underline-offset-4 hover:underline" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>{" "}
            | Horas hábiles: Lu.—Sá. 09:00 AM a 6:00 PM
          </p>
        </div>

        {/* Íconos */}
        <nav
          aria-label="Contacto y redes"
          className="mt-10 flex flex-wrap items-center justify-center gap-8 sm:mt-12 sm:gap-10"
        >
          <a href={TEL_HREF} className="text-white transition hover:text-brand-300" aria-label={`Llamar al ${TEL_DISPLAY}`}>
            <IconPhone className="h-8 w-8" />
          </a>
          <a href={`mailto:${EMAIL}`} className="text-white transition hover:text-brand-300" aria-label="Enviar correo">
            <IconEnvelope className="h-8 w-8" />
          </a>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white transition hover:text-brand-300"
            aria-label="Ubicación en Google Maps"
          >
            <IconMapPin className="h-8 w-8" />
          </a>
          <a
            href={FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white transition hover:text-brand-300"
            aria-label="Facebook JJ Hermanos"
          >
            <IconFacebook className="h-8 w-8" />
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white transition hover:text-brand-300"
            aria-label="LinkedIn"
          >
            <IconLinkedIn className="h-8 w-8" />
          </a>
        </nav>

        <div className="mx-auto mt-12 max-w-xl border-t border-white/10 pt-8 text-center text-xs text-white/55">
          <p>
            También disponible nuestra tienda{" "}
            <Link href="/tienda" className="font-semibold text-white/85 underline-offset-4 hover:text-white hover:underline">
              /tienda
            </Link>
          </p>
          <p className="mt-3">© {year} JJ Hermanos SA de CV</p>
        </div>
      </div>
    </footer>
  );
}

function IconPhone({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.608-1.288.608-.447 0-.869-.173-1.188-.489L7.078 13.078A8.25 8.25 0 016.375 11.91l1.423-4.423c.11-.44.055-.902-.055-1.173L9.694 7.694c-.11-.287-.087-.596.069-.849l-.001-.004z"
      />
    </svg>
  );
}

function IconEnvelope({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
      />
    </svg>
  );
}

function IconMapPin({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
      />
    </svg>
  );
}

/** Trazados tipo Feather Icons (MIT) */
function IconFacebook({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function IconLinkedIn({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-18h4v8.333" />
      <path d="M2 9h4v13H2z" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}
