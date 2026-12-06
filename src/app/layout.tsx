import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PromoGraph — Checkout Promotion & Dynamic Discount Conflict Resolver",
  description:
    "Real-time Maximum Weight Independent Set (MWIS) promotion stack optimizer powered by Branch-and-Bound bitmask conflict graphs, Drizzle ORM, and Neon PostgreSQL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#060913] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
