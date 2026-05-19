import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/button";
import { Container } from "@/components/container";
import { loadShopTeaserProducts } from "@/lib/shop/load-products";

export async function ShopTeaser() {
  const teaser = await loadShopTeaserProducts();

  return (
    <section className="border-y border-neutral-200 bg-white py-14 sm:py-16 dark:border-neutral-800 dark:bg-neutral-900">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-950 dark:text-white sm:text-3xl">
              Tienda en línea
            </h2>
            <p className="mt-2 max-w-xl text-neutral-600 dark:text-neutral-400">
              Videovigilancia y equipos Syscom. Compra con PayPal o tarjeta y revisa tus pedidos en tu cuenta.
            </p>
          </div>
          <Button href="/tienda" variant="ghost" className="ring-1 ring-neutral-200 dark:ring-neutral-600">
            Ver tienda completa
          </Button>
        </div>

        {teaser.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {teaser.map((p) => (
              <Link
                key={p.id}
                href="/tienda"
                className="group flex gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 transition hover:border-brand-500/35 hover:bg-white hover:shadow-sm dark:border-neutral-700 dark:bg-neutral-950/50 dark:hover:bg-neutral-900"
              >
                <div className="relative h-16 w-16 shrink-0">
                  <Image src={p.imageSrc} alt="" fill className="object-contain" sizes="64px" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-neutral-950 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
                    {p.name}
                  </div>
                  <div className="mt-1 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">{p.description}</div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-8 text-sm text-neutral-600 dark:text-neutral-400">
            Entra a la tienda para ver el catálogo de videovigilancia.
          </p>
        )}
      </Container>
    </section>
  );
}
