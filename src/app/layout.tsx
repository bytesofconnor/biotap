import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import { FieldToastProvider } from "@/components/field/fieldToast";
import { OfflineProvider } from "@/components/OfflineProvider";
import { Providers } from "@/components/Providers";
import { biotapShareMetadata } from "@/lib/og";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "Wallacea",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Wallacea" },
  icons: {
    icon: "/wallacea-mark.svg",
    apple: "/icons/apple-touch-icon.png",
  },
  ...biotapShareMetadata({
    title: "Wallacea · Daily Natural Science",
    description: "A daily 3D globe game that trains field-naturalist intuition: where life lives, and why.",
    path: "/",
  }),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09120e",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const app = (
    <OfflineProvider>
      <FieldToastProvider>
        <Providers>{children}</Providers>
      </FieldToastProvider>
    </OfflineProvider>
  );
  return (
    <html lang="en" className={`${fraunces.variable} ${plex.variable} h-full antialiased`}>
      <head>
        <link rel="preconnect" href="https://server.arcgisonline.com" />
        <link rel="dns-prefetch" href="https://server.arcgisonline.com" />
        <link rel="preconnect" href="https://tiles.maps.eox.at" />
        <link rel="dns-prefetch" href="https://tiles.maps.eox.at" />
        <link rel="preconnect" href="https://thumb.wikimedia.org" />
        <link rel="dns-prefetch" href="https://thumb.wikimedia.org" />
      </head>
      <body className="min-h-full overflow-x-hidden">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {process.env.NEXT_PUBLIC_CONVEX_URL ? (
          <ConvexAuthNextjsServerProvider>{app}</ConvexAuthNextjsServerProvider>
        ) : (
          app
        )}
      </body>
    </html>
  );
}
