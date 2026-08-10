import { renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useLenis } from "./useLenis";

describe("useLenis", () => {
  it("always returns null (legacy hook, Lenis managed by SmoothScrollIsland)", () => {
    const { result } = renderHook(() => useLenis());
    expect(result.current).toBeNull();
  });
});
