import type { Metadata } from "next";
import { AuthInitializer } from "@/components/AuthInitializer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synlon Tech | Electronic Accessories Store",
  description:
    "Full-stack Sri Lankan electronic accessories storefront featuring earbuds, GaN chargers, Bluetooth speakers, and power banks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthInitializer />
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <p>&copy; {new Date().getFullYear()} Synlon Tech. Built with Next.js, Express &amp; PostgreSQL.</p>
            <p>Colombo, Sri Lanka &middot; PayHere Sandbox Integrated</p>
          </div>
        </footer>
      </body>
    </html>
  );
}