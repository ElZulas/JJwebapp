import { CuentaAuthGate } from "@/components/auth/cuenta-auth-gate";
import { SiteShell } from "@/components/site-shell";

export default function CuentaPerfilLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <CuentaAuthGate>{children}</CuentaAuthGate>
    </SiteShell>
  );
}
