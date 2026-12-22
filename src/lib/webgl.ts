export const WEBGL_UNAVAILABLE_COPY = "3D Globe unavailable on this device/browser";

export function webglAvailable(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    if (typeof canvas.getContext !== "function") return true;
    const context =
      canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    return Boolean(context);
  } catch {
    return false;
  }
}
