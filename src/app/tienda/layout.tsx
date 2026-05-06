import { TiendaAuthGate } from "@/components/auth/tienda-auth-gate";
import { SiteShell } from "@/components/site-shell";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <TiendaAuthGate>{children}</TiendaAuthGate>
    </SiteShell>
  );
}
