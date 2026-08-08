import { renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useLenis, LenisContext } from "./useLenis";
import React from "react";

describe("useLenis", () => {
  it("returns null when no provider is present", () => {
    const { result } = renderHook(() => useLenis());
    expect(result.current).toBeNull();
  });

  it("returns the lenis instance from context", () => {
    const mockLenis = { raf: () => {}, destroy: () => {} } as any;

    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(
        LenisContext.Provider,
        { value: { lenis: mockLenis } },
        children
      );

    const { result } = renderHook(() => useLenis(), { wrapper });
    expect(result.current).toBe(mockLenis);
  });
});
