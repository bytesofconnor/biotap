import type { StyleSpecification } from "maplibre-gl";

export const SPACE_COLOR = "#081018";

export const GLOBE_STYLE: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  sources: {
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
      id: "satellite-fallback",
      type: "raster",
      source: "fallback",
      paint: { "raster-opacity": 1, "raster-fade-duration": 0 },
    },
    {
      id: "satellite",
      type: "raster",
      source: "satellite",
      paint: { "raster-opacity": 1, "raster-fade-duration": 80 },
    },
  ],
  sky: {
    "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 7, 0],
  },
  light: {
    anchor: "viewport",
    position: [1.2, 210, 40],
  },
};
