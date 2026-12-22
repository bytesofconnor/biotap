export const BIOTAP_THEME_COLOR = "#00000f";

export function biotapManifest() {
  return {
    name: "BioTap",
    short_name: "BioTap",
    description: "A daily 3D globe game that trains field-naturalist intuition.",
    start_url: "/",
    display: "standalone" as const,
    background_color: BIOTAP_THEME_COLOR,
    theme_color: BIOTAP_THEME_COLOR,
    icons: [
      { src: "/biotap-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" as const },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" as const },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" as const },
    ],
    shortcuts: [
      {
        name: "Play Today's Globe",
        short_name: "Play",
        url: "/play",
      },
    ],
  };
}
