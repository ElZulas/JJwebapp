import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/button";
import { Container } from "@/components/container";
import { loadShopProducts } from "@/lib/shop/load-products";

export async function ShopTeaser() {
  const products = (await loadShopProducts()).slice(0, 3);

  return (
    <section className="border-y border-neutral-200 bg-white py-14 sm:py-16">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">Tienda en línea (demo)</h2>
            <p className="mt-2 max-w-xl text-neutral-600">
              Servicios y refacciones de ejemplo. Catálogo respaldado en Firestore; pronto pagos con PayPal.
            </p>
          </div>
          <Button href="/tienda" variant="ghost" className="ring-1 ring-neutral-200">
            Ver tienda completa
          </Button>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {products.map((p) => (
            <Link
              key={p.id}
              href="/tienda"
              className="group flex gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 transition hover:border-brand-500/35 hover:bg-white hover:shadow-sm"
            >
              <div className="relative h-16 w-16 shrink-0">
                <Image src={p.imageSrc} alt="" fill className="object-contain" sizes="64px" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-neutral-950 group-hover:text-brand-700">{p.name}</div>
                <div className="mt-1 text-sm text-neutral-600 line-clamp-2">{p.description}</div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
