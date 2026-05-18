import { TiendaAuthGate } from "@/components/auth/tienda-auth-gate";
import { PayPalShopProvider } from "@/components/shop/paypal-provider";
import { SiteShell } from "@/components/site-shell";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <TiendaAuthGate>
        <PayPalShopProvider>{children}</PayPalShopProvider>
      </TiendaAuthGate>
    </SiteShell>
  );
}
