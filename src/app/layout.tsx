import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/public-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import { Sidebar, BottomNav } from "@/components/nav";
import { Toaster } from "@/components/ui/sonner";
import { db } from "@/lib/db";
import { getEntreprise } from "@/lib/actions/entreprise";

export const metadata: Metadata = {
  title: "Micro ERP",
  description: "Gestion micro-entreprise : devis, factures, clients, plafond",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [clients, devis, factures, entreprise] = await Promise.all([
    db.client.count({ where: { archive: false } }),
    db.devis.count({ where: { corbeille: false } }),
    db.facture.count({ where: { corbeille: false } }),
    getEntreprise(),
  ]);

  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full print:bg-white">
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <filter id="ink-edge" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.4" numOctaves={2} result="n" seed={4} />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={1.4} />
          </filter>
        </svg>
        <div className="flex min-h-screen print:block print:min-h-0">
          <Sidebar counts={{ clients, devis, factures }} logoUrl={entreprise.logoUrl} />
          <div className="flex-1 min-w-0 print:w-full">
            <main className="mx-auto max-w-5xl px-4 py-6 pb-20 md:pb-6 print:max-w-none print:p-0">
              {children}
            </main>
          </div>
        </div>
        <BottomNav />
        <Toaster />
      </body>
    </html>
  );
}
