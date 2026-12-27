import { PHOTO_FRAMING, type PhotoFramingRecord } from "@/data/photoFraming";

/** Cover is allowed only while the photo/plate aspect mismatch stays modest. */
export const PHOTO_FIT_MISMATCH = 1.18;

export type PhotoFit = "cover" | "contain";

const FALLBACK_FRAMING: PhotoFramingRecord = {
  width: 960,
  height: 640,
  focusX: 50,
  focusY: 40,
};

export function photoFramingFor(speciesId: string): PhotoFramingRecord {
  return PHOTO_FRAMING[speciesId] ?? FALLBACK_FRAMING;
}

export function photoAspect(record: Pick<PhotoFramingRecord, "width" | "height">): number {
  return record.width / Math.max(record.height, 1);
}

export function photoMismatch(photoRatio: number, plateRatio: number): number {
  const photo = Math.max(photoRatio, 0.01);
  const plate = Math.max(plateRatio, 0.01);
  return Math.max(photo / plate, plate / photo);
}

export function photoFitForPlate(speciesId: string, plateWidth: number, plateHeight: number): PhotoFit {
  if (plateWidth <= 0 || plateHeight <= 0) return "contain";
  const mismatch = photoMismatch(photoAspect(photoFramingFor(speciesId)), plateWidth / plateHeight);
  return mismatch > PHOTO_FIT_MISMATCH ? "contain" : "cover";
}

export function photoObjectPosition(speciesId: string): string {
  const { focusX, focusY } = photoFramingFor(speciesId);
  return `${focusX}% ${focusY}%`;
}

/** Full-bleed binder/life-list crop: keep portrait heads in the upper band. */
export function binderPhotoPosition(speciesId: string): string {
  const { focusX, focusY, width, height } = photoFramingFor(speciesId);
  if (height <= width) return `${focusX}% ${focusY}%`;
  return `${focusX}% ${Math.min(focusY, 28)}%`;
}

export function coverCropFraction(photoRatio: number, plateRatio: number): number {
  const mismatch = photoMismatch(photoRatio, plateRatio);
  return 1 - 1 / mismatch;
}
