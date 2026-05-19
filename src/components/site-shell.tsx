"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-context";
import { AmbientBlobs } from "@/components/motion/ambient-blobs";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";

type NavSection = { kind: "section"; key: string; id: string; label: string };
type NavRoute = { kind: "route"; key: string; href: string; label: string };
type NavItem = NavSection | NavRoute;

const baseNav: NavItem[] = [
  { kind: "section", key: "inicio", id: "inicio", label: "Inicio" },
  { kind: "section", key: "services", id: "services", label: "Servicios" },
  { kind: "route", key: "tienda", href: "/tienda", label: "Tienda" },
  { kind: "section", key: "contacts", id: "contacts", label: "Contáctenos" },
];

function isRouteActive(item: NavRoute, pathname: string | null): boolean {
  if (!pathname) return false;
  if (item.key === "tienda") return pathname === "/tienda" || pathname.startsWith("/tienda/");
  if (item.key === "cuenta") return pathname.startsWith("/cuenta");
  return pathname === item.href;
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [sectionActive, setSectionActive] = useState<string>("inicio");

  const nav = useMemo<NavItem[]>(() => {
    const cuenta: NavRoute = user?.emailVerified
      ? { kind: "route", key: "cuenta", href: "/cuenta/perfil", label: "Perfil" }
      : { kind: "route", key: "cuenta", href: "/cuenta/entrar", label: "Entrar" };
    return [...baseNav.slice(0, 3), cuenta, ...baseNav.slice(3)];
  }, [user?.emailVerified]);

  const sectionIds = useMemo(
    () => nav.filter((n): n is NavSection => n.kind === "section").map((n) => n.id),
    [nav],
  );

  useEffect(() => {
    const els = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];

    if (els.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setSectionActive(visible.target.id);
      },
      {
        root: null,
        threshold: [0.15, 0.25, 0.35, 0.5],
      },
    );

    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [sectionIds]);

  const highlighted =
    pathname === "/tienda" || pathname?.startsWith("/tienda/")
      ? "tienda"
      : pathname?.startsWith("/cuenta")
        ? "cuenta"
        : sectionActive;

  return (
    <div className="min-h-dvh w-full min-w-0 overflow-x-clip bg-neutral-50 dark:bg-neutral-950">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/80 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/90 lg:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/#inicio" className="flex items-center gap-3">
            <div className="relative h-10 w-36">
              <Image
                src="/assets/logo.png"
                alt="JJ Hermanos SA de CV"
                fill
                className="object-contain"
                priority
              />
            </div>
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <ThemeToggle />
            <nav className="flex flex-wrap items-center justify-end gap-1">
              {nav.map((item) => (
                <Link
                  key={item.key}
                  href={item.kind === "section" ? `/#${item.id}` : item.href}
                  className={clsx(
                    "rounded-lg px-3 py-2 text-sm font-semibold transition",
                    (item.kind === "section" && highlighted === item.id) ||
                      (item.kind === "route" && isRouteActive(item, pathname))
                      ? "bg-brand-500 text-white shadow-glow"
                      : "text-neutral-900/70 hover:bg-neutral-950/5 dark:text-neutral-200 dark:hover:bg-white/10",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <div className="w-full min-w-0 lg:grid lg:min-h-dvh lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto border-r border-neutral-900/70 bg-neutral-950 text-white">
            <div className="border-b border-white/10 px-8 py-8">
              <Link href="/#inicio" className="block">
                <div className="relative mx-auto aspect-[223/87] w-full max-w-[240px] overflow-hidden rounded-md bg-white px-4 py-3">
                  <Image
                    src="/assets/logo.png"
                    alt="JJ Hermanos SA de CV"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
              </Link>
            </div>

            <div className="px-6 pt-4">
              <ThemeToggle className="w-full" />
            </div>

            <nav className="px-6 py-6">
              <div className="flex flex-col">
                {nav.map((item) => (
                  <Link
                    key={item.key}
                    href={item.kind === "section" ? `/#${item.id}` : item.href}
                    className={clsx(
                      "rounded-xl px-4 py-3 text-lg font-semibold transition",
                      (item.kind === "section" && highlighted === item.id) ||
                        (item.kind === "route" && isRouteActive(item, pathname))
                        ? "bg-white/15 text-brand-300"
                        : "text-white/90 hover:bg-white/10",
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="mt-auto px-6 pb-8 pt-6">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-white/85">
                <ContactRow title="Teléfono" value="52-999-9311776" href="tel:52-999-9311776" />
                <div className="my-4 h-px bg-white/10" />
                <ContactRow
                  title="Correo"
                  value="postmaster@jjhermanos.com.mx"
                  href="mailto:postmaster@jjhermanos.com.mx"
                />
                <div className="my-4 h-px bg-white/10" />
                <ContactRow title="Horario" value="09:00 am - 06:00 pm" />
              </div>
            </div>
          </div>
        </aside>

        <main className="relative lg:min-w-0">
          <AmbientBlobs className="opacity-[0.16] mix-blend-screen" intensity="soft" />
          <div className="relative">{children}</div>
        </main>
      </div>

      <SiteFooter />

      <div aria-hidden className="h-0 lg:hidden" />
    </div>
  );
}

function ContactRow({
  title,
  value,
  href,
}: {
  title: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-semibold uppercase tracking-wide text-white/55">{title}</div>
      {href ? (
        <a className="text-sm font-semibold text-white hover:underline" href={href}>
          {value}
        </a>
      ) : (
        <div className="text-sm font-semibold text-white">{value}</div>
      )}
    </div>
  );
}
