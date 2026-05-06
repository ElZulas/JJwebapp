import { TiendaView } from "@/components/shop/tienda-view";
import { loadShopProducts } from "@/lib/shop/load-products";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tienda demo",
};

export default async function TiendaPage() {
  const products = await loadShopProducts();

  return <TiendaView products={products} />;
}
