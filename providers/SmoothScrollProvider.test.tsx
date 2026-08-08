import { render, screen, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { useLenis } from "@/hooks/useLenis";

// Mock Lenis
const mockRaf = vi.fn();
const mockDestroy = vi.fn();
const mockLenisInstance = {
  raf: mockRaf,
  destroy: mockDestroy,
};

vi.mock("@studio-freight/lenis", () => ({
  default: class MockLenis {
    raf = mockRaf;
    destroy = mockDestroy;
    constructor() {
      Object.assign(this, mockLenisInstance);
    }
  },
}));

function TestConsumer() {
  const lenis = useLenis();
  return <div data-testid="lenis-status">{lenis ? "initialized" : "null"}</div>;
}

describe("SmoothScrollProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders children", () => {
    render(
      <SmoothScrollProvider>
        <div data-testid="child">Hello</div>
      </SmoothScrollProvider>
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("provides lenis instance via context after initialization", async () => {
    const { getByTestId } = render(
      <SmoothScrollProvider>
        <TestConsumer />
      </SmoothScrollProvider>
    );

    await waitFor(() => {
      expect(getByTestId("lenis-status").textContent).toBe("initialized");
    });
  });

  it("sets up requestAnimationFrame loop", async () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame");

    render(
      <SmoothScrollProvider>
        <TestConsumer />
      </SmoothScrollProvider>
    );

    await waitFor(() => {
      expect(rafSpy).toHaveBeenCalled();
    });

    rafSpy.mockRestore();
  });

  it("destroys lenis instance on unmount", async () => {
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame");

    const { unmount, getByTestId } = render(
      <SmoothScrollProvider>
        <TestConsumer />
      </SmoothScrollProvider>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(getByTestId("lenis-status").textContent).toBe("initialized");
    });

    unmount();

    expect(mockDestroy).toHaveBeenCalled();
    expect(cancelSpy).toHaveBeenCalled();
    cancelSpy.mockRestore();
  });

  it("falls back gracefully when Lenis fails to initialize", async () => {
    // Override the mock to throw
    const LenisModule = await import("@studio-freight/lenis");
    const OriginalDefault = LenisModule.default;
    // @ts-expect-error - mocking module default
    LenisModule.default = class FailingLenis {
      constructor() {
        throw new Error("WebGL not available");
      }
    };

    const { getByTestId } = render(
      <SmoothScrollProvider>
        <TestConsumer />
      </SmoothScrollProvider>
    );

    await waitFor(() => {
      expect(document.documentElement.style.scrollBehavior).toBe("smooth");
    });

    expect(getByTestId("lenis-status").textContent).toBe("null");

    // Restore
    // @ts-expect-error - restoring mock
    LenisModule.default = OriginalDefault;
  });
});
