import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  // useSubPage() keeps the open sub-page in the hash. The next test starts on the main page.
  window.history.replaceState(null, "", window.location.pathname);
  // Browser storage (theme, language, check marks): the next test starts without it.
  localStorage.clear();
});

// jsdom has no ResizeObserver. Radix needs it when a tooltip opens. jsdom has no layout,
// so the observer has nothing to report.
class NoLayoutResizeObserver {
  observe(): void {
    // No layout in jsdom.
  }
  unobserve(): void {
    // No layout in jsdom.
  }
  disconnect(): void {
    // No layout in jsdom.
  }
}
if (!("ResizeObserver" in globalThis)) globalThis.ResizeObserver = NoLayoutResizeObserver;
