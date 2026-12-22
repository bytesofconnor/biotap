export const BIOTAP_THEME_COLOR = "#09120e";
export const BIOTAP_BACKGROUND_COLOR = "#09120e";

export function biotapManifest() {
  return {
    name: "BioTap",
    short_name: "BioTap",
    description: "A daily 3D globe game that trains field-naturalist intuition.",
    start_url: "/play",
    display: "standalone" as const,
    background_color: BIOTAP_BACKGROUND_COLOR,
    theme_color: BIOTAP_THEME_COLOR,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" as const },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" as const },
      { src: "/biotap-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" as const },
    ],
    shortcuts: [
      {
        name: "Play Today's 5",
        short_name: "Play",
        url: "/play",
      },
    ],
  };
}
