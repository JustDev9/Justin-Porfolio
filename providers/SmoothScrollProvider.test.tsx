import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

describe("SmoothScrollProvider", () => {
  it("renders children as a pass-through wrapper", () => {
    render(
      <SmoothScrollProvider>
        <div data-testid="child">Hello</div>
      </SmoothScrollProvider>,
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
    expect(screen.getByTestId("child").textContent).toBe("Hello");
  });
});
