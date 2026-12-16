// Root Next.js App Router layout.
// Applies the dark VisionOS glass canvas and mounts AuthInitializer, Navbar, CartDrawer, MaintenanceGate, Footer, and MobileDock.

import type { Metadata } from "next";
import { AuthInitializer } from "@/components/AuthInitializer";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { MaintenanceGate } from "@/components/MaintenanceGate";
import { MobileDock } from "@/components/MobileDock";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "SynlonTek | Next-Gen Tech Storefront",
  description:
    "Apple VisionOS inspired dark glass tech storefront for flagship smartphones, laptops, audio, wearables, and accessories.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="vision-canvas min-h-screen text-slate-100 antialiased selection:bg-blue-500/40 selection:text-white">
        <AuthInitializer />
        <Navbar />
        <CartDrawer />

        <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 sm:pt-10 lg:px-8 lg:pb-16">
          <MaintenanceGate>{children}</MaintenanceGate>
        </main>

        <Footer />
        <MobileDock />
      </body>
    </html>
  );
}