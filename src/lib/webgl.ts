export const WEBGL_UNAVAILABLE_COPY = "3D Globe unavailable on this device/browser";

export function webglAvailable(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    if (typeof canvas.getContext !== "function") return true;
    // MapLibre needs WebGL2. A WebGL1-only context still throws and can take down the route.
    const context = canvas.getContext("webgl2");
    return Boolean(context);
  } catch {
    return false;
  }
}
