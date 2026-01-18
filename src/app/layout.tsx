import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";

import { MarketTicker } from "@/components/MarketTicker";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AdvisorEdge - Trading Platform",
  description: "Connect with verified trading advisors, copy trades, and grow your portfolio with the most trusted advisory platform.",
  keywords: ["trading", "advisory", "stocks", "NSE", "investment", "portfolio"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.className} bg-gray-950 text-gray-100 antialiased`} suppressHydrationWarning>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <MarketTicker />
            <main className="flex-1">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
