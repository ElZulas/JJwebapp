import { TiendaView } from "@/components/shop/tienda-view";
import { loadShopProducts } from "@/lib/shop/load-products";
import { loadShopSubcategories } from "@/lib/shop/load-subcategories";

/** Alineado con SHOP_CACHE_SECONDS (lecturas Firestore compartidas entre visitas). */
export const revalidate = 900;

export const metadata = {
  title: "Tienda en línea",
};

export default async function TiendaPage() {
  const [{ products, quotaExceeded, source }, subcategories] = await Promise.all([
    loadShopProducts(),
    loadShopSubcategories(),
  ]);

  return (
    <TiendaView
      products={products}
      subcategories={subcategories}
      quotaExceeded={quotaExceeded && products.length === 0}
      catalogSource={source}
    />
  );
}
