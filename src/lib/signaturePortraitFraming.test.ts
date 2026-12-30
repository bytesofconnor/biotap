import { describe, expect, it } from "vitest";
import {
  SIGNATURE_PORTRAIT_CIRCLE_MARGIN,
  SIGNATURE_PORTRAIT_FOV_DEG,
  signaturePortraitCameraDistance,
} from "./signaturePortraitFraming";

describe("signaturePortraitCameraDistance", () => {
  it("pulls farther back than a square-box fit so the circular mask does not clip", () => {
    const radius = 1;
    const squareFit = radius / Math.sin(((SIGNATURE_PORTRAIT_FOV_DEG * Math.PI) / 180) / 2);
    const framed = signaturePortraitCameraDistance(radius);
    expect(framed).toBeGreaterThan(squareFit * 1.08);
    expect(SIGNATURE_PORTRAIT_CIRCLE_MARGIN).toBeGreaterThan(1.1);
    expect(SIGNATURE_PORTRAIT_CIRCLE_MARGIN).toBeLessThan(1.25);
  });

  it("keeps wide and tall models inside the inscribed circle", () => {
    expect(signaturePortraitCameraDistance(1.2, 28, 1)).toBeGreaterThan(signaturePortraitCameraDistance(1, 28, 1));
  });
});
