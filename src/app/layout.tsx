import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BioTap · Daily Natural Science",
  description:
    "A daily 3D globe game that trains field-naturalist intuition: where life lives, and why.",
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#00000f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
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
        {children}
      </body>
    </html>
  );
}
