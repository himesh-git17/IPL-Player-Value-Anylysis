import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IPL Player Value Dashboard · Auction Intelligence",
  description:
    "Evaluate IPL player fair worth against auction price using role-aware metrics, small-sample shrinkage, live weight simulation, and squad purse planning.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
