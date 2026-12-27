import { createSpecimenViewer, type SpecimenViewer, type SpecimenViewerOptions } from "@/components/specimen/specimenViewer";

export type SpecimenSessionHandlers = {
  onFirstFrame: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onInteract: () => void;
};

const noopHandlers: SpecimenSessionHandlers = {
  onFirstFrame() {},
  onContextLost() {},
  onContextRestored() {},
  onInteract() {},
};

let sharedViewer: SpecimenViewer | null = null;
let sharedCanvas: HTMLCanvasElement | null = null;
let handlers: SpecimenSessionHandlers = noopHandlers;
let mounts = 0;
let contextLosses = 0;
let intentionalDispose = false;
let disposeTimer: number | null = null;

const SESSION_KEEPALIVE_MS = 1200;

export function bindSpecimenSessionHandlers(next: SpecimenSessionHandlers) {
  handlers = next;
}

export function specimenContextLossCount() {
  return contextLosses;
}

export function specimenSessionMountCount() {
  return mounts;
}

function cancelScheduledDispose() {
  if (disposeTimer === null) return;
  window.clearTimeout(disposeTimer);
  disposeTimer = null;
}

function createCanvas() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-testid", "specimen-3d-canvas");
  canvas.setAttribute("role", "img");
  canvas.tabIndex = 0;
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.cursor = "grab";
  canvas.style.opacity = "0";
  canvas.style.transition = "opacity 200ms ease";
  canvas.style.zIndex = "1";
  return canvas;
}

function viewerOptions(reducedMotion: boolean, pixelRatioCap: number): SpecimenViewerOptions {
  return {
    reducedMotion,
    pixelRatioCap,
    onFirstFrame: () => handlers.onFirstFrame(),
    onContextLost: () => {
      if (intentionalDispose) return;
      contextLosses += 1;
      handlers.onContextLost();
    },
    onContextRestored: () => handlers.onContextRestored(),
    onInteract: () => handlers.onInteract(),
  };
}

export function acquireSpecimenSession(options: {
  host: HTMLElement;
  commonName: string;
  reducedMotion: boolean;
  pixelRatioCap: number;
  inspect: boolean;
  pageScroll: boolean;
}): { canvas: HTMLCanvasElement; viewer: SpecimenViewer } {
  cancelScheduledDispose();
  mounts += 1;

  if (!sharedCanvas) sharedCanvas = createCanvas();
  sharedCanvas.setAttribute(
    "aria-label",
    `3D specimen of ${options.commonName}. Use left and right arrow keys to rotate.`,
  );
  sharedCanvas.style.touchAction = options.inspect && !options.pageScroll ? "none" : "pan-y";
  sharedCanvas.style.opacity = "0";
  if (sharedCanvas.parentElement && sharedCanvas.parentElement !== options.host) {
    sharedCanvas.parentElement.removeChild(sharedCanvas);
  }
  if (sharedCanvas.parentElement !== options.host) options.host.appendChild(sharedCanvas);

  if (!sharedViewer) {
    sharedViewer = createSpecimenViewer(sharedCanvas, viewerOptions(options.reducedMotion, options.pixelRatioCap));
  }

  sharedViewer.setMode(options.inspect ? "inspect" : "card", options.pageScroll);
  sharedViewer.resize();
  return { canvas: sharedCanvas, viewer: sharedViewer };
}

export function releaseSpecimenSession(host: HTMLElement) {
  mounts = Math.max(0, mounts - 1);
  sharedViewer?.clear();
  if (sharedCanvas?.parentElement === host) host.removeChild(sharedCanvas);
  if (mounts > 0) return;
  cancelScheduledDispose();
  disposeTimer = window.setTimeout(() => {
    disposeTimer = null;
    if (mounts === 0) disposeSpecimenSession();
  }, SESSION_KEEPALIVE_MS);
}

export function disposeSpecimenSession() {
  cancelScheduledDispose();
  intentionalDispose = true;
  sharedViewer?.dispose();
  if (sharedCanvas?.parentElement) sharedCanvas.parentElement.removeChild(sharedCanvas);
  sharedViewer = null;
  sharedCanvas = null;
  intentionalDispose = false;
}

export function abandonLostSpecimenSession() {
  cancelScheduledDispose();
  intentionalDispose = true;
  sharedViewer?.dispose();
  if (sharedCanvas?.parentElement) sharedCanvas.parentElement.removeChild(sharedCanvas);
  sharedViewer = null;
  sharedCanvas = null;
  intentionalDispose = false;
}

export function resetSpecimenSessionForTests() {
  cancelScheduledDispose();
  sharedViewer = null;
  sharedCanvas = null;
  handlers = noopHandlers;
  mounts = 0;
  contextLosses = 0;
  intentionalDispose = false;
}
