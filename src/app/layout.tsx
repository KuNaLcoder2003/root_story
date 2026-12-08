import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/store";
import { CartDrawer, CartToast } from "@/components/landing/Cart";
import { getPublicEnv, getShippingConfig } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(getPublicEnv().siteUrl),
  title: { default: "The Root Story · Healthy snacks, rooted in Jaipur", template: "%s · The Root Story" },
  description: "Roasted edamame with 42g protein, crispy spinach chips and popped jowar puffs. No maida, no palm oil, made in small batches.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#f3ebdc" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Barlow+Condensed:wght@400;500;600;700&family=Barlow:wght@400;500;600;700&family=Jost:wght@300;400&display=swap"
        />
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
