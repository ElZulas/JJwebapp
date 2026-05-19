import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { AuthProvider } from "@/components/auth/auth-context";
import { FirebaseAnalyticsInit } from "@/components/firebase-analytics";
import { ThemeProvider } from "@/components/theme/theme-provider";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://jjhermanos.com.mx"),
  title: {
    default: "JJ Hermanos SA de CV",
    template: "%s • JJ Hermanos SA de CV",
  },
  description:
    "Reparación y soporte tecnológico: desde redes de oficina hasta soporte en casa.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans overflow-x-clip`}>
        <FirebaseAnalyticsInit />
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>

    </html>
  );
}
