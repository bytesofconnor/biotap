import type { StyleSpecification } from "maplibre-gl";

export const SPACE_COLOR = "#00000f";

export const GLOBE_SKY = {
  "sky-color": "#00000f",
  "horizon-color": "#5fa8e6",
  "fog-color": "#0b1b35",
  "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.62, 5, 0.34, 7, 0] as [
    "interpolate",
    ["linear"],
    ["zoom"],
    number,
    number,
    number,
    number,
    number,
    number,
  ],
};

export const GLOBE_STYLE: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  sources: {
    "offline-earth": {
      type: "raster",
      tiles: ["/offline-tiles/{z}/{x}/{y}.webp"],
      tileSize: 256,
      minzoom: 0,
      maxzoom: 4,
      attribution: "NASA Blue Marble",
    },
    satellite: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Esri, Maxar, Earthstar Geographics",
      maxzoom: 8,
    },
    fallback: {
      type: "raster",
      tiles: [
        "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg",
      ],
      tileSize: 256,
      attribution: "EOX Sentinel-2 cloudless",
      maxzoom: 8,
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": SPACE_COLOR, "background-opacity": 0 },
    },
    {
      id: "offline-earth",
      type: "raster",
      source: "offline-earth",
      paint: { "raster-opacity": 1, "raster-fade-duration": 0 },
    },
    {
      id: "satellite-fallback",
      type: "raster",
      source: "fallback",
      paint: { "raster-opacity": 1, "raster-fade-duration": 0 },
    },
    {
      id: "satellite",
      type: "raster",
      source: "satellite",
      paint: { "raster-opacity": 1, "raster-fade-duration": 0 },
    },
  ],
  sky: GLOBE_SKY,
  light: {
    anchor: "viewport",
    position: [1.15, 210, 30],
    intensity: 0.28,
    color: "#d7e7f5",
  },
};
