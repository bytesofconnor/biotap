/** Camera math for the circular Profile signature-species medallion. */

export const SIGNATURE_PORTRAIT_FOV_DEG = 28;
/** Extra pullback so a spinning bounding sphere keeps breathing room inside the gold ring. */
export const SIGNATURE_PORTRAIT_CIRCLE_MARGIN = 1.14;

export function signaturePortraitCameraDistance(
  sphereRadius: number,
  fovDeg = SIGNATURE_PORTRAIT_FOV_DEG,
  aspect = 1,
): number {
  const radius = Math.max(sphereRadius, 0.001) * SIGNATURE_PORTRAIT_CIRCLE_MARGIN;
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(aspect, 0.001));
  const fitFov = Math.min(vFov, hFov);
  return radius / Math.sin(fitFov / 2);
}
