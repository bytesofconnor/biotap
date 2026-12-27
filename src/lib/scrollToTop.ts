export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollWindow(behavior: ScrollBehavior) {
  if (typeof window === "undefined" || typeof window.scrollTo !== "function") return;
  try {
    window.scrollTo({ top: 0, left: 0, behavior });
  } catch {
    window.scrollTo(0, 0);
  }
}

/** Instant jump used for route changes and reduced-motion users. */
export function scrollViewportToTopInstant() {
  scrollWindow("instant");
}

/** Smooth in-mode advance, falling back to an instant jump when motion is reduced. */
export function scrollViewportToTop(behavior: ScrollBehavior = "smooth") {
  scrollWindow(prefersReducedMotion() ? "instant" : behavior);
}
