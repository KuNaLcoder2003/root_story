import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/store";
import { CartDrawer, CartToast } from "@/components/landing/Cart";
import { getPublicEnv, getShippingConfig } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(getPublicEnv().siteUrl),
  title: { default: "The Root Story · Rooted in Jaipur. Raised on crunch.", template: "%s · The Root Story" },
  description: "Stone-ground peanut butter, roasted edamame and real-vegetable chips from Jaipur. No palm oil, no maida.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#fbf7f6" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Manrope:wght@400;500;600;700;800&display=swap" />
      </head>
      <body className="rs-root">
        <StoreProvider shippingRules={getShippingConfig()}>
          {children}
          <CartDrawer />
          <CartToast />
        </StoreProvider>
      </body>
    </html>
  );
}
