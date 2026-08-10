import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { resolveMotionMode, isCoarsePointer } from "./capabilities";

describe("resolveMotionMode", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    // Ensure matchMedia exists on window for jsdom
    window.matchMedia = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // Restore window if it was deleted
    if (!globalThis.window && originalWindow) {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        writable: true,
        configurable: true,
      });
    }
  });

  it('returns "static" when window is undefined', () => {
    const win = globalThis.window;
    // @ts-expect-error -- simulating server environment
    delete globalThis.window;
    expect(resolveMotionMode()).toBe("static");
    Object.defineProperty(globalThis, "window", {
      value: win,
      writable: true,
      configurable: true,
    });
  });

  it('returns "reduced" when prefers-reduced-motion matches', () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    expect(resolveMotionMode()).toBe("reduced");
  });

  it('returns "full" when no reduced motion preference', () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    expect(resolveMotionMode()).toBe("full");
  });

  it('returns "static" on initialization failure', () => {
    vi.mocked(window.matchMedia).mockImplementation(() => {
      throw new Error("matchMedia not supported");
    });
    expect(resolveMotionMode()).toBe("static");
  });
});

describe("isCoarsePointer", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns true when pointer is coarse", () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: true,
      media: "(pointer: coarse)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    expect(isCoarsePointer()).toBe(true);
  });

  it("returns false when pointer is fine", () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: false,
      media: "(pointer: coarse)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    expect(isCoarsePointer()).toBe(false);
  });

  it("returns false when window is undefined", () => {
    const win = globalThis.window;
    // @ts-expect-error -- simulating server environment
    delete globalThis.window;
    expect(isCoarsePointer()).toBe(false);
    Object.defineProperty(globalThis, "window", {
      value: win,
      writable: true,
      configurable: true,
    });
  });

  it("returns false on matchMedia failure", () => {
    vi.mocked(window.matchMedia).mockImplementation(() => {
      throw new Error("matchMedia not supported");
    });
    expect(isCoarsePointer()).toBe(false);
  });
});
