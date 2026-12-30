import { test as base, expect } from "@playwright/test";

const TEST_CSS = `
*, *::before, *::after {
  animation: none !important;
  transition: none !important;
  scroll-behavior: auto !important;
  caret-color: transparent !important;
}
`;

export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((css) => {
      const allow3d = () => window.localStorage.getItem("biotap:e2e:specimens3d") === "1";
      const forcePhotoSettings = (value: string) => {
        if (allow3d()) return value;
        try {
          const parsed = JSON.parse(value) as Record<string, unknown>;
          parsed.specimens3d = false;
          return JSON.stringify(parsed);
        } catch {
          return value;
        }
      };
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItem(key: string, value: string) {
        if (key === "biotap:v1:settings") value = forcePhotoSettings(String(value));
        return originalSetItem.call(this, key, value);
      };
      const current = window.localStorage.getItem("biotap:v1:settings");
      if (current) originalSetItem.call(window.localStorage, "biotap:v1:settings", forcePhotoSettings(current));
      else if (!allow3d()) {
        originalSetItem.call(
          window.localStorage,
          "biotap:v1:settings",
          JSON.stringify({
            muted: true,
            tapToConfirm: false,
            holdToPlace: false,
            dragGuardMs: 0,
            pinchGuardMs: 0,
            inertiaSensitivity: 0.7,
            startOnTodaysGlobe: false,
            specimens3d: false,
          }),
        );
      }

      const inject = () => {
        const root = document.head || document.documentElement;
        if (!root || document.querySelector("style[data-biotap-test-motion]")) return;
        const style = document.createElement("style");
        style.setAttribute("data-biotap-test-motion", "1");
        style.textContent = css;
        root.appendChild(style);
      };
      inject();
      document.addEventListener("DOMContentLoaded", inject);
      new MutationObserver(inject).observe(document, { childList: true, subtree: true });
    }, TEST_CSS);
    await runTest(page);
  },
});

export { expect };
export type { Page } from "@playwright/test";
