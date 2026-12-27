export const BIO_SCAN_MAX_EDGE = 1024;
export const BIO_SCAN_IMAGE_BUDGET = 350 * 1024;
export const BIO_SCAN_THUMB_EDGE = 640;
export const BIO_SCAN_THUMB_BUDGET = 200 * 1024;

export type PreparedScanImages = {
  scanDataUrl: string;
  scanMimeType: "image/webp" | "image/jpeg";
  thumbnailDataUrl: string;
};

function loadImageFromFile(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that photo"));
    };
    image.src = url;
  });
}

function fitSize(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function drawToCanvas(image: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.drawImage(image, 0, 0, width, height);
  return canvas;
}

function canvasToDataUrl(canvas: HTMLCanvasElement, type: string, quality: number): string {
  return canvas.toDataURL(type, quality);
}

function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const payload = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

function compressCanvas(canvas: HTMLCanvasElement, budget: number, preferWebp: boolean): { dataUrl: string; mimeType: "image/webp" | "image/jpeg" } {
  const types: Array<"image/webp" | "image/jpeg"> = preferWebp ? ["image/webp", "image/jpeg"] : ["image/jpeg"];
  for (const type of types) {
    for (const quality of [0.82, 0.74, 0.66, 0.58, 0.5, 0.42]) {
      const dataUrl = canvasToDataUrl(canvas, type, quality);
      if (!dataUrl.startsWith(`data:${type}`)) continue;
      if (dataUrlBytes(dataUrl) <= budget) {
        return { dataUrl, mimeType: type };
      }
    }
  }
  const fallback = canvasToDataUrl(canvas, "image/jpeg", 0.4);
  return { dataUrl: fallback, mimeType: "image/jpeg" };
}

export async function prepareScanImagesFromSource(source: CanvasImageSource, width: number, height: number): Promise<PreparedScanImages> {
  const scanSize = fitSize(width, height, BIO_SCAN_MAX_EDGE);
  const scanCanvas = drawToCanvas(source, scanSize.width, scanSize.height);
  const scan = compressCanvas(scanCanvas, BIO_SCAN_IMAGE_BUDGET, true);

  const thumbSize = fitSize(width, height, BIO_SCAN_THUMB_EDGE);
  const thumbCanvas = drawToCanvas(source, thumbSize.width, thumbSize.height);
  const thumb = compressCanvas(thumbCanvas, BIO_SCAN_THUMB_BUDGET, true);

  return {
    scanDataUrl: scan.dataUrl,
    scanMimeType: scan.mimeType,
    thumbnailDataUrl: thumb.dataUrl.startsWith("data:image/") ? thumb.dataUrl : scan.dataUrl,
  };
}

export async function prepareScanImagesFromFile(file: Blob): Promise<PreparedScanImages> {
  const image = await loadImageFromFile(file);
  return prepareScanImagesFromSource(image, image.naturalWidth || image.width, image.naturalHeight || image.height);
}

export function stripDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Prepared image was not a data URL");
  }
  return { mimeType: match[1]!, base64: match[2]! };
}
