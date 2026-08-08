import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import Lanyard from "./Lanyard";

describe("Lanyard", () => {
  it("renders an SVG with aria-hidden true", () => {
    const { container } = render(<Lanyard />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("has pointer-events-none class", () => {
    const { container } = render(<Lanyard />);
    const svg = container.querySelector("svg");
    expect(svg?.classList.contains("pointer-events-none")).toBe(true);
  });

  it("renders the clip ellipse", () => {
    const { container } = render(<Lanyard />);
    const ellipses = container.querySelectorAll("ellipse");
    // Outer clip + inner hole
    expect(ellipses.length).toBe(2);
  });

  it("renders strap paths", () => {
    const { container } = render(<Lanyard />);
    const paths = container.querySelectorAll("path");
    // catenary fill + center stroke + highlight stroke
    expect(paths.length).toBeGreaterThanOrEqual(2);
  });

  it("uses custom color when provided", () => {
    const { container } = render(<Lanyard color="#ff0000" />);
    const gradient = container.querySelector("#lanyard-strap-gradient");
    const stops = gradient?.querySelectorAll("stop");
    // First stop should use the custom color (as light variant = same custom color)
    expect(stops?.[1]?.getAttribute("stop-color")).toBe("#ff0000");
  });

  it("uses metal clip gradient by default", () => {
    const { container } = render(<Lanyard />);
    const clipGradient = container.querySelector("#lanyard-clip-gradient");
    const stops = clipGradient?.querySelectorAll("stop");
    // Metal: starts with gray #d1d5db
    expect(stops?.[0]?.getAttribute("stop-color")).toBe("#d1d5db");
  });

  it("uses plastic clip gradient when specified", () => {
    const { container } = render(<Lanyard clipStyle="plastic" />);
    const clipGradient = container.querySelector("#lanyard-clip-gradient");
    const stops = clipGradient?.querySelectorAll("stop");
    // Plastic: starts with indigo #a5b4fc
    expect(stops?.[0]?.getAttribute("stop-color")).toBe("#a5b4fc");
  });

  it("is positioned absolutely and centered horizontally", () => {
    const { container } = render(<Lanyard />);
    const svg = container.querySelector("svg");
    expect(svg?.classList.contains("absolute")).toBe(true);
    expect(svg?.classList.contains("left-1/2")).toBe(true);
    expect(svg?.classList.contains("-translate-x-1/2")).toBe(true);
  });
});
